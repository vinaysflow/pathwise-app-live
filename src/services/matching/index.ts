/**
 * Matching Algorithm Service - Public API
 *
 * This is the main entry point for the PathWise matching algorithm.
 * Import from this file to access all matching functionality.
 *
 * @example
 * import { calculateEnhancedMatch, type MatchScores } from '@/services/matching';
 *
 * const scores = calculateEnhancedMatch(studentProfile, school);
 * console.log(`Match score: ${scores.totalScore}/100`);
 */

// Main matching functions
export { calculateEnhancedMatch, calculateMatchScore, calculateMatchScoreSync, calculateEnhancedMatchWithV2 } from './MatchingService';

// Individual scoring functions (for testing or custom workflows)
export {
  calculateAcademicFit,
  calculateFinancialFit,
  calculateProgramFit,
  calculateCampusFit,
  calculateOutcomesFit,
} from './scorers';

// Utility functions
export { mapIncomeLevel, parseBudget } from './utils';

// Constants
export { FIELD_RELATIONSHIPS } from './constants';

// Type exports
export type {
  IncomeBracket,
  CampusSize,
  ClassSize,
  StudentProfile,
  MatchScores,
  ProgramFieldRelationships,
  AcademicFitWeights,
  FinancialFitWeights,
  ProgramFitWeights,
  CampusFitWeights,
  OutcomesFitWeights,
  ScoringConfig,
  School,
} from './types';
