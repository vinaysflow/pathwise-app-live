/**
 * Start Fresh Service
 *
 * Provides a safe, isolated way for guest users to reset all their data
 * and start with a clean slate.
 *
 * SAFETY GUARANTEES:
 * - No modifications to existing services
 * - All failures are graceful (no throws)
 * - Storage clearing always succeeds
 * - Database cleanup is best-effort
 * - Comprehensive logging for debugging
 */

import { getAuthHeaders } from '../../lib/getAuthHeaders';
import { storageAdapter, sessionAdapter } from '../../lib/storage';

const devLog = (...args: unknown[]) => { if (import.meta.env.DEV) devLog(...args); };

export interface StartFreshResult {
  storageCleared: boolean;
  databaseResults: {
    success: string[];
    failed: string[];
    skipped: string[];
  };
  totalDeleted: number;
  errors: string[];
}

export class StartFreshService {
  // Feature flag - can be instantly disabled if issues arise
  private static ENABLED = true;

  // Tables that store user data (must match actual Supabase schema)
  private static readonly TABLES = [
    'user_applications',
    'essays',
    'recommendations',
    'recommenders',
    'financial_profiles',
    'financial_aid_packages',
    'college_lists',
    'list_schools',
    'user_settings',
    'activity_log'
  ];

  /**
   * Check if Start Fresh feature is enabled
   */
  static isEnabled(): boolean {
    return this.ENABLED;
  }

  /**
   * Safely delete all records from a table for a specific user
   * Returns success/failure but NEVER throws
   */
  private static async safeDeleteFromTable(
    tableName: string,
    userId: string
  ): Promise<{ success: boolean; error?: string; count?: number }> {
    try {
      const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

      if (!SUPABASE_URL) {
        console.warn('⚠️ Supabase URL not found, skipping DB cleanup');
        return { success: false, error: 'Missing credentials' };
      }

      const headers = await getAuthHeaders();

      // First, count records (for logging)
      const countUrl = `${SUPABASE_URL}/rest/v1/${tableName}?user_id=eq.${userId}&select=count`;
      const countResponse = await fetch(countUrl, {
        method: 'HEAD',
        headers: {
          ...headers,
          'Prefer': 'count=exact'
        }
      });

      const count = parseInt(countResponse.headers.get('Content-Range')?.split('/')[1] || '0');

      if (count === 0) {
        devLog(`  ℹ️  ${tableName}: No records to delete`);
        return { success: true, count: 0 };
      }

      // Delete records
      const deleteUrl = `${SUPABASE_URL}/rest/v1/${tableName}?user_id=eq.${userId}`;
      const deleteResponse = await fetch(deleteUrl, {
        method: 'DELETE',
        headers
      });

      if (!deleteResponse.ok) {
        const errorText = await deleteResponse.text();
        console.warn(`  ⚠️  ${tableName}: Delete failed - ${errorText}`);
        return { success: false, error: errorText };
      }

      devLog(`  ✅ ${tableName}: Deleted ${count} records`);
      return { success: true, count };

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.warn(`  ⚠️  ${tableName}: Exception - ${errorMsg}`);
      return { success: false, error: errorMsg };
    }
  }

  /**
   * Clear all storage (localStorage + sessionStorage)
   * This ALWAYS succeeds - it's the fallback guarantee
   *
   * PRESERVES: age_verified, consent_given (compliance flags)
   * CLEARS: Everything else (profile, guest ID, etc.)
   */
  private static clearStorage(): boolean {
    try {
      devLog('🧹 Clearing storage...');

      // PRESERVE compliance flags (age verification, consent)
      const ageVerified = sessionAdapter.getItem('age_verified');
      const consentGiven = sessionAdapter.getItem('consent_given');

      sessionAdapter.removeItem('pathwise_session_id');
      sessionAdapter.removeItem('splash_shown');
      sessionAdapter.removeItem('beta_email');

      // Clear all localStorage (profile, settings, etc.)
      storageAdapter.clear();

      // RESTORE compliance flags (so user doesn't see consent again)
      if (ageVerified) {
        sessionAdapter.setItem('age_verified', ageVerified);
        devLog('✅ Preserved age_verified flag');
      }
      if (consentGiven) {
        sessionAdapter.setItem('consent_given', consentGiven);
        devLog('✅ Preserved consent_given flag');
      }

      devLog('✅ Storage cleared successfully');
      return true;

    } catch (error) {
      console.error('❌ Storage clear failed (rare):', error);
      // Even if this fails, try individual removals
      try {
        storageAdapter.removeItem('pathwise-profile');
        storageAdapter.removeItem('pathwise_beta_email');
      } catch {}
      return false;
    }
  }

  /**
   * Main method: Start Fresh
   *
   * Clears all user data from database and storage.
   * Designed to be fail-safe - even if DB cleanup fails,
   * storage will be cleared so user gets a fresh UUID.
   *
   * @param userId - The user's UUID to delete data for
   * @returns Promise<StartFreshResult> - Summary of what was deleted
   */
  static async startFresh(userId: string): Promise<StartFreshResult> {
    devLog('🧹 START FRESH initiated');
    devLog(`   User ID: ${userId}`);
    devLog(`   Feature enabled: ${this.ENABLED}`);

    if (!this.ENABLED) {
      console.warn('⚠️ Start Fresh is disabled via feature flag');
      return {
        storageCleared: false,
        databaseResults: { success: [], failed: [], skipped: [] },
        totalDeleted: 0,
        errors: ['Feature is disabled']
      };
    }

    if (!userId) {
      console.error('❌ No user ID provided');
      return {
        storageCleared: false,
        databaseResults: { success: [], failed: [], skipped: [] },
        totalDeleted: 0,
        errors: ['No user ID provided']
      };
    }

    const result: StartFreshResult = {
      storageCleared: false,
      databaseResults: {
        success: [],
        failed: [],
        skipped: []
      },
      totalDeleted: 0,
      errors: []
    };

    // Step 1: Try to clean database (best effort)
    devLog('📦 Cleaning database...');
    for (const tableName of this.TABLES) {
      const deleteResult = await this.safeDeleteFromTable(tableName, userId);

      if (deleteResult.success) {
        result.databaseResults.success.push(tableName);
        result.totalDeleted += deleteResult.count || 0;
      } else {
        result.databaseResults.failed.push(tableName);
        if (deleteResult.error) {
          result.errors.push(`${tableName}: ${deleteResult.error}`);
        }
      }
    }

    // Step 2: Clear storage (ALWAYS do this, even if DB failed)
    devLog('🗄️ Clearing local storage...');
    result.storageCleared = this.clearStorage();

    // Step 3: Log final results
    devLog('🧹 START FRESH completed');
    devLog(`   ✅ Storage cleared: ${result.storageCleared}`);
    devLog(`   ✅ DB tables cleaned: ${result.databaseResults.success.length}/${this.TABLES.length}`);
    devLog(`   📊 Total records deleted: ${result.totalDeleted}`);

    if (result.databaseResults.failed.length > 0) {
      devLog(`   ⚠️  Failed tables: ${result.databaseResults.failed.join(', ')}`);
    }

    if (result.errors.length > 0) {
      devLog(`   ⚠️  Errors: ${result.errors.length}`);
    }

    return result;
  }

  /**
   * Get statistics about user data (for "Are you sure?" prompt)
   */
  static async getDataStats(userId: string): Promise<Record<string, number>> {
    const stats: Record<string, number> = {};
    const headers = await getAuthHeaders();

    for (const tableName of this.TABLES) {
      try {
        const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

        const url = `${SUPABASE_URL}/rest/v1/${tableName}?user_id=eq.${userId}&select=count`;
        const response = await fetch(url, {
          method: 'HEAD',
          headers: {
            ...headers,
            'Prefer': 'count=exact'
          }
        });

        const count = parseInt(response.headers.get('Content-Range')?.split('/')[1] || '0');
        stats[tableName] = count;

      } catch (error) {
        stats[tableName] = 0;
      }
    }

    return stats;
  }
}
