/**
 * Classification Constants
 *
 * All thresholds, multipliers, and configuration values for the
 * school classification system.
 */

import type {
  ClassificationThresholds,
  PercentileMultipliers,
  PortfolioIdeal,
  PortfolioScoring,
  RiskLevelConfig,
  DisplayConfig,
  DefaultRanges,
} from '../types/Classification.types';

/**
 * Schools with acceptance rates below this are always classified as Reach
 */
export const ELITE_GUARD_RATE = 15;

/**
 * Thresholds for classifying schools based on admission probability
 *
 * SIMPLIFIED: 3 categories only (Safety/Match/Reach)
 * - Safety: >= 85%
 * - Match: >= 40% and < 85%
 * - Reach: < 40%
 */
export const CLASSIFICATION_THRESHOLDS: ClassificationThresholds = {
  eliteGuardRate: 15, // Schools below 15% acceptance are always Reach
  reachMax: 40, // < 40% chance → Reach
  possibleMin: 40, // No longer used (removed Possible Match category)
  matchMin: 40, // >= 40% and < 85% → Match
  safetyMin: 85, // >= 85% → Safety
};

/**
 * Multipliers applied to base acceptance rate based on student percentile
 *
 * Formula: adjusted = baseRate × multiplier (capped at cap value)
 */
export const PERCENTILE_MULTIPLIERS: PercentileMultipliers = {
  excellent: {
    min: 90,
    multiplier: 1.8,
    cap: 0.85, // 85% maximum chance
  },
  veryGood: {
    min: 75,
    multiplier: 1.4,
    cap: 0.75, // 75% maximum chance
  },
  good: {
    min: 60,
    multiplier: 1.2,
    cap: 0.65, // 65% maximum chance
  },
  average: {
    min: 40,
    multiplier: 1.0,
    cap: 1.0, // No cap for neutral band
  },
  belowAvg: {
    min: 25,
    multiplier: 0.8,
    cap: 1.0, // No cap for penalty bands
  },
  low: {
    min: 0,
    multiplier: 0.6,
    cap: 1.0, // No cap for penalty bands
  },
};

/**
 * Guardrails for admission probability calculations
 */
export const CHANCE_GUARDRAILS = {
  /** Minimum admission probability (1%) */
  minimum: 1,
  /** Maximum admission probability (90%) */
  maximum: 90,
};

/**
 * Ideal portfolio distribution for balanced applications
 */
export const PORTFOLIO_IDEAL: PortfolioIdeal = {
  safety: { min: 2, max: 3 },
  match: { min: 4, max: 6 },
  reach: { min: 2, max: 3 },
  total: { min: 8, max: 12 },
};

/**
 * Point values for portfolio balance scoring (0-100 total)
 */
export const PORTFOLIO_SCORING: PortfolioScoring = {
  safety: {
    ideal: 35, // 2-3 schools (perfect)
    single: 15, // 1 school
    four: 25, // 4 schools (acceptable)
    none: 0, // 0 schools (risky)
  },
  match: {
    ideal: 45, // 4-6 schools (perfect)
    few: 30, // 2-3 schools
    single: 15, // 1 school
    many: 35, // 7+ schools (acceptable)
    none: 0, // 0 schools (very risky)
  },
  reach: {
    ideal: 20, // 2-3 schools (perfect)
    moderate: 15, // 1 or 4 schools
    tooMany: 5, // 5+ schools (too ambitious)
    none: 10, // 0 schools (slightly conservative but OK)
  },
};

/**
 * Risk level thresholds and configuration
 */
export const RISK_LEVELS: Record<string, RiskLevelConfig> = {
  low: {
    threshold: 70,
    label: 'LOW RISK',
    color: 'green',
  },
  moderate: {
    threshold: 50,
    label: 'MODERATE RISK',
    color: 'yellow',
  },
  high: {
    threshold: 0,
    label: 'HIGH RISK',
    color: 'red',
  },
};

/**
 * Display configuration for each classification category
 */
export const DISPLAY_CONFIG: Record<string, DisplayConfig> = {
  safety: {
    label: 'Safety',
    color: 'from-green-500 to-emerald-500',
    icon: '✅',
    category: 'safety',
  },
  match: {
    label: 'Match',
    color: 'from-blue-500 to-cyan-500',
    icon: '🎯',
    category: 'match',
  },
  possible: {
    label: 'Possible Match',
    color: 'from-amber-500 to-orange-500',
    icon: '⚠️',
    category: 'possible',
  },
  reach: {
    label: 'Reach',
    color: 'from-orange-500 to-red-500',
    icon: '🚀',
    category: 'reach',
  },
};

/**
 * Default academic ranges when school data is missing
 */
export const DEFAULT_RANGES: DefaultRanges = {
  gpa: { min: 3.0, max: 3.8 },
  sat: { min: 1000, max: 1300 },
};

/**
 * Default acceptance rate when missing (50%)
 */
export const DEFAULT_ACCEPTANCE_RATE = 50;

/**
 * ACT to SAT conversion formula
 * SAT = ACT × 40 + 600
 */
export const ACT_TO_SAT_MULTIPLIER = 40;
export const ACT_TO_SAT_OFFSET = 600;

/**
 * Percentile calculation band boundaries
 */
export const PERCENTILE_BANDS = {
  /** At or above 75th percentile */
  ABOVE_75TH: { min: 75, base: 90 },
  /** Between 25th and 75th percentile */
  BETWEEN_25_75: { min: 25, max: 75, base: 50 },
  /** Below 25th percentile */
  BELOW_25TH: { max: 25, base: 50 },
};
