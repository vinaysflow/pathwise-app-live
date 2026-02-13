/**
 * Demonstrated Interest Service
 *
 * CRUD operations for the demonstrated_interest_log JSONB column
 * on public.users. Tracks student engagement with specific schools
 * (campus visits, info sessions, alumni interviews, etc.) and
 * computes an interest level per school.
 *
 * Storage: users.demonstrated_interest_log JSONB (array of entries)
 */

import { supabase } from '../../lib/supabase';

// ============================================
// TYPES
// ============================================

export type InterestEntryType =
  | 'campus_visit'
  | 'info_session'
  | 'email'
  | 'alumni_interview'
  | 'college_fair'
  | 'virtual_tour';

export interface DemonstratedInterestEntry {
  id: string;
  schoolId: string;
  schoolName: string;
  type: InterestEntryType;
  date: string;
  notes?: string;
}

export type InterestLevel = 'none' | 'initial' | 'moderate' | 'strong';

/** High-value interaction types count as 2 points toward interest level */
const HIGH_VALUE_TYPES: InterestEntryType[] = ['campus_visit', 'alumni_interview'];

// ============================================
// SERVICE
// ============================================

export class DemonstratedInterestService {
  /**
   * Get the full demonstrated interest log for a user.
   */
  static async getLog(userId: string): Promise<DemonstratedInterestEntry[]> {
    const { data, error } = await supabase
      .from('users')
      .select('demonstrated_interest_log')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      throw new Error(`DemonstratedInterestService.getLog: ${error.message}`);
    }

    if (!data || !data.demonstrated_interest_log) {
      return [];
    }

    return data.demonstrated_interest_log as DemonstratedInterestEntry[];
  }

  /**
   * Add a new entry to the demonstrated interest log.
   * Auto-generates an id for the entry.
   */
  static async addEntry(
    userId: string,
    entry: Omit<DemonstratedInterestEntry, 'id'>,
  ): Promise<void> {
    const existing = await DemonstratedInterestService.getLog(userId);

    const newEntry: DemonstratedInterestEntry = {
      ...entry,
      id: DemonstratedInterestService.generateId(),
    };

    const updated = [...existing, newEntry];

    const { error } = await supabase
      .from('users')
      .update({ demonstrated_interest_log: updated })
      .eq('id', userId);

    if (error) {
      throw new Error(`DemonstratedInterestService.addEntry: ${error.message}`);
    }
  }

  /**
   * Remove an entry from the demonstrated interest log by entry id.
   */
  static async removeEntry(userId: string, entryId: string): Promise<void> {
    const existing = await DemonstratedInterestService.getLog(userId);

    const updated = existing.filter(e => e.id !== entryId);

    const { error } = await supabase
      .from('users')
      .update({ demonstrated_interest_log: updated })
      .eq('id', userId);

    if (error) {
      throw new Error(`DemonstratedInterestService.removeEntry: ${error.message}`);
    }
  }

  /**
   * Compute the interest level for a specific school based on the log.
   *
   * Scoring:
   *   - Each regular entry = 1 point
   *   - High-value types (campus_visit, alumni_interview) = 2 points
   *   - 0 points = 'none'
   *   - 1 point  = 'initial'
   *   - 2 points = 'moderate'
   *   - 3+ points = 'strong'
   */
  static async getSchoolInterestLevel(
    userId: string,
    schoolId: string,
  ): Promise<InterestLevel> {
    const log = await DemonstratedInterestService.getLog(userId);

    const schoolEntries = log.filter(e => e.schoolId === schoolId);

    if (schoolEntries.length === 0) return 'none';

    let score = 0;
    for (const entry of schoolEntries) {
      score += HIGH_VALUE_TYPES.includes(entry.type) ? 2 : 1;
    }

    if (score >= 3) return 'strong';
    if (score >= 2) return 'moderate';
    return 'initial';
  }

  // ── Helpers ────────────────────────────────────────────────

  private static generateId(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    // Fallback for environments without crypto.randomUUID
    return `di-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}
