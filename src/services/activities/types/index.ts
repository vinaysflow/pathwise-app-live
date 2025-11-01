/**
 * Activity Types - Public API
 */

// Activity types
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
  // Category-specific details
  SportsDetails,
  StudentGovDetails,
  AcademicClubDetails,
  ResearchDetails,
  WorkExperienceDetails,
  CommunityServiceDetails,
  MusicArtsDetails,
  EntrepreneurshipDetails,
  DebateDetails,
  // Enums as types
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
} from './Activity.types';

// Enums
export { ActivityCategory } from './Activity.types';

// Error types
export { ActivityError, ActivityErrorCodes } from './Error.types';
