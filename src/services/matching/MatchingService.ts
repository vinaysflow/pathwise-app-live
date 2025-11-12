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
    console.warn('Error in calculateEnhancedMatch:', (error as Error).message);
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
    console.warn('Error in calculateMatchScore:', (error as Error).message);
    return 0;
  }
}
