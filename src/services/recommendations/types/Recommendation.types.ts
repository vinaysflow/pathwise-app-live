/**
 * Recommendation Types
 *
 * Type definitions for the smart recommendation system that provides
 * actionable advice on which schools to add, remove, or replace.
 */

import type {
  School,
  ClassificationResult,
  StudentProfile,
  PortfolioBalance,
} from '../../classification/types/Classification.types';

/**
 * School enriched with actionable metadata for recommendations
 */
export interface EnrichedSchool extends School {
  /** Classification result for this student */
  classification: ClassificationResult;
  /** Whether student has already applied to this school */
  alreadyApplied: boolean;
  /** Estimated time to complete application (minutes) */
  timeToAdd: number;
  /** Impact on portfolio balance score if added */
  balanceImpact: number;
  /** Reasons why this school is a good fit */
  fitReasons: string[];
  /** Whether school uses Common Application */
  hasCommonApp: boolean;
  /** Number of supplemental essays required */
  supplementCount: number;
  /** Total word count of supplemental essays */
  supplementWordCount: number;
}

/**
 * Application that exists in student's portfolio
 */
export interface Application {
  /** Unique application ID */
  id: string;
  /** School ID */
  schoolId: string;
  /** School data */
  schoolData?: School;
  /** Classification result */
  classification?: ClassificationResult;
}

/**
 * Suggestion to replace one school with a better option
 */
export interface ReplacementSuggestion {
  /** Current school in portfolio (low probability reach) */
  current: Application;
  /** Better alternative with higher probability */
  betterOption: EnrichedSchool;
  /** How much better the odds are (e.g., 4 for "4x better") */
  oddsImprovement: number;
  /** Program similarity score (0-1) */
  similarityScore: number;
  /** Reasons why replacement is suggested */
  reasons: string[];
}

/**
 * Complete set of smart recommendations
 */
export interface SmartRecommendations {
  /** Safety schools to add */
  safetyToAdd: EnrichedSchool[];
  /** Match schools to add */
  matchToAdd: EnrichedSchool[];
  /** Reach schools to replace with better options */
  reachToReplace: ReplacementSuggestion[];
  /** Quick win schools (low effort, high impact) */
  quickWins: EnrichedSchool[];
  /** Whether recommendations are empty (portfolio is well-balanced) */
  isEmpty: boolean;
}

/**
 * Portfolio gaps that need to be filled
 */
export interface PortfolioGaps {
  /** Number of safety schools needed (positive = need more, negative = have extra) */
  safety: number;
  /** Number of match schools needed */
  match: number;
  /** Number of reach schools to remove (positive = too many) */
  reach: number;
}

/**
 * Input data required for generating recommendations
 */
export interface RecommendationInput {
  /** Current portfolio balance */
  portfolioBalance: PortfolioBalance;
  /** Student profile */
  student: StudentProfile;
  /** Current applications in portfolio */
  applications: Application[];
  /** All available schools from database */
  allSchools: School[];
}

/**
 * Configuration for recommendation algorithm
 *
 * ENHANCED based on College Confidential Research
 */
export interface RecommendationConfig {
  /** Maximum number of safety schools to recommend */
  maxSafetyRecommendations: number;
  /** Maximum number of match schools to recommend */
  maxMatchRecommendations: number;
  /** Maximum number of reach replacements to suggest */
  maxReachReplacements: number;
  /** Maximum number of quick wins to show */
  maxQuickWins: number;
  /** Minimum chance for safety school recommendation (%) */
  minSafetyChance: number;
  /** Minimum chance for match school recommendation (%) */
  minMatchChance: number;
  /** Maximum time for quick win (minutes) */
  maxQuickWinTime: number;
  /** Minimum program similarity for replacements (0-1) */
  minSimilarityForReplacement: number;
  /** Minimum odds improvement for replacement suggestions (e.g., 2 for "2x better") */
  minOddsImprovement: number;
  /** Maximum reach probability to consider for replacement (%) */
  maxReachProbabilityForReplacement: number;

  // NEW: Financial prioritization (CC Insight #3)
  /** Weight for financial fit in ranking recommendations (0-1) */
  financialFitWeight?: number;
  /** Minimum financial fit score to recommend (out of 35) */
  minFinancialFitScore?: number;

  // NEW: Stress-reduction messaging (CC Insight #10)
  /** Use positive, anti-anxiety language in recommendations */
  useAntiAnxietyMessaging?: boolean;
  /** Emphasize quick wins to reduce execution overwhelm */
  emphasizeQuickWins?: boolean;
}

/**
 * Time estimate components for application
 */
export interface TimeEstimate {
  /** Base time for Common App (minutes) */
  baseTime: number;
  /** Additional time per supplemental essay (minutes) */
  supplementTime: number;
  /** Total estimated time (minutes) */
  totalTime: number;
}

/**
 * Fit analysis between student and school
 */
export interface FitAnalysis {
  /** GPA fit level */
  gpaFit: 'excellent' | 'good' | 'average' | 'below';
  /** Test score fit level */
  testScoreFit: 'excellent' | 'good' | 'average' | 'below';
  /** Program strength match */
  programMatch: boolean;
  /** In-state advantage */
  inStateAdvantage: boolean;
  /** Generated fit reasons */
  reasons: string[];
}
