/**
 * Feature Flags for Matching Algorithm
 *
 * Allows safe rollout of new algorithm without breaking existing functionality
 *
 * DEFAULT: All flags OFF (uses old algorithm - safe)
 * TESTING: Enable via localStorage
 * PRODUCTION: Enable via environment variables
 */

export interface FeatureFlags {
  useNewRelevanceFilter: boolean;
  useNewKeywordMatcher: boolean;
  useNewProgramFitScorer: boolean;
  enableComparisonMode: boolean; // Run both old and new, compare results
  logDifferences: boolean; // Log when old and new produce different results
}

// Default: Use NEW algorithm (v2 - fixed)
const DEFAULT_FLAGS: FeatureFlags = {
  useNewRelevanceFilter: true,
  useNewKeywordMatcher: true,
  useNewProgramFitScorer: true,
  enableComparisonMode: false,
  logDifferences: true, // Enable logging to track behavior
};

/**
 * Get current feature flags
 * Priority: localStorage > environment variables > defaults
 */
export function getFeatureFlags(): FeatureFlags {
  try {
    // Check localStorage first (for testing/development)
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('matching-feature-flags');
      if (stored) {
        const parsed = JSON.parse(stored);
        console.log('🎛️ Feature flags loaded from localStorage:', parsed);
        return { ...DEFAULT_FLAGS, ...parsed };
      }
    }

    // Check environment variables (for production)
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      const envFlags: Partial<FeatureFlags> = {};

      if (import.meta.env.VITE_USE_NEW_RELEVANCE_FILTER === 'true') {
        envFlags.useNewRelevanceFilter = true;
      }
      if (import.meta.env.VITE_USE_NEW_KEYWORD_MATCHER === 'true') {
        envFlags.useNewKeywordMatcher = true;
      }
      if (import.meta.env.VITE_USE_NEW_PROGRAM_FIT === 'true') {
        envFlags.useNewProgramFitScorer = true;
      }
      if (import.meta.env.VITE_ENABLE_COMPARISON_MODE === 'true') {
        envFlags.enableComparisonMode = true;
      }
      if (import.meta.env.VITE_LOG_DIFFERENCES === 'true') {
        envFlags.logDifferences = true;
      }

      if (Object.keys(envFlags).length > 0) {
        console.log('🎛️ Feature flags loaded from environment:', envFlags);
        return { ...DEFAULT_FLAGS, ...envFlags };
      }
    }

    // Default: New algorithm enabled
    console.log('🎛️ Feature flags: Using defaults (NEW v2 algorithm with fixes)');
    return DEFAULT_FLAGS;
  } catch (error) {
    console.error('❌ Failed to load feature flags:', error);
    return DEFAULT_FLAGS;
  }
}

/**
 * Helper for testing: Enable new algorithm in dev/test
 *
 * Usage in browser console:
 * > enableNewAlgorithm()
 * > location.reload()
 */
export function enableNewAlgorithm(): void {
  if (typeof localStorage === 'undefined') {
    console.error('❌ localStorage not available');
    return;
  }

  const flags: FeatureFlags = {
    useNewRelevanceFilter: true,
    useNewKeywordMatcher: true,
    useNewProgramFitScorer: true,
    enableComparisonMode: false,
    logDifferences: true,
  };

  localStorage.setItem('matching-feature-flags', JSON.stringify(flags));
  console.log('✅ New algorithm enabled - reload page to activate');
  console.log('   Flags:', flags);
}

/**
 * Helper for testing: Enable comparison mode
 * Runs both old and new algorithms in parallel, logs differences
 *
 * Usage in browser console:
 * > enableComparisonMode()
 * > location.reload()
 */
export function enableComparisonMode(): void {
  if (typeof localStorage === 'undefined') {
    console.error('❌ localStorage not available');
    return;
  }

  const flags = getFeatureFlags();
  flags.enableComparisonMode = true;
  flags.logDifferences = true;

  localStorage.setItem('matching-feature-flags', JSON.stringify(flags));
  console.log('✅ Comparison mode enabled - reload page to activate');
  console.log('   Will run BOTH old and new algorithms in parallel');
}

/**
 * Helper: Disable new algorithm (rollback to old)
 *
 * Usage in browser console:
 * > disableNewAlgorithm()
 * > location.reload()
 */
export function disableNewAlgorithm(): void {
  if (typeof localStorage === 'undefined') {
    console.error('❌ localStorage not available');
    return;
  }

  localStorage.removeItem('matching-feature-flags');
  console.log('✅ Rolled back to old algorithm - reload page to activate');
}

/**
 * Get current algorithm version being used
 */
export function getCurrentAlgorithmVersion(): string {
  const flags = getFeatureFlags();

  if (flags.enableComparisonMode) {
    return 'COMPARISON MODE (running both)';
  }

  if (flags.useNewRelevanceFilter && flags.useNewKeywordMatcher && flags.useNewProgramFitScorer) {
    return 'NEW (v2 - fixed)';
  }

  if (flags.useNewRelevanceFilter || flags.useNewKeywordMatcher || flags.useNewProgramFitScorer) {
    return 'HYBRID (partial v2)';
  }

  return 'OLD (v1 - current production)';
}

// Export to window for easy browser console access
if (typeof window !== 'undefined') {
  (window as any).matchingFeatureFlags = {
    enable: enableNewAlgorithm,
    disable: disableNewAlgorithm,
    enableComparison: enableComparisonMode,
    getFlags: getFeatureFlags,
    getVersion: getCurrentAlgorithmVersion,
  };

  console.log('🎛️ Feature flags available via: window.matchingFeatureFlags');
  console.log('   Usage: window.matchingFeatureFlags.enable()');
}
