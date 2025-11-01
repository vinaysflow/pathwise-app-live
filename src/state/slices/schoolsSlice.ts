/**
 * Schools State Slice
 *
 * Manages school matching results, selections, and search.
 */

import type { SchoolsState, MatchedSchools } from '../types/State.types';
import type { SchoolsAction } from '../types/Actions.types';

/**
 * Initial schools state
 */
export const initialSchoolsState: SchoolsState = {
  matchedSchools: {
    preferred: [],
    match: [],
    reach: [],
    safety: [],
  },
  selectedSchool: null,
  schoolSearch: '',
  filteredSchools: [],
  matchScores: {},
  classifications: {},
  showMorePreferred: false,
  showMoreMatch: false,
  showMoreReach: false,
  showMoreSafety: false,
  isLoading: false,
  error: null,
};

/**
 * Schools reducer
 *
 * Handles all schools-related state updates.
 */
export function schoolsReducer(
  state: SchoolsState = initialSchoolsState,
  action: SchoolsAction
): SchoolsState {
  switch (action.type) {
    case 'schools/setMatchedSchools':
      return {
        ...state,
        matchedSchools: action.payload,
        isLoading: false,
        error: null,
      };

    case 'schools/setSelectedSchool':
      return {
        ...state,
        selectedSchool: action.payload,
      };

    case 'schools/setSchoolSearch':
      return {
        ...state,
        schoolSearch: action.payload,
      };

    case 'schools/setFilteredSchools':
      return {
        ...state,
        filteredSchools: action.payload,
      };

    case 'schools/setMatchScore':
      return {
        ...state,
        matchScores: {
          ...state.matchScores,
          [action.payload.schoolId]: action.payload.scores,
        },
      };

    case 'schools/setClassification':
      return {
        ...state,
        classifications: {
          ...state.classifications,
          [action.payload.schoolId]: action.payload.classification,
        },
      };

    case 'schools/toggleShowMore': {
      const category = action.payload;
      const showMoreKey = `showMore${category.charAt(0).toUpperCase() + category.slice(1)}` as keyof Pick<
        SchoolsState,
        'showMorePreferred' | 'showMoreMatch' | 'showMoreReach' | 'showMoreSafety'
      >;
      return {
        ...state,
        [showMoreKey]: !state[showMoreKey],
      };
    }

    case 'schools/setLoading':
      return {
        ...state,
        isLoading: action.payload,
      };

    case 'schools/setError':
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };

    case 'schools/clearMatches':
      return {
        ...initialSchoolsState,
      };

    default:
      return state;
  }
}
