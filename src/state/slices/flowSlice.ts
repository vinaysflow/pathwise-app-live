/**
 * Flow State Slice
 *
 * Manages application navigation, flow, and tutorial state.
 */

import type { FlowState, AppStep } from '../types/State.types';
import type { FlowAction } from '../types/Actions.types';

/**
 * Initial flow state
 */
export const initialFlowState: FlowState = {
  currentStep: 'role-selector',
  previousStep: null,
  hasSeenInitialResults: false,
  isFirstAppAdd: true,
  showTutorial: false,
  tutorialStep: 0,
};

/**
 * Flow reducer
 *
 * Handles all flow-related state updates.
 */
export function flowReducer(
  state: FlowState = initialFlowState,
  action: FlowAction
): FlowState {
  switch (action.type) {
    case 'flow/setCurrentStep':
      return {
        ...state,
        previousStep: state.currentStep,
        currentStep: action.payload,
      };

    case 'flow/goBack':
      if (state.previousStep) {
        return {
          ...state,
          currentStep: state.previousStep,
          previousStep: null,
        };
      }
      return state;

    case 'flow/setHasSeenResults':
      return {
        ...state,
        hasSeenInitialResults: action.payload,
      };

    case 'flow/setIsFirstAppAdd':
      return {
        ...state,
        isFirstAppAdd: action.payload,
      };

    case 'flow/setShowTutorial':
      return {
        ...state,
        showTutorial: action.payload,
        tutorialStep: action.payload ? 0 : state.tutorialStep,
      };

    case 'flow/setTutorialStep':
      return {
        ...state,
        tutorialStep: action.payload,
      };

    case 'flow/nextTutorialStep':
      return {
        ...state,
        tutorialStep: state.tutorialStep + 1,
      };

    case 'flow/prevTutorialStep':
      return {
        ...state,
        tutorialStep: Math.max(0, state.tutorialStep - 1),
      };

    case 'flow/resetFlow':
      return {
        ...initialFlowState,
      };

    default:
      return state;
  }
}
