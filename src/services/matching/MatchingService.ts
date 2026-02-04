/**
 * Matching Service - Main Orchestrator
 *
 * Coordinates all scoring functions and applies quality adjustments
 * to calculate comprehensive student-school fit scores.
 */

import type { StudentProfile, School, MatchScores } from './types';
import {
  calculateAcademicFit,
  calculateFinancialFit,
  calculateProgramFit,
  calculateCampusFit,
  calculateOutcomesFit,
  calculateActivityFit,
} from './scorers';
import { EnhancedMatchingService } from './EnhancedMatchingService';
import { logError } from '../../utils/monitoring';

/**
 * Maximum total score cap
 */
const MAX_TOTAL_SCORE = 100;

/**
 * Default data quality multiplier if not specified
 */
const DEFAULT_QUALITY_MULTIPLIER = 1.0;

/**
 * Calculates comprehensive match score across all dimensions
 *
 * This is the main orchestrator function that:
 * 1. Calls all 6 dimension scorers (Academic, Financial, Program, Campus, Outcomes, Activity)
 * 2. Sums the individual scores
 * 3. Applies data quality multiplier (if available)
 * 4. Caps total score at 100 points
 * 5. Rounds all scores to integers
 *
 * Score breakdown:
 * - Academic Fit: 0-30 points (SAT/GPA match, admission probability)
 * - Financial Fit: 0-25 points (affordability, debt ratio, in-state bonus)
 * - Program Fit: 0-20 points (major availability, salary expectations)
 * - Campus Fit: 0-15 points (size, class size, first-gen support)
 * - Outcomes Fit: 0-10 points (graduation rate, ROI)
 * - Activity Fit: 0-10 points (extracurricular impact)
 * - Total: 0-100 points (quality-adjusted and capped)
 *
 * @param student - Complete student profile with academic, financial, and preference data
 * @param school - Complete school data with admission, cost, and outcomes information
 * @returns Complete match scores across all dimensions
 *
 * @example
 * const scores = calculateEnhancedMatch(
 *   {
 *     satScore: 1300,
 *     gpa: 3.7,
 *     budget: 60000,
 *     major: ["Computer Science"],
 *     homeState: "CA",
 *     preferredSize: "medium"
 *   },
 *   {
 *     name: "UC Berkeley",
 *     sat25: 1330,
 *     sat75: 1530,
 *     gpa25: 3.9,
 *     gpa75: 4.0,
 *     // ... other school data
 *   }
 * );
 * // Returns: { totalScore: 75, academicFit: 22, financialFit: 20, activityFit: 7, ... }
 */
export function calculateEnhancedMatch(student: StudentProfile, school: School): MatchScores {
  try {
    // Input validation
    if (!student) {
      logError(new Error('Student profile is required'), {
        component: 'MatchingService',
        action: 'calculateEnhancedMatch'
      });
      return {
        totalScore: 0,
        academicFit: 0,
        financialFit: 0,
        programFit: 0,
        campusFit: 0,
        outcomesFit: 0,
        activityFit: 0,
        qualityScore: 0,
      };
    }

    if (!school) {
      logError(new Error('School data is required'), {
        component: 'MatchingService',
        action: 'calculateEnhancedMatch'
      });
      return {
        totalScore: 0,
        academicFit: 0,
        financialFit: 0,
        programFit: 0,
        campusFit: 0,
        outcomesFit: 0,
        activityFit: 0,
        qualityScore: 0,
      };
    }

    // Calculate individual dimension scores
    const academicFit = calculateAcademicFit(student, school);
    const financialFit = calculateFinancialFit(student, school);
    const programFit = calculateProgramFit(student, school);
    const campusFit = calculateCampusFit(student, school);
    const outcomesFit = calculateOutcomesFit(student, school);
    const activityFit = calculateActivityFit(student, school);

    // Calculate total score
    let totalScore = academicFit + financialFit + programFit + campusFit + outcomesFit + activityFit;

    // Apply data quality multiplier
    const qualityMultiplier = school.dataQualityScore
      ? school.dataQualityScore / 100
      : DEFAULT_QUALITY_MULTIPLIER;
    totalScore = Math.min(MAX_TOTAL_SCORE, totalScore * qualityMultiplier);

    // Return full object with all scores
    return {
      totalScore: Math.round(totalScore),
      academicFit: Math.round(academicFit),
      financialFit: Math.round(financialFit),
      programFit: Math.round(programFit),
      campusFit: Math.round(campusFit),
      outcomesFit: Math.round(outcomesFit),
      activityFit: Math.round(activityFit),
      qualityScore: Math.round((school.dataQualityScore || 100) * qualityMultiplier),
    };
  } catch (error) {
    logError(error as Error, {
      component: 'MatchingService',
      action: 'calculateEnhancedMatch',
      metadata: {
        hasStudent: !!student,
        hasSchool: !!school,
        schoolName: school?.name
      }
    });
    return {
      totalScore: 0,
      academicFit: 0,
      financialFit: 0,
      programFit: 0,
      campusFit: 0,
      outcomesFit: 0,
      activityFit: 0,
      qualityScore: 0,
    };
  }
}

/**
 * Legacy compatibility function - returns only total score
 *
 * Maintained for backwards compatibility with existing code that expects
 * a single numeric score instead of the full MatchScores object.
 *
 * @param student - Student profile
 * @param school - School data
 * @returns Total match score (0-100)
 *
 * @deprecated Use calculateEnhancedMatch() instead for full score breakdown
 */
export function calculateMatchScore(student: StudentProfile, school: School): number {
  try {
    // Use enhanced matching but return just the total score
    const enhanced = calculateEnhancedMatch(student, school);
    return enhanced.totalScore || 0;
  } catch (error) {
    logError(error as Error, {
      component: 'MatchingService',
      action: 'calculateMatchScore',
      metadata: {
        hasStudent: !!student,
        hasSchool: !!school
      }
    });
    return 0;
  }
}

/**
 * Calculate enhanced match WITH V2 enhanced scoring system
 *
 * This function combines:
 * 1. Traditional scoring (0-100 points) - existing 6 dimensions
 * 2. Enhanced V2 scoring (0-60 points) - new 4 dimensions with College Scorecard data
 *
 * Benefits of V2 scoring:
 * - Income-based net pricing (real affordability, not sticker price)
 * - Major-specific program strength from IPEDS data
 * - Career ROI calculations with median earnings
 * - Diversity fit with demographics + first-gen support
 *
 * @param student - Complete student profile
 * @param school - Complete school data with enriched fields
 * @returns Match scores with both traditional AND enhanced v2 scores
 *
 * @example
 * const scores = calculateEnhancedMatchWithV2(student, school);
 * console.log(`Traditional: ${scores.totalScore}/100`);
 * console.log(`Enhanced V2: ${scores.enhancedScores.letterGrade} (${scores.enhancedScores.percentageScore}%)`);
 */
export function calculateEnhancedMatchWithV2(
  student: StudentProfile,
  school: School
): MatchScores {
  try {
    // Input validation
    if (!student) {
      logError(new Error('Student profile is required'), {
        component: 'MatchingService',
        action: 'calculateEnhancedMatchWithV2'
      });
      return {
        totalScore: 0,
        academicFit: 0,
        financialFit: 0,
        programFit: 0,
        campusFit: 0,
        outcomesFit: 0,
        activityFit: 0,
        qualityScore: 0,
        enhancedScores: {
          programFit: 0,
          financialFit: 0,
          outcomesFit: 0,
          diversityFit: 0,
          totalScore: 0,
          percentageScore: 0,
          letterGrade: 'F',
          emoji: '🚨',
          breakdown: {
            programFit: { score: 0, maxScore: 20, percentage: 0 },
            financialFit: { score: 0, maxScore: 20, percentage: 0 },
            outcomesFit: { score: 0, maxScore: 10, percentage: 0 },
            diversityFit: { score: 0, maxScore: 10, percentage: 0 },
          },
        },
      };
    }

    if (!school) {
      logError(new Error('School data is required'), {
        component: 'MatchingService',
        action: 'calculateEnhancedMatchWithV2'
      });
      return {
        totalScore: 0,
        academicFit: 0,
        financialFit: 0,
        programFit: 0,
        campusFit: 0,
        outcomesFit: 0,
        activityFit: 0,
        qualityScore: 0,
        enhancedScores: {
          programFit: 0,
          financialFit: 0,
          outcomesFit: 0,
          diversityFit: 0,
          totalScore: 0,
          percentageScore: 0,
          letterGrade: 'F',
          emoji: '🚨',
          breakdown: {
            programFit: { score: 0, maxScore: 20, percentage: 0 },
            financialFit: { score: 0, maxScore: 20, percentage: 0 },
            outcomesFit: { score: 0, maxScore: 10, percentage: 0 },
            diversityFit: { score: 0, maxScore: 10, percentage: 0 },
          },
        },
      };
    }

    // Step 1: Calculate traditional scores (backward compatibility)
    const traditionalScores = calculateEnhancedMatch(student, school);

    // Step 2: Calculate enhanced V2 scores
    const enhancedScores = EnhancedMatchingService.calculateEnhancedScores(student, school);

    // Step 3: Combine both scoring systems
    return {
      ...traditionalScores,
      enhancedScores,
    };
  } catch (error) {
    logError(error as Error, {
      component: 'MatchingService',
      action: 'calculateEnhancedMatchWithV2',
      metadata: {
        hasStudent: !!student,
        hasSchool: !!school,
        schoolName: school?.name
      }
    });

    // Return traditional scores with empty enhanced scores on error
    try {
      const traditionalScores = calculateEnhancedMatch(student, school);
      return {
        ...traditionalScores,
        enhancedScores: {
          programFit: 0,
          financialFit: 0,
          outcomesFit: 0,
          diversityFit: 0,
          totalScore: 0,
          percentageScore: 0,
          letterGrade: 'F',
          emoji: '🚨',
          breakdown: {
            programFit: { score: 0, maxScore: 20, percentage: 0 },
            financialFit: { score: 0, maxScore: 20, percentage: 0 },
            outcomesFit: { score: 0, maxScore: 10, percentage: 0 },
            diversityFit: { score: 0, maxScore: 10, percentage: 0 },
          },
        },
      };
    } catch (fallbackError) {
      // Complete fallback if even traditional scores fail
      logError(fallbackError as Error, {
        component: 'MatchingService',
        action: 'calculateEnhancedMatchWithV2-fallback'
      });
      return {
        totalScore: 0,
        academicFit: 0,
        financialFit: 0,
        programFit: 0,
        campusFit: 0,
        outcomesFit: 0,
        activityFit: 0,
        qualityScore: 0,
        enhancedScores: {
          programFit: 0,
          financialFit: 0,
          outcomesFit: 0,
          diversityFit: 0,
          totalScore: 0,
          percentageScore: 0,
          letterGrade: 'F',
          emoji: '🚨',
          breakdown: {
            programFit: { score: 0, maxScore: 20, percentage: 0 },
            financialFit: { score: 0, maxScore: 20, percentage: 0 },
            outcomesFit: { score: 0, maxScore: 10, percentage: 0 },
            diversityFit: { score: 0, maxScore: 10, percentage: 0 },
          },
        },
      };
    }
  }
}
