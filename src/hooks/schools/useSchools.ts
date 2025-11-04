/**
 * useSchools Hook
 *
 * React hook for managing school data from Supabase.
 * Component #43.5: School Database Integration
 *
 * Features:
 * - Auto-loads schools on mount
 * - Provides search functionality
 * - Exposes loading/error states
 * - Allows manual refresh
 *
 * @example
 * ```typescript
 * function SchoolList() {
 *   const { schools, loading, error, search, refresh } = useSchools();
 *
 *   if (loading) return <div>Loading...</div>;
 *   if (error) return <div>Error: {error}</div>;
 *
 *   return (
 *     <div>
 *       {schools.map(school => (
 *         <div key={school.name}>{school.name}</div>
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */

import { useEffect, useCallback } from 'react';
import { useAppState } from '../useAppState';
import {
  fetchAllSchools,
  searchSchools,
  refreshSchools,
  getSchoolsByState,
  getSchoolsByType,
} from '../../state/slices/schoolsSlice';
import type { School } from '../../services/matching/types';

export interface UseSchoolsReturn {
  /** All schools from database */
  schools: School[];

  /** Currently selected school */
  selectedSchool: School | null;

  /** Search query */
  searchQuery: string;

  /** Filtered schools based on search */
  filteredSchools: School[];

  /** Loading state */
  loading: boolean;

  /** Error message if any */
  error: string | null;

  /** Search schools by query */
  search: (query: string) => Promise<void>;

  /** Filter schools by state */
  filterByState: (stateCode: string) => Promise<void>;

  /** Filter schools by type */
  filterByType: (type: 'Public' | 'Private') => Promise<void>;

  /** Select a school */
  selectSchool: (school: School | null) => void;

  /** Refresh schools from database */
  refresh: () => Promise<void>;

  /** Clear search/filters */
  clearFilters: () => void;
}

/**
 * useSchools Hook
 *
 * Manages school data from Supabase with auto-loading.
 *
 * @param autoLoad - Whether to automatically load schools on mount (default: true)
 * @returns UseSchoolsReturn - Schools data and operations
 */
export function useSchools(autoLoad: boolean = true): UseSchoolsReturn {
  const { state, dispatch } = useAppState();

  const {
    allSchools,
    selectedSchool,
    schoolSearch,
    filteredSchools,
    isLoading,
    error,
  } = state.schools;

  /**
   * Load schools on mount
   */
  useEffect(() => {
    if (autoLoad && allSchools.length === 0 && !isLoading && !error) {
      fetchAllSchools(dispatch);
    }
  }, [autoLoad, allSchools.length, isLoading, error, dispatch]);

  /**
   * Search schools
   */
  const search = useCallback(
    async (query: string) => {
      await searchSchools(dispatch, query);
    },
    [dispatch]
  );

  /**
   * Filter schools by state
   */
  const filterByState = useCallback(
    async (stateCode: string) => {
      await getSchoolsByState(dispatch, stateCode);
    },
    [dispatch]
  );

  /**
   * Filter schools by type
   */
  const filterByType = useCallback(
    async (type: 'Public' | 'Private') => {
      await getSchoolsByType(dispatch, type);
    },
    [dispatch]
  );

  /**
   * Select a school
   */
  const selectSchool = useCallback(
    (school: School | null) => {
      dispatch({ type: 'schools/setSelectedSchool', payload: school });
    },
    [dispatch]
  );

  /**
   * Refresh schools from database
   */
  const refresh = useCallback(async () => {
    await refreshSchools(dispatch);
  }, [dispatch]);

  /**
   * Clear search and filters
   */
  const clearFilters = useCallback(() => {
    dispatch({ type: 'schools/setSchoolSearch', payload: '' });
    dispatch({ type: 'schools/setFilteredSchools', payload: [] });
  }, [dispatch]);

  return {
    schools: allSchools,
    selectedSchool,
    searchQuery: schoolSearch,
    filteredSchools,
    loading: isLoading,
    error,
    search,
    filterByState,
    filterByType,
    selectSchool,
    refresh,
    clearFilters,
  };
}

export default useSchools;
