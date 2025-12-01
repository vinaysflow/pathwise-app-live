/**
 * Feature Flags Configuration
 *
 * Centralized feature flag management for safe backend migration.
 * Allows toggling between frontend and backend implementations with zero downtime.
 */

export type ScoringMode = 'frontend' | 'backend' | 'mirror';

/**
 * Feature flag configuration
 */
export const FeatureFlags = {
  /**
   * Backend Scoring Mode
   *
   * Controls which scoring algorithm implementation to use:
   * - 'frontend': Use frontend algorithms (default, safest)
   * - 'backend': Use Supabase Edge Functions (IP protection)
   * - 'mirror': Run both and compare (validation mode)
   *
   * Environment variable: VITE_USE_BACKEND_SCORING
   */
  get useBackendScoring(): ScoringMode {
    const mode = import.meta.env.VITE_USE_BACKEND_SCORING as ScoringMode;
    return mode || 'frontend';
  },

  /**
   * Check if backend scoring is enabled
   */
  get isBackendScoringEnabled(): boolean {
    return this.useBackendScoring === 'backend';
  },

  /**
   * Check if mirror mode is enabled (run both frontend and backend)
   */
  get isMirrorModeEnabled(): boolean {
    return this.useBackendScoring === 'mirror';
  },

  /**
   * Check if frontend scoring is enabled
   */
  get isFrontendScoringEnabled(): boolean {
    return this.useBackendScoring === 'frontend' || this.isMirrorModeEnabled;
  },
} as const;

/**
 * Get scoring mode description for logging/debugging
 */
export function getScoringModeDescription(): string {
  const mode = FeatureFlags.useBackendScoring;

  switch (mode) {
    case 'frontend':
      return 'Using frontend algorithms (default)';
    case 'backend':
      return 'Using backend Edge Functions (IP protected)';
    case 'mirror':
      return 'Running both frontend and backend for validation';
    default:
      return `Unknown mode: ${mode}`;
  }
}
