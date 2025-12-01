/**
 * React Hook - useMatching
 *
 * Provides matching algorithm functionality to React components
 *
 * HYBRID STRATEGY: Uses sync frontend scoring only
 * - React useMemo cannot return Promises (limitation of React hooks)
 * - Backend scoring reserved for high-volume pages (ResultsPage)
 * - This hook is for small-scale matching in components
 */

import { useMemo, useCallback } from 'react';
import { calculateMatchScoreSync, calculateMatchScoreFrontend } from '@/services/matching';
import type { StudentProfile, School, MatchScores } from '@/services/matching';

/**
 * Hook for calculating student-school match scores
 *
 * @param student - Student profile
 * @param schools - Array of schools to match against
 * @returns Matching results and utilities
 *
 * @example
 * const { matchedSchools, getMatchScore, isLoading } = useMatching(student, schools);
 */
export function useMatching(student: StudentProfile | null, schools: School[] | null) {
  /**
   * Calculate match scores for all schools
   */
  const matchedSchools = useMemo(() => {
    if (!student || !schools || schools.length === 0) {
      return [];
    }

    try {
      return schools
        .map((school) => ({
          school,
          scores: calculateMatchScoreFrontend(student, school),
        }))
        .sort((a, b) => b.scores.totalScore - a.scores.totalScore);
    } catch (error) {
      console.error('Error calculating matches:', error);
      return [];
    }
  }, [student, schools]);

  /**
   * Get match score for a specific school
   */
  const getMatchScore = useCallback(
    (school: School): MatchScores | null => {
      if (!student) return null;

      try {
        return calculateMatchScoreFrontend(student, school);
      } catch (error) {
        console.error('Error calculating match score:', error);
        return null;
      }
    },
    [student]
  );

  /**
   * Get legacy total score for a school
   */
  const getLegacyScore = useCallback(
    (school: School): number => {
      if (!student) return 0;

      try {
        return calculateMatchScoreSync(student, school);
      } catch (error) {
        console.error('Error calculating legacy score:', error);
        return 0;
      }
    },
    [student]
  );

  /**
   * Check if data is ready
   */
  const isReady = useMemo(() => {
    return student !== null && schools !== null && schools.length > 0;
  }, [student, schools]);

  return {
    /** Matched schools sorted by total score (high to low) */
    matchedSchools,
    /** Get full match scores for a specific school */
    getMatchScore,
    /** Get legacy total score for a school */
    getLegacyScore,
    /** Whether matching data is ready */
    isReady,
    /** Number of schools matched */
    schoolCount: matchedSchools.length,
  };
}

/**
 * Hook for batch matching with performance optimization
 *
 * @param student - Student profile
 * @param schools - Array of schools
 * @param options - Performance options
 * @returns Matching results
 */
export function useBatchMatching(
  student: StudentProfile | null,
  schools: School[] | null,
  options: {
    maxSchools?: number;
    sortByScore?: boolean;
  } = {}
) {
  const { maxSchools = 100, sortByScore = true } = options;

  const results = useMemo(() => {
    if (!student || !schools || schools.length === 0) {
      return [];
    }

    try {
      // Limit schools for performance
      const schoolsToMatch = schools.slice(0, maxSchools);

      const matched = schoolsToMatch.map((school) => ({
        school,
        scores: calculateMatchScoreFrontend(student, school),
      }));

      // Sort if requested
      if (sortByScore) {
        matched.sort((a, b) => b.scores.totalScore - a.scores.totalScore);
      }

      return matched;
    } catch (error) {
      console.error('Error in batch matching:', error);
      return [];
    }
  }, [student, schools, maxSchools, sortByScore]);

  return {
    results,
    totalMatched: results.length,
    isComplete: !schools || results.length === Math.min(schools.length, maxSchools),
  };
}
