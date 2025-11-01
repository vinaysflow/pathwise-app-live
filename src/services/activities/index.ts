/**
 * Activities Service - Public API
 *
 * Extracurricular activity tracking system with impact scoring.
 */

// Core services
export { ActivityTracker, ImpactScorer } from './core';

// React Hooks
export { useActivities, useActivityImpact } from './hooks';

// Types
export type {
  Activity,
  PartialActivity,
  ActivityInput,
  ActivityStatistics,
  ActivityQueryOptions,
  ActivitySortOptions,
  ActivitySortBy,
  ActivitySortOrder,
  ActivitySummary,
  ActivityValidationResult,
  ActivityExportData,
  ActivityImportResult,
  ImpactScoreBreakdown,
  DepthBreadthAnalysis,
  SportsDetails,
  StudentGovDetails,
  AcademicClubDetails,
  ResearchDetails,
  WorkExperienceDetails,
  CommunityServiceDetails,
  MusicArtsDetails,
  EntrepreneurshipDetails,
  DebateDetails,
  SportsLevel,
  SportsAchievement,
  StudentGovLevel,
  StudentGovScope,
  AcademicClubLevel,
  AcademicClubAchievement,
  ResearchDuration,
  ResearchAchievement,
  WorkHours,
  CommunityServiceRole,
  CommunityServiceHours,
  CommunityServiceImpact,
  MusicArtsLevel,
  MusicArtsAchievement,
  EntrepreneurshipRole,
  EntrepreneurshipAchievement,
  DebateLevel,
} from './types';

// Enums
export { ActivityCategory } from './types';
export { ActivityError, ActivityErrorCodes } from './types';

// Constants & Utilities
export type { CategoryMetadata } from './constants';
export {
  CATEGORY_METADATA,
  getAllCategories,
  getCategoryMetadata,
  suggestCategory,
  getCategoriesForCareerPath,
} from './constants';

export {
  generateId,
  calculateTotalHours,
  formatTimeCommitment,
  formatLeadership,
  sortByName,
  sortByHours,
  sortByYears,
  sortByDate,
  validateActivityInput,
  validateActivity,
  isDuplicateActivity,
  isValidCategory,
} from './utils';
