/**
 * useStudent Hook
 *
 * Provides access to student state and actions.
 */

import { useCallback, useMemo } from 'react';
import { useStateContext } from '../store';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type { StudentAction } from '../types/Actions.types';

/**
 * Student hook
 *
 * @returns Student state and actions
 */
export function useStudent() {
  const { state, dispatch } = useStateContext();
  const studentState = state.student;

  // Actions
  const setProfile = useCallback(
    (profile: StudentProfile) => {
      dispatch({ type: 'student/setProfile', payload: profile });
    },
    [dispatch]
  );

  const updateField = useCallback(
    (field: keyof StudentProfile, value: any) => {
      dispatch({ type: 'student/updateField', payload: { field, value } });
    },
    [dispatch]
  );

  const clearProfile = useCallback(() => {
    dispatch({ type: 'student/clearProfile' });
  }, [dispatch]);

  const setProfileStep = useCallback(
    (step: number) => {
      dispatch({ type: 'student/setProfileStep', payload: step });
    },
    [dispatch]
  );

  const setValidationError = useCallback(
    (field: string, error: string) => {
      dispatch({ type: 'student/setValidationError', payload: { field, error } });
    },
    [dispatch]
  );

  const clearValidationErrors = useCallback(() => {
    dispatch({ type: 'student/clearValidationErrors' });
  }, [dispatch]);

  const setComplete = useCallback(
    (complete: boolean) => {
      dispatch({ type: 'student/setComplete', payload: complete });
    },
    [dispatch]
  );

  // Computed values
  const hasProfile = useMemo(() => studentState.profile !== null, [studentState.profile]);

  const hasValidationErrors = useMemo(
    () => Object.keys(studentState.validationErrors).length > 0,
    [studentState.validationErrors]
  );

  return {
    // State
    profile: studentState.profile,
    isComplete: studentState.isComplete,
    lastUpdated: studentState.lastUpdated,
    profileStep: studentState.profileStep,
    validationErrors: studentState.validationErrors,

    // Computed
    hasProfile,
    hasValidationErrors,

    // Actions
    setProfile,
    updateField,
    clearProfile,
    setProfileStep,
    setValidationError,
    clearValidationErrors,
    setComplete,
  };
}
