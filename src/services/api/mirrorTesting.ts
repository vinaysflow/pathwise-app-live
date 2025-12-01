/**
 * Mirror Testing Utility
 *
 * Runs both frontend and backend scoring algorithms in parallel
 * and compares results to ensure consistency during migration.
 *
 * Used when VITE_USE_BACKEND_SCORING=mirror
 */

import type { StudentProfile, School } from '../matching/types';
import { calculateMatchScoreFrontend } from '../matching/MatchingService';
import { calculateMatchScoreBackend, type MatchScoreResponse } from './matchingApi';

/**
 * Mirror test result comparing frontend and backend scores
 */
export interface MirrorTestResult {
  frontendScore: number;
  backendScore: number;
  scoreDifference: number;
  percentageDifference: number;
  breakdown: {
    academic: { frontend: number; backend: number; diff: number };
    financial: { frontend: number; backend: number; diff: number };
    program: { frontend: number; backend: number; diff: number };
    outcomes: { frontend: number; backend: number; diff: number };
    campus: { frontend: number; backend: number; diff: number };
    activity: { frontend: number; backend: number; diff: number };
  };
  isConsistent: boolean;
  threshold: number;
}

/**
 * Compare two numbers and return difference stats
 */
function compareScores(frontend: number, backend: number) {
  const diff = Math.abs(frontend - backend);
  return {
    frontend,
    backend,
    diff,
  };
}

/**
 * Run mirror test: Execute both frontend and backend scoring and compare
 *
 * @param student - Student profile
 * @param school - School data
 * @param consistencyThreshold - Max acceptable difference (default: 2 points)
 * @returns Mirror test result with detailed comparison
 */
export async function runMirrorTest(
  student: StudentProfile,
  school: School,
  consistencyThreshold: number = 2
): Promise<MirrorTestResult> {
  try {
    console.log('🔍 Mirror Test: Running both frontend and backend scoring...');

    // Run both algorithms in parallel
    const [frontendResult, backendResult] = await Promise.all([
      Promise.resolve(calculateMatchScoreFrontend(student, school)),
      calculateMatchScoreBackend(student, school).catch(err => {
        console.error('Backend scoring failed in mirror test:', err);
        return null;
      }),
    ]);

    // If backend failed, return frontend result with warning
    if (!backendResult) {
      console.warn('⚠️  Backend scoring failed - using frontend score only');
      return {
        frontendScore: frontendResult.totalScore,
        backendScore: 0,
        scoreDifference: frontendResult.totalScore,
        percentageDifference: 100,
        breakdown: {
          academic: { frontend: frontendResult.breakdown.academicFit || 0, backend: 0, diff: 0 },
          financial: { frontend: frontendResult.breakdown.financialFit || 0, backend: 0, diff: 0 },
          program: { frontend: frontendResult.breakdown.programFit || 0, backend: 0, diff: 0 },
          outcomes: { frontend: frontendResult.breakdown.outcomesFit || 0, backend: 0, diff: 0 },
          campus: { frontend: frontendResult.breakdown.campusFit || 0, backend: 0, diff: 0 },
          activity: { frontend: frontendResult.breakdown.activityFit || 0, backend: 0, diff: 0 },
        },
        isConsistent: false,
        threshold: consistencyThreshold,
      };
    }

    // Calculate differences
    const scoreDiff = Math.abs(frontendResult.totalScore - backendResult.totalScore);
    const percentDiff = frontendResult.totalScore > 0
      ? (scoreDiff / frontendResult.totalScore) * 100
      : 0;

    const isConsistent = scoreDiff <= consistencyThreshold;

    const result: MirrorTestResult = {
      frontendScore: frontendResult.totalScore,
      backendScore: backendResult.totalScore,
      scoreDifference: scoreDiff,
      percentageDifference: percentDiff,
      breakdown: {
        academic: compareScores(
          frontendResult.breakdown.academicFit || 0,
          backendResult.breakdown.academicFit || 0
        ),
        financial: compareScores(
          frontendResult.breakdown.financialFit || 0,
          backendResult.breakdown.financialFit || 0
        ),
        program: compareScores(
          frontendResult.breakdown.programFit || 0,
          backendResult.breakdown.programFit || 0
        ),
        outcomes: compareScores(
          frontendResult.breakdown.outcomesFit || 0,
          backendResult.breakdown.outcomesFit || 0
        ),
        campus: compareScores(
          frontendResult.breakdown.campusFit || 0,
          backendResult.breakdown.campusFit || 0
        ),
        activity: compareScores(
          frontendResult.breakdown.activityFit || 0,
          backendResult.breakdown.activityFit || 0
        ),
      },
      isConsistent,
      threshold: consistencyThreshold,
    };

    // Log results
    if (isConsistent) {
      console.log(`✅ Mirror Test PASSED: Frontend (${frontendResult.totalScore}) ≈ Backend (${backendResult.totalScore}), diff: ${scoreDiff.toFixed(2)}`);
    } else {
      console.warn(`⚠️  Mirror Test FAILED: Frontend (${frontendResult.totalScore}) vs Backend (${backendResult.totalScore}), diff: ${scoreDiff.toFixed(2)} > threshold ${consistencyThreshold}`);
      console.warn('Breakdown differences:', result.breakdown);
    }

    return result;
  } catch (error) {
    console.error('Error in mirror test:', error);
    throw error;
  }
}

/**
 * Log mirror test results in a formatted way
 */
export function logMirrorTestResults(result: MirrorTestResult, schoolName: string): void {
  console.group(`🔍 Mirror Test Results: ${schoolName}`);
  console.log(`Frontend Score: ${result.frontendScore}`);
  console.log(`Backend Score: ${result.backendScore}`);
  console.log(`Difference: ${result.scoreDifference.toFixed(2)} (${result.percentageDifference.toFixed(1)}%)`);
  console.log(`Status: ${result.isConsistent ? '✅ CONSISTENT' : '⚠️  INCONSISTENT'}`);

  if (!result.isConsistent) {
    console.group('Breakdown Differences:');
    Object.entries(result.breakdown).forEach(([category, scores]) => {
      if (scores.diff > 0.5) {
        console.log(`  ${category}: Frontend ${scores.frontend} vs Backend ${scores.backend} (diff: ${scores.diff.toFixed(2)})`);
      }
    });
    console.groupEnd();
  }

  console.groupEnd();
}

/**
 * Batch mirror test: Run mirror tests on multiple schools
 *
 * Useful for validation before switching to backend-only mode
 */
export async function runBatchMirrorTest(
  student: StudentProfile,
  schools: School[],
  consistencyThreshold: number = 2
): Promise<{
  results: MirrorTestResult[];
  summary: {
    total: number;
    consistent: number;
    inconsistent: number;
    avgDifference: number;
    maxDifference: number;
  };
}> {
  console.log(`🔍 Running batch mirror test on ${schools.length} schools...`);

  const results: MirrorTestResult[] = [];

  for (const school of schools) {
    try {
      const result = await runMirrorTest(student, school, consistencyThreshold);
      results.push(result);

      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Mirror test failed for ${school.name}:`, error);
    }
  }

  // Calculate summary statistics
  const consistent = results.filter(r => r.isConsistent).length;
  const avgDiff = results.reduce((sum, r) => sum + r.scoreDifference, 0) / results.length;
  const maxDiff = Math.max(...results.map(r => r.scoreDifference));

  const summary = {
    total: results.length,
    consistent,
    inconsistent: results.length - consistent,
    avgDifference: avgDiff,
    maxDifference: maxDiff,
  };

  console.log('📊 Batch Mirror Test Summary:');
  console.log(`  Total: ${summary.total}`);
  console.log(`  Consistent: ${summary.consistent} (${((summary.consistent / summary.total) * 100).toFixed(1)}%)`);
  console.log(`  Inconsistent: ${summary.inconsistent}`);
  console.log(`  Avg Difference: ${summary.avgDifference.toFixed(2)}`);
  console.log(`  Max Difference: ${summary.maxDifference.toFixed(2)}`);

  return { results, summary };
}
