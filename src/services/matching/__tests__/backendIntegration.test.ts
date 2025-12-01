/**
 * Backend Integration Tests
 *
 * Tests that verify backend protection actually works when enabled
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calculateMatchScore, calculateMatchScoreSync } from '../MatchingService';
import { FeatureFlags } from '../../../config/featureFlags';
import * as matchingApi from '../../api/matchingApi';

// Mock the API module
vi.mock('../../api/matchingApi');

// Mock feature flags
vi.mock('../../../config/featureFlags', () => ({
  FeatureFlags: {
    useBackendScoring: 'frontend',
    isBackendScoringEnabled: false,
    isMirrorModeEnabled: false,
    isFrontendScoringEnabled: true,
  },
  getScoringModeDescription: () => 'Using frontend algorithms (default)'
}));

const mockStudent = {
  gpa: 3.8,
  satScore: 1400,
  major: 'Computer Science',
  homeState: 'CA',
};

const mockSchool = {
  id: '123',
  name: 'Test University',
  acceptance_rate: 0.15,
  sat_25th: 1300,
  sat_75th: 1500,
  gpa_25: 3.5,
  gpa_75: 4.0,
};

describe('Backend Integration - IP Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculateMatchScoreSync()', () => {
    it('should ALWAYS use frontend algorithms (no backend calls)', () => {
      const score = calculateMatchScoreSync(mockStudent, mockSchool);

      // Should return a number
      expect(typeof score).toBe('number');
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);

      // Should NEVER call backend
      expect(matchingApi.calculateMatchScoreBackendWithRetry).not.toHaveBeenCalled();
    });

    it('should work in synchronous contexts like Array.map()', () => {
      const schools = [mockSchool, mockSchool, mockSchool];

      // This should work without awaiting
      const scores = schools.map(school => calculateMatchScoreSync(mockStudent, school));

      expect(scores).toHaveLength(3);
      scores.forEach(score => {
        expect(typeof score).toBe('number');
      });
    });
  });

  describe('calculateMatchScore() with backend enabled', () => {
    beforeEach(() => {
      // Mock backend mode
      vi.mocked(FeatureFlags).useBackendScoring = 'backend';
      vi.mocked(FeatureFlags).isBackendScoringEnabled = true;

      // Mock successful backend response
      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        }
      });
    });

    it('should return a Promise when backend mode is enabled', async () => {
      const result = calculateMatchScore(mockStudent, mockSchool);

      // Should be a Promise
      expect(result).toBeInstanceOf(Promise);

      const score = await result;
      expect(typeof score).toBe('number');
    });

    it('should call backend API when enabled', async () => {
      await calculateMatchScore(mockStudent, mockSchool);

      // Should have called backend
      expect(matchingApi.calculateMatchScoreBackendWithRetry).toHaveBeenCalledWith(
        mockStudent,
        mockSchool
      );
    });

    it('should fallback to frontend if backend fails', async () => {
      // Mock backend failure
      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockRejectedValue(
        new Error('Backend unavailable')
      );

      const score = await calculateMatchScore(mockStudent, mockSchool);

      // Should still return a valid score (frontend fallback)
      expect(typeof score).toBe('number');
      expect(score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('calculateMatchScore() with frontend mode', () => {
    beforeEach(() => {
      // Mock frontend mode
      vi.mocked(FeatureFlags).useBackendScoring = 'frontend';
      vi.mocked(FeatureFlags).isBackendScoringEnabled = false;
    });

    it('should return a number directly (not a Promise)', () => {
      const result = calculateMatchScore(mockStudent, mockSchool);

      // Should be a number, not a Promise
      expect(typeof result).toBe('number');
      expect(result).toBeGreaterThanOrEqual(0);
    });

    it('should NOT call backend API', () => {
      calculateMatchScore(mockStudent, mockSchool);

      expect(matchingApi.calculateMatchScoreBackendWithRetry).not.toHaveBeenCalled();
    });
  });
});

describe('IP Protection Strategy', () => {
  it('should document which contexts use backend vs frontend', () => {
    const strategy = {
      // WHERE BACKEND PROTECTION MATTERS (IP protected)
      protected: [
        'ResultsPage.runMatching() - Main matching with 2000+ schools',
        'Full profile matching with all data',
      ],

      // WHERE FRONTEND IS ACCEPTABLE (less sensitive)
      frontend: [
        'InstantMatchPreview - Quick preview with 10-15 schools',
        'useMatching hook - Preview contexts in useMemo',
        'Test/development contexts',
      ],
    };

    // This test documents the strategy
    expect(strategy.protected.length).toBeGreaterThan(0);
    expect(strategy.frontend.length).toBeGreaterThan(0);
  });
});
