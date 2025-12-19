/**
 * DeadlineAlertWidget Type Definitions
 *
 * Type definitions for deadline alert system
 */

import { DeadlineWarningLevel } from '../../services/applications/types';

/**
 * Deadline Alert Data
 *
 * Represents a single deadline alert with all necessary information
 */
export interface DeadlineAlert {
  /** Unique identifier for the application */
  id: string;

  /** Name of the school */
  schoolName: string;

  /** Deadline date in YYYY-MM-DD format */
  deadline: string;

  /** Number of days until deadline (negative if overdue) */
  daysUntil: number;

  /** Warning level based on urgency */
  warningLevel: DeadlineWarningLevel;
}

/**
 * DeadlineAlertWidget Component Props
 */
export interface DeadlineAlertWidgetProps {
  /** Array of deadline alerts to display */
  deadlines: DeadlineAlert[];

  /** Optional click handler for alert items */
  onClick?: (applicationId: string) => void;

  /** Maximum number of alerts to display (default: 5) */
  maxDisplay?: number;

  /** Custom empty state message */
  emptyMessage?: string;

  /** Additional CSS classes */
  className?: string;
}

/**
 * Warning Level Style Definitions
 */
export interface WarningLevelStyle {
  /** Gradient colors for background */
  gradient: string;

  /** Text color */
  textColor: string;

  /** Icon to display */
  icon: string;

  /** Display label */
  label: string;
}

/**
 * Warning Level Styles Map
 */
export const WARNING_LEVEL_STYLES: Record<
  DeadlineWarningLevel,
  WarningLevelStyle
> = {
  [DeadlineWarningLevel.OVERDUE]: {
    gradient: 'from-red-600 to-red-700',
    textColor: 'text-white',
    icon: '🚨',
    label: 'Overdue',
  },
  [DeadlineWarningLevel.DUE_TODAY]: {
    gradient: 'from-orange-500 to-orange-600',
    textColor: 'text-white',
    icon: '⏰',
    label: 'Due Today',
  },
  [DeadlineWarningLevel.URGENT]: {
    gradient: 'from-yellow-500 to-yellow-600',
    textColor: 'text-gray-900',
    icon: '⚡',
    label: 'Urgent',
  },
  [DeadlineWarningLevel.WARNING]: {
    gradient: 'from-blue-500 to-blue-600',
    textColor: 'text-white',
    icon: '📅',
    label: 'Upcoming',
  },
  [DeadlineWarningLevel.UPCOMING]: {
    gradient: 'from-green-500 to-green-600',
    textColor: 'text-white',
    icon: '📆',
    label: 'Scheduled',
  },
  [DeadlineWarningLevel.OK]: {
    gradient: 'from-gray-500 to-gray-600',
    textColor: 'text-white',
    icon: '✓',
    label: 'On Track',
  },
};

/**
 * Priority order for sorting warning levels
 * Lower number = higher priority
 */
export const WARNING_LEVEL_PRIORITY: Record<DeadlineWarningLevel, number> = {
  [DeadlineWarningLevel.OVERDUE]: 1,
  [DeadlineWarningLevel.DUE_TODAY]: 2,
  [DeadlineWarningLevel.URGENT]: 3,
  [DeadlineWarningLevel.WARNING]: 4,
  [DeadlineWarningLevel.UPCOMING]: 5,
  [DeadlineWarningLevel.OK]: 6,
};
