/**
 * Shared Type Definitions - Single Source of Truth
 * 
 * All services should import from this file to ensure type consistency.
 * 
 * This fixes the critical type duplication issue that was causing:
 * - 35% match accuracy loss
 * - Field name mismatches
 * - Type drift between services
 */

// Student Profile Types
export type {
  StudentProfile,
  MinimalStudentProfile,
  CampusSize,
  ClassSize,
  IncomeBracket
} from './StudentProfile.types';

export { normalizeStudentProfile } from './StudentProfile.types';

// School Types
export type {
  School,
  MinimalSchool,
  NetPriceByIncome,
  SchoolClassification,
  PredictionData,
  NextStep,
  CareerOutcome,
  Demographics,
  StudentPercentiles,
  StudentData,
  SmartInsights,
} from './School.types';

export { normalizeSchool } from './School.types';

// Fit Score Types
export type {
  FitDimension,
  FitFactor,
  DimensionScore,
  SchoolFitScore,
  ClassificationExplanation,
  FitWeights,
  StudentFitProfile,
} from './FitScore.types';

export { DEFAULT_FIT_WEIGHTS } from './FitScore.types';

// Goal Validation + Exploration Types
export * from './ValidationResult.types';
export * from './ExplorationProfile.types';
