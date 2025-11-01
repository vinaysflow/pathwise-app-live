/**
 * useData Hook
 *
 * Provides access to data state and actions (scholarships, essays, results).
 */

import { useCallback, useMemo } from 'react';
import { useStateContext } from '../store';
import type { ScholarshipMatch, EssayAnalysis, ApplicationResult } from '../types/State.types';

/**
 * Data hook
 *
 * @returns Data state and actions
 */
export function useData() {
  const { state, dispatch } = useStateContext();
  const dataState = state.data;

  // Actions
  const setScholarships = useCallback(
    (scholarships: ScholarshipMatch[]) => {
      dispatch({ type: 'data/setScholarships', payload: scholarships });
    },
    [dispatch]
  );

  const toggleShowMoreScholarships = useCallback(() => {
    dispatch({ type: 'data/toggleShowMoreScholarships' });
  }, [dispatch]);

  const setEssayAnalysis = useCallback(
    (analysis: EssayAnalysis | null) => {
      dispatch({ type: 'data/setEssayAnalysis', payload: analysis });
    },
    [dispatch]
  );

  const addApplicationResult = useCallback(
    (result: ApplicationResult) => {
      dispatch({ type: 'data/addApplicationResult', payload: result });
    },
    [dispatch]
  );

  const updateApplicationResult = useCallback(
    (id: string, updates: Partial<ApplicationResult>) => {
      dispatch({ type: 'data/updateApplicationResult', payload: { id, updates } });
    },
    [dispatch]
  );

  const removeApplicationResult = useCallback(
    (id: string) => {
      dispatch({ type: 'data/removeApplicationResult', payload: id });
    },
    [dispatch]
  );

  const setLoadingScholarships = useCallback(
    (loading: boolean) => {
      dispatch({ type: 'data/setLoadingScholarships', payload: loading });
    },
    [dispatch]
  );

  const setLoadingEssays = useCallback(
    (loading: boolean) => {
      dispatch({ type: 'data/setLoadingEssays', payload: loading });
    },
    [dispatch]
  );

  const setLoadingResults = useCallback(
    (loading: boolean) => {
      dispatch({ type: 'data/setLoadingResults', payload: loading });
    },
    [dispatch]
  );

  // Computed values
  const hasScholarships = useMemo(
    () => dataState.scholarshipMatches.length > 0,
    [dataState.scholarshipMatches]
  );

  const scholarshipsCount = useMemo(
    () => dataState.scholarshipMatches.length,
    [dataState.scholarshipMatches]
  );

  const totalScholarshipAmount = useMemo(
    () => dataState.scholarshipMatches.reduce((sum, s) => sum + s.amount, 0),
    [dataState.scholarshipMatches]
  );

  const hasEssayAnalysis = useMemo(
    () => dataState.essayAnalysis !== null,
    [dataState.essayAnalysis]
  );

  const resultsCount = useMemo(
    () => dataState.applicationResults.length,
    [dataState.applicationResults]
  );

  const acceptedCount = useMemo(
    () => dataState.applicationResults.filter((r) => r.decision === 'accepted').length,
    [dataState.applicationResults]
  );

  const pendingCount = useMemo(
    () => dataState.applicationResults.filter((r) => r.decision === 'pending').length,
    [dataState.applicationResults]
  );

  return {
    // State
    scholarshipMatches: dataState.scholarshipMatches,
    showMoreScholarships: dataState.showMoreScholarships,
    essayAnalysis: dataState.essayAnalysis,
    applicationResults: dataState.applicationResults,
    loadingScholarships: dataState.loadingScholarships,
    loadingEssays: dataState.loadingEssays,
    loadingResults: dataState.loadingResults,

    // Computed
    hasScholarships,
    scholarshipsCount,
    totalScholarshipAmount,
    hasEssayAnalysis,
    resultsCount,
    acceptedCount,
    pendingCount,

    // Actions
    setScholarships,
    toggleShowMoreScholarships,
    setEssayAnalysis,
    addApplicationResult,
    updateApplicationResult,
    removeApplicationResult,
    setLoadingScholarships,
    setLoadingEssays,
    setLoadingResults,
  };
}
