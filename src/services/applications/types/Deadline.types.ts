/**
 * Deadline Types
 *
 * Type definitions for deadline management and warning system.
 */

// ===== DEADLINE WARNING TYPES =====

/**
 * Deadline Warning Level
 * 5-level warning system based on days until deadline
 */
export enum DeadlineWarningLevel {
  OK = 'OK',           // > 30 days
  UPCOMING = 'UPCOMING', // 15-30 days
  WARNING = 'WARNING',   // 7-14 days
  URGENT = 'URGENT',     // 1-6 days
  DUE_TODAY = 'DUE_TODAY', // 0 days
  OVERDUE = 'OVERDUE',   // < 0 days
}

/**
 * Deadline Warning
 * Warning information for a deadline
 */
export interface DeadlineWarning {
  level: DeadlineWarningLevel;
  daysUntil: number;
  message: string;
  color: 'green' | 'yellow' | 'orange' | 'red';
  icon: string;
  priority: number; // 1 (lowest) to 5 (highest)
}

// ===== DEADLINE STATISTICS =====

/**
 * Deadline Statistics
 * Statistics about deadlines across all applications
 */
export interface DeadlineStatistics {
  total: number;
  upcoming30Days: number;
  upcoming14Days: number;
  upcoming7Days: number;
  dueToday: number;
  overdue: number;
  byWarningLevel: Record<DeadlineWarningLevel, number>;
  earliestDeadline?: string; // ISO date string
  latestDeadline?: string; // ISO date string
  averageDaysUntilDeadline: number;
}

// ===== DEADLINE QUERY TYPES =====

/**
 * Deadline Query Options
 * Options for querying deadlines
 */
export interface DeadlineQueryOptions {
  // Date range
  startDate?: string; // ISO date string
  endDate?: string; // ISO date string

  // Days range
  minDays?: number;
  maxDays?: number;

  // Warning level
  warningLevel?: DeadlineWarningLevel | DeadlineWarningLevel[];

  // Include overdue
  includeOverdue?: boolean;

  // Sort order
  sortOrder?: 'asc' | 'desc';

  // Limit results
  limit?: number;
}

/**
 * Deadline with Application Info
 * Deadline with associated application information
 */
export interface DeadlineWithApplication {
  applicationId: string;
  applicationName: string;
  deadline: string; // ISO date string
  deadlineType: 'regular' | 'early-decision' | 'early-action' | 'priority' | 'rolling';
  warning: DeadlineWarning;
  daysUntil: number;
  status: string;
  progress: number;
  application: Application; // Full application object for test access
}

// ===== DEADLINE REMINDER TYPES =====

/**
 * Deadline Reminder
 * Reminder configuration for a deadline
 */
export interface DeadlineReminder {
  id: string;
  applicationId: string;
  deadlineDate: string; // ISO date string
  reminderDaysBefore: number; // Days before deadline to send reminder
  reminderDate: string; // ISO date string (calculated)
  sent: boolean;
  sentDate?: string; // ISO date string
  type: 'email' | 'push' | 'in-app';
}

// ===== DEADLINE HELPER TYPES =====

/**
 * Days Until Deadline Result
 * Result of calculating days until a deadline
 */
export interface DaysUntilResult {
  days: number;
  hours: number;
  isOverdue: boolean;
  isDueToday: boolean;
  formattedMessage: string;
}

/**
 * Deadline Validation Result
 * Result of validating a deadline
 */
export interface DeadlineValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  isPast: boolean;
  isFarFuture: boolean; // > 2 years out
  daysUntil: number;
}
