/**
 * Integration Tests - Full Matching Pipeline
 * 
 * Tests the complete matching flow from student profile to scored schools.
 * Includes program-level ROI integration, async handling, and error scenarios.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { StudentProfile, School } from '../../types/MatchingAlgorithm.types';

// Create mocks using vi.hoisted
const { mockGetProgramROI, mockCalculateProgramROIScore } = vi.hoisted(() => {
  const mockGetProgramROI = vi.fn();
  const mockCalculateProgramROIScore = vi.fn((roi: any) => {
    if (!roi || roi.lifetime_roi === null) return 0;
    const r = roi.lifetime_roi;
    if (r < 0) return 0;
    if (r === 0) return 1;
    if (r < 100000) return 2;
    if (r < 500000) return 4;
    if (r < 1000000) return 7;
    if (r < 2000000) return 9;
    return 10;
  });
  return { mockGetProgramROI, mockCalculateProgramROIScore };
});

vi.mock('../../../roi/ProgramROIService', () => ({
  getProgramROI: (...args: any[]) => mockGetProgramROI(...args),
  calculateProgramROIScore: mockCalculateProgramROIScore,
}));

// Import AFTER mock
import { EnhancedMatchingService } from '../../EnhancedMatchingService';

describe('Integration: Full Matching Pipeline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetProgramROI.mockReset();
    mockCalculateProgramROIScore.mockReset();
  });

  const csStudent: StudentProfile = {
    major: 'Computer Science',
    gpa: 3.8,
    satScore: 1400,
    budget: 50000,
    familyIncome: 80000,
    homeState: 'CA',
    preferredSize: 'medium',
  };

  const mitSchool: School = {
    name: 'Massachusetts Institute of Technology',
    location: 'Cambridge, MA',
    id: '166027',
    programs: { computer: 0.30 }, // 30% CS students
    retention_rate: 0.98,
    four_year_graduation_rate: 0.95,
    sat25: 1500,
    sat75: 1570,
    gpa25: 4.0,
    gpa75: 4.0,
    acceptanceRate: 0.07,
    avg_net_price: 30000,
    median_earnings_10_yrs: 120000,
    average_net_price_by_income: {
      '0-30k': 5000,
      '30-48k': 8000,
      '48-75k': 12000,
      '75-110k': 20000,
      '110k-plus': 30000,
    },
  };

  it('should calculate complete match scores with program ROI', async () => {
    // Mock program ROI for MIT CS
    const mockProgramROI = {
      id: '1',
      unit_id: '166027',
      program_name: 'Computer Science',
      lifetime_roi: 2000000,
      earnings_23_25: 95000,
      completion_4yr: 0.95,
    };

    mockGetProgramROI.mockResolvedValue(mockProgramROI as any);
    mockCalculateProgramROIScore.mockReturnValue(10);

    const scores = await EnhancedMatchingService.calculateEnhancedScores(csStudent, mitSchool);

    // Verify all dimensions are calculated
    expect(scores.programFit).toBeGreaterThan(0);
    expect(scores.financialFit).toBeGreaterThan(0);
    expect(scores.outcomesFit).toBeGreaterThan(0);
    expect(scores.diversityFit).toBeGreaterThan(0);
    expect(scores.totalScore).toBeGreaterThan(0);
    expect(scores.percentageScore).toBeGreaterThan(0);
    expect(scores.percentageScore).toBeLessThanOrEqual(100);

    // Verify program ROI was used (programFit should be high)
    expect(scores.programFit).toBeGreaterThan(15); // Should include ROI boost

    // Verify letter grade is assigned
    expect(scores.letterGrade).toMatch(/^[A-F][+]?$/);
  });

  it('should handle missing program ROI gracefully', async () => {
    mockGetProgramROI.mockResolvedValue(null);

    const scores = await EnhancedMatchingService.calculateEnhancedScores(csStudent, mitSchool);

    // Should still calculate scores without ROI boost
    expect(scores.programFit).toBeGreaterThan(0);
    expect(scores.totalScore).toBeGreaterThan(0);
    // Program fit should be lower without ROI boost
    expect(scores.programFit).toBeLessThan(18);
  });

  it('should handle database errors gracefully', async () => {
    mockGetProgramROI.mockRejectedValue(new Error('Database error'));

    const scores = await EnhancedMatchingService.calculateEnhancedScores(csStudent, mitSchool);

    // Should still return valid scores despite error
    expect(scores.programFit).toBeGreaterThan(0);
    expect(scores.totalScore).toBeGreaterThan(0);
    expect(scores.percentageScore).toBeGreaterThan(0);
  });

  it('should handle missing school data gracefully', async () => {
    const incompleteSchool: School = {
      name: 'Incomplete University',
      location: 'Unknown',
      id: '999999',
      // Missing most data
    };

    const scores = await EnhancedMatchingService.calculateEnhancedScores(csStudent, incompleteSchool);

    // Should return valid scores (may be low, but not NaN or Infinity)
    expect(scores.programFit).toBeGreaterThanOrEqual(0);
    expect(scores.financialFit).toBeGreaterThanOrEqual(0);
    expect(scores.outcomesFit).toBeGreaterThanOrEqual(0);
    expect(scores.totalScore).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(scores.totalScore)).toBe(true);
    expect(Number.isNaN(scores.totalScore)).toBe(false);
  });

  it('should handle missing student data gracefully', async () => {
    const incompleteStudent: StudentProfile = {
      // Minimal profile
    };

    const scores = await EnhancedMatchingService.calculateEnhancedScores(incompleteStudent, mitSchool);

    // Should return valid scores (may be low, but not NaN or Infinity)
    expect(scores.totalScore).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(scores.totalScore)).toBe(true);
    expect(Number.isNaN(scores.totalScore)).toBe(false);
  });

  it('should calculate scores for multiple schools in parallel', async () => {
    const schools: School[] = [
      { ...mitSchool, id: '166027', name: 'MIT' },
      { ...mitSchool, id: '110635', name: 'Stanford', programs: { computer: 0.25 } },
      { ...mitSchool, id: '110683', name: 'UC Berkeley', programs: { computer: 0.20 } },
    ];

    mockGetProgramROI.mockResolvedValue({
      lifetime_roi: 1500000,
      program_name: 'Computer Science',
    } as any);
    mockCalculateProgramROIScore.mockReturnValue(9);

    const results = await Promise.all(
      schools.map(school => EnhancedMatchingService.calculateEnhancedScores(csStudent, school))
    );

    // All should complete successfully
    expect(results).toHaveLength(3);
    results.forEach(scores => {
      expect(scores.totalScore).toBeGreaterThan(0);
      expect(Number.isFinite(scores.totalScore)).toBe(true);
    });
  });

  it('should maintain score consistency across multiple calls', async () => {
    mockGetProgramROI.mockResolvedValue({
      lifetime_roi: 1500000,
      program_name: 'Computer Science',
    } as any);
    mockCalculateProgramROIScore.mockReturnValue(9);

    const scores1 = await EnhancedMatchingService.calculateEnhancedScores(csStudent, mitSchool);
    const scores2 = await EnhancedMatchingService.calculateEnhancedScores(csStudent, mitSchool);

    // Scores should be consistent (within rounding error)
    expect(Math.abs(scores1.totalScore - scores2.totalScore)).toBeLessThan(1);
    expect(Math.abs(scores1.programFit - scores2.programFit)).toBeLessThan(1);
  });
});
