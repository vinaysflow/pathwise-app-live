// MOBILE-READY: Hook uses React primitives only (no DOM/browser APIs)

import { useEffect, useRef, useState } from 'react';
import type { CachedEarnings } from '../services/earningsCacheService';
import type { SchoolEarningsRequest, SchoolEarningsResult } from '../services/batchEarningsService';
import { batchFetchEarnings } from '../services/batchEarningsService';

interface UseSchoolEarningsResult {
  earnings: CachedEarnings | null;
  isLoading: boolean;
  error: Error | null;
  status: 'idle' | 'loading' | 'cached' | 'fetched' | 'not_found' | 'error';
}

export function useSchoolEarnings(
  schoolId: string | undefined,
  scorecardId: string | undefined,
  majorName: string | undefined
): UseSchoolEarningsResult {
  const [earnings, setEarnings] = useState<CachedEarnings | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [status, setStatus] = useState<UseSchoolEarningsResult['status']>('idle');

  useEffect(() => {
    if (!schoolId || !scorecardId || !majorName) {
      setStatus('idle');
      setEarnings(null);
      return;
    }

    let cancelled = false;

    async function fetchEarnings() {
      setIsLoading(true);
      setError(null);
      setStatus('loading');

      try {
        const results = await batchFetchEarnings([{ schoolId, scorecardId, majorName }]);
        if (cancelled) return;
        const result = results.get(schoolId);
        if (result) {
          setEarnings(result.earnings);
          setStatus(result.status);
        } else {
          setStatus('not_found');
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err : new Error('Failed to fetch earnings'));
        setStatus('error');
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchEarnings();

    return () => {
      cancelled = true;
    };
  }, [schoolId, scorecardId, majorName]);

  return { earnings, isLoading, error, status };
}

interface UseBatchEarningsResult {
  earningsMap: Map<string, SchoolEarningsResult>;
  isLoading: boolean;
  error: Error | null;
}

export function useBatchSchoolEarnings(
  requests: SchoolEarningsRequest[]
): UseBatchEarningsResult {
  const [earningsMap, setEarningsMap] = useState<Map<string, SchoolEarningsResult>>(new Map());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const requestsKey = useRef<string>('');
  const newKey = JSON.stringify(requests.map((r) => `${r.schoolId}:${r.majorName}`));

  useEffect(() => {
    if (requests.length === 0) {
      setEarningsMap(new Map());
      return;
    }

    if (requestsKey.current === newKey) {
      return;
    }
    requestsKey.current = newKey;

    let cancelled = false;

    async function fetchAll() {
      setIsLoading(true);
      setError(null);

      try {
        const results = await batchFetchEarnings(requests);
        if (cancelled) return;
        setEarningsMap(results);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err : new Error('Batch fetch failed'));
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchAll();

    return () => {
      cancelled = true;
    };
  }, [newKey, requests, requests.length]);

  return { earningsMap, isLoading, error };
}
