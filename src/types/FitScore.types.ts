/**
 * Multi-Dimensional Fit Score Type Definitions
 *
 * SINGLE SOURCE OF TRUTH for fit scoring types across all services.
 *
 * These types power the 5-dimension fit scoring system that evaluates how well
 * a school matches a student across Academic, Financial, Culture, Outcomes, and
 * Geographic dimensions. The fit dimensions ADD context to the existing
 * reach / match / safety classification — they do not replace it.
 *
 * Related types:
 * - StudentProfile (./StudentProfile.types.ts) — full student data; StudentFitProfile
 *   is derived from it at match time to keep scoring decoupled.
 * - School (./School.types.ts) — full school data consumed by scorers.
 * - ClassificationResult (services/classification/types/Classification.types.ts) —
 *   the reach/match/safety output that these scores enrich.
 *
 * NOTE: ThreeDimensionMatchService.ts currently defines its own ad-hoc
 * DimensionScore. This file's DimensionScore is the canonical replacement;
 * migration of that service is tracked as follow-up work.
 */

// ============================================
// Dimension Taxonomy
// ============================================

/**
 * The five dimensions used to evaluate school fit.
 *
 * - `academic`   — How well the student's stats match the school's admitted profile
 * - `financial`  — Affordability based on net price for the student's income bracket
 * - `culture`    — Campus environment fit (size, locale, diversity, student life)
 * - `outcomes`   — Graduation rates, earnings after graduation, debt levels
 * - `geographic` — Distance from home, region preference, urban/rural match
 */
export type FitDimension = 'academic' | 'financial' | 'culture' | 'outcomes' | 'geographic';

// ============================================
// Factor-Level Detail
// ============================================

/**
 * A single factor that contributes to a dimension score.
 *
 * Every explanation must be plain English a 17-year-old can understand —
 * no jargon, no acronyms without expansion, no percentile-speak.
 */
export interface FitFactor {
  /** Human-readable factor name, e.g. "GPA vs. School Average" */
  name: string;

  /** What the student has (e.g. 3.7 or "California") */
  studentValue: string | number | null;

  /** What the school expects or offers (e.g. 3.4 or "$18,200/yr") */
  schoolValue: string | number | null;

  /** How this factor affects the dimension score */
  impact: 'positive' | 'neutral' | 'negative';

  /** How much this factor matters within its dimension (0–1) */
  weight: number;

  /**
   * Plain English explanation a 17-year-old can understand.
   * Example: "Your GPA of 3.7 is above the school average of 3.4"
   */
  explanation: string;
}

// ============================================
// Dimension-Level Scores
// ============================================

/**
 * Score for a single fit dimension (0–100).
 *
 * This is the CANONICAL DimensionScore type for the project.
 * It is a superset of the ad-hoc DimensionScore in ThreeDimensionMatchService.ts;
 * `reason` and `actionable` are kept optional for backward compatibility during
 * the migration period.
 */
export interface DimensionScore {
  /** Which dimension this score represents */
  dimension: FitDimension;

  /** Normalized score (0–100) */
  score: number;

  /** Data-availability confidence — 'high' when all sub-factors have real data */
  confidence: 'high' | 'medium' | 'low';

  /** The individual factors that drove this score */
  factors: FitFactor[];

  /** Human-readable summary label, e.g. "Strong Academic Fit" */
  label: string;

  /** Short reason string (backward compat with existing DimensionScore) */
  reason?: string;

  /** Actionable improvement tip (backward compat with existing DimensionScore) */
  actionable?: string;
}

// ============================================
// School-Level Composite Score
// ============================================

/**
 * Complete fit score for one school relative to one student.
 *
 * Contains the weighted composite, the per-dimension breakdown, and
 * quick-access lists of strengths and concerns for the UI.
 */
export interface SchoolFitScore {
  /** School identifier (matches the school record's primary key) */
  schoolId: string;

  /** Weighted composite score across all dimensions (0–100) */
  overallScore: number;

  /**
   * Derived from overallScore — preserves the user-validated
   * reach / match / safety categories.
   */
  classification: 'reach' | 'match' | 'safety';

  /** Confidence in the classification based on data completeness */
  classificationConfidence: 'high' | 'medium' | 'low';

  /** All 5 dimension scores */
  dimensions: DimensionScore[];

  /** Top 3 positive factors across all dimensions (for quick display) */
  topStrengths: FitFactor[];

  /** Top 3 negative factors across all dimensions (for honest feedback) */
  topConcerns: FitFactor[];

  /** One-sentence plain English summary for the student */
  summary: string;
}

// ============================================
// Classification Explainability
// ============================================

/**
 * Human-readable explanation of why a school is classified as reach/match/safety.
 * Generated by ExplainabilityService from a pre-computed SchoolFitScore.
 */
export interface ClassificationExplanation {
  /** e.g. "This is a REACH because your GPA is below the school average" */
  headline: string;

  /** The single most important factor driving the classification */
  primaryReason: string;

  /** 2-3 additional relevant factors from non-academic dimensions */
  supportingFactors: string[];

  /** 0-2 actionable tips (only populated for reach schools) */
  improvementTips: string[];

  /** 1-2 positive aspects of this school regardless of classification */
  fitHighlights: string[];

  /** Confidence caveat based on data availability */
  dataDisclaimer: string;
}

// ============================================
// Weight Configuration
// ============================================

/**
 * Configurable weights for each fit dimension.
 *
 * Weights sum to 1.0. Academic is highest because 79.2% of schools
 * rate GPA as "considerably important" (NACAC). Financial is second
 * because students waste $600+ on schools they can't afford.
 */
export interface FitWeights {
  /** Weight for the academic dimension */
  academic: number;

  /** Weight for the financial dimension */
  financial: number;

  /** Weight for the outcomes dimension */
  outcomes: number;

  /** Weight for the culture dimension */
  culture: number;

  /** Weight for the geographic dimension */
  geographic: number;
}

/**
 * Default dimension weights grounded in admissions research.
 *
 * - academic  0.40 — NACAC: 79.2% of schools rate GPA "considerably important"
 * - financial 0.25 — Prevents wasted applications to unaffordable schools
 * - outcomes  0.15 — Graduation rate + earnings matter for ROI
 * - culture   0.10 — Campus environment preferences
 * - geographic 0.10 — Location / distance preferences
 */
export const DEFAULT_FIT_WEIGHTS: FitWeights = {
  academic: 0.40,
  financial: 0.25,
  outcomes: 0.15,
  culture: 0.10,
  geographic: 0.10,
};

// ============================================
// Student Fit Profile (scoring input)
// ============================================

/**
 * Fit-relevant subset of student data used as input to dimension scorers.
 *
 * This is NOT a replacement for StudentProfile — it is derived from it at
 * match time so the scoring layer stays decoupled from the full profile shape.
 */
export interface StudentFitProfile {
  /** GPA on a 4.0 scale */
  gpa: number | null;

  /** SAT score (400–1600) */
  satScore: number | null;

  /** ACT score (1–36) */
  actScore: number | null;

  /** Number of AP courses taken (default 0) */
  apCourseCount: number;

  /**
   * Composite extracurricular strength score (0–100).
   * Computed from EC categories + achievement levels.
   */
  extracurricularScore: number;

  /** Family income bracket — maps to College Scorecard net-price tiers */
  familyIncome: 'low' | 'middle' | 'high' | null;

  /** Budget preference from the student's profile */
  budgetPreference: string | null;

  /** Preferred campus size */
  preferredSize: 'small' | 'medium' | 'large' | null;

  /** Preferred campus locale */
  preferredLocale: 'city' | 'suburb' | 'town' | 'rural' | null;

  /** Student's home state (two-letter code) */
  homeState: string | null;

  /** Maximum acceptable distance from home in miles */
  maxDistanceMiles: number | null;
}
