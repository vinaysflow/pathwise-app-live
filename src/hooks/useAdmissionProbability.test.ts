/**
 * useAdmissionProbability Hook Tests
 * Phase 2.1: React Hooks Layer
 *
 * Following TDD: These tests will FAIL until we implement the hook
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useAdmissionProbability } from './useAdmissionProbability';
import { AdmissionProbabilityService } from '../services/matching/AdmissionProbabilityService';

// Mock the service
vi.mock('../services/matching/AdmissionProbabilityService');

describe('useAdmissionProbability', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('single school calculation', () => {
    it('should start with loading state', () => {
      const { result } = renderHook(() =>
        useAdmissionProbability({
          gpa: 3.7,
          sat_score: 1350,
        }, 'Stanford University')
      );

      expect(result.current.loading).toBe(true);
      expect(result.current.data).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it('should fetch and return admission probability', async () => {
      const mockResult = {
        probability: 0.15,
        category: 'reach',
        factors: { gpa: 1.2, testScore: 1.3, base: 0.04 },
        metadata: { gpaDataSource: 'real', testScoreDataSource: 'sat', schoolName: 'Stanford University' },
        schoolName: 'Stanford University'
      };

      vi.mocked(AdmissionProbabilityService.calculateForSchool).mockResolvedValue(mockResult);

      const { result } = renderHook(() =>
        useAdmissionProbability({
          gpa: 3.7,
          sat_score: 1350,
        }, 'Stanford University')
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockResult);
      expect(result.current.error).toBeNull();
    });

    it('should handle errors gracefully', async () => {
      const mockError = new Error('Network error');
      vi.mocked(AdmissionProbabilityService.calculateForSchool).mockRejectedValue(mockError);

      const { result } = renderHook(() =>
        useAdmissionProbability({
          gpa: 3.7,
          sat_score: 1350,
        }, 'Stanford University')
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toBeNull();
      expect(result.current.error).toBe(mockError);
    });

    it('should not fetch when userProfile is null', () => {
      const { result } = renderHook(() =>
        useAdmissionProbability(null, 'Stanford University')
      );

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
      expect(AdmissionProbabilityService.calculateForSchool).not.toHaveBeenCalled();
    });

    it('should not fetch when schoolName is empty', () => {
      const { result } = renderHook(() =>
        useAdmissionProbability({
          gpa: 3.7,
          sat_score: 1350,
        }, '')
      );

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
      expect(AdmissionProbabilityService.calculateForSchool).not.toHaveBeenCalled();
    });

    it('should refetch when inputs change', async () => {
      const mockResult1 = {
        probability: 0.15,
        category: 'reach',
        factors: { gpa: 1.2, testScore: 1.3, base: 0.04 },
        metadata: { gpaDataSource: 'real', testScoreDataSource: 'sat', schoolName: 'Stanford University' },
        schoolName: 'Stanford University'
      };

      const mockResult2 = {
        probability: 0.75,
        category: 'match',
        factors: { gpa: 1.5, testScore: 1.4, base: 0.55 },
        metadata: { gpaDataSource: 'real', testScoreDataSource: 'sat', schoolName: 'UCLA' },
        schoolName: 'UCLA'
      };

      vi.mocked(AdmissionProbabilityService.calculateForSchool)
        .mockResolvedValueOnce(mockResult1)
        .mockResolvedValueOnce(mockResult2);

      const { result, rerender } = renderHook(
        ({ userProfile, schoolName }) => useAdmissionProbability(userProfile, schoolName),
        {
          initialProps: {
            userProfile: { gpa: 3.7, sat_score: 1350 },
            schoolName: 'Stanford University'
          }
        }
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockResult1);

      // Change school
      rerender({
        userProfile: { gpa: 3.7, sat_score: 1350 },
        schoolName: 'UCLA'
      });

      await waitFor(() => {
        expect(result.current.data).toEqual(mockResult2);
      });

      expect(AdmissionProbabilityService.calculateForSchool).toHaveBeenCalledTimes(2);
    });
  });

  describe('cleanup', () => {
    it('should cleanup on unmount', async () => {
      const mockResult = {
        probability: 0.15,
        category: 'reach',
        factors: { gpa: 1.2, testScore: 1.3, base: 0.04 },
        metadata: { gpaDataSource: 'real', testScoreDataSource: 'sat', schoolName: 'Stanford University' },
        schoolName: 'Stanford University'
      };

      vi.mocked(AdmissionProbabilityService.calculateForSchool).mockResolvedValue(mockResult);

      const { unmount } = renderHook(() =>
        useAdmissionProbability({
          gpa: 3.7,
          sat_score: 1350,
        }, 'Stanford University')
      );

      unmount();

      // Should not throw or cause memory leaks
      expect(true).toBe(true);
    });
  });
});
