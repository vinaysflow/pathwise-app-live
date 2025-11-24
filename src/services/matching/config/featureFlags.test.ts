/**
 * Feature Flags Tests
 *
 * Validates feature flag system works correctly
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getFeatureFlags,
  enableNewAlgorithm,
  disableNewAlgorithm,
  enableComparisonMode,
  getCurrentAlgorithmVersion,
} from './featureFlags';

describe('Feature Flags System', () => {
  // Mock localStorage for testing
  let localStorageMock: { [key: string]: string } = {};

  beforeEach(() => {
    // Setup localStorage mock
    localStorageMock = {};

    global.localStorage = {
      getItem: vi.fn((key: string) => localStorageMock[key] || null),
      setItem: vi.fn((key: string, value: string) => {
        localStorageMock[key] = value;
      }),
      removeItem: vi.fn((key: string) => {
        delete localStorageMock[key];
      }),
      clear: vi.fn(() => {
        localStorageMock = {};
      }),
      length: 0,
      key: vi.fn(),
    } as Storage;
  });

  afterEach(() => {
    localStorageMock = {};
  });

  describe('Default Behavior (V2 Enabled)', () => {
    it('should return NEW v2 algorithm enabled by default', () => {
      const flags = getFeatureFlags();

      // V2 algorithm is now enabled by default (production reality)
      expect(flags.useNewRelevanceFilter).toBe(true);
      expect(flags.useNewKeywordMatcher).toBe(true);
      expect(flags.useNewProgramFitScorer).toBe(true);
      expect(flags.enableComparisonMode).toBe(false);
      expect(flags.logDifferences).toBe(true); // Logging enabled for monitoring
    });

    it('should use NEW v2 algorithm by default', () => {
      const version = getCurrentAlgorithmVersion();
      expect(version).toContain('NEW');
    });
  });

  describe('Enable New Algorithm', () => {
    it('should enable new algorithm when requested', () => {
      enableNewAlgorithm();
      const flags = getFeatureFlags();

      expect(flags.useNewRelevanceFilter).toBe(true);
      expect(flags.useNewKeywordMatcher).toBe(true);
      expect(flags.useNewProgramFitScorer).toBe(true);
      expect(flags.logDifferences).toBe(true);
    });

    it('should persist flags to localStorage', () => {
      enableNewAlgorithm();

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'matching-feature-flags',
        expect.stringContaining('useNewRelevanceFilter')
      );
    });

    it('should show NEW version when all flags enabled', () => {
      enableNewAlgorithm();
      const version = getCurrentAlgorithmVersion();

      expect(version).toContain('NEW');
    });
  });

  describe('Disable New Algorithm (Rollback)', () => {
    it('should rollback to default flags (which is V2)', () => {
      // First enable with custom flags
      enableNewAlgorithm();
      let flags = getFeatureFlags();
      expect(flags.useNewRelevanceFilter).toBe(true);

      // Then disable (removes localStorage, falls back to DEFAULT_FLAGS)
      disableNewAlgorithm();
      flags = getFeatureFlags();

      // After "rollback", we get DEFAULT_FLAGS which has V2 enabled
      // This is production behavior - V2 is the default, stable algorithm
      expect(flags.useNewRelevanceFilter).toBe(true);
    });

    it('should remove flags from localStorage', () => {
      enableNewAlgorithm();
      disableNewAlgorithm();

      expect(localStorage.removeItem).toHaveBeenCalledWith('matching-feature-flags');
    });
  });

  describe('Comparison Mode', () => {
    it('should enable comparison mode', () => {
      enableComparisonMode();
      const flags = getFeatureFlags();

      expect(flags.enableComparisonMode).toBe(true);
      expect(flags.logDifferences).toBe(true);
    });

    it('should show COMPARISON version when enabled', () => {
      enableComparisonMode();
      const version = getCurrentAlgorithmVersion();

      expect(version).toContain('COMPARISON');
    });
  });

  describe('Partial Enablement (Hybrid)', () => {
    it('should support partial flag enablement', () => {
      // Enable only relevance filter
      const partialFlags = {
        useNewRelevanceFilter: true,
        useNewKeywordMatcher: false,
        useNewProgramFitScorer: false,
        enableComparisonMode: false,
        logDifferences: false,
      };

      localStorage.setItem('matching-feature-flags', JSON.stringify(partialFlags));

      const flags = getFeatureFlags();
      expect(flags.useNewRelevanceFilter).toBe(true);
      expect(flags.useNewKeywordMatcher).toBe(false);
    });

    it('should show HYBRID version when partially enabled', () => {
      const partialFlags = {
        useNewRelevanceFilter: true,
        useNewKeywordMatcher: false,
        useNewProgramFitScorer: false,
        enableComparisonMode: false,
        logDifferences: false,
      };

      localStorage.setItem('matching-feature-flags', JSON.stringify(partialFlags));

      const version = getCurrentAlgorithmVersion();
      expect(version).toContain('HYBRID');
    });
  });

  describe('localStorage Priority', () => {
    it('should prioritize localStorage over defaults', () => {
      const customFlags = {
        useNewRelevanceFilter: true,
        useNewKeywordMatcher: true,
        useNewProgramFitScorer: false,
        enableComparisonMode: false,
        logDifferences: true,
      };

      localStorage.setItem('matching-feature-flags', JSON.stringify(customFlags));

      const flags = getFeatureFlags();
      expect(flags.useNewRelevanceFilter).toBe(true);
      expect(flags.useNewKeywordMatcher).toBe(true);
      expect(flags.useNewProgramFitScorer).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid JSON gracefully', () => {
      localStorage.setItem('matching-feature-flags', 'invalid-json');

      const flags = getFeatureFlags();

      // Should return defaults on error (V2 enabled by default)
      expect(flags.useNewRelevanceFilter).toBe(true);
    });

    it('should handle missing localStorage gracefully', () => {
      // Temporarily remove localStorage
      const originalLocalStorage = global.localStorage;
      (global as any).localStorage = undefined;

      const flags = getFeatureFlags();

      // Should return defaults (V2 enabled by default)
      expect(flags.useNewRelevanceFilter).toBe(true);

      // Restore
      global.localStorage = originalLocalStorage;
    });
  });

  describe('Safety Guarantees', () => {
    it('should safely fallback to default flags (V2) if storage access fails', () => {
      // Simulate failure
      global.localStorage = {
        getItem: vi.fn(() => {
          throw new Error('Storage error');
        }),
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
        length: 0,
        key: vi.fn(),
      } as Storage;

      const flags = getFeatureFlags();

      // Should safely fallback to DEFAULT_FLAGS (V2 enabled)
      // This is production behavior - V2 is the tested, stable algorithm
      expect(flags.useNewRelevanceFilter).toBe(true);
      expect(flags.useNewKeywordMatcher).toBe(true);
      expect(flags.useNewProgramFitScorer).toBe(true);
    });
  });
});
