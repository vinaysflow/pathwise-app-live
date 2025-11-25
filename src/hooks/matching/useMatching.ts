/**
 * React Hook - useMatching
 *
 * Provides matching algorithm functionality to React components
 */

import { useMemo, useCallback } from 'react';
import { calculateEnhancedMatch, calculateMatchScore } from '@/services/matching';
import { filterSchoolsByRelevance } from '@/services/matching/filters/relevanceFilters';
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
   *
   * CRITICAL FIX: Apply relevance filters BEFORE scoring
   * Filters out irrelevant schools (seminary for STEM, wrong regions, etc.)
   */
  const matchedSchools = useMemo(() => {
    if (!student || !schools || schools.length === 0) {
      return [];
    }

    try {
      // STEP 1: Filter schools by relevance (seminary bug fix + all other filters)
      const relevantSchools = filterSchoolsByRelevance(schools, student);
      console.log(`🔍 Filtered ${schools.length} schools to ${relevantSchools.length} relevant schools`);

      // STEP 2: Score remaining schools
      return relevantSchools
        .map((school) => ({
          school,
          scores: calculateEnhancedMatch(student, school),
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
        return calculateEnhancedMatch(student, school);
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
        return calculateMatchScore(student, school);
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
      // STEP 1: Filter schools by relevance FIRST
      const relevantSchools = filterSchoolsByRelevance(schools, student);
      console.log(`🔍 Batch matching: Filtered ${schools.length} to ${relevantSchools.length} relevant schools`);

      // STEP 2: Limit schools for performance
      const schoolsToMatch = relevantSchools.slice(0, maxSchools);

      // STEP 3: Score schools
      const matched = schoolsToMatch.map((school) => ({
        school,
        scores: calculateEnhancedMatch(student, school),
      }));

      // STEP 4: Sort if requested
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
