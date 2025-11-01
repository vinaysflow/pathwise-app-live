/**
 * Application Types - Public API
 *
 * Central export point for all application-related types.
 */

// Application types
export type {
  Application,
  PartialApplication,
  ApplicationRequirement,
  Essay,
  Recommendation,
  FinancialAid,
  ApplicationDeadline,
  ApplicationHistoryEntry,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ApplicationStatistics,
  ApplicationSummary,
  ApplicationQueryFilters,
  ApplicationSortField,
  ApplicationSortDirection,
  ApplicationSortOptions,
  ApplicationExportData,
  ApplicationImportResult,
  ApplicationErrorCode,
} from './Application.types';

export { ApplicationStatus, EssayStatus, ApplicationError, ApplicationErrorCodes } from './Application.types';

// Deadline types
export type {
  DeadlineWarning,
  DeadlineStatistics,
  DeadlineQueryOptions,
  DeadlineWithApplication,
  DeadlineReminder,
  DaysUntilResult,
  DeadlineValidationResult,
} from './Deadline.types';

export { DeadlineWarningLevel } from './Deadline.types';

// Status types
export type {
  StatusTransitionRule,
  StatusWorkflowMap,
  StatusTransitionResult,
  StatusHistoryEntryExtended,
  StatusDuration,
  StatusStatistics,
  StatusDisplayConfig,
  StatusDisplayMap,
  StatusValidationRule,
  StatusValidationResult,
} from './Status.types';
