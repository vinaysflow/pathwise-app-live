// MOBILE-READY: Platform-agnostic cache layer (no DOM/browser APIs)

import { supabase } from '../lib/supabase';
import { getScorecard4DigitCIP } from '../utils/cipLookup';

/**
 * Circuit-breaker: if the program_earnings_cache table is missing or
 * returns a 400/42P01 error, disable all cache queries for this session
 * to stop spamming the console with repeated 400 Bad Request errors.
 */
let cacheTableAvailable = true;

export interface CachedEarnings {
  scorecardId: string;
  cip4Code: string;
  cipTitle: string;
  medianEarnings1yr?: number;
  medianEarnings4yr?: number;
  medianEarnings5yr?: number;
  percentEmployed?: number;
  medianDebt?: number;
  monthlyDebtPayment?: number;
  completersCount?: number;
  credentialLevel: number;
  cachedAt: Date;
  fromCache: boolean;
}

export interface CacheLookupKey {
  scorecardId: string;
  cip4Code: string;
}

/**
 * Get earnings from cache for a single school+major
 * Returns null if not in cache or expired
 */
export async function getCachedEarnings(
  scorecardId: string,
  majorName: string,
  credentialLevel: number = 3
): Promise<CachedEarnings | null> {
  if (!cacheTableAvailable) return null;

  const cip4 = getScorecard4DigitCIP(majorName);
  if (!cip4) return null;

  const { data, error } = await supabase
    .from('program_earnings_cache')
    .select('*')
    .eq('scorecard_id', scorecardId)
    .eq('cip4_code', cip4)
    .eq('credential_level', credentialLevel)
    .gt('expires_at', new Date().toISOString())
    .single();

  if (error) {
    cacheTableAvailable = false;
    return null;
  }
  if (!data) return null;

  return mapCacheRowToEarnings(data, true);
}

/**
 * Batch get earnings from cache for multiple school+program combinations
 */
export async function batchGetCachedEarnings(
  lookups: CacheLookupKey[],
  credentialLevel: number = 3
): Promise<Map<string, CachedEarnings>> {
  if (!cacheTableAvailable) return new Map();
  if (lookups.length === 0) return new Map();

  const conditions = lookups.map(
    (l) => `(scorecard_id.eq.${l.scorecardId},cip4_code.eq.${l.cip4Code})`
  );

  const { data, error } = await supabase
    .from('program_earnings_cache')
    .select('*')
    .eq('credential_level', credentialLevel)
    .gt('expires_at', new Date().toISOString())
    .or(conditions.join(','));

  if (error) {
    cacheTableAvailable = false;
    return new Map();
  }
  if (!data) return new Map();

  const result = new Map<string, CachedEarnings>();
  for (const row of data) {
    const key = makeCacheKey(row.scorecard_id, row.cip4_code);
    result.set(key, mapCacheRowToEarnings(row, true));
  }

  return result;
}

/**
 * Save earnings to cache
 */
export async function setCachedEarnings(
  earnings: Omit<CachedEarnings, 'cachedAt' | 'fromCache'>,
  ttlDays: number = 30
): Promise<void> {
  if (!cacheTableAvailable) return;

  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString();

  const { error } = await supabase
    .from('program_earnings_cache')
    .upsert(
      {
        scorecard_id: earnings.scorecardId,
        cip4_code: earnings.cip4Code,
        cip_title: earnings.cipTitle,
        median_earnings_1yr: earnings.medianEarnings1yr,
        median_earnings_4yr: earnings.medianEarnings4yr,
        median_earnings_5yr: earnings.medianEarnings5yr,
        percent_employed: earnings.percentEmployed,
        median_debt: earnings.medianDebt,
        monthly_debt_payment: earnings.monthlyDebtPayment,
        completers_count: earnings.completersCount,
        credential_level: earnings.credentialLevel,
        cached_at: new Date().toISOString(),
        expires_at: expiresAt,
      },
      { onConflict: 'scorecard_id,cip4_code,credential_level' }
    );

  if (error) {
    cacheTableAvailable = false;
    console.warn('Failed to cache earnings:', error);
  }
}

/**
 * Batch save multiple earnings to cache
 */
export async function batchSetCachedEarnings(
  earningsArray: Omit<CachedEarnings, 'cachedAt' | 'fromCache'>[],
  ttlDays: number = 30
): Promise<void> {
  if (!cacheTableAvailable) return;
  if (earningsArray.length === 0) return;

  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString();
  const rows = earningsArray.map((earnings) => ({
    scorecard_id: earnings.scorecardId,
    cip4_code: earnings.cip4Code,
    cip_title: earnings.cipTitle,
    median_earnings_1yr: earnings.medianEarnings1yr,
    median_earnings_4yr: earnings.medianEarnings4yr,
    median_earnings_5yr: earnings.medianEarnings5yr,
    percent_employed: earnings.percentEmployed,
    median_debt: earnings.medianDebt,
    monthly_debt_payment: earnings.monthlyDebtPayment,
    completers_count: earnings.completersCount,
    credential_level: earnings.credentialLevel,
    cached_at: new Date().toISOString(),
    expires_at: expiresAt,
  }));

  const { error } = await supabase
    .from('program_earnings_cache')
    .upsert(rows, { onConflict: 'scorecard_id,cip4_code,credential_level' });

  if (error) {
    cacheTableAvailable = false;
    console.warn('Failed to batch cache earnings:', error);
  }
}

function mapCacheRowToEarnings(row: any, fromCache: boolean): CachedEarnings {
  return {
    scorecardId: row.scorecard_id,
    cip4Code: row.cip4_code,
    cipTitle: row.cip_title || '',
    medianEarnings1yr: row.median_earnings_1yr ?? undefined,
    medianEarnings4yr: row.median_earnings_4yr ?? undefined,
    medianEarnings5yr: row.median_earnings_5yr ?? undefined,
    percentEmployed: row.percent_employed ?? undefined,
    medianDebt: row.median_debt ?? undefined,
    monthlyDebtPayment: row.monthly_debt_payment ?? undefined,
    completersCount: row.completers_count ?? undefined,
    credentialLevel: row.credential_level ?? 3,
    cachedAt: row.cached_at ? new Date(row.cached_at) : new Date(),
    fromCache,
  };
}

export function makeCacheKey(scorecardId: string, cip4Code: string): string {
  return `${scorecardId}:${cip4Code}`;
}
