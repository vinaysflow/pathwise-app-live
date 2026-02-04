/**
 * useSchools Hook
 *
 * Provides access to schools state and actions.
 */

import { useCallback, useMemo } from 'react';
import { useStateContext } from '../store';
import type { MatchScores } from '../../services/matching/types';
import type { ClassificationCategory } from '../../services/classification/types';
import type { School } from '../../types/School.types';

/**
 * Schools hook
 *
 * @returns Schools state and actions
 */
export function useSchools() {
  const { state, dispatch } = useStateContext();
  const schoolsState = state.schools;

  // Actions
  const setMatchedSchools = useCallback(
    (schools: { preferred: School[]; match: School[]; reach: School[]; safety: School[] }) => {
      dispatch({ type: 'schools/setMatchedSchools', payload: schools });
    },
    [dispatch]
  );

  const setSelectedSchool = useCallback(
    (school: School | null) => {
      dispatch({ type: 'schools/setSelectedSchool', payload: school });
    },
    [dispatch]
  );

  const setSchoolSearch = useCallback(
    (query: string) => {
      dispatch({ type: 'schools/setSchoolSearch', payload: query });
    },
    [dispatch]
  );

  const setFilteredSchools = useCallback(
    (schools: School[]) => {
      dispatch({ type: 'schools/setFilteredSchools', payload: schools });
    },
    [dispatch]
  );

  const setMatchScore = useCallback(
    (schoolId: string, scores: MatchScores) => {
      dispatch({ type: 'schools/setMatchScore', payload: { schoolId, scores } });
    },
    [dispatch]
  );

  const setClassification = useCallback(
    (schoolId: string, classification: ClassificationCategory) => {
      dispatch({ type: 'schools/setClassification', payload: { schoolId, classification } });
    },
    [dispatch]
  );

  const toggleShowMore = useCallback(
    (category: 'preferred' | 'match' | 'reach' | 'safety') => {
      dispatch({ type: 'schools/toggleShowMore', payload: category });
    },
    [dispatch]
  );

  const setLoading = useCallback(
    (loading: boolean) => {
      dispatch({ type: 'schools/setLoading', payload: loading });
    },
    [dispatch]
  );

  const setError = useCallback(
    (error: string | null) => {
      dispatch({ type: 'schools/setError', payload: error });
    },
    [dispatch]
  );

  const clearMatches = useCallback(() => {
    dispatch({ type: 'schools/clearMatches' });
  }, [dispatch]);

  // Computed values
  const totalMatches = useMemo(
    () =>
      schoolsState.matchedSchools.preferred.length +
      schoolsState.matchedSchools.match.length +
      schoolsState.matchedSchools.reach.length +
      schoolsState.matchedSchools.safety.length,
    [schoolsState.matchedSchools]
  );

  const hasMatches = useMemo(() => totalMatches > 0, [totalMatches]);

  const hasSelection = useMemo(
    () => schoolsState.selectedSchool !== null,
    [schoolsState.selectedSchool]
  );

  return {
    // State
    matchedSchools: schoolsState.matchedSchools,
    selectedSchool: schoolsState.selectedSchool,
    schoolSearch: schoolsState.schoolSearch,
    filteredSchools: schoolsState.filteredSchools,
    matchScores: schoolsState.matchScores,
    classifications: schoolsState.classifications,
    showMorePreferred: schoolsState.showMorePreferred,
    showMoreMatch: schoolsState.showMoreMatch,
    showMoreReach: schoolsState.showMoreReach,
    showMoreSafety: schoolsState.showMoreSafety,
    isLoading: schoolsState.isLoading,
    error: schoolsState.error,

    // Computed
    totalMatches,
    hasMatches,
    hasSelection,

    // Actions
    setMatchedSchools,
    setSelectedSchool,
    setSchoolSearch,
    setFilteredSchools,
    setMatchScore,
    setClassification,
    toggleShowMore,
    setLoading,
    setError,
    clearMatches,
  };
}
