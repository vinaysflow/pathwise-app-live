/**
 * ============================================================================
 * MyPathWiz Proprietary Matching Algorithm V2
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * PROPRIETARY AND CONFIDENTIAL
 *
 * This code contains proprietary algorithms and intellectual property of
 * MyPathWiz. Unauthorized copying, distribution, modification, or use of
 * this code, via any medium, is strictly prohibited without explicit written
 * permission from MyPathWiz.
 */

/**
 * Program Fit Scorer V2
 *
 * FIXED VERSION - Resolves critical bugs in V1:
 * 1. ✅ Fashion Institute bug (Computer Science matching Fashion Technology)
 * 2. ✅ Missing data filtering (83% of schools incorrectly filtered)
 * 3. ✅ Word boundary matching (precise keyword matching)
 * 4. ✅ Data quality awareness (confidence scoring)
 *
 * Architecture:
 * - Integrates dataQuality module
 * - Integrates keywordMatcher module
 * - Integrates relevanceFilter module
 * - Returns comprehensive result with confidence scores
 *
 * Maximum score: 20 points (same as V1)
 * - Major match: 10 points max
 * - Salary fit: 10 points max
 */

import type { StudentProfile, School } from '../types';
import { FIELD_RELATIONSHIPS } from '../constants';
import { assessDataQuality, type DataQuality } from '../filters/dataQuality';
import { matchMajorToStrength, type MatchType } from '../filters/keywordMatcher';
import {
  isSchoolRelevant,
  type RelevanceResult,
  type ProgramFitResult,
} from '../filters/relevanceFilter';

/**
 * Comprehensive program fit result with confidence and relevance
 */
export interface ProgramFitV2Result {
  /** Program fit score (0-20 points) */
  score: number;

  /** Confidence in this score based on data quality */
  confidence: 'high' | 'medium' | 'low';

  /** Data quality assessment */
  dataQuality: DataQuality;

  /** Detailed breakdown of scoring */
  breakdown: {
    majorMatchPoints: number;
    majorMatchType: MatchType;
    majorMatchConfidence: number;
    salaryPoints: number;
    salaryTier: 'excellent' | 'good' | 'fair' | 'poor' | 'none';
  };

  /** Is this school relevant to student? */
  isRelevant: boolean;

  /** Should this school be shown to user? */
  shouldShow: boolean;

  /** Reason for relevance decision */
  reason: string;
}

/**
 * Scoring configuration (same as V1 for compatibility)
 */
const PROGRAM_FIT_CONFIG = {
  // Maximum points per category
  MAJOR_MATCH_MAX_POINTS: 10,
  SALARY_MAX_POINTS: 10,

  // Points per match type (from keywordMatcher)
  EXACT_MATCH_POINTS: 10,
  RELATED_MATCH_POINTS: 6,
  PARTIAL_MATCH_POINTS: 4,

  // Default career earnings goal if not specified
  DEFAULT_CAREER_GOAL: 60000,

  // Salary ratio thresholds (actual/target)
  SALARY_EXCELLENT_THRESHOLD: 1.2, // 120%+
  SALARY_GOOD_THRESHOLD: 1.0, // 100%+
  SALARY_FAIR_THRESHOLD: 0.8, // 80%+

  // Salary scoring tiers
  SALARY_EXCELLENT_POINTS: 10,
  SALARY_GOOD_POINTS: 7,
  SALARY_FAIR_POINTS: 4,
} as const;

/**
 * Calculate major match score using fixed keyword matching
 *
 * @param studentMajors - Student's intended major(s)
 * @param schoolStrengths - School's program strengths
 * @returns Points, match type, and confidence
 */
function calculateMajorMatchV2(
  studentMajors: string | string[] | undefined,
  schoolStrengths: string[] | null | undefined
): {
  points: number;
  matchType: MatchType;
  confidence: number;
} {
  // Handle missing student major
  if (!studentMajors) {
    return {
      points: 0,
      matchType: 'none',
      confidence: 0,
    };
  }

  // Handle missing school strengths data
  // CRITICAL FIX: Give benefit of doubt instead of filtering out
  // Schools without strengths data get neutral score (5 points)
  // This prevents excluding good schools just because data is missing
  if (!schoolStrengths || schoolStrengths.length === 0) {
    return {
      points: 5, // Neutral score - not great, not terrible
      matchType: 'none',
      confidence: 0.3, // Low confidence since we're guessing
    };
  }

  // Normalize to array
  const majors = Array.isArray(studentMajors) ? studentMajors : [studentMajors];

  // Find best match across all major × strength combinations
  let bestPoints = 0;
  let bestMatchType: MatchType = 'none';
  let bestConfidence = 0;

  for (const major of majors) {
    // Get related fields for this major
    const relatedFields = FIELD_RELATIONSHIPS[major] || [];

    for (const strength of schoolStrengths) {
      // Use keywordMatcher for precise matching
      const match = matchMajorToStrength(major, strength, relatedFields);

      // Update best match
      if (match.points > bestPoints) {
        bestPoints = match.points;
        bestMatchType = match.type;
        bestConfidence = match.confidence;
      }

      // Early exit if exact match found
      if (match.type === 'exact') {
        return {
          points: bestPoints,
          matchType: bestMatchType,
          confidence: bestConfidence,
        };
      }
    }
  }

  return {
    points: Math.min(PROGRAM_FIT_CONFIG.MAJOR_MATCH_MAX_POINTS, bestPoints),
    matchType: bestMatchType,
    confidence: bestConfidence,
  };
}

/**
 * Calculate salary fit score
 *
 * @param careerGoal - Student's career earnings goal
 * @param medianSalary - School's median starting salary
 * @returns Points and tier
 */
function calculateSalaryFitV2(
  careerGoal: number | undefined,
  medianSalary: number | null | undefined
): {
  points: number;
  tier: 'excellent' | 'good' | 'fair' | 'poor' | 'none';
} {
  // Handle missing data
  if (!medianSalary) {
    return {
      points: 0,
      tier: 'none',
    };
  }

  const goal = careerGoal || PROGRAM_FIT_CONFIG.DEFAULT_CAREER_GOAL;
  const ratio = medianSalary / goal;

  if (ratio >= PROGRAM_FIT_CONFIG.SALARY_EXCELLENT_THRESHOLD) {
    return {
      points: PROGRAM_FIT_CONFIG.SALARY_EXCELLENT_POINTS,
      tier: 'excellent',
    };
  } else if (ratio >= PROGRAM_FIT_CONFIG.SALARY_GOOD_THRESHOLD) {
    return {
      points: PROGRAM_FIT_CONFIG.SALARY_GOOD_POINTS,
      tier: 'good',
    };
  } else if (ratio >= PROGRAM_FIT_CONFIG.SALARY_FAIR_THRESHOLD) {
    return {
      points: PROGRAM_FIT_CONFIG.SALARY_FAIR_POINTS,
      tier: 'fair',
    };
  } else {
    return {
      points: 0,
      tier: 'poor',
    };
  }
}

/**
 * Calculate program fit V2 with fixed logic
 *
 * CRITICAL FIXES:
 * 1. Uses precise keyword matching (fixes Fashion Institute bug)
 * 2. Includes schools with missing data (fixes 83% filtering bug)
 * 3. Returns confidence scores based on data quality
 * 4. Returns relevance information for filtering
 *
 * @param student - Student profile
 * @param school - School to evaluate
 * @returns Comprehensive program fit result
 */
export function calculateProgramFitV2(
  student: StudentProfile,
  school: School
): ProgramFitV2Result {
  try {
    // Step 1: Assess data quality
    const dataQuality = assessDataQuality(school);

    // Step 2: Calculate major match (fixed keyword matching)
    const majorMatch = calculateMajorMatchV2(student.major, school.strengths);

    // Step 3: Calculate salary fit
    const salaryFit = calculateSalaryFitV2(
      student.careerEarningsGoal,
      school.careerOutcomes?.medianStartingSalary
    );

    // Step 4: Total score
    const totalScore = majorMatch.points + salaryFit.points;

    // Step 5: Determine overall confidence
    // Confidence is primarily based on data quality
    // Match quality can lower it, but good data quality should result in at least medium
    let overallConfidence: 'high' | 'medium' | 'low';

    if (dataQuality.confidence === 'high') {
      // High data quality: high or medium confidence depending on match
      if (majorMatch.confidence >= 0.8) {
        // Strong match + high data = high confidence
        overallConfidence = 'high';
      } else {
        // Weak/no match + high data = medium confidence
        overallConfidence = 'medium';
      }
    } else if (dataQuality.confidence === 'medium') {
      // Medium data quality: medium or low confidence
      if (majorMatch.confidence >= 0.5) {
        overallConfidence = 'medium';
      } else {
        overallConfidence = 'low';
      }
    } else {
      // Low data quality = low confidence
      overallConfidence = 'low';
    }

    // Step 6: Create ProgramFitResult for relevance filter
    const programFitForFilter: ProgramFitResult = {
      score: totalScore,
      confidence: overallConfidence,
      hasData: majorMatch.matchType !== 'none' || salaryFit.tier !== 'none',
    };

    // Step 7: Determine relevance (INCLUDE by default logic)
    const relevance = isSchoolRelevant(student, school, programFitForFilter, dataQuality);

    // Step 8: Return comprehensive result
    return {
      score: totalScore,
      confidence: overallConfidence,
      dataQuality,
      breakdown: {
        majorMatchPoints: majorMatch.points,
        majorMatchType: majorMatch.matchType,
        majorMatchConfidence: majorMatch.confidence,
        salaryPoints: salaryFit.points,
        salaryTier: salaryFit.tier,
      },
      isRelevant: relevance.isRelevant,
      shouldShow: relevance.shouldShow,
      reason: relevance.reason,
    };
  } catch (error) {
    console.warn('Error in calculateProgramFitV2:', (error as Error).message);

    // Return safe default: INCLUDE with low confidence
    return {
      score: 0,
      confidence: 'low',
      dataQuality: {
        hasStrengths: false,
        hasCareerData: false,
        hasAdmissionData: false,
        hasSATData: false,
        hasGPAData: false,
        confidence: 'low',
        missingFields: ['all'],
      },
      breakdown: {
        majorMatchPoints: 0,
        majorMatchType: 'none',
        majorMatchConfidence: 0,
        salaryPoints: 0,
        salaryTier: 'none',
      },
      isRelevant: true, // INCLUDE by default
      shouldShow: true,
      reason: 'Error calculating program fit - including by default',
    };
  }
}

/**
 * Calculate program fit for multiple schools (batch processing)
 *
 * @param student - Student profile
 * @param schools - Array of schools to evaluate
 * @returns Map of school ID to program fit result
 */
export function calculateProgramFitBatchV2(
  student: StudentProfile,
  schools: School[]
): Map<string, ProgramFitV2Result> {
  const results = new Map<string, ProgramFitV2Result>();

  for (const school of schools) {
    const result = calculateProgramFitV2(student, school);
    results.set(school.id, result);
  }

  return results;
}

/**
 * Filter schools by relevance (using V2 logic)
 *
 * Returns only schools that should be shown to user
 *
 * @param student - Student profile
 * @param schools - Array of schools to filter
 * @returns Filtered array of schools
 */
export function filterRelevantSchoolsV2(
  student: StudentProfile,
  schools: School[]
): School[] {
  return schools.filter((school) => {
    const result = calculateProgramFitV2(student, school);
    return result.shouldShow;
  });
}

/**
 * Get program fit statistics for a set of schools
 *
 * Useful for debugging and validation
 *
 * @param results - Array of program fit results
 * @returns Statistics summary
 */
export function getProgramFitStatsV2(results: ProgramFitV2Result[]): {
  total: number;
  shown: number;
  filtered: number;
  coveragePercent: number;
  avgScore: number;
  highConfidence: number;
  mediumConfidence: number;
  lowConfidence: number;
  exactMatches: number;
  relatedMatches: number;
  partialMatches: number;
  noMatches: number;
} {
  const total = results.length;
  const shown = results.filter((r) => r.shouldShow).length;
  const filtered = total - shown;
  const coveragePercent = total > 0 ? (shown / total) * 100 : 0;

  const avgScore = total > 0 ? results.reduce((sum, r) => sum + r.score, 0) / total : 0;

  const highConfidence = results.filter((r) => r.confidence === 'high').length;
  const mediumConfidence = results.filter((r) => r.confidence === 'medium').length;
  const lowConfidence = results.filter((r) => r.confidence === 'low').length;

  const exactMatches = results.filter((r) => r.breakdown.majorMatchType === 'exact').length;
  const relatedMatches = results.filter((r) => r.breakdown.majorMatchType === 'related').length;
  const partialMatches = results.filter((r) => r.breakdown.majorMatchType === 'partial').length;
  const noMatches = results.filter((r) => r.breakdown.majorMatchType === 'none').length;

  return {
    total,
    shown,
    filtered,
    coveragePercent,
    avgScore,
    highConfidence,
    mediumConfidence,
    lowConfidence,
    exactMatches,
    relatedMatches,
    partialMatches,
    noMatches,
  };
}
