/**
 * Classification Service - Public API
 *
 * School classification system for determining Safety, Match, Reach, and Possible Match
 * categories based on student academic profiles and school admission statistics.
 */

// Type exports
export type {
  ClassificationCategory,
  ClassificationResult,
  Percentiles,
  PortfolioBalance,
  StudentProfile,
  School,
  ClassificationThresholds,
  ClassifiedApplication,
  DisplayConfig,
} from './types/Classification.types';

// Core classification functions
export { classifySchool, classifySchools } from './classifySchool';

// Portfolio analysis functions
export { calculatePortfolioBalance, bucketizeSchools } from './classifyPortfolio';

// Helper functions
export {
  normalizeSchool,
  computePercentiles,
  getAdmissionProbability,
} from './utils/classificationHelpers';

// Display utilities
export {
  getClassificationColor,
  getClassificationIcon,
  getClassificationLabel,
  getClassificationDisplay,
  getRiskLevel,
  formatProbability,
  getRiskColorClass,
  getClassificationDescription,
} from './utils/displayHelpers';

// Constants
export {
  ELITE_GUARD_RATE,
  CLASSIFICATION_THRESHOLDS,
  PERCENTILE_MULTIPLIERS,
  CHANCE_GUARDRAILS,
  PORTFOLIO_IDEAL,
  PORTFOLIO_SCORING,
  RISK_LEVELS,
  DISPLAY_CONFIG,
  DEFAULT_RANGES,
  DEFAULT_ACCEPTANCE_RATE,
} from './constants/classificationConstants';
