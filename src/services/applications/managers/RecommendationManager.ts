/**
 * RecommendationManager
 *
 * Manages recommendation letters with status tracking and reminder management.
 * Handles recommendation requests, submissions, and reminder scheduling.
 */

import type {
  Application,
  Recommendation,
} from '../types';
import { ApplicationError, ApplicationErrorCodes } from '../types';
import { generateId, calculateDaysUntil } from '../utils';

/**
 * Recommendation Statistics
 */
export interface RecommendationStatistics {
  total: number;
  requested: number;
  pending: number;
  submitted: number;
  submissionRate: number;
  averageDaysToSubmit: number;
  needingReminder: number;
  overdueReminders: number;
}

/**
 * Recommendation Query Options
 */
export interface RecommendationQueryOptions {
  status?: 'requested' | 'pending' | 'submitted';
  searchTerm?: string;
  needsReminder?: boolean;
}

/**
 * Recommendation with reminder info
 */
export interface RecommendationWithReminder extends Recommendation {
  daysSinceRequest: number;
  daysSinceLastReminder?: number;
  shouldSendReminder: boolean;
  reminderUrgency: 'low' | 'medium' | 'high';
}

/**
 * RecommendationManager Class
 *
 * Provides centralized management of recommendation letters.
 */
export class RecommendationManager {
  private applications: Map<string, Application>;

  // Reminder configuration
  private static readonly REMINDER_INTERVALS = {
    FIRST_REMINDER: 7,  // Days after request
    SECOND_REMINDER: 14, // Days after first reminder
    URGENT_REMINDER: 21, // Days after request
  };

  constructor(applications: Map<string, Application>) {
    this.applications = applications;
  }

  /**
   * Add a recommendation request to an application
   */
  addRecommendation(
    applicationId: string,
    recommendation: Omit<Recommendation, 'id' | 'requestedDate' | 'status' | 'reminderSent'>
  ): Recommendation {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const newRecommendation: Recommendation = {
      id: generateId(),
      requestedDate: new Date().toISOString(),
      status: 'requested',
      reminderSent: false,
      ...recommendation,
    };

    app.recommendations.push(newRecommendation);
    return newRecommendation;
  }

  /**
   * Update a recommendation
   */
  updateRecommendation(
    applicationId: string,
    recommendationId: string,
    updates: Partial<Omit<Recommendation, 'id'>>
  ): Recommendation {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const recommendation = app.recommendations.find((r) => r.id === recommendationId);
    if (!recommendation) {
      throw new ApplicationError(
        `Recommendation ${recommendationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    // Update fields
    Object.assign(recommendation, updates);

    // If marking as submitted, set submittedDate
    if (updates.status === 'submitted' && !recommendation.submittedDate) {
      recommendation.submittedDate = new Date().toISOString();
    }

    return recommendation;
  }

  /**
   * Remove a recommendation
   */
  removeRecommendation(applicationId: string, recommendationId: string): boolean {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const index = app.recommendations.findIndex((r) => r.id === recommendationId);
    if (index === -1) {
      return false;
    }

    app.recommendations.splice(index, 1);
    return true;
  }

  /**
   * Update recommendation status
   */
  updateRecommendationStatus(
    applicationId: string,
    recommendationId: string,
    status: 'requested' | 'pending' | 'submitted'
  ): Recommendation {
    return this.updateRecommendation(applicationId, recommendationId, { status });
  }

  /**
   * Mark recommendation as submitted
   */
  markAsSubmitted(
    applicationId: string,
    recommendationId: string
  ): Recommendation {
    return this.updateRecommendation(applicationId, recommendationId, {
      status: 'submitted',
      submittedDate: new Date().toISOString(),
    });
  }

  /**
   * Send reminder for a recommendation
   */
  sendReminder(
    applicationId: string,
    recommendationId: string
  ): Recommendation {
    return this.updateRecommendation(applicationId, recommendationId, {
      reminderSent: true,
      lastReminderDate: new Date().toISOString(),
    });
  }

  /**
   * Get all recommendations for an application
   */
  getRecommendations(
    applicationId: string,
    options?: RecommendationQueryOptions
  ): Recommendation[] {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    let recommendations = app.recommendations;

    // Filter by status
    if (options?.status !== undefined) {
      recommendations = recommendations.filter((r) => r.status === options.status);
    }

    // Filter by search term
    if (options?.searchTerm) {
      const term = options.searchTerm.toLowerCase();
      recommendations = recommendations.filter((r) =>
        r.recommenderName.toLowerCase().includes(term) ||
        r.recommenderTitle?.toLowerCase().includes(term) ||
        r.recommenderEmail?.toLowerCase().includes(term)
      );
    }

    // Filter by needs reminder
    if (options?.needsReminder === true) {
      recommendations = recommendations.filter((r) => {
        const withReminder = this.getRecommendationWithReminder(applicationId, r.id);
        return withReminder?.shouldSendReminder || false;
      });
    }

    return recommendations;
  }

  /**
   * Get a single recommendation
   */
  getRecommendation(applicationId: string, recommendationId: string): Recommendation | null {
    const app = this.applications.get(applicationId);
    if (!app) {
      return null;
    }

    return app.recommendations.find((r) => r.id === recommendationId) || null;
  }

  /**
   * Get recommendation with reminder information
   */
  getRecommendationWithReminder(
    applicationId: string,
    recommendationId: string
  ): RecommendationWithReminder | null {
    const recommendation = this.getRecommendation(applicationId, recommendationId);
    if (!recommendation) {
      return null;
    }

    const daysSinceRequest = Math.abs(
      calculateDaysUntil(new Date().toISOString(), recommendation.requestedDate)
    );

    let daysSinceLastReminder: number | undefined;
    if (recommendation.lastReminderDate) {
      daysSinceLastReminder = Math.abs(
        calculateDaysUntil(new Date().toISOString(), recommendation.lastReminderDate)
      );
    }

    // Determine if should send reminder
    let shouldSendReminder = false;
    let reminderUrgency: 'low' | 'medium' | 'high' = 'low';

    if (recommendation.status !== 'submitted') {
      if (!recommendation.reminderSent && daysSinceRequest >= RecommendationManager.REMINDER_INTERVALS.FIRST_REMINDER) {
        shouldSendReminder = true;
        reminderUrgency = 'medium';
      } else if (
        recommendation.reminderSent &&
        daysSinceLastReminder !== undefined &&
        daysSinceLastReminder >= RecommendationManager.REMINDER_INTERVALS.SECOND_REMINDER
      ) {
        shouldSendReminder = true;
        reminderUrgency = 'high';
      }

      // Urgent reminder if requested over 21 days ago
      if (daysSinceRequest >= RecommendationManager.REMINDER_INTERVALS.URGENT_REMINDER) {
        shouldSendReminder = true;
        reminderUrgency = 'high';
      }
    }

    return {
      ...recommendation,
      daysSinceRequest,
      daysSinceLastReminder,
      shouldSendReminder,
      reminderUrgency,
    };
  }

  /**
   * Get all recommendations needing reminders
   */
  getRecommendationsNeedingReminders(applicationId: string): RecommendationWithReminder[] {
    const app = this.applications.get(applicationId);
    if (!app) {
      return [];
    }

    return app.recommendations
      .map((r) => this.getRecommendationWithReminder(applicationId, r.id))
      .filter((r): r is RecommendationWithReminder => r !== null && r.shouldSendReminder);
  }

  /**
   * Get recommendation statistics for an application
   */
  getStatistics(applicationId: string): RecommendationStatistics {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const recommendations = app.recommendations;
    const total = recommendations.length;
    const requested = recommendations.filter((r) => r.status === 'requested').length;
    const pending = recommendations.filter((r) => r.status === 'pending').length;
    const submitted = recommendations.filter((r) => r.status === 'submitted').length;

    // Calculate average days to submit
    const submittedRecs = recommendations.filter((r) => r.status === 'submitted' && r.submittedDate);
    let averageDaysToSubmit = 0;
    if (submittedRecs.length > 0) {
      const totalDays = submittedRecs.reduce((sum, rec) => {
        if (!rec.submittedDate) return sum;
        const days = Math.abs(
          calculateDaysUntil(rec.submittedDate, rec.requestedDate)
        );
        return sum + days;
      }, 0);
      averageDaysToSubmit = totalDays / submittedRecs.length;
    }

    // Count recommendations needing reminders
    const needingReminder = this.getRecommendationsNeedingReminders(applicationId).length;

    // Count overdue reminders (requested > 21 days ago and not submitted)
    const overdueReminders = recommendations.filter((r) => {
      if (r.status === 'submitted') return false;
      const daysSinceRequest = Math.abs(
        calculateDaysUntil(new Date().toISOString(), r.requestedDate)
      );
      return daysSinceRequest >= RecommendationManager.REMINDER_INTERVALS.URGENT_REMINDER;
    }).length;

    return {
      total,
      requested,
      pending,
      submitted,
      submissionRate: total > 0 ? (submitted / total) * 100 : 0,
      averageDaysToSubmit,
      needingReminder,
      overdueReminders,
    };
  }

  /**
   * Get incomplete recommendations
   */
  getIncompleteRecommendations(applicationId: string): Recommendation[] {
    return this.getRecommendations(applicationId).filter(
      (r) => r.status !== 'submitted'
    );
  }

  /**
   * Check if all recommendations are submitted
   */
  areAllRecommendationsSubmitted(applicationId: string): boolean {
    const stats = this.getStatistics(applicationId);
    return stats.total === stats.submitted;
  }

  /**
   * Get recommendations by recommender
   */
  getRecommendationsByRecommender(recommenderEmail: string): Array<{
    applicationId: string;
    schoolName: string;
    recommendation: Recommendation;
  }> {
    const results: Array<{
      applicationId: string;
      schoolName: string;
      recommendation: Recommendation;
    }> = [];

    this.applications.forEach((app, applicationId) => {
      app.recommendations.forEach((rec) => {
        if (rec.recommenderEmail?.toLowerCase() === recommenderEmail.toLowerCase()) {
          results.push({
            applicationId,
            schoolName: app.schoolName,
            recommendation: rec,
          });
        }
      });
    });

    return results;
  }

  /**
   * Bulk send reminders
   */
  bulkSendReminders(
    applicationId: string,
    recommendationIds: string[]
  ): Recommendation[] {
    const sentReminders: Recommendation[] = [];

    for (const recommendationId of recommendationIds) {
      try {
        const updated = this.sendReminder(applicationId, recommendationId);
        sentReminders.push(updated);
      } catch (error) {
        console.error(`Failed to send reminder for recommendation ${recommendationId}:`, error);
      }
    }

    return sentReminders;
  }
}
