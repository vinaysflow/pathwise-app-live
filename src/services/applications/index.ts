/**
 * Applications Service - Public API
 *
 * College application tracking system with 12-school limit.
 */

// Core service
export { ApplicationTracker } from './core';
export type { SchoolInput } from './core';

// Managers
export {
  StatusManager,
  DeadlineManager,
  RequirementsManager,
  EssayManager,
  RecommendationManager,
} from './managers';

// React Hooks
export { useApplications, useApplicationStatus, useDeadlines } from './hooks';

// Types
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
  ApplicationStatistics,
  ApplicationSummary,
  ApplicationQueryFilters,
  ApplicationSortOptions,
  ApplicationExportData,
  ApplicationImportResult,
  DeadlineWarning,
  DeadlineStatistics,
  DeadlineWithApplication,
  StatusTransitionResult,
  StatusStatistics,
} from './types';

// Manager-specific types
export type {
  RequirementStatistics,
  RequirementQueryOptions,
  EssayStatistics,
  EssayQueryOptions,
  EssayValidationResult,
  RecommendationStatistics,
  RecommendationQueryOptions,
  RecommendationWithReminder,
} from './managers';

export {
  ApplicationStatus,
  EssayStatus,
  ApplicationError,
  ApplicationErrorCodes,
  DeadlineWarningLevel,
} from './types';

// Constants
export {
  MAX_APPLICATIONS,
  MIN_APPLICATIONS,
  RECOMMENDED_APPLICATIONS,
  RECOMMENDED_PORTFOLIO_MIX,
  DEFAULT_REQUIREMENTS,
  OPTIONAL_REQUIREMENTS,
  STATUS_WORKFLOW,
  STATUS_DISPLAY,
  getStatusDisplay,
  getValidNextStatuses,
  canTransitionTo,
  DEADLINE_WARNING_CONFIG,
  getDeadlineWarningLevel,
  getDeadlineWarningConfig,
} from './constants';

// Utilities
export {
  generateId,
  calculateProgress,
  calculateDaysUntil,
  isDeadlineOverdue,
  isDeadlineToday,
  calculateDefaultDeadline,
  isApplicationComplete,
  sortByDeadline,
  sortBySchoolName,
  sortByProgress,
  sortByMatchPercentage,
} from './utils';
