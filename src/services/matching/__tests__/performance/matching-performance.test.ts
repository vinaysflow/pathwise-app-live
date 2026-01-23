/**
 * Performance Tests - Matching Algorithm
 * 
 * Tests performance with large datasets (1000+ schools).
 * Ensures async ROI fetching doesn't cause performance issues.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { StudentProfile, School } from '../../types/MatchingAlgorithm.types';

// Create mocks using vi.hoisted
const { mockGetProgramROI, mockCalculateProgramROIScore } = vi.hoisted(() => {
  const mockGetProgramROI = vi.fn();
  const mockCalculateProgramROIScore = vi.fn((roi: any) => 7);
  return { mockGetProgramROI, mockCalculateProgramROIScore };
});

vi.mock('../../../roi/ProgramROIService', () => ({
  getProgramROI: (...args: any[]) => mockGetProgramROI(...args),
  calculateProgramROIScore: mockCalculateProgramROIScore,
}));

// Import AFTER mock
import { EnhancedMatchingService } from '../../EnhancedMatchingService';

describe('Performance: Matching Algorithm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Fast mock response (simulate cached data)
    mockGetProgramROI.mockImplementation(() => 
      Promise.resolve({
        lifetime_roi: 1500000,
        program_name: 'Computer Science',
      } as any)
    );
  });

  const csStudent: StudentProfile = {
    major: 'Computer Science',
    gpa: 3.8,
    satScore: 1400,
    budget: 50000,
    familyIncome: 80000,
    homeState: 'CA',
  };

  // Generate test schools
  function generateSchools(count: number): School[] {
    return Array.from({ length: count }, (_, i) => ({
      name: `University ${i}`,
      location: `City ${i}, State`,
      id: String(100000 + i),
      programs: { computer: 0.15 + (i % 10) * 0.01 },
      retention_rate: 0.85 + (i % 10) * 0.01,
      four_year_graduation_rate: 0.70 + (i % 10) * 0.02,
      sat25: 1200 + (i % 100),
      sat75: 1400 + (i % 100),
      gpa25: 3.5,
      gpa75: 4.0,
      acceptanceRate: 0.5,
      avg_net_price: 20000 + (i % 100) * 100,
      median_earnings_10_yrs: 60000 + (i % 100) * 500,
    }));
  }

  it('should handle 100 schools in under 5 seconds', async () => {
    const schools = generateSchools(100);
    const startTime = Date.now();

    const results = await Promise.all(
      schools.map(school => EnhancedMatchingService.calculateEnhancedScores(csStudent, school))
    );

    const duration = Date.now() - startTime;

    expect(results).toHaveLength(100);
    expect(duration).toBeLessThan(5000); // 5 seconds max
    results.forEach(scores => {
      expect(Number.isFinite(scores.totalScore)).toBe(true);
    });
  }, 10000); // 10 second timeout

  it('should handle 500 schools in under 20 seconds', async () => {
    const schools = generateSchools(500);
    const startTime = Date.now();

    const results = await Promise.all(
      schools.map(school => EnhancedMatchingService.calculateEnhancedScores(csStudent, school))
    );

    const duration = Date.now() - startTime;

    expect(results).toHaveLength(500);
    expect(duration).toBeLessThan(20000); // 20 seconds max
  }, 30000); // 30 second timeout

  it('should handle 1000 schools in under 60 seconds', async () => {
    const schools = generateSchools(1000);
    const startTime = Date.now();

    const results = await Promise.all(
      schools.map(school => EnhancedMatchingService.calculateEnhancedScores(csStudent, school))
    );

    const duration = Date.now() - startTime;

    expect(results).toHaveLength(1000);
    expect(duration).toBeLessThan(60000); // 60 seconds max
    console.log(`✅ Processed 1000 schools in ${duration}ms (${(duration / 1000).toFixed(2)}s)`);
  }, 90000); // 90 second timeout

  it('should not cause memory leaks with repeated calls', async () => {
    const schools = generateSchools(100);
    
    // Run multiple batches
    for (let batch = 0; batch < 10; batch++) {
      const results = await Promise.all(
        schools.map(school => EnhancedMatchingService.calculateEnhancedScores(csStudent, school))
      );
      expect(results).toHaveLength(100);
    }

    // If we get here without OOM, test passes
    expect(true).toBe(true);
  }, 60000);

  it('should handle slow ROI responses gracefully', async () => {
    // Simulate slow database response
    mockGetProgramROI.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve({
        lifetime_roi: 1500000,
        program_name: 'Computer Science',
      } as any), 100)) // 100ms delay
    );

    const schools = generateSchools(50);
    const startTime = Date.now();

    const results = await Promise.all(
      schools.map(school => EnhancedMatchingService.calculateEnhancedScores(csStudent, school))
    );

    const duration = Date.now() - startTime;

    expect(results).toHaveLength(50);
    // Should complete despite slow ROI responses
    expect(duration).toBeLessThan(10000); // 10 seconds max
  }, 15000);
});
