/**
 * Batched Backend Matching Utility
 *
 * Processes large arrays of schools through backend matching API
 * in batches to avoid rate limiting and improve UX with progress updates.
 *
 * Key Features:
 * - Batched processing to avoid overwhelming backend
 * - Progress callbacks for UI updates
 * - Graceful fallback to frontend on errors
 * - Memory-efficient streaming approach
 * - Abort signal support for cancellation
 */

import type { StudentProfile, School } from './types';
import { calculateMatchScoreBackendWithRetry, type MatchScoreResponse } from '../api/matchingApi';
import { calculateMatchScoreFrontend } from './MatchingService';

/**
 * Progress update callback
 */
export interface ProgressUpdate {
  completed: number;
  total: number;
  percentage: number;
  currentBatch: number;
  totalBatches: number;
}

/**
 * Matched school result
 */
export interface MatchedSchoolResult {
  school: School;
  score: number;
  breakdown: {
    academicFit: number;
    financialFit: number;
    programFit: number;
    campusFit: number;
    outcomesFit: number;
    activityFit: number;
  };
  usedFallback?: boolean;
}

/**
 * Options for batched matching
 */
export interface BatchedMatchingOptions {
  /** Number of schools to process per batch (default: 50) */
  batchSize?: number;

  /** Whether to fallback to frontend scoring on errors (default: true) */
  fallbackToFrontend?: boolean;

  /** Progress callback called after each batch completes */
  onProgress?: (update: ProgressUpdate) => void;

  /** Batch complete callback with partial results */
  onBatchComplete?: (results: MatchedSchoolResult[]) => void;

  /** Error callback for individual school failures */
  onError?: (error: Error, school: School) => void;

  /** AbortSignal for cancellation support */
  signal?: AbortSignal;
}

/**
 * Default options
 */
const DEFAULT_OPTIONS: Required<Omit<BatchedMatchingOptions, 'onProgress' | 'onBatchComplete' | 'onError' | 'signal'>> = {
  batchSize: 50,
  fallbackToFrontend: true,
};

/**
 * Process schools through backend matching in batches
 *
 * This function provides a production-ready batched processing implementation
 * with proper error handling, progress tracking, and fallback mechanisms.
 *
 * @param student - Student profile
 * @param schools - Array of schools to match
 * @param options - Batching options
 * @returns Promise resolving to array of matched school results
 *
 * @throws Error if student or schools are invalid
 * @throws Error if backend fails and fallbackToFrontend is false
 *
 * @example
 * const results = await batchedBackendMatching(
 *   studentProfile,
 *   allSchools,
 *   {
 *     batchSize: 50,
 *     onProgress: (update) => {
 *       console.log(`Progress: ${update.percentage}%`);
 *     },
 *     fallbackToFrontend: true
 *   }
 * );
 */
export async function batchedBackendMatching(
  student: StudentProfile | null,
  schools: School[] | null,
  options: BatchedMatchingOptions = {}
): Promise<MatchedSchoolResult[]> {
  // Validate inputs
  if (!student) {
    throw new Error('Invalid student profile');
  }

  if (!schools) {
    throw new Error('Invalid schools array');
  }

  if (schools.length === 0) {
    return [];
  }

  // Merge options with defaults
  const {
    batchSize = DEFAULT_OPTIONS.batchSize,
    fallbackToFrontend = DEFAULT_OPTIONS.fallbackToFrontend,
    onProgress,
    onBatchComplete,
    onError,
    signal,
  } = options;

  // Validate batch size
  if (batchSize <= 0) {
    throw new Error('Invalid batch size: must be greater than 0');
  }

  // Calculate batch information
  const totalSchools = schools.length;
  const totalBatches = Math.ceil(totalSchools / batchSize);
  const allResults: MatchedSchoolResult[] = [];

  // Process each batch
  for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
    // Check for cancellation
    if (signal?.aborted) {
      throw new Error('Matching cancelled');
    }

    // Calculate batch boundaries
    const startIndex = batchIndex * batchSize;
    const endIndex = Math.min(startIndex + batchSize, totalSchools);
    const batchSchools = schools.slice(startIndex, endIndex);

    // Process batch in parallel
    const batchResults = await Promise.all(
      batchSchools.map(async (school) => {
        try {
          // Check for cancellation before each school
          if (signal?.aborted) {
            throw new Error('Matching cancelled');
          }

          // Try backend first
          const response = await calculateMatchScoreBackendWithRetry(student, school);

          return {
            school,
            score: response.totalScore,
            breakdown: response.breakdown,
          };
        } catch (error) {
          // Call error callback if provided
          if (onError) {
            onError(error as Error, school);
          }

          // Fallback to frontend if enabled
          if (fallbackToFrontend) {
            const frontendResult = calculateMatchScoreFrontend(student, school);

            return {
              school,
              score: frontendResult.totalScore,
              breakdown: {
                academicFit: frontendResult.academicFit,
                financialFit: frontendResult.financialFit,
                programFit: frontendResult.programFit,
                campusFit: frontendResult.campusFit,
                outcomesFit: frontendResult.outcomesFit,
                activityFit: frontendResult.activityFit,
              },
              usedFallback: true,
            };
          }

          // Re-throw error if fallback disabled
          throw error;
        }
      })
    );

    // Add batch results to accumulator
    allResults.push(...batchResults);

    // Call batch complete callback
    if (onBatchComplete) {
      onBatchComplete(batchResults);
    }

    // Call progress callback
    if (onProgress) {
      const completed = endIndex;
      const percentage = Math.round((completed / totalSchools) * 100);

      onProgress({
        completed,
        total: totalSchools,
        percentage,
        currentBatch: batchIndex + 1,
        totalBatches,
      });
    }
  }

  return allResults;
}

/**
 * Estimate time to complete batched matching
 *
 * @param schoolCount - Number of schools to match
 * @param batchSize - Batch size
 * @param avgTimePerSchool - Average time per school in ms (default: 200ms)
 * @returns Estimated duration in milliseconds
 */
export function estimateMatchingDuration(
  schoolCount: number,
  batchSize: number = DEFAULT_OPTIONS.batchSize,
  avgTimePerSchool: number = 200
): number {
  if (schoolCount === 0) return 0;

  const totalBatches = Math.ceil(schoolCount / batchSize);

  // Batches run sequentially, schools within batch run in parallel
  // So total time = batches * (avg time per school)
  return totalBatches * avgTimePerSchool;
}

/**
 * Calculate optimal batch size based on school count
 *
 * @param schoolCount - Number of schools
 * @returns Recommended batch size
 */
export function calculateOptimalBatchSize(schoolCount: number): number {
  if (schoolCount <= 50) return schoolCount; // Single batch for small datasets
  if (schoolCount <= 500) return 50; // Standard batch size
  if (schoolCount <= 2000) return 100; // Larger batches for big datasets
  return 150; // Maximum batch size for very large datasets
}
