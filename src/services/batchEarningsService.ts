// MOBILE-READY: Platform-agnostic batch fetching with cache-first strategy

import { getScorecard4DigitCIP } from '../utils/cipLookup';
import { getMajorEarnings } from './fieldOfStudyService';
import {
  batchGetCachedEarnings,
  batchSetCachedEarnings,
  makeCacheKey,
  type CachedEarnings,
} from './earningsCacheService';

export interface SchoolEarningsRequest {
  schoolId: string;
  scorecardId: string;
  majorName: string;
}

export interface SchoolEarningsResult {
  schoolId: string;
  scorecardId: string;
  majorName: string;
  earnings: CachedEarnings | null;
  status: 'cached' | 'fetched' | 'not_found' | 'error';
}

function normalizeScorecardId(scorecardId: string, schoolId?: string): string {
  if (scorecardId) return scorecardId;
  if (!schoolId) return '';
  const match = schoolId.match(/school-(\d+)/);
  return match ? match[1] : '';
}

function mapMetricToFields(
  metric: string | undefined,
  value: number | null | undefined
): Pick<CachedEarnings, 'medianEarnings1yr' | 'medianEarnings4yr' | 'medianEarnings5yr'> {
  if (!metric || value === null || value === undefined) return {};
  if (metric.includes('5_yr')) return { medianEarnings5yr: value };
  if (metric.includes('4_yr')) return { medianEarnings4yr: value };
  if (metric.includes('1_yr')) return { medianEarnings1yr: value };
  return { medianEarnings5yr: value };
}

/**
 * Batch fetch earnings for multiple schools with cache-first strategy
 */
export async function batchFetchEarnings(
  requests: SchoolEarningsRequest[]
): Promise<Map<string, SchoolEarningsResult>> {
  const results = new Map<string, SchoolEarningsResult>();
  if (requests.length === 0) return results;

  const validRequests: Array<SchoolEarningsRequest & { cip4: string }> = [];

  for (const request of requests) {
    const normalizedScorecardId = normalizeScorecardId(request.scorecardId, request.schoolId);
    const cip4 = getScorecard4DigitCIP(request.majorName);
    if (!normalizedScorecardId || !cip4) {
      results.set(request.schoolId, {
        schoolId: request.schoolId,
        scorecardId: normalizedScorecardId,
        majorName: request.majorName,
        earnings: null,
        status: 'not_found',
      });
      continue;
    }
    validRequests.push({ ...request, scorecardId: normalizedScorecardId, cip4 });
  }

  if (validRequests.length === 0) return results;

  const cacheLookups = validRequests.map((req) => ({
    scorecardId: req.scorecardId,
    cip4Code: req.cip4,
  }));

  const cachedResults = await batchGetCachedEarnings(cacheLookups);
  const cacheMisses: Array<SchoolEarningsRequest & { cip4: string }> = [];

  for (const request of validRequests) {
    const cacheKey = makeCacheKey(request.scorecardId, request.cip4);
    const cached = cachedResults.get(cacheKey);
    if (cached) {
      results.set(request.schoolId, {
        schoolId: request.schoolId,
        scorecardId: request.scorecardId,
        majorName: request.majorName,
        earnings: cached,
        status: 'cached',
      });
    } else {
      cacheMisses.push(request);
    }
  }

  if (cacheMisses.length === 0) return results;

  const fetchResults = await Promise.all(
    cacheMisses.map(async (request) => {
      try {
        const apiResult = await getMajorEarnings(request.scorecardId, request.majorName);
        if (!apiResult || apiResult.medianEarnings === null) {
          return { request, earnings: null, status: 'not_found' as const };
        }

        const earnings: CachedEarnings = {
          scorecardId: request.scorecardId,
          cip4Code: request.cip4,
          cipTitle: request.majorName,
          ...mapMetricToFields(apiResult.earningsMetric, apiResult.medianEarnings),
          credentialLevel: 3,
          cachedAt: new Date(),
          fromCache: false,
        };

        return { request, earnings, status: 'fetched' as const };
      } catch (error) {
        console.warn(`Error fetching earnings for ${request.schoolId}:`, error);
        return { request, earnings: null, status: 'error' as const };
      }
    })
  );

  const toCache: Array<Omit<CachedEarnings, 'cachedAt' | 'fromCache'>> = [];

  for (const { request, earnings, status } of fetchResults) {
    results.set(request.schoolId, {
      schoolId: request.schoolId,
      scorecardId: request.scorecardId,
      majorName: request.majorName,
      earnings,
      status,
    });

    if (earnings && status === 'fetched') {
      const { cachedAt, fromCache, ...cacheEntry } = earnings;
      toCache.push(cacheEntry);
    }
  }

  if (toCache.length > 0) {
    batchSetCachedEarnings(toCache).catch((error) => {
      console.warn('Failed to batch cache earnings:', error);
    });
  }

  return results;
}

export async function fetchSingleSchoolEarnings(
  schoolId: string,
  scorecardId: string,
  majorName: string
): Promise<SchoolEarningsResult> {
  const results = await batchFetchEarnings([{ schoolId, scorecardId, majorName }]);
  return (
    results.get(schoolId) || {
      schoolId,
      scorecardId,
      majorName,
      earnings: null,
      status: 'error',
    }
  );
}

export { normalizeScorecardId };
