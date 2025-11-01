/**
 * useFlow Hook
 *
 * Provides access to flow state and actions.
 */

import { useCallback, useMemo } from 'react';
import { useStateContext } from '../store';
import type { AppStep } from '../types/State.types';

/**
 * Flow hook
 *
 * @returns Flow state and actions
 */
export function useFlow() {
  const { state, dispatch } = useStateContext();
  const flowState = state.flow;

  // Actions
  const setCurrentStep = useCallback(
    (step: AppStep) => {
      dispatch({ type: 'flow/setCurrentStep', payload: step });
    },
    [dispatch]
  );

  const goBack = useCallback(() => {
    dispatch({ type: 'flow/goBack' });
  }, [dispatch]);

  const setHasSeenResults = useCallback(
    (seen: boolean) => {
      dispatch({ type: 'flow/setHasSeenResults', payload: seen });
    },
    [dispatch]
  );

  const setIsFirstAppAdd = useCallback(
    (isFirst: boolean) => {
      dispatch({ type: 'flow/setIsFirstAppAdd', payload: isFirst });
    },
    [dispatch]
  );

  const setShowTutorial = useCallback(
    (show: boolean) => {
      dispatch({ type: 'flow/setShowTutorial', payload: show });
    },
    [dispatch]
  );

  const setTutorialStep = useCallback(
    (step: number) => {
      dispatch({ type: 'flow/setTutorialStep', payload: step });
    },
    [dispatch]
  );

  const nextTutorialStep = useCallback(() => {
    dispatch({ type: 'flow/nextTutorialStep' });
  }, [dispatch]);

  const prevTutorialStep = useCallback(() => {
    dispatch({ type: 'flow/prevTutorialStep' });
  }, [dispatch]);

  const resetFlow = useCallback(() => {
    dispatch({ type: 'flow/resetFlow' });
  }, [dispatch]);

  // Computed values
  const canGoBack = useMemo(() => flowState.previousStep !== null, [flowState.previousStep]);

  const isOnResults = useMemo(
    () => flowState.currentStep === 'results',
    [flowState.currentStep]
  );

  const isOnProfile = useMemo(
    () => flowState.currentStep === 'profile',
    [flowState.currentStep]
  );

  return {
    // State
    currentStep: flowState.currentStep,
    previousStep: flowState.previousStep,
    hasSeenInitialResults: flowState.hasSeenInitialResults,
    isFirstAppAdd: flowState.isFirstAppAdd,
    showTutorial: flowState.showTutorial,
    tutorialStep: flowState.tutorialStep,

    // Computed
    canGoBack,
    isOnResults,
    isOnProfile,

    // Actions
    setCurrentStep,
    goBack,
    setHasSeenResults,
    setIsFirstAppAdd,
    setShowTutorial,
    setTutorialStep,
    nextTutorialStep,
    prevTutorialStep,
    resetFlow,
  };
}
