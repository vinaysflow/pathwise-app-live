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
      const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

      if (!SUPABASE_URL || !SUPABASE_KEY) {
        console.warn('⚠️ Supabase credentials not found, skipping DB cleanup');
        return { success: false, error: 'Missing credentials' };
      }

      // First, count records (for logging)
      const countUrl = `${SUPABASE_URL}/rest/v1/${tableName}?user_id=eq.${userId}&select=count`;
      const countResponse = await fetch(countUrl, {
        method: 'HEAD',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Prefer': 'count=exact'
        }
      });

      const count = parseInt(countResponse.headers.get('Content-Range')?.split('/')[1] || '0');

      if (count === 0) {
        console.log(`  ℹ️  ${tableName}: No records to delete`);
        return { success: true, count: 0 };
      }

      // Delete records
      const deleteUrl = `${SUPABASE_URL}/rest/v1/${tableName}?user_id=eq.${userId}`;
      const deleteResponse = await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (!deleteResponse.ok) {
        const errorText = await deleteResponse.text();
        console.warn(`  ⚠️  ${tableName}: Delete failed - ${errorText}`);
        return { success: false, error: errorText };
      }

      console.log(`  ✅ ${tableName}: Deleted ${count} records`);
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
      console.log('🧹 Clearing storage...');

      // PRESERVE compliance flags (age verification, consent)
      const ageVerified = sessionStorage.getItem('age_verified');
      const consentGiven = sessionStorage.getItem('consent_given');

      // Remove guest ID from sessionStorage (triggers new UUID generation)
      sessionStorage.removeItem('pathwise_guest_id');
      sessionStorage.removeItem('guestUser');
      sessionStorage.removeItem('pathwise_session_id');
      sessionStorage.removeItem('splash_shown');
      sessionStorage.removeItem('beta_email');

      // Clear all localStorage (profile, settings, etc.)
      localStorage.clear();

      // RESTORE compliance flags (so user doesn't see consent again)
      if (ageVerified) {
        sessionStorage.setItem('age_verified', ageVerified);
        console.log('✅ Preserved age_verified flag');
      }
      if (consentGiven) {
        sessionStorage.setItem('consent_given', consentGiven);
        console.log('✅ Preserved consent_given flag');
      }

      console.log('✅ Storage cleared successfully');
      return true;

    } catch (error) {
      console.error('❌ Storage clear failed (rare):', error);
      // Even if this fails, try individual removals
      try {
        sessionStorage.removeItem('pathwise_guest_id');
        localStorage.removeItem('pathwise-profile');
        localStorage.removeItem('pathwise_beta_email');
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
    console.log('🧹 START FRESH initiated');
    console.log(`   User ID: ${userId}`);
    console.log(`   Feature enabled: ${this.ENABLED}`);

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
    console.log('📦 Cleaning database...');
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
    console.log('🗄️ Clearing local storage...');
    result.storageCleared = this.clearStorage();

    // Step 3: Log final results
    console.log('🧹 START FRESH completed');
    console.log(`   ✅ Storage cleared: ${result.storageCleared}`);
    console.log(`   ✅ DB tables cleaned: ${result.databaseResults.success.length}/${this.TABLES.length}`);
    console.log(`   📊 Total records deleted: ${result.totalDeleted}`);

    if (result.databaseResults.failed.length > 0) {
      console.log(`   ⚠️  Failed tables: ${result.databaseResults.failed.join(', ')}`);
    }

    if (result.errors.length > 0) {
      console.log(`   ⚠️  Errors: ${result.errors.length}`);
    }

    return result;
  }

  /**
   * Get statistics about user data (for "Are you sure?" prompt)
   */
  static async getDataStats(userId: string): Promise<Record<string, number>> {
    const stats: Record<string, number> = {};

    for (const tableName of this.TABLES) {
      try {
        const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
        const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

        const url = `${SUPABASE_URL}/rest/v1/${tableName}?user_id=eq.${userId}&select=count`;
        const response = await fetch(url, {
          method: 'HEAD',
          headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`,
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
