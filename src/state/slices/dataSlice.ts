/**
 * Data State Slice
 *
 * Manages scholarships, essays, and application results data.
 */

import type { DataState } from '../types/State.types';
import type { DataAction } from '../types/Actions.types';

/**
 * Initial data state
 */
export const initialDataState: DataState = {
  scholarshipMatches: [],
  showMoreScholarships: false,
  essayAnalysis: null,
  applicationResults: [],
  loadingScholarships: false,
  loadingEssays: false,
  loadingResults: false,
};

/**
 * Data reducer
 *
 * Handles all data-related state updates.
 */
export function dataReducer(
  state: DataState = initialDataState,
  action: DataAction
): DataState {
  switch (action.type) {
    case 'data/setScholarships':
      return {
        ...state,
        scholarshipMatches: action.payload,
        loadingScholarships: false,
      };

    case 'data/toggleShowMoreScholarships':
      return {
        ...state,
        showMoreScholarships: !state.showMoreScholarships,
      };

    case 'data/setEssayAnalysis':
      return {
        ...state,
        essayAnalysis: action.payload,
        loadingEssays: false,
      };

    case 'data/addApplicationResult':
      return {
        ...state,
        applicationResults: [...state.applicationResults, action.payload],
        loadingResults: false,
      };

    case 'data/updateApplicationResult': {
      const { id, updates } = action.payload;
      return {
        ...state,
        applicationResults: state.applicationResults.map((result) =>
          result.id === id ? { ...result, ...updates } : result
        ),
      };
    }

    case 'data/removeApplicationResult':
      return {
        ...state,
        applicationResults: state.applicationResults.filter(
          (result) => result.id !== action.payload
        ),
      };

    case 'data/setLoadingScholarships':
      return {
        ...state,
        loadingScholarships: action.payload,
      };

    case 'data/setLoadingEssays':
      return {
        ...state,
        loadingEssays: action.payload,
      };

    case 'data/setLoadingResults':
      return {
        ...state,
        loadingResults: action.payload,
      };

    default:
      return state;
  }
}
