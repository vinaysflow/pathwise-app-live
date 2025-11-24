/**
 * useAdmissionProbability Hook
 * Phase 2.1: React Hooks Layer
 *
 * Custom React hook to fetch admission probability for a school
 */

import { useState, useEffect } from 'react';
import {
  AdmissionProbabilityService,
  type UserProfile,
  type AdmissionProbabilityResult
} from '../services/matching/AdmissionProbabilityService';

interface UseAdmissionProbabilityResult {
  data: AdmissionProbabilityResult | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Hook to calculate admission probability for a single school
 *
 * @param userProfile - Student's academic profile (GPA, test scores)
 * @param schoolName - Name of the school to calculate probability for
 * @returns Object containing data, loading state, and error
 *
 * @example
 * ```tsx
 * const { data, loading, error } = useAdmissionProbability(
 *   { gpa: 3.7, sat_score: 1350 },
 *   'Stanford University'
 * );
 *
 * if (loading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * if (data) return <div>Probability: {(data.probability * 100).toFixed(1)}%</div>;
 * ```
 */
export function useAdmissionProbability(
  userProfile: UserProfile | null,
  schoolName: string
): UseAdmissionProbabilityResult {
  const [data, setData] = useState<AdmissionProbabilityResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Skip if missing required inputs
    if (!userProfile || !schoolName) {
      setLoading(false);
      setData(null);
      setError(null);
      return;
    }

    let cancelled = false;

    const fetchProbability = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await AdmissionProbabilityService.calculateForSchool(
          userProfile,
          schoolName
        );

        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error('Unknown error'));
          setData(null);
          setLoading(false);
        }
      }
    };

    fetchProbability();

    // Cleanup function to prevent state updates on unmounted component
    return () => {
      cancelled = true;
    };
    // Use JSON.stringify for object dependencies to detect changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(userProfile), schoolName]);

  return { data, loading, error };
}
