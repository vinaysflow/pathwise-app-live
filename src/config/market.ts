export type Market = 'us' | 'india';

/**
 * Market configuration
 *
 * This is intentionally small and deterministic:
 * - Uses build-time env var `VITE_MARKET`
 * - Defaults to 'us' to preserve current behavior
 */
export const MarketConfig = {
  get market(): Market {
    const raw = String(import.meta.env.VITE_MARKET || '').trim().toLowerCase();
    if (raw === 'india') return 'india';
    return 'us';
  },

  get isIndia(): boolean {
    return this.market === 'india';
  },

  get isUS(): boolean {
    return this.market === 'us';
  },
} as const;

