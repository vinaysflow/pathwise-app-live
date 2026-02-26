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

// Activity boost
export {
  calculateActivityBoost,
  ACTIVITY_BOOST_TIERS,
  MAX_ACTIVITY_BOOST,
  type ActivityBoostResult,
} from './utils/activityBoost';

// Rigor boost
export {
  calculateRigorBoost,
  RIGOR_BOOSTS,
  MAX_RIGOR_BOOST,
  type RigorBoostResult,
} from './utils/rigorBoost';

// Essay boost
export {
  calculateEssayBoost,
  ESSAY_BOOST_TIERS,
  MAX_ESSAY_BOOST,
  type EssayBoostResult,
  type EssayAnalysisData,
} from './utils/essayBoost';

// Demographic boost
export {
  calculateDemographicBoost,
  DEMOGRAPHIC_BOOSTS,
  MAX_DEMOGRAPHIC_BOOST,
  UNDERREPRESENTED_STATES,
  OVERREPRESENTED_STATES,
  type DemographicBoostResult,
} from './utils/demographicBoost';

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

// Match factor breakdown (quick-glance explainability)
export {
  computeMatchFactors,
  type MatchFactor,
} from './utils/matchFactors';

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
