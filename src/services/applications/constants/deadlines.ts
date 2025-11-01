/**
 * Deadline Constants
 *
 * Thresholds and configurations for deadline warnings.
 */

import { DeadlineWarningLevel } from '../types';
import type { DeadlineWarning } from '../types';

/**
 * Deadline Warning Thresholds (in days)
 */
export const DEADLINE_WARNING_THRESHOLDS = {
  OK: 30, // > 30 days
  UPCOMING: 15, // 15-30 days
  WARNING: 7, // 7-14 days
  URGENT: 1, // 1-6 days
  DUE_TODAY: 0, // 0 days
  OVERDUE: -1, // < 0 days
} as const;

/**
 * Deadline Warning Configurations
 * Maps warning levels to display properties
 */
export const DEADLINE_WARNING_CONFIG: Record<DeadlineWarningLevel, Omit<DeadlineWarning, 'daysUntil'>> = {
  [DeadlineWarningLevel.OK]: {
    level: DeadlineWarningLevel.OK,
    message: 'On track',
    color: 'green',
    icon: '✅',
    priority: 1,
  },

  [DeadlineWarningLevel.UPCOMING]: {
    level: DeadlineWarningLevel.UPCOMING,
    message: 'Coming up soon',
    color: 'yellow',
    icon: '📅',
    priority: 2,
  },

  [DeadlineWarningLevel.WARNING]: {
    level: DeadlineWarningLevel.WARNING,
    message: 'Deadline approaching',
    color: 'orange',
    icon: '⚠️',
    priority: 3,
  },

  [DeadlineWarningLevel.URGENT]: {
    level: DeadlineWarningLevel.URGENT,
    message: 'Urgent - due very soon',
    color: 'red',
    icon: '🚨',
    priority: 4,
  },

  [DeadlineWarningLevel.DUE_TODAY]: {
    level: DeadlineWarningLevel.DUE_TODAY,
    message: 'Due TODAY',
    color: 'red',
    icon: '🔥',
    priority: 5,
  },

  [DeadlineWarningLevel.OVERDUE]: {
    level: DeadlineWarningLevel.OVERDUE,
    message: 'OVERDUE',
    color: 'red',
    icon: '❌',
    priority: 6,
  },
};

/**
 * Get deadline warning configuration
 */
export function getDeadlineWarningConfig(level: DeadlineWarningLevel): Omit<DeadlineWarning, 'daysUntil'> {
  return DEADLINE_WARNING_CONFIG[level];
}

/**
 * Determine warning level based on days until deadline
 */
export function getDeadlineWarningLevel(daysUntil: number): DeadlineWarningLevel {
  if (daysUntil < 0) {
    return DeadlineWarningLevel.OVERDUE;
  }

  if (daysUntil === 0) {
    return DeadlineWarningLevel.DUE_TODAY;
  }

  if (daysUntil <= 6) {
    return DeadlineWarningLevel.URGENT;
  }

  if (daysUntil <= 14) {
    return DeadlineWarningLevel.WARNING;
  }

  if (daysUntil <= 30) {
    return DeadlineWarningLevel.UPCOMING;
  }

  return DeadlineWarningLevel.OK;
}
