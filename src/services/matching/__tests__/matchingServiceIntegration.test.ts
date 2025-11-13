/**
 * Matching Service Integration Tests - Phase 1.2
 *
 * Tests integration of EnhancedMatchingService with existing MatchingService
 * Goal: Both scoring systems should coexist and work together
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import { calculateEnhancedMatch, calculateEnhancedMatchWithV2 } from '../MatchingService';

describe('MatchingService Integration with Enhanced Scores', () => {
  // Test fixtures
  const mockStudent: StudentProfile = {
    gpa: 3.5,
    satScore: 1250,
    actScore: 27,
    major: 'Computer Science',
    budget: '25000',
    familyIncome: '48k-75k',
    homeState: 'CA',
    demographics: 'Asian',
    firstGeneration: false,
    preferredSize: 'medium',
  } as StudentProfile;

  const mockSchool: School = {
    id: 'test-school-1',
    name: 'Test University',
    state: 'CA',
    acceptance_rate: 0.35,
    sat_math_25th: 600,
    sat_math_75th: 750,
    sat_ebrw_25th: 600,
    sat_ebrw_75th: 750,
    gpa_25th: 3.3,
    gpa_75th: 3.9,
    tuition_in_state: 30000,
    tuition_out_of_state: 50000,
    programs: { computer: 0.25 },
    retention_rate: 0.92,
    four_year_graduation_rate: 0.75,
    six_year_graduation_rate: 0.85,
    median_earnings_10_yrs: 85000,
    average_net_price_by_income: { '48001-75000': 22000 },
    three_year_repayment_rate: 0.82,
    demographics: { race_ethnicity: { asian: 0.30 } },
    first_generation_share: 0.15,
    undergraduate_size: 15000,
    average_class_size: 25,
  } as School;

  describe('calculateEnhancedMatch() - Existing System', () => {
    it('should calculate traditional match scores (backward compatibility)', () => {
      const result = calculateEnhancedMatch(mockStudent, mockSchool);

      // Traditional scores should exist
      expect(result).toHaveProperty('totalScore');
      expect(result).toHaveProperty('academicFit');
      expect(result).toHaveProperty('financialFit');
      expect(result).toHaveProperty('programFit');
      expect(result).toHaveProperty('campusFit');
      expect(result).toHaveProperty('outcomesFit');
      expect(result).toHaveProperty('activityFit');
      expect(result).toHaveProperty('qualityScore');

      // Scores should be within valid ranges
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
      expect(result.academicFit).toBeGreaterThanOrEqual(0);
      expect(result.academicFit).toBeLessThanOrEqual(30);
      expect(result.financialFit).toBeGreaterThanOrEqual(0);
      expect(result.financialFit).toBeLessThanOrEqual(25);
    });

    it('should not include enhanced scores (v2)', () => {
      const result = calculateEnhancedMatch(mockStudent, mockSchool);

      // Enhanced scores should NOT exist in traditional calculation
      expect(result).not.toHaveProperty('enhancedScores');
    });
  });

  describe('calculateEnhancedMatchWithV2() - New Integrated System', () => {
    it('should calculate both traditional AND enhanced scores', () => {
      const result = calculateEnhancedMatchWithV2(mockStudent, mockSchool);

      // Traditional scores should still exist (backward compatibility)
      expect(result).toHaveProperty('totalScore');
      expect(result).toHaveProperty('academicFit');
      expect(result).toHaveProperty('financialFit');
      expect(result).toHaveProperty('programFit');
      expect(result).toHaveProperty('campusFit');
      expect(result).toHaveProperty('outcomesFit');
      expect(result).toHaveProperty('activityFit');

      // NEW: Enhanced scores should exist
      expect(result).toHaveProperty('enhancedScores');
      expect(result.enhancedScores).toHaveProperty('programFit');
      expect(result.enhancedScores).toHaveProperty('financialFit');
      expect(result.enhancedScores).toHaveProperty('outcomesFit');
      expect(result.enhancedScores).toHaveProperty('diversityFit');
      expect(result.enhancedScores).toHaveProperty('totalScore');
      expect(result.enhancedScores).toHaveProperty('percentageScore');
      expect(result.enhancedScores).toHaveProperty('letterGrade');
      expect(result.enhancedScores).toHaveProperty('emoji');
    });

    it('should have valid enhanced score ranges', () => {
      const result = calculateEnhancedMatchWithV2(mockStudent, mockSchool);

      const enhanced = result.enhancedScores!;

      // Enhanced scores should be in valid ranges
      expect(enhanced.programFit).toBeGreaterThanOrEqual(0);
      expect(enhanced.programFit).toBeLessThanOrEqual(20);
      expect(enhanced.financialFit).toBeGreaterThanOrEqual(0);
      expect(enhanced.financialFit).toBeLessThanOrEqual(20);
      expect(enhanced.outcomesFit).toBeGreaterThanOrEqual(0);
      expect(enhanced.outcomesFit).toBeLessThanOrEqual(10);
      expect(enhanced.diversityFit).toBeGreaterThanOrEqual(0);
      expect(enhanced.diversityFit).toBeLessThanOrEqual(10);
      expect(enhanced.totalScore).toBeGreaterThanOrEqual(0);
      expect(enhanced.totalScore).toBeLessThanOrEqual(60);
      expect(enhanced.percentageScore).toBeGreaterThanOrEqual(0);
      expect(enhanced.percentageScore).toBeLessThanOrEqual(100);
    });

    it('should assign valid letter grades', () => {
      const result = calculateEnhancedMatchWithV2(mockStudent, mockSchool);

      const validGrades = ['A+', 'A', 'B+', 'B', 'C', 'D', 'F'];
      expect(validGrades).toContain(result.enhancedScores!.letterGrade);
    });

    it('should handle missing student data gracefully', () => {
      const incompleteStudent: StudentProfile = {
        gpa: 3.5,
        satScore: 1250,
        major: 'Computer Science',
      } as StudentProfile;

      const result = calculateEnhancedMatchWithV2(incompleteStudent, mockSchool);

      // Should still calculate traditional scores
      expect(result.totalScore).toBeGreaterThanOrEqual(0);

      // Enhanced scores might be lower but should still exist
      expect(result.enhancedScores).toBeDefined();
      expect(result.enhancedScores!.totalScore).toBeGreaterThanOrEqual(0);
    });

    it('should handle missing school data gracefully', () => {
      const incompleteSchool: School = {
        id: 'incomplete-school',
        name: 'Incomplete School',
        state: 'CA',
      } as School;

      const result = calculateEnhancedMatchWithV2(mockStudent, incompleteSchool);

      // Should not crash
      expect(result).toBeDefined();
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.enhancedScores).toBeDefined();
    });
  });

  describe('Backward Compatibility', () => {
    it('should maintain same traditional scores regardless of v2 calculation', () => {
      const traditionalResult = calculateEnhancedMatch(mockStudent, mockSchool);
      const v2Result = calculateEnhancedMatchWithV2(mockStudent, mockSchool);

      // Traditional scores should be identical
      expect(v2Result.totalScore).toBe(traditionalResult.totalScore);
      expect(v2Result.academicFit).toBe(traditionalResult.academicFit);
      expect(v2Result.financialFit).toBe(traditionalResult.financialFit);
      expect(v2Result.programFit).toBe(traditionalResult.programFit);
      expect(v2Result.campusFit).toBe(traditionalResult.campusFit);
      expect(v2Result.outcomesFit).toBe(traditionalResult.outcomesFit);
      expect(v2Result.activityFit).toBe(traditionalResult.activityFit);
    });

    it('should not break existing code that only uses traditional scores', () => {
      const result = calculateEnhancedMatchWithV2(mockStudent, mockSchool);

      // Code that only accesses traditional properties should work
      const { totalScore, academicFit, financialFit } = result;

      expect(totalScore).toBeDefined();
      expect(academicFit).toBeDefined();
      expect(financialFit).toBeDefined();
    });
  });

  describe('Score Consistency', () => {
    it('should be deterministic (same input = same output)', () => {
      const result1 = calculateEnhancedMatchWithV2(mockStudent, mockSchool);
      const result2 = calculateEnhancedMatchWithV2(mockStudent, mockSchool);

      expect(result1).toEqual(result2);
    });

    it('should never return NaN or Infinity', () => {
      const result = calculateEnhancedMatchWithV2(mockStudent, mockSchool);

      expect(Number.isFinite(result.totalScore)).toBe(true);
      expect(Number.isFinite(result.enhancedScores!.totalScore)).toBe(true);
      expect(Number.isFinite(result.enhancedScores!.programFit)).toBe(true);
      expect(Number.isFinite(result.enhancedScores!.financialFit)).toBe(true);
      expect(Number.isFinite(result.enhancedScores!.outcomesFit)).toBe(true);
      expect(Number.isFinite(result.enhancedScores!.diversityFit)).toBe(true);
    });
  });

  describe('Batch Processing', () => {
    const mockSchools: School[] = [
      { ...mockSchool, id: 'school-1', name: 'School 1' },
      { ...mockSchool, id: 'school-2', name: 'School 2' },
      { ...mockSchool, id: 'school-3', name: 'School 3' },
    ] as School[];

    it('should calculate v2 scores for multiple schools efficiently', () => {
      const startTime = performance.now();

      const results = mockSchools.map(school =>
        calculateEnhancedMatchWithV2(mockStudent, school)
      );

      const endTime = performance.now();
      const duration = endTime - startTime;

      expect(results).toHaveLength(3);
      expect(duration).toBeLessThan(50); // Should be fast (<50ms for 3 schools)
    });
  });
});
