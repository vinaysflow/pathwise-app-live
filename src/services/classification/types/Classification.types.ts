/**
 * Classification Types
 *
 * Type definitions for the school classification system that determines
 * whether schools are Safety, Match, Reach, or Possible Match for students.
 */

/**
 * School classification categories
 */
export type ClassificationCategory = 'safety' | 'match' | 'possible' | 'reach';

/**
 * Result of classifying a school for a student
 */
export interface ClassificationResult {
  /** Human-readable label (e.g., "Safety", "Match") */
  label: string;
  /** Machine-readable category */
  category: ClassificationCategory;
  /** Tailwind CSS gradient color string */
  color?: string;
  /** Emoji icon for display */
  icon?: string;
  /** Admission probability percentage (0-100) */
  chance?: number;
}

/**
 * Student's academic percentiles relative to a school
 */
export interface Percentiles {
  /** GPA percentile (0-100) */
  gpaPercentile: number;
  /** SAT/ACT percentile (0-100) */
  satPercentile: number;
  /** Overall percentile - average of GPA and SAT (0-100) */
  overallPercentile: number;
}

/**
 * Scoring penalty detail for a specific category
 */
export interface ScoringPenalty {
  /** Category affected */
  category: 'safety' | 'match' | 'reach';
  /** Human-readable reason for penalty */
  reason: string;
  /** Points lost (negative number) */
  pointsLost: number;
}

/**
 * Detailed breakdown of how portfolio balance score was calculated
 */
export interface ScoringBreakdown {
  /** Points earned from safety schools (0-35) */
  safetyPoints: number;
  /** Maximum possible safety points */
  safetyMaxPoints: number;
  /** Points earned from match schools (0-45) */
  matchPoints: number;
  /** Maximum possible match points */
  matchMaxPoints: number;
  /** Points earned from reach schools (0-20) */
  reachPoints: number;
  /** Maximum possible reach points */
  reachMaxPoints: number;
  /** List of penalties (why points were lost) */
  penalties: ScoringPenalty[];
}

/**
 * Analysis of a student's application portfolio balance
 */
export interface PortfolioBalance {
  /** Number of safety schools */
  safety: number;
  /** Number of match schools */
  match: number;
  /** Number of reach schools */
  reach: number;
  /** Number of possible match schools */
  possible: number;
  /** Total number of schools */
  total: number;
  /** Portfolio balance score (0-100) */
  score: number;
  /** Risk level assessment */
  riskLevel: 'LOW RISK' | 'MODERATE RISK' | 'HIGH RISK';
  /** Color for risk level display */
  riskColor: 'green' | 'yellow' | 'red';
  /** Actionable recommendations to improve balance */
  recommendations: string[];
  /** Detailed scoring breakdown (optional for backward compatibility) */
  scoringBreakdown?: ScoringBreakdown;
}

/**
 * Student profile for classification (minimal subset)
 */
export interface StudentProfile {
  /** GPA on 4.0 scale */
  gpa?: number;
  /** SAT score (400-1600) */
  satScore?: number;
  /** ACT score (1-36) - will be converted to SAT equivalent */
  actScore?: number;
}

/**
 * School data for classification
 */
export interface School {
  /** School name */
  name: string;
  /** Acceptance rate as percentage (0-100) */
  acceptanceRate?: number;
  /** 25th percentile GPA */
  gpa25?: number;
  /** 75th percentile GPA */
  gpa75?: number;
  /** 25th percentile SAT */
  sat25?: number;
  /** 75th percentile SAT */
  sat75?: number;

  // Shorthand versions (legacy support)
  /** Shorthand for acceptanceRate */
  ar?: number;
  /** Shorthand for gpa25 */
  g25?: number;
  /** Shorthand for gpa75 */
  g75?: number;
}

/**
 * Thresholds for classification decisions
 */
export interface ClassificationThresholds {
  /** Schools below this acceptance rate are always Reach */
  eliteGuardRate: number;
  /** Maximum chance for Reach category */
  reachMax: number;
  /** Minimum chance for Possible Match category */
  possibleMin: number;
  /** Minimum chance for Match category */
  matchMin: number;
  /** Minimum chance for Safety category */
  safetyMin: number;
}

/**
 * Percentile band with admission probability multiplier
 */
export interface PercentileMultiplier {
  /** Minimum percentile for this band */
  min: number;
  /** Multiplier applied to base acceptance rate */
  multiplier: number;
  /** Maximum probability cap for this band */
  cap: number;
}

/**
 * Configuration for percentile-based probability adjustments
 */
export interface PercentileMultipliers {
  /** 90th+ percentile (excellent) */
  excellent: PercentileMultiplier;
  /** 75-90th percentile (very good) */
  veryGood: PercentileMultiplier;
  /** 60-75th percentile (good) */
  good: PercentileMultiplier;
  /** 40-60th percentile (average) */
  average: PercentileMultiplier;
  /** 25-40th percentile (below average) */
  belowAvg: PercentileMultiplier;
  /** 0-25th percentile (low) */
  low: PercentileMultiplier;
}

/**
 * Ideal ranges for portfolio categories
 */
export interface PortfolioIdeal {
  /** Ideal number of safety schools */
  safety: { min: number; max: number };
  /** Ideal number of match schools */
  match: { min: number; max: number };
  /** Ideal number of reach schools */
  reach: { min: number; max: number };
  /** Ideal total number of schools */
  total: { min: number; max: number };
}

/**
 * Point values for portfolio balance scoring
 */
export interface PortfolioScoring {
  safety: {
    /** Points for 2-3 schools (ideal) */
    ideal: number;
    /** Points for 1 school */
    single: number;
    /** Points for 4 schools */
    four: number;
    /** Points for 0 schools */
    none: number;
  };
  match: {
    /** Points for 4-6 schools (ideal) */
    ideal: number;
    /** Points for 2-3 schools */
    few: number;
    /** Points for 1 school */
    single: number;
    /** Points for 7+ schools */
    many: number;
    /** Points for 0 schools */
    none: number;
  };
  reach: {
    /** Points for 2-3 schools (ideal) */
    ideal: number;
    /** Points for 1 or 4 schools */
    moderate: number;
    /** Points for 5+ schools (too many) */
    tooMany: number;
    /** Points for 0 schools */
    none: number;
  };
}

/**
 * Risk level configuration
 */
export interface RiskLevelConfig {
  /** Minimum score for this risk level */
  threshold: number;
  /** Display label */
  label: 'LOW RISK' | 'MODERATE RISK' | 'HIGH RISK';
  /** Display color */
  color: 'green' | 'yellow' | 'red';
}

/**
 * Display configuration for a classification category
 */
export interface DisplayConfig {
  /** Human-readable label */
  label: string;
  /** Tailwind CSS gradient color */
  color: string;
  /** Emoji icon */
  icon: string;
  /** Machine-readable category */
  category: ClassificationCategory;
}

/**
 * Default academic ranges when school data is missing
 */
export interface DefaultRanges {
  gpa: { min: number; max: number };
  sat: { min: number; max: number };
}

/**
 * Application with classification
 */
export interface ClassifiedApplication {
  /** School name */
  name: string;
  /** Classification result */
  classification: ClassificationResult;
  /** Admission probability */
  chance?: number;
  /** Original school data */
  schoolData?: School;
}
