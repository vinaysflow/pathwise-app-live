/**
 * Status Manager
 *
 * Manages application status transitions and workflow validation.
 */

import type {
  Application,
  ApplicationHistoryEntry,
  StatusTransitionResult,
  StatusStatistics,
  StatusDuration,
} from '../types';
import { ApplicationStatus, ApplicationError, ApplicationErrorCodes } from '../types';
import {
  STATUS_WORKFLOW,
  getValidNextStatuses,
  canTransitionTo,
  getStatusDisplay,
} from '../constants/statusWorkflow';

/**
 * StatusManager Class
 * Manages status transitions and history
 */
export class StatusManager {
  private applications: Map<string, Application>;

  constructor(applications: Map<string, Application>) {
    this.applications = applications;
  }

  /**
   * Update application status
   * Validates transition and updates history
   */
  updateStatus(
    applicationId: string,
    newStatus: ApplicationStatus,
    notes?: string
  ): StatusTransitionResult {
    const application = this.applications.get(applicationId);

    if (!application) {
      throw new ApplicationError(
        `Application not found: ${applicationId}`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND,
        { applicationId }
      );
    }

    const currentStatus = application.status;

    // Check if transition is valid
    if (!canTransitionTo(currentStatus, newStatus)) {
      const validNext = getValidNextStatuses(currentStatus);
      throw new ApplicationError(
        `Invalid status transition from ${currentStatus} to ${newStatus}. Valid next statuses: ${validNext.join(', ')}`,
        ApplicationErrorCodes.INVALID_STATUS_TRANSITION,
        { currentStatus, newStatus, validNextStatuses: validNext }
      );
    }

    // Create history entry
    const timestamp = new Date().toISOString();
    const historyEntry: ApplicationHistoryEntry = {
      timestamp,
      previousStatus: currentStatus,
      newStatus,
      notes,
    };

    // Update application
    const updatedApplication: Application = {
      ...application,
      status: newStatus,
      statusHistory: [...application.statusHistory, historyEntry],
      lastUpdatedDate: timestamp,
    };

    // If submitted, set submitted date
    if (newStatus === ApplicationStatus.SUBMITTED && !application.submittedDate) {
      updatedApplication.submittedDate = timestamp;
    }

    // If decision received, can set decision date
    if (newStatus === ApplicationStatus.DECISION_RECEIVED && !application.decisionDate) {
      updatedApplication.decisionDate = timestamp;
    }

    // Update in map
    this.applications.set(applicationId, updatedApplication);

    return {
      success: true,
      previousStatus: currentStatus,
      newStatus,
      timestamp,
    };
  }

  /**
   * Get status history for an application
   */
  getStatusHistory(applicationId: string): ApplicationHistoryEntry[] {
    const application = this.applications.get(applicationId);

    if (!application) {
      throw new ApplicationError(
        `Application not found: ${applicationId}`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND,
        { applicationId }
      );
    }

    return application.statusHistory;
  }

  /**
   * Check if can transition to a new status
   */
  canTransitionTo(
    applicationId: string,
    newStatus: ApplicationStatus
  ): boolean {
    const application = this.applications.get(applicationId);

    if (!application) {
      return false;
    }

    return canTransitionTo(application.status, newStatus);
  }

  /**
   * Get valid next statuses for an application
   */
  getValidNextStatuses(applicationId: string): ApplicationStatus[] {
    const application = this.applications.get(applicationId);

    if (!application) {
      return [];
    }

    return getValidNextStatuses(application.status);
  }

  /**
   * Calculate how long application has been in current status
   * Returns duration in milliseconds
   */
  calculateStatusDuration(applicationId: string): number {
    const application = this.applications.get(applicationId);

    if (!application) {
      return 0;
    }

    const history = application.statusHistory;
    if (history.length === 0) {
      return 0;
    }

    // Get most recent status change
    const lastChange = history[history.length - 1];
    const lastChangeTime = new Date(lastChange.timestamp).getTime();
    const now = Date.now();

    return now - lastChangeTime;
  }

  /**
   * Get duration for each status an application has been in
   */
  getStatusDurations(applicationId: string): StatusDuration[] {
    const application = this.applications.get(applicationId);

    if (!application) {
      return [];
    }

    const history = application.statusHistory;
    const durations: StatusDuration[] = [];

    for (let i = 0; i < history.length; i++) {
      const entry = history[i];
      const nextEntry = history[i + 1];

      const startTime = new Date(entry.timestamp).getTime();
      const endTime = nextEntry
        ? new Date(nextEntry.timestamp).getTime()
        : Date.now();

      durations.push({
        status: entry.newStatus,
        duration: endTime - startTime,
        startDate: entry.timestamp,
        endDate: nextEntry ? nextEntry.timestamp : undefined,
      });
    }

    return durations;
  }

  /**
   * Get status statistics across all applications
   */
  getStatusStats(): StatusStatistics {
    const applications = Array.from(this.applications.values());
    const total = applications.length;

    if (total === 0) {
      return {
        total: 0,
        byStatus: {} as Record<ApplicationStatus, number>,
        averageDurationPerStatus: {} as Record<ApplicationStatus, number>,
        mostCommonStatus: ApplicationStatus.NOT_STARTED,
        transitionCount: 0,
        averageTransitionsPerApplication: 0,
      };
    }

    // Count by status
    const byStatus: Partial<Record<ApplicationStatus, number>> = {};
    let maxCount = 0;
    let mostCommonStatus = ApplicationStatus.NOT_STARTED;

    applications.forEach((app) => {
      const count = (byStatus[app.status] || 0) + 1;
      byStatus[app.status] = count;

      if (count > maxCount) {
        maxCount = count;
        mostCommonStatus = app.status;
      }
    });

    // Calculate average duration per status
    const durationTotals: Partial<Record<ApplicationStatus, number>> = {};
    const durationCounts: Partial<Record<ApplicationStatus, number>> = {};

    applications.forEach((app) => {
      const durations = this.getStatusDurations(app.id);
      durations.forEach((duration) => {
        durationTotals[duration.status] =
          (durationTotals[duration.status] || 0) + duration.duration;
        durationCounts[duration.status] =
          (durationCounts[duration.status] || 0) + 1;
      });
    });

    const averageDurationPerStatus: Partial<Record<ApplicationStatus, number>> = {};
    Object.keys(durationTotals).forEach((status) => {
      const s = status as ApplicationStatus;
      const total = durationTotals[s] || 0;
      const count = durationCounts[s] || 1;
      averageDurationPerStatus[s] = total / count;
    });

    // Count total transitions
    const transitionCount = applications.reduce(
      (sum, app) => sum + (app.statusHistory.length - 1), // -1 because first entry is initial status
      0
    );

    const averageTransitionsPerApplication = transitionCount / total;

    return {
      total,
      byStatus: byStatus as Record<ApplicationStatus, number>,
      averageDurationPerStatus: averageDurationPerStatus as Record<ApplicationStatus, number>,
      mostCommonStatus,
      transitionCount,
      averageTransitionsPerApplication: Math.round(averageTransitionsPerApplication * 10) / 10,
    };
  }

  /**
   * Get display configuration for a status
   */
  getStatusDisplayConfig(status: ApplicationStatus) {
    return getStatusDisplay(status);
  }

  /**
   * Bulk update statuses (with validation)
   */
  bulkUpdateStatus(
    updates: Array<{ applicationId: string; newStatus: ApplicationStatus; notes?: string }>
  ): Array<StatusTransitionResult> {
    const results: StatusTransitionResult[] = [];

    updates.forEach((update) => {
      try {
        const result = this.updateStatus(
          update.applicationId,
          update.newStatus,
          update.notes
        );
        results.push(result);
      } catch (error) {
        results.push({
          success: false,
          previousStatus: ApplicationStatus.NOT_STARTED,
          newStatus: update.newStatus,
          timestamp: new Date().toISOString(),
          errors: [error instanceof Error ? error.message : 'Unknown error'],
        });
      }
    });

    return results;
  }

  /**
   * Get applications by status
   */
  getApplicationsByStatus(status: ApplicationStatus): Application[] {
    return Array.from(this.applications.values()).filter(
      (app) => app.status === status
    );
  }

  /**
   * Get count of applications in each status
   */
  getStatusCounts(): Record<ApplicationStatus, number> {
    const counts: Partial<Record<ApplicationStatus, number>> = {};

    Array.from(this.applications.values()).forEach((app) => {
      counts[app.status] = (counts[app.status] || 0) + 1;
    });

    return counts as Record<ApplicationStatus, number>;
  }
}
