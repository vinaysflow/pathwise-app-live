import { supabase } from '../../lib/supabase';
import { StorageHelper } from '../../utils/storage';

interface CacheEntry<T> {
  data: T;
  cachedAt: number;
}

const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

const KNOWN_CACHE_PREFIXES = [
  'sync_profile_',
  'sync_applications_',
  'sync_goals_',
  'sync_assessments_',
  'sync_exploration_',
];

class SyncServiceImpl {
  /**
   * Write to Supabase first, then update localStorage cache on success.
   * Throws on DB failure -- never updates cache on a failed write.
   */
  async write<T extends Record<string, unknown>>(
    table: string,
    record: T,
    options: {
      onConflict?: string;
      cacheKey?: string;
      userId?: string;
    } = {},
  ): Promise<T> {
    const { onConflict = 'id', cacheKey } = options;

    const { data, error } = await supabase
      .from(table)
      .upsert(record, { onConflict, ignoreDuplicates: false })
      .select()
      .maybeSingle();

    if (error) {
      if (import.meta.env.DEV) {
        console.error(`[SyncService] write failed for table "${table}":`, error);
      }
      throw new Error(`SyncService.write failed: ${error.message}`);
    }

    const saved = (data ?? record) as T;

    if (cacheKey) {
      const entry: CacheEntry<T> = { data: saved, cachedAt: Date.now() };
      StorageHelper.save(cacheKey, entry);
    }

    return saved;
  }

  /**
   * Read a single record. Serves from localStorage cache when fresh,
   * falls back to Supabase on miss/stale, and degrades gracefully to
   * stale cache when Supabase is unreachable.
   */
  async read<T>(
    table: string,
    filter: { column: string; value: string },
    options: {
      cacheKey?: string;
      select?: string;
      maxAgeMs?: number;
    } = {},
  ): Promise<T | null> {
    const { cacheKey, select = '*', maxAgeMs = DEFAULT_TTL_MS } = options;

    if (cacheKey) {
      const cached = StorageHelper.load(cacheKey) as CacheEntry<T> | null;
      if (cached?.cachedAt && Date.now() - cached.cachedAt < maxAgeMs) {
        if (import.meta.env.DEV) {
          console.log(`[SyncService] cache hit for "${cacheKey}"`);
        }
        return cached.data;
      }
    }

    const { data, error } = await supabase
      .from(table)
      .select(select)
      .eq(filter.column, filter.value)
      .maybeSingle();

    if (error) {
      if (import.meta.env.DEV) {
        console.error(`[SyncService] read failed for table "${table}":`, error);
      }
      if (cacheKey) {
        const stale = StorageHelper.load(cacheKey) as CacheEntry<T> | null;
        return stale?.data ?? null;
      }
      return null;
    }

    if (data && cacheKey) {
      const entry: CacheEntry<T> = { data: data as T, cachedAt: Date.now() };
      StorageHelper.save(cacheKey, entry);
    }

    return (data as T) ?? null;
  }

  /**
   * Read a list of records. Same cache-first / fallback-to-stale pattern.
   */
  async readMany<T>(
    table: string,
    filter: { column: string; value: string },
    options: {
      cacheKey?: string;
      select?: string;
      orderBy?: { column: string; ascending: boolean };
      limit?: number;
    } = {},
  ): Promise<T[]> {
    const { cacheKey, select = '*', orderBy, limit } = options;

    if (cacheKey) {
      const cached = StorageHelper.load(cacheKey) as CacheEntry<T[]> | null;
      if (cached?.cachedAt && Date.now() - cached.cachedAt < DEFAULT_TTL_MS) {
        if (import.meta.env.DEV) {
          console.log(`[SyncService] cache hit for "${cacheKey}"`);
        }
        return cached.data;
      }
    }

    let query = supabase
      .from(table)
      .select(select)
      .eq(filter.column, filter.value);

    if (orderBy) {
      query = query.order(orderBy.column, { ascending: orderBy.ascending });
    }
    if (limit) {
      query = query.limit(limit);
    }

    const { data, error } = await query;

    if (error) {
      if (import.meta.env.DEV) {
        console.error(`[SyncService] readMany failed for table "${table}":`, error);
      }
      if (cacheKey) {
        const stale = StorageHelper.load(cacheKey) as CacheEntry<T[]> | null;
        return stale?.data ?? [];
      }
      return [];
    }

    const result = (data ?? []) as T[];

    if (cacheKey) {
      const entry: CacheEntry<T[]> = { data: result, cachedAt: Date.now() };
      StorageHelper.save(cacheKey, entry);
    }

    return result;
  }

  /** Force the next read for this key to go to Supabase. */
  invalidate(cacheKey: string): void {
    StorageHelper.remove(cacheKey);
  }

  /** Remove all SyncService-managed cache keys for a user (call on sign-out). */
  clearAll(userId: string): void {
    KNOWN_CACHE_PREFIXES.forEach((prefix) => StorageHelper.remove(`${prefix}${userId}`));
  }
}

export const syncService = new SyncServiceImpl();
