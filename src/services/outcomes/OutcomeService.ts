/**
 * Outcome Service
 *
 * Manages admission outcome data collection and storage.
 * Uses storageAdapter for guest users, can be extended to use Supabase for authenticated users.
 */

import type {
  OutcomeReport,
  SchoolOutcomeStats,
  ProfileSnapshot,
  AdmissionDecision,
} from './types/Outcome.types';
import { logError } from '../../utils/monitoring';
import { storageAdapter } from '../../lib/storage';

const OUTCOMES_STORAGE_KEY = 'mypathwiz_outcomes_v1';
const OUTCOME_STATS_STORAGE_KEY = 'mypathwiz_outcome_stats_v1';

/**
 * Outcome Service
 */
export class OutcomeService {
  /**
   * Record an admission outcome
   */
  static recordOutcome(
    userId: string,
    schoolId: string,
    schoolName: string,
    decision: AdmissionDecision,
    profileSnapshot: ProfileSnapshot,
    decisionDate?: string,
    applicationId?: string,
    scholarshipAmount?: number,
    financialAidAmount?: number,
    notes?: string
  ): OutcomeReport {
    const now = new Date().toISOString();
    const outcome: OutcomeReport = {
      id: `outcome_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      schoolId,
      schoolName,
      applicationId,
      decision,
      decisionDate: decisionDate || now,
      scholarshipAmount,
      financialAidAmount,
      notes,
      profileSnapshot,
      createdAt: now,
      updatedAt: now,
    };

    try {
      const outcomes = this.getUserOutcomes(userId);
      outcomes.push(outcome);
      storageAdapter.setItem(OUTCOMES_STORAGE_KEY, JSON.stringify(outcomes));

      // Update stats
      this.updateSchoolStats(schoolId, schoolName, decision, profileSnapshot);

      return outcome;
    } catch (error) {
      logError('Error recording outcome', error as Error);
      throw error;
    }
  }

  /**
   * Get all outcomes for a user
   */
  static getUserOutcomes(userId: string): OutcomeReport[] {
    try {
      const stored = storageAdapter.getItem(OUTCOMES_STORAGE_KEY);
      if (!stored) return [];

      const allOutcomes: OutcomeReport[] = JSON.parse(stored);
      return allOutcomes.filter(o => o.userId === userId);
    } catch (error) {
      logError('Error getting user outcomes', error as Error);
      return [];
    }
  }

  /**
   * Get outcome for a specific school
   */
  static getSchoolOutcome(userId: string, schoolId: string): OutcomeReport | null {
    const outcomes = this.getUserOutcomes(userId);
    return outcomes.find(o => o.schoolId === schoolId) || null;
  }

  /**
   * Get aggregated statistics for a school
   */
  static getSchoolStats(schoolId: string): SchoolOutcomeStats | null {
    try {
      const stored = storageAdapter.getItem(OUTCOME_STATS_STORAGE_KEY);
      if (!stored) return null;

      const allStats: SchoolOutcomeStats[] = JSON.parse(stored);
      return allStats.find(s => s.schoolId === schoolId) || null;
    } catch (error) {
      logError('Error getting school stats', error as Error);
      return null;
    }
  }

  /**
   * Delete an outcome
   */
  static deleteOutcome(userId: string, outcomeId: string): boolean {
    try {
      const outcomes = this.getUserOutcomes(userId);
      const filtered = outcomes.filter(o => o.id !== outcomeId);
      
      // Update storageAdapter with all outcomes (need to preserve other users' data)
      const stored = storageAdapter.getItem(OUTCOMES_STORAGE_KEY);
      if (stored) {
        const allOutcomes: OutcomeReport[] = JSON.parse(stored);
        const updated = allOutcomes.filter(o => !(o.userId === userId && o.id === outcomeId));
        storageAdapter.setItem(OUTCOMES_STORAGE_KEY, JSON.stringify(updated));
      }

      return filtered.length < outcomes.length;
    } catch (error) {
      logError('Error deleting outcome', error as Error);
      return false;
    }
  }

  /**
   * Export outcomes as JSON
   */
  static exportOutcomes(userId: string): string {
    const outcomes = this.getUserOutcomes(userId);
    return JSON.stringify(outcomes, null, 2);
  }

  /**
   * Update school statistics
   */
  private static updateSchoolStats(
    schoolId: string,
    schoolName: string,
    decision: AdmissionDecision,
    profileSnapshot: ProfileSnapshot
  ): void {
    try {
      const stored = storageAdapter.getItem(OUTCOME_STATS_STORAGE_KEY);
      let allStats: SchoolOutcomeStats[] = stored ? JSON.parse(stored) : [];

      let stats = allStats.find(s => s.schoolId === schoolId);
      if (!stats) {
        stats = {
          schoolId,
          schoolName,
          totalReports: 0,
          accepted: 0,
          rejected: 0,
          waitlisted: 0,
          deferred: 0,
          acceptanceRate: 0,
          lastUpdated: new Date().toISOString(),
        };
        allStats.push(stats);
      }

      // Update counts
      stats.totalReports++;
      if (decision === 'accepted') stats.accepted++;
      else if (decision === 'rejected') stats.rejected++;
      else if (decision === 'waitlisted') stats.waitlisted++;
      else if (decision === 'deferred') stats.deferred++;

      // Calculate acceptance rate
      stats.acceptanceRate = stats.accepted / stats.totalReports;

      // Update averages (simplified - would need to recalculate from all outcomes)
      if (profileSnapshot.gpa) {
        // Would need to recalculate from all outcomes for this school
        // For now, just update lastUpdated
      }

      stats.lastUpdated = new Date().toISOString();

      storageAdapter.setItem(OUTCOME_STATS_STORAGE_KEY, JSON.stringify(allStats));
    } catch (error) {
      logError('Error updating school stats', error as Error);
    }
  }
}
