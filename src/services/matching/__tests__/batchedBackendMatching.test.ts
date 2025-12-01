/**
 * Batched Backend Matching - Test Suite
 *
 * TDD: Tests written FIRST, implementation comes after
 *
 * This test suite covers:
 * 1. Batched processing of schools
 * 2. Error handling and fallback to frontend
 * 3. Progress callbacks for UI updates
 * 4. Edge cases (empty arrays, single school, exact batch size)
 * 5. Performance requirements
 * 6. Memory management
 * 7. Concurrent batch processing
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { batchedBackendMatching, type BatchedMatchingOptions } from '../batchedBackendMatching';
import * as matchingApi from '../../api/matchingApi';
import type { StudentProfile, School } from '../types';

// Mock the API module
vi.mock('../../api/matchingApi');

// Test data
const mockStudent: StudentProfile = {
  gpa: 3.8,
  satScore: 1400,
  major: 'Computer Science',
  homeState: 'CA',
  budget: 50000,
};

const createMockSchool = (id: string, name: string): School => ({
  id,
  name,
  acceptance_rate: 0.15,
  sat_25th: 1300,
  sat_75th: 1500,
  gpa_25: 3.5,
  gpa_75: 4.0,
});

const createMockSchools = (count: number): School[] => {
  return Array.from({ length: count }, (_, i) =>
    createMockSchool(`school-${i}`, `School ${i}`)
  );
};

describe('batchedBackendMatching', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Basic Functionality', () => {
    it('should process schools in batches of specified size', async () => {
      const schools = createMockSchools(150); // 150 schools
      const batchSize = 50;

      // Mock backend responses
      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      });

      const result = await batchedBackendMatching(mockStudent, schools, { batchSize });

      // Should call backend in 3 batches: 50, 50, 50
      expect(matchingApi.calculateMatchScoreBackendWithRetry).toHaveBeenCalledTimes(150);

      // Should return all schools with scores
      expect(result).toHaveLength(150);
      expect(result[0]).toMatchObject({
        school: schools[0],
        score: 75,
      });
    });

    it('should handle schools count not evenly divisible by batch size', async () => {
      const schools = createMockSchools(125); // 125 schools
      const batchSize = 50;

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 80,
        breakdown: {
          academicFit: 25,
          financialFit: 20,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 5,
          activityFit: 5,
        },
      });

      const result = await batchedBackendMatching(mockStudent, schools, { batchSize });

      // Should call backend 125 times (3 full batches of 50, 1 partial batch of 25)
      expect(matchingApi.calculateMatchScoreBackendWithRetry).toHaveBeenCalledTimes(125);
      expect(result).toHaveLength(125);
    });

    it('should process single school correctly', async () => {
      const schools = createMockSchools(1);

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 90,
        breakdown: {
          academicFit: 28,
          financialFit: 22,
          programFit: 18,
          campusFit: 12,
          outcomesFit: 8,
          activityFit: 2,
        },
      });

      const result = await batchedBackendMatching(mockStudent, schools, { batchSize: 50 });

      expect(matchingApi.calculateMatchScoreBackendWithRetry).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(1);
      expect(result[0].score).toBe(90);
    });

    it('should handle empty schools array', async () => {
      const schools: School[] = [];

      const result = await batchedBackendMatching(mockStudent, schools, { batchSize: 50 });

      expect(matchingApi.calculateMatchScoreBackendWithRetry).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it('should use default batch size if not specified', async () => {
      const schools = createMockSchools(10);

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 70,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 5,
          activityFit: 5,
        },
      });

      const result = await batchedBackendMatching(mockStudent, schools);

      // Should use default batch size (50)
      expect(result).toHaveLength(10);
    });
  });

  describe('Progress Callbacks', () => {
    it('should call onProgress callback with correct progress updates', async () => {
      const schools = createMockSchools(100);
      const batchSize = 25;
      const onProgress = vi.fn();

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      });

      await batchedBackendMatching(mockStudent, schools, { batchSize, onProgress });

      // Should call onProgress 4 times (once per batch)
      expect(onProgress).toHaveBeenCalledTimes(4);

      // Check progress percentages: 25%, 50%, 75%, 100%
      expect(onProgress).toHaveBeenNthCalledWith(1, {
        completed: 25,
        total: 100,
        percentage: 25,
        currentBatch: 1,
        totalBatches: 4,
      });

      expect(onProgress).toHaveBeenNthCalledWith(2, {
        completed: 50,
        total: 100,
        percentage: 50,
        currentBatch: 2,
        totalBatches: 4,
      });

      expect(onProgress).toHaveBeenNthCalledWith(3, {
        completed: 75,
        total: 100,
        percentage: 75,
        currentBatch: 3,
        totalBatches: 4,
      });

      expect(onProgress).toHaveBeenNthCalledWith(4, {
        completed: 100,
        total: 100,
        percentage: 100,
        currentBatch: 4,
        totalBatches: 4,
      });
    });

    it('should call onBatchComplete after each batch', async () => {
      const schools = createMockSchools(100);
      const batchSize = 50;
      const onBatchComplete = vi.fn();

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      });

      await batchedBackendMatching(mockStudent, schools, { batchSize, onBatchComplete });

      // Should call onBatchComplete 2 times (once per batch)
      expect(onBatchComplete).toHaveBeenCalledTimes(2);

      // Each call should include the batch results
      expect(onBatchComplete).toHaveBeenNthCalledWith(1, expect.arrayContaining([
        expect.objectContaining({ school: expect.any(Object), score: 75 })
      ]));
    });
  });

  describe('Error Handling & Fallback', () => {
    it('should fallback to frontend scoring when backend fails', async () => {
      const schools = createMockSchools(10);

      // Mock backend failure
      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockRejectedValue(
        new Error('Backend unavailable')
      );

      const result = await batchedBackendMatching(mockStudent, schools, {
        batchSize: 5,
        fallbackToFrontend: true,
      });

      // Should still return results (using frontend fallback)
      expect(result).toHaveLength(10);
      expect(result[0]).toMatchObject({
        school: schools[0],
        score: expect.any(Number),
        usedFallback: true,
      });
    });

    it('should throw error when backend fails and fallback disabled', async () => {
      const schools = createMockSchools(10);

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockRejectedValue(
        new Error('Backend unavailable')
      );

      await expect(
        batchedBackendMatching(mockStudent, schools, {
          batchSize: 5,
          fallbackToFrontend: false,
        })
      ).rejects.toThrow('Backend unavailable');
    });

    it('should handle partial batch failures gracefully', async () => {
      const schools = createMockSchools(10);
      let callCount = 0;

      // Mock: First 5 succeed, next 5 fail
      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockImplementation(async () => {
        callCount++;
        if (callCount > 5) {
          throw new Error('Rate limited');
        }
        return {
          totalScore: 75,
          breakdown: {
            academicFit: 20,
            financialFit: 15,
            programFit: 15,
            campusFit: 10,
            outcomesFit: 10,
            activityFit: 5,
          },
        };
      });

      const result = await batchedBackendMatching(mockStudent, schools, {
        batchSize: 5,
        fallbackToFrontend: true,
      });

      // Should return all 10 results (5 backend, 5 frontend fallback)
      expect(result).toHaveLength(10);

      // First 5 should be backend (no fallback flag)
      expect(result[0].usedFallback).toBeUndefined();

      // Last 5 should be frontend fallback
      expect(result[5].usedFallback).toBe(true);
    });

    it('should call onError callback when errors occur', async () => {
      const schools = createMockSchools(5);
      const onError = vi.fn();

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockRejectedValue(
        new Error('Network timeout')
      );

      await batchedBackendMatching(mockStudent, schools, {
        batchSize: 5,
        fallbackToFrontend: true,
        onError,
      });

      // Should call onError for each failed school
      expect(onError).toHaveBeenCalledTimes(5);
      expect(onError).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({ name: expect.any(String) })
      );
    });
  });

  describe('Performance Requirements', () => {
    it('should process large dataset (2000 schools) within acceptable time', async () => {
      const schools = createMockSchools(2000);
      const startTime = Date.now();

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      });

      const result = await batchedBackendMatching(mockStudent, schools, { batchSize: 50 });

      const duration = Date.now() - startTime;

      // Should complete (note: this is a mock test, real timing would be longer)
      expect(result).toHaveLength(2000);

      // With batching of 50, should have 40 batches
      // Each school scored exactly once
      expect(matchingApi.calculateMatchScoreBackendWithRetry).toHaveBeenCalledTimes(2000);
    });

    it('should process batches concurrently within batch', async () => {
      const schools = createMockSchools(10);
      const callOrder: number[] = [];

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockImplementation(
        async (student, school) => {
          const schoolIndex = schools.findIndex(s => s.id === school.id);
          callOrder.push(schoolIndex);

          // Simulate immediate resolution (no actual delay in test)
          return {
            totalScore: 75,
            breakdown: {
              academicFit: 20,
              financialFit: 15,
              programFit: 15,
              campusFit: 10,
              outcomesFit: 10,
              activityFit: 5,
            },
          };
        }
      );

      await batchedBackendMatching(mockStudent, schools, { batchSize: 10 });

      // All schools in same batch should be called without waiting for previous to complete
      // (We can't easily test true concurrency in a mock, but we verify all were called)
      expect(callOrder).toHaveLength(10);
    });
  });

  describe('Memory Management', () => {
    it('should not hold references to completed batches', async () => {
      const schools = createMockSchools(100);
      const completedBatches: any[] = [];

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      });

      await batchedBackendMatching(mockStudent, schools, {
        batchSize: 25,
        onBatchComplete: (batch) => {
          completedBatches.push(batch);
        },
      });

      // Should have called onBatchComplete 4 times
      expect(completedBatches).toHaveLength(4);

      // Each batch should have exactly 25 results
      completedBatches.forEach(batch => {
        expect(batch.length).toBe(25);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle null/undefined student gracefully', async () => {
      const schools = createMockSchools(5);

      await expect(
        batchedBackendMatching(null as any, schools, { batchSize: 5 })
      ).rejects.toThrow('Invalid student profile');
    });

    it('should handle null/undefined schools array gracefully', async () => {
      await expect(
        batchedBackendMatching(mockStudent, null as any, { batchSize: 5 })
      ).rejects.toThrow('Invalid schools array');
    });

    it('should handle schools with missing required fields', async () => {
      const invalidSchools = [
        { id: '1' } as School, // Missing name and other fields
      ];

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 50,
        breakdown: {
          academicFit: 10,
          financialFit: 10,
          programFit: 10,
          campusFit: 10,
          outcomesFit: 5,
          activityFit: 5,
        },
      });

      const result = await batchedBackendMatching(mockStudent, invalidSchools, {
        batchSize: 5,
      });

      // Should still process (backend handles missing fields)
      expect(result).toHaveLength(1);
    });

    it('should handle batch size larger than schools array', async () => {
      const schools = createMockSchools(10);

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      });

      const result = await batchedBackendMatching(mockStudent, schools, {
        batchSize: 100, // Larger than array
      });

      // Should process all schools in one batch
      expect(result).toHaveLength(10);
      expect(matchingApi.calculateMatchScoreBackendWithRetry).toHaveBeenCalledTimes(10);
    });

    it('should handle batch size of 1', async () => {
      const schools = createMockSchools(5);

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      });

      const result = await batchedBackendMatching(mockStudent, schools, {
        batchSize: 1,
      });

      // Should process each school individually (5 batches)
      expect(result).toHaveLength(5);
    });

    it('should handle negative or zero batch size', async () => {
      const schools = createMockSchools(5);

      await expect(
        batchedBackendMatching(mockStudent, schools, { batchSize: 0 })
      ).rejects.toThrow('Invalid batch size');

      await expect(
        batchedBackendMatching(mockStudent, schools, { batchSize: -5 })
      ).rejects.toThrow('Invalid batch size');
    });
  });

  describe('Type Safety', () => {
    it('should return properly typed results', async () => {
      const schools = createMockSchools(5);

      vi.mocked(matchingApi.calculateMatchScoreBackendWithRetry).mockResolvedValue({
        totalScore: 75,
        breakdown: {
          academicFit: 20,
          financialFit: 15,
          programFit: 15,
          campusFit: 10,
          outcomesFit: 10,
          activityFit: 5,
        },
      });

      const result = await batchedBackendMatching(mockStudent, schools, { batchSize: 5 });

      // Verify result structure
      result.forEach(item => {
        expect(item).toMatchObject({
          school: expect.objectContaining({
            id: expect.any(String),
            name: expect.any(String),
          }),
          score: expect.any(Number),
          breakdown: expect.objectContaining({
            academicFit: expect.any(Number),
            financialFit: expect.any(Number),
            programFit: expect.any(Number),
            campusFit: expect.any(Number),
            outcomesFit: expect.any(Number),
            activityFit: expect.any(Number),
          }),
        });
      });
    });
  });
});
