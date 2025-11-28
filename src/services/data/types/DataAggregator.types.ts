/**
 * ============================================================================
 * Smart Data Aggregator - Type Definitions
 * ============================================================================
 *
 * Type-safe data aggregation with confidence tracking.
 *
 * @module DataAggregator.types
 */

import type { School } from '../../../components/school/types/School.types';

/**
 * Data source priority levels
 *
 * Priority order (highest to lowest):
 * 1. real - Official data from college (95% confidence)
 * 2. inferred - Algorithm-based estimation (70% confidence)
 * 3. user-reported - Crowdsourced from users (80% confidence) [FUTURE]
 * 4. benchmark - National category averages (35% confidence)
 * 5. default - Conservative fallback (20% confidence)
 */
export type DataSource =
  | 'real'
  | 'inferred'
  | 'user-reported'
  | 'benchmark'
  | 'default';

/**
 * Academic admission data with confidence tracking
 *
 * All percentile values (25th, 75th) represent the middle 50% of admitted students.
 * Confidence indicates data reliability (0-100).
 */
export interface AcademicData {
  /** 25th percentile SAT score (or null if unavailable) */
  sat25: number | null;

  /** 75th percentile SAT score (or null if unavailable) */
  sat75: number | null;

  /** 25th percentile GPA on 4.0 scale (or null if unavailable) */
  gpa25: number | null;

  /** 75th percentile GPA on 4.0 scale (or null if unavailable) */
  gpa75: number | null;

  /** Acceptance rate as decimal (0.15 = 15%) */
  acceptanceRate: number | null;

  /** Data reliability score (0-100) */
  confidence: number;

  /** Where this data came from */
  source: DataSource;

  /** Human-readable explanation of data source */
  sourceDetails: string;
}

/**
 * Program/major offering data with inference support
 *
 * Programs are normalized to standard taxonomy (e.g., "CS" → "Computer Science").
 */
export interface ProgramData {
  /** List of academic programs offered (always non-empty) */
  programs: string[];

  /** Data reliability score (0-100) */
  confidence: number;

  /** Where this data came from */
  source: DataSource;

  /** Inference method used (only present if source === 'inferred') */
  inferenceMethod?: 'name-pattern' | 'school-type' | 'location' | 'user-reported';
}

/**
 * Financial data with income-bracket and residency awareness
 *
 * Net price accounts for typical financial aid.
 * Tuition values are raw sticker prices.
 */
export interface FinancialData {
  /** Average net price after typical aid (in dollars) */
  netPrice: number;

  /** In-state tuition (or null if not applicable) */
  tuitionInState: number | null;

  /** Out-of-state tuition (or null if not applicable) */
  tuitionOutState: number | null;

  /** Data reliability score (0-100) */
  confidence: number;

  /** Where this data came from */
  source: DataSource;

  /** Whether in-state pricing was applied based on student's home state */
  isResidencyAware: boolean;
}

/**
 * Outcomes data (graduation rates, earnings, ROI)
 *
 * Rates are stored as decimals (0.75 = 75%).
 */
export interface OutcomesData {
  /** Four-year graduation rate as decimal (or null if unavailable) */
  graduationRate: number | null;

  /** Freshman retention rate as decimal (or null if unavailable) */
  retentionRate: number | null;

  /** Median earnings 6-10 years after entry (or null if unavailable) */
  medianEarnings: number | null;

  /** Data reliability score (0-100) */
  confidence: number;

  /** Where this data came from */
  source: DataSource;
}

/**
 * Confidence badge for UI display
 *
 * Provides color-coded data quality indicator for users.
 */
export interface ConfidenceBadge {
  /** Badge level based on confidence score */
  level: 'high' | 'medium' | 'low' | 'very-low';

  /** CSS color class (green/yellow/orange/red) */
  color: string;

  /** Display text shown to user */
  text: string;

  /** Tooltip explanation on hover */
  tooltip: string;
}

/**
 * Dimension weights for overall confidence calculation
 *
 * Weights should sum to 1.0 for accurate averaging.
 * Default weights: academic (0.4), program (0.3), financial (0.2), outcomes (0.1)
 */
export interface DimensionWeights {
  academic?: number;
  program?: number;
  financial?: number;
  outcomes?: number;
}

/**
 * Extended School type with confidence tracking (internal use)
 *
 * These fields are added by SmartDataAggregator and used for
 * UI rendering. Not stored in database.
 */
export interface EnrichedSchool extends School {
  /** Overall confidence score (0-100) */
  _confidence?: number;

  /** UI badge for data quality */
  _confidenceBadge?: ConfidenceBadge;

  /** Enriched program list (always populated) */
  _enrichedPrograms?: string[];

  /** Data quality breakdown by dimension */
  _dataQuality?: {
    academic: number;
    program: number;
    financial: number;
    outcomes: number;
  };

  /** Whether any data was inferred (vs real) */
  _hasInferredData?: boolean;
}

/**
 * Inference pattern for program matching
 *
 * Used by ProgramInferenceEngine to match school names to programs.
 */
export interface InferencePattern {
  /** Regular expression to match school name */
  regex: RegExp;

  /** Programs to infer if pattern matches */
  programs: string[];

  /** Confidence for this inference (0-100) */
  confidence: number;
}

/**
 * Exact school name to programs mapping
 *
 * For top schools where we have high-confidence program data.
 */
export type ExactSchoolMapping = Record<string, string[]>;

/**
 * Program normalization mapping
 *
 * Maps variations to canonical program names.
 * Example: "CS" → "Computer Science", "Bio" → "Biology"
 */
export type ProgramNormalization = Record<string, string>;
