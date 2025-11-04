/**
 * Schools State Slice
 *
 * Manages school matching results, selections, and search.
 * Component #43.5: Integrated with Supabase for school data loading.
 */

import type { SchoolsState, MatchedSchools } from '../types/State.types';
import type { SchoolsAction } from '../types/Actions.types';
import type { StateDispatch } from '../types/Actions.types';
import { SchoolService } from '../../services/schools/SchoolService';

/**
 * Initial schools state
 */
export const initialSchoolsState: SchoolsState = {
  allSchools: [], // All schools from database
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
    case 'schools/setAllSchools':
      return {
        ...state,
        allSchools: action.payload,
        isLoading: false,
        error: null,
      };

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
        allSchools: state.allSchools, // Preserve loaded schools
      };

    default:
      return state;
  }
}

// ===== ASYNC ACTION CREATORS (Thunk-style) =====

/**
 * Fetch all schools from Supabase
 *
 * @example
 * ```typescript
 * await fetchAllSchools(dispatch);
 * ```
 */
export async function fetchAllSchools(dispatch: StateDispatch): Promise<void> {
  dispatch({ type: 'schools/setLoading', payload: true });
  dispatch({ type: 'schools/setError', payload: null });

  try {
    const schools = await SchoolService.getAll();
    dispatch({ type: 'schools/setAllSchools', payload: schools });
  } catch (error: any) {
    console.error('Error fetching schools:', error);
    dispatch({
      type: 'schools/setError',
      payload: error.message || 'Failed to load schools from database',
    });
  }
}

/**
 * Search schools by query
 *
 * @param query - Search query string
 *
 * @example
 * ```typescript
 * await searchSchools(dispatch, 'stanford');
 * ```
 */
export async function searchSchools(dispatch: StateDispatch, query: string): Promise<void> {
  dispatch({ type: 'schools/setLoading', payload: true });
  dispatch({ type: 'schools/setError', payload: null });
  dispatch({ type: 'schools/setSchoolSearch', payload: query });

  try {
    const results = await SchoolService.search(query);
    dispatch({ type: 'schools/setFilteredSchools', payload: results });
  } catch (error: any) {
    console.error('Error searching schools:', error);
    dispatch({
      type: 'schools/setError',
      payload: error.message || 'Failed to search schools',
    });
  } finally {
    dispatch({ type: 'schools/setLoading', payload: false });
  }
}

/**
 * Get schools by state
 *
 * @param stateCode - Two-letter state code
 *
 * @example
 * ```typescript
 * await getSchoolsByState(dispatch, 'CA');
 * ```
 */
export async function getSchoolsByState(dispatch: StateDispatch, stateCode: string): Promise<void> {
  dispatch({ type: 'schools/setLoading', payload: true });
  dispatch({ type: 'schools/setError', payload: null });

  try {
    const schools = await SchoolService.getByState(stateCode);
    dispatch({ type: 'schools/setFilteredSchools', payload: schools });
  } catch (error: any) {
    console.error('Error fetching schools by state:', error);
    dispatch({
      type: 'schools/setError',
      payload: error.message || 'Failed to load schools by state',
    });
  } finally {
    dispatch({ type: 'schools/setLoading', payload: false });
  }
}

/**
 * Get schools by type
 *
 * @param type - 'Public' or 'Private'
 *
 * @example
 * ```typescript
 * await getSchoolsByType(dispatch, 'Public');
 * ```
 */
export async function getSchoolsByType(dispatch: StateDispatch, type: 'Public' | 'Private'): Promise<void> {
  dispatch({ type: 'schools/setLoading', payload: true });
  dispatch({ type: 'schools/setError', payload: null });

  try {
    const schools = await SchoolService.getByType(type);
    dispatch({ type: 'schools/setFilteredSchools', payload: schools });
  } catch (error: any) {
    console.error('Error fetching schools by type:', error);
    dispatch({
      type: 'schools/setError',
      payload: error.message || 'Failed to load schools by type',
    });
  } finally {
    dispatch({ type: 'schools/setLoading', payload: false });
  }
}

/**
 * Refresh schools from database
 *
 * Forces a fresh fetch from Supabase.
 *
 * @example
 * ```typescript
 * await refreshSchools(dispatch);
 * ```
 */
export async function refreshSchools(dispatch: StateDispatch): Promise<void> {
  return fetchAllSchools(dispatch);
}
