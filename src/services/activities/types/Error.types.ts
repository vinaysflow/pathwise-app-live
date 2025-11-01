/**
 * Error Types
 *
 * Error handling for the Activity Tracking system.
 */

/**
 * Activity Error Codes
 */
export enum ActivityErrorCodes {
  // General errors
  ACTIVITY_NOT_FOUND = 'ACTIVITY_NOT_FOUND',
  INVALID_INPUT = 'INVALID_INPUT',
  VALIDATION_FAILED = 'VALIDATION_FAILED',

  // Activity limits
  MAX_ACTIVITIES_REACHED = 'MAX_ACTIVITIES_REACHED',
  DUPLICATE_ACTIVITY = 'DUPLICATE_ACTIVITY',

  // Data errors
  INVALID_HOURS = 'INVALID_HOURS',
  INVALID_WEEKS = 'INVALID_WEEKS',
  INVALID_YEARS = 'INVALID_YEARS',
  INVALID_CATEGORY = 'INVALID_CATEGORY',

  // Import/Export errors
  EXPORT_FAILED = 'EXPORT_FAILED',
  IMPORT_FAILED = 'IMPORT_FAILED',
  INVALID_FORMAT = 'INVALID_FORMAT',
}

/**
 * Activity Error
 * Custom error class for activity-related errors
 */
export class ActivityError extends Error {
  code: ActivityErrorCodes;
  details?: any;

  constructor(message: string, code: ActivityErrorCodes, details?: any) {
    super(message);
    this.name = 'ActivityError';
    this.code = code;
    this.details = details;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ActivityError);
    }
  }
}
