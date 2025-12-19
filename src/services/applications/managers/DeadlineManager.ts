/**
 * Deadline Manager
 *
 * Manages application deadlines, warnings, and reminders.
 */

import type {
  Application,
  DeadlineWarning,
  DeadlineStatistics,
  DeadlineWithApplication,
  DeadlineQueryOptions,
} from '../types';
import { DeadlineWarningLevel } from '../types';
import { calculateDaysUntil } from '../utils/helpers';
import { getDeadlineWarningLevel, getDeadlineWarningConfig } from '../constants/deadlines';

/**
 * DeadlineManager Class
 * Manages deadline tracking and warnings
 */
export class DeadlineManager {
  private applications: Map<string, Application>;

  constructor(applications: Map<string, Application>) {
    this.applications = applications;
  }

  /**
   * Get deadline warning for a specific deadline
   */
  getDeadlineWarning(deadline: string): DeadlineWarning {
    const daysUntil = calculateDaysUntil(deadline);
    const level = getDeadlineWarningLevel(daysUntil);
    const config = getDeadlineWarningConfig(level);

    return {
      ...config,
      daysUntil,
    };
  }

  /**
   * Get all upcoming deadlines within specified days
   */
  getUpcomingDeadlines(days: number = 30): DeadlineWithApplication[] {
    const applications = Array.from(this.applications.values());
    const upcoming: DeadlineWithApplication[] = [];

    applications.forEach((app) => {
      const daysUntil = calculateDaysUntil(app.primaryDeadline);

      if (daysUntil >= 0 && daysUntil <= days) {
        const warning = this.getDeadlineWarning(app.primaryDeadline);

        upcoming.push({
          applicationId: app.id,
          applicationName: app.schoolName,
          deadline: app.primaryDeadline,
          deadlineType: 'primary',
          warning,
          daysUntil,
          status: app.status,
          progress: app.progress,
          application: app, // Include full application object
        });
      }
    });

    // Sort by days until deadline (soonest first)
    return upcoming.sort((a, b) => a.daysUntil - b.daysUntil);
  }

  /**
   * Get overdue deadlines
   */
  getOverdueDeadlines(): DeadlineWithApplication[] {
    const applications = Array.from(this.applications.values());
    const overdue: DeadlineWithApplication[] = [];

    applications.forEach((app) => {
      const daysUntil = calculateDaysUntil(app.primaryDeadline);

      if (daysUntil < 0) {
        const warning = this.getDeadlineWarning(app.primaryDeadline);

        overdue.push({
          applicationId: app.id,
          applicationName: app.schoolName,
          deadline: app.primaryDeadline,
          deadlineType: 'primary',
          warning,
          daysUntil,
          status: app.status,
          progress: app.progress,
          application: app, // Include full application object
        });
      }
    });

    // Sort by how overdue (most overdue first)
    return overdue.sort((a, b) => a.daysUntil - b.daysUntil);
  }

  /**
   * Get deadlines due today
   */
  getDeadlinesToday(): DeadlineWithApplication[] {
    const applications = Array.from(this.applications.values());
    const today: DeadlineWithApplication[] = [];

    applications.forEach((app) => {
      const daysUntil = calculateDaysUntil(app.primaryDeadline);

      if (daysUntil === 0) {
        const warning = this.getDeadlineWarning(app.primaryDeadline);

        today.push({
          applicationId: app.id,
          applicationName: app.schoolName,
          deadline: app.primaryDeadline,
          deadlineType: 'primary',
          warning,
          daysUntil,
          status: app.status,
          progress: app.progress,
          application: app, // Include full application object
        });
      }
    });

    return today;
  }

  /**
   * Query deadlines with filters
   */
  queryDeadlines(options: DeadlineQueryOptions = {}): DeadlineWithApplication[] {
    let applications = Array.from(this.applications.values());

    // Build deadline list
    let deadlines: DeadlineWithApplication[] = applications.map((app) => {
      const daysUntil = calculateDaysUntil(app.primaryDeadline);
      const warning = this.getDeadlineWarning(app.primaryDeadline);

      return {
        applicationId: app.id,
        applicationName: app.schoolName,
        deadline: app.primaryDeadline,
        deadlineType: 'primary',
        warning,
        daysUntil,
        status: app.status,
        progress: app.progress,
        application: app, // Include full application object
      };
    });

    // Apply filters
    if (options.minDays !== undefined) {
      deadlines = deadlines.filter((d) => d.daysUntil >= options.minDays!);
    }

    if (options.maxDays !== undefined) {
      deadlines = deadlines.filter((d) => d.daysUntil <= options.maxDays!);
    }

    if (options.warningLevel) {
      const levels = Array.isArray(options.warningLevel)
        ? options.warningLevel
        : [options.warningLevel];
      deadlines = deadlines.filter((d) => levels.includes(d.warning.level));
    }

    if (options.includeOverdue === false) {
      deadlines = deadlines.filter((d) => d.daysUntil >= 0);
    }

    // Sort by days until (ascending by default, or by sortOrder if specified)
    if (options.sortOrder === 'desc') {
      deadlines.sort((a, b) => b.daysUntil - a.daysUntil);
    } else {
      deadlines.sort((a, b) => a.daysUntil - b.daysUntil);
    }

    // Apply limit
    if (options.limit) {
      deadlines = deadlines.slice(0, options.limit);
    }

    return deadlines;
  }

  /**
   * Get deadline statistics
   */
  getDeadlineStatistics(): DeadlineStatistics {
    const applications = Array.from(this.applications.values());
    const total = applications.length;

    if (total === 0) {
      return {
        total: 0,
        upcoming: 0,
        upcoming30Days: 0,
        upcoming14Days: 0,
        upcoming7Days: 0,
        urgent: 0,
        dueToday: 0,
        overdue: 0,
        byWarningLevel: {
          [DeadlineWarningLevel.OVERDUE]: 0,
          [DeadlineWarningLevel.DUE_TODAY]: 0,
          [DeadlineWarningLevel.URGENT]: 0,
          [DeadlineWarningLevel.WARNING]: 0,
          [DeadlineWarningLevel.UPCOMING]: 0,
          [DeadlineWarningLevel.OK]: 0,
        },
        averageDaysUntilDeadline: 0,
      };
    }

    // Count by time ranges
    let upcoming30Days = 0;
    let upcoming14Days = 0;
    let upcoming7Days = 0;
    let dueToday = 0;
    let overdue = 0;

    // Count by warning level
    const byWarningLevel: Partial<Record<DeadlineWarningLevel, number>> = {};

    // Track earliest and latest
    let earliestDays = Infinity;
    let latestDays = -Infinity;
    let totalDaysUntil = 0;

    applications.forEach((app) => {
      const daysUntil = calculateDaysUntil(app.primaryDeadline);
      const warning = this.getDeadlineWarning(app.primaryDeadline);

      // Count by time range
      if (daysUntil < 0) {
        overdue++;
      } else if (daysUntil === 0) {
        dueToday++;
      } else if (daysUntil <= 7) {
        upcoming7Days++;
      } else if (daysUntil <= 14) {
        upcoming14Days++;
      } else if (daysUntil <= 30) {
        upcoming30Days++;
      }

      // Count by warning level
      byWarningLevel[warning.level] = (byWarningLevel[warning.level] || 0) + 1;

      // Track min/max
      if (daysUntil < earliestDays) earliestDays = daysUntil;
      if (daysUntil > latestDays) latestDays = daysUntil;

      totalDaysUntil += daysUntil;
    });

    // Get earliest and latest deadlines
    const sortedApps = applications.sort(
      (a, b) =>
        new Date(a.primaryDeadline).getTime() -
        new Date(b.primaryDeadline).getTime()
    );

    return {
      total,
      upcoming: upcoming14Days + upcoming30Days,
      upcoming30Days,
      upcoming14Days,
      upcoming7Days,
      urgent: upcoming7Days,
      dueToday,
      overdue,
      byWarningLevel: byWarningLevel as Record<DeadlineWarningLevel, number>,
      earliestDeadline: sortedApps[0]?.primaryDeadline,
      latestDeadline: sortedApps[total - 1]?.primaryDeadline,
      averageDaysUntilDeadline: Math.round(totalDaysUntil / total),
    };
  }

  /**
   * Sort applications by deadline
   */
  sortByDeadline(applications: Application[], ascending: boolean = true): Application[] {
    return [...applications].sort((a, b) => {
      const dateA = new Date(a.primaryDeadline).getTime();
      const dateB = new Date(b.primaryDeadline).getTime();
      return ascending ? dateA - dateB : dateB - dateA;
    });
  }

  /**
   * Get applications grouped by warning level
   */
  groupByWarningLevel(): Record<DeadlineWarningLevel, Application[]> {
    const applications = Array.from(this.applications.values());

    // Initialize all warning levels with empty arrays
    const grouped: Record<DeadlineWarningLevel, Application[]> = {
      [DeadlineWarningLevel.OVERDUE]: [],
      [DeadlineWarningLevel.DUE_TODAY]: [],
      [DeadlineWarningLevel.URGENT]: [],
      [DeadlineWarningLevel.WARNING]: [],
      [DeadlineWarningLevel.UPCOMING]: [],
      [DeadlineWarningLevel.OK]: [],
    };

    applications.forEach((app) => {
      const daysUntil = calculateDaysUntil(app.primaryDeadline);
      const level = getDeadlineWarningLevel(daysUntil);
      grouped[level].push(app);
    });

    return grouped;
  }

  /**
   * Get deadline alert count
   * Returns number of deadlines requiring attention
   */
  getAlertCount(): number {
    const stats = this.getDeadlineStatistics();
    return stats.overdue + stats.dueToday + stats.upcoming7Days;
  }

  /**
   * Check if application has urgent deadline
   */
  hasUrgentDeadline(applicationId: string): boolean {
    const app = this.applications.get(applicationId);
    if (!app) return false;

    const daysUntil = calculateDaysUntil(app.primaryDeadline);
    return daysUntil <= 7;
  }

  /**
   * Check if application is overdue
   */
  isOverdue(applicationId: string): boolean {
    const app = this.applications.get(applicationId);
    if (!app) return false;

    const daysUntil = calculateDaysUntil(app.primaryDeadline);
    return daysUntil < 0;
  }
}
