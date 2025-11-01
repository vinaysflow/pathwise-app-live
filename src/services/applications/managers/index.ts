/**
 * Application Managers - Public API
 */

export { StatusManager } from './StatusManager';
export { DeadlineManager } from './DeadlineManager';
export { RequirementsManager } from './RequirementsManager';
export { EssayManager } from './EssayManager';
export { RecommendationManager } from './RecommendationManager';

// Manager-specific types
export type { RequirementStatistics, RequirementQueryOptions } from './RequirementsManager';
export type { EssayStatistics, EssayQueryOptions, EssayValidationResult } from './EssayManager';
export type {
  RecommendationStatistics,
  RecommendationQueryOptions,
  RecommendationWithReminder,
} from './RecommendationManager';
