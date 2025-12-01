/**
 * Matching Service - Main Orchestrator
 *
 * Coordinates all scoring functions and applies quality adjustments
 * to calculate comprehensive student-school fit scores.
 *
 * BACKEND MIGRATION: This file now supports three modes via feature flags:
 * - 'frontend': Use frontend algorithms (default)
 * - 'backend': Use Supabase Edge Functions (IP protection)
 * - 'mirror': Run both and compare (validation)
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
import { FeatureFlags, getScoringModeDescription } from '../../config/featureFlags';
import { calculateMatchScoreBackendWithRetry } from '../api/matchingApi';
import { runMirrorTest, logMirrorTestResults } from '../api/mirrorTesting';

/**
 * Maximum total score cap
 */
const MAX_TOTAL_SCORE = 100;

/**
 * Default data quality multiplier if not specified
 */
const DEFAULT_QUALITY_MULTIPLIER = 1.0;

/**
 * Log scoring mode on first use
 */
let scoringModeLogged = false;
function logScoringMode() {
  if (!scoringModeLogged) {
    console.log(`🔧 Scoring Mode: ${getScoringModeDescription()}`);
    scoringModeLogged = true;
  }
}

/**
 * Calculate match score using FRONTEND algorithms
 * This is the original implementation that stays for backwards compatibility
 */
function calculateMatchScoreFrontend(student: StudentProfile, school: School): MatchScores {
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
  const qualityMultiplier = school?.dataQualityScore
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
    qualityScore: Math.round((school?.dataQualityScore || 100) * qualityMultiplier),
  };
}

/**
 * Calculate match score using BACKEND Edge Functions
 * Calls Supabase Edge Function for IP protection
 */
async function calculateMatchScoreBackend(student: StudentProfile, school: School): Promise<MatchScores> {
  try {
    const response = await calculateMatchScoreBackendWithRetry(student, school);

    // Convert backend response to MatchScores format
    return {
      totalScore: Math.round(response.totalScore),
      academicFit: Math.round(response.breakdown.academicFit),
      financialFit: Math.round(response.breakdown.financialFit),
      programFit: Math.round(response.breakdown.programFit),
      campusFit: Math.round(response.breakdown.campusFit),
      outcomesFit: Math.round(response.breakdown.outcomesFit),
      activityFit: Math.round(response.breakdown.activityFit),
      qualityScore: 100, // Backend doesn't have quality score yet
    };
  } catch (error) {
    console.error('Backend scoring failed, falling back to frontend:', error);
    // Fallback to frontend if backend fails
    return calculateMatchScoreFrontend(student, school);
  }
}

/**
 * Calculate match score using MIRROR mode
 * Runs both frontend and backend, compares results, returns frontend score
 */
async function calculateMatchScoreMirror(student: StudentProfile, school: School): Promise<MatchScores> {
  try {
    // Run mirror test
    const mirrorResult = await runMirrorTest(student, school);
    logMirrorTestResults(mirrorResult, school.name || 'Unknown School');

    // Always return frontend score in mirror mode
    return calculateMatchScoreFrontend(student, school);
  } catch (error) {
    console.error('Mirror test failed:', error);
    // Fallback to frontend only
    return calculateMatchScoreFrontend(student, school);
  }
}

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
export function calculateEnhancedMatch(student: StudentProfile, school: School): MatchScores | Promise<MatchScores> {
  try {
    logScoringMode();

    // Route to appropriate implementation based on feature flag
    const scoringMode = FeatureFlags.useBackendScoring;

    switch (scoringMode) {
      case 'backend':
        // Use backend Edge Functions
        return calculateMatchScoreBackend(student, school);

      case 'mirror':
        // Run both and compare
        return calculateMatchScoreMirror(student, school);

      case 'frontend':
      default:
        // Use frontend algorithms (default, safest)
        return calculateMatchScoreFrontend(student, school);
    }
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
 * Export frontend version for mirror testing
 * This allows mirror testing to call the frontend algorithm directly
 */
export { calculateMatchScoreFrontend };

/**
 * Legacy compatibility function - returns only total score
 *
 * Maintained for backwards compatibility with existing code that expects
 * a single numeric score instead of the full MatchScores object.
 *
 * @param student - Student profile
 * @param school - School data
 * @returns Total match score (0-100) or Promise<number> if using backend/mirror mode
 *
 * @deprecated Use calculateEnhancedMatch() instead for full score breakdown
 */
export function calculateMatchScore(student: StudentProfile, school: School): number | Promise<number> {
  try {
    // Use enhanced matching but return just the total score
    const enhanced = calculateEnhancedMatch(student, school);

    // Handle both sync and async returns
    if (enhanced instanceof Promise) {
      return enhanced.then(result => result.totalScore || 0);
    }

    return enhanced.totalScore || 0;
  } catch (error) {
    console.warn('Error in calculateMatchScore:', (error as Error).message);
    return 0;
  }
}

/**
 * SYNCHRONOUS match score calculation
 *
 * CRITICAL: This function ALWAYS uses frontend algorithms and returns a number immediately.
 * Use this for synchronous contexts like Array.map() where Promises cannot be awaited.
 *
 * @param student - Student profile
 * @param school - School data
 * @returns Total match score (0-100) - ALWAYS synchronous
 */
export function calculateMatchScoreSync(student: StudentProfile, school: School): number {
  try {
    const enhanced = calculateMatchScoreFrontend(student, school);
    return enhanced.totalScore || 0;
  } catch (error) {
    console.warn('Error in calculateMatchScoreSync:', (error as Error).message);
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
    console.warn('Error in calculateEnhancedMatchWithV2:', (error as Error).message);

    // Return traditional scores with empty enhanced scores on error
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
  }
}
