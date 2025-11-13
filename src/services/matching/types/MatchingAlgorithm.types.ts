/**
 * Matching Algorithm Type Definitions
 *
 * Core types for the PathWise matching algorithm suite.
 * These types define the inputs, outputs, and internal structures
 * for calculating student-school fit scores.
 */

import type { School } from '../../../components/school/types/School.types';

/**
 * Income bracket ranges used for financial aid calculations
 */
export type IncomeBracket = '0-30k' | '30k-48k' | '48k-75k' | '75k-110k' | '110k+';

/**
 * Campus size categories
 */
export type CampusSize = 'small' | 'medium' | 'large';

/**
 * Class size preferences
 */
export type ClassSize = 'small' | 'medium' | 'large';

/**
 * Student profile for matching algorithm
 *
 * Contains all student data needed to calculate fit scores
 * across all five dimensions (academic, financial, program, campus, outcomes)
 */
export interface StudentProfile {
  // Academic Information
  /** SAT score (400-1600) */
  satScore?: number;

  /** ACT score (1-36) */
  actScore?: number;

  /** GPA on 4.0 scale */
  gpa?: number;

  // Financial Information
  /** Annual budget for college (can be string like "75k-110k" or number) */
  budget?: string | number;

  /** Family income (can be string like "75k-110k" or number) */
  familyIncome?: string | number;

  /** Home state for in-state tuition calculations */
  homeState?: string;

  // Program/Major Information
  /** Intended major(s) - can be array or single string */
  major?: string | string[];

  /** Career earnings goal (annual salary target after graduation) */
  careerEarningsGoal?: number;

  // Campus Preferences
  /** Preferred campus size */
  preferredSize?: CampusSize;

  /** Preferred class size */
  preferredClassSize?: ClassSize;

  /** First generation college student */
  firstGeneration?: boolean;

  // Demographics
  /** Demographic information */
  demographics?: string;

  /** Extracurricular activities with depth */
  ecDepth?: Array<{ name: string; [key: string]: any }>;

  /** Extracurricular activities for holistic matching */
  extracurriculars?: Array<{
    name: string;
    category?: string;
    hasLeadershipRole?: boolean;
    leadershipTitle?: string;
    yearsOfParticipation?: number;
    hoursPerWeek?: number;
    weeksPerYear?: number;
    awardsReceived?: string[];
    description?: string;
  }>;

  // Application Status (NEW - for scholarship cross-referencing)
  /** Schools the student is applying to or has applied to */
  selectedSchools?: Array<{
    id: string;
    name: string;
    state?: string;
  }>;

  /** Applications in progress */
  applications?: Array<{
    school_id: string;
    school_name: string;
    status: string;
  }>;
}

/**
 * Individual dimension scores from matching algorithm
 *
 * Each dimension contributes to the total match score (max 100 points)
 */
export interface MatchScores {
  /** Total match score (0-100) */
  totalScore: number;

  /** Academic fit score (0-30) - SAT/GPA match, admission probability */
  academicFit: number;

  /** Financial fit score (0-25) - Affordability, debt-to-earnings ratio */
  financialFit: number;

  /** Program fit score (0-20) - Major availability, career outcomes */
  programFit: number;

  /** Campus fit score (0-15) - Size, class size, support services */
  campusFit: number;

  /** Outcomes fit score (0-10) - Graduation rate, ROI */
  outcomesFit: number;

  /** Activity fit score (0-10) - Extracurricular impact */
  activityFit: number;

  /** Quality-adjusted score (total × quality multiplier) */
  qualityScore: number;

  /**
   * Enhanced scores (V2) - Optional new scoring system
   *
   * Uses College Scorecard data for deeper insights:
   * - Income-based net pricing (real affordability)
   * - Major-specific program strength
   * - Career ROI calculations
   * - Diversity and first-gen support
   *
   * Total: 0-60 points (separate from traditional 0-100 scoring)
   */
  enhancedScores?: {
    /** Enhanced program fit (0-20) - Major strength + quality */
    programFit: number;
    /** Enhanced financial fit (0-20) - Income-based net price + debt */
    financialFit: number;
    /** Enhanced outcomes fit (0-10) - ROI + graduation rate */
    outcomesFit: number;
    /** Diversity fit (0-10) - Demographics + first-gen support */
    diversityFit: number;
    /** Total enhanced score (0-60) */
    totalScore: number;
    /** Percentage score (0-100%) */
    percentageScore: number;
    /** Letter grade (A+ to F) */
    letterGrade: 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' | 'F';
    /** Emoji representation */
    emoji: string;
    /** Detailed breakdown for UI */
    breakdown: {
      programFit: { score: number; maxScore: number; percentage: number };
      financialFit: { score: number; maxScore: number; percentage: number };
      outcomesFit: { score: number; maxScore: number; percentage: number };
      diversityFit: { score: number; maxScore: number; percentage: number };
    };
  };
}

/**
 * Program field relationships for partial major matching
 *
 * Maps each major to an array of related fields that should
 * receive partial credit in program fit calculations
 */
export type ProgramFieldRelationships = Record<string, string[]>;

/**
 * Scoring weights for academic fit calculation
 */
export interface AcademicFitWeights {
  /** Maximum points for SAT score match */
  satMaxPoints: number;

  /** Maximum points for GPA match */
  gpaMaxPoints: number;

  /** Maximum points for admission probability */
  admissionProbabilityMaxPoints: number;

  /** SAT difference thresholds (in points) */
  satThresholds: {
    excellent: number; // Within this many points
    good: number;
    fair: number;
  };

  /** GPA difference thresholds */
  gpaThresholds: {
    excellent: number; // Within this many points
    good: number;
    fair: number;
  };
}

/**
 * Scoring weights for financial fit calculation
 */
export interface FinancialFitWeights {
  /** Maximum points for affordability match */
  affordabilityMaxPoints: number;

  /** Maximum points for debt-to-earnings ratio */
  debtRatioMaxPoints: number;

  /** Maximum points for in-state bonus */
  inStateBonusPoints: number;

  /** Affordability ratio thresholds */
  affordabilityThresholds: {
    excellent: number; // Budget/cost ratio
    good: number;
    fair: number;
  };

  /** Debt-to-earnings ratio thresholds */
  debtRatioThresholds: {
    excellent: number; // 4-year cost / starting salary
    good: number;
  };
}

/**
 * Scoring weights for program fit calculation
 */
export interface ProgramFitWeights {
  /** Maximum points for major match */
  majorMatchMaxPoints: number;

  /** Maximum points for salary expectations */
  salaryMaxPoints: number;

  /** Points per exact major match */
  pointsPerMajorMatch: number;

  /** Multiplier for related field matches (0.5 = half credit) */
  relatedFieldMultiplier: number;

  /** Salary ratio thresholds */
  salaryThresholds: {
    excellent: number; // Actual salary / target salary
    good: number;
    fair: number;
  };
}

/**
 * Scoring weights for campus fit calculation
 */
export interface CampusFitWeights {
  /** Maximum points for campus size match */
  sizeMaxPoints: number;

  /** Maximum points for student-faculty ratio match */
  facultyRatioMaxPoints: number;

  /** Maximum points for first-generation support */
  firstGenMaxPoints: number;

  /** Student-faculty ratio thresholds */
  facultyRatioThresholds: {
    small: number; // Less than this ratio
    large: number; // Greater than or equal to this ratio
  };

  /** First-generation support threshold (percentage) */
  firstGenThreshold: number;
}

/**
 * Scoring weights for outcomes fit calculation
 */
export interface OutcomesFitWeights {
  /** Maximum points for graduation rate */
  graduationRateMaxPoints: number;

  /** Maximum points for ROI */
  roiMaxPoints: number;

  /** Graduation rate thresholds (as decimal) */
  graduationRateThresholds: {
    excellent: number;
    good: number;
  };

  /** ROI thresholds */
  roiThresholds: {
    excellent: number; // (Salary - 4×Cost) / (4×Cost)
    good: number;
  };
}

/**
 * Complete scoring configuration
 */
export interface ScoringConfig {
  academic: AcademicFitWeights;
  financial: FinancialFitWeights;
  program: ProgramFitWeights;
  campus: CampusFitWeights;
  outcomes: OutcomesFitWeights;
}

/**
 * Re-export School type for convenience
 */
export type { School };
