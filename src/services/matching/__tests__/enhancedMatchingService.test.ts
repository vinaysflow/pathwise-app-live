/**
 * Enhanced Matching Service Tests - Phase 1.1
 *
 * Service layer that orchestrates all 4 enhanced scorers and provides
 * a clean API for the UI layer.
 *
 * Test-First Approach: Write tests before implementation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';

// Mock the scorer functions
vi.mock('../scorers/enhancedProgramFit');
vi.mock('../scorers/enhancedFinancialFit');
vi.mock('../scorers/enhancedOutcomesFit');
vi.mock('../scorers/diversityFit');

// Import mocked functions
import { calculateEnhancedProgramFit } from '../scorers/enhancedProgramFit';
import { calculateEnhancedFinancialFit } from '../scorers/enhancedFinancialFit';
import { calculateEnhancedOutcomesFit } from '../scorers/enhancedOutcomesFit';
import { calculateDiversityFit } from '../scorers/diversityFit';

// Import the service we're about to create
import { EnhancedMatchingService } from '../EnhancedMatchingService';

describe('EnhancedMatchingService', () => {
  // Test fixtures
  const mockStudent: StudentProfile = {
    gpa: 3.5,
    satScore: 1250,
    actScore: 27,
    major: 'Computer Science',
    specificMajor: 'Computer Science',
    state: 'CA',
    budget: '25000',
    familyIncome: '48k-75k',
    demographics: 'Asian',
    firstGeneration: false,
  } as StudentProfile;

  const mockSchool: School = {
    id: 'test-school-1',
    name: 'Test University',
    acceptance_rate: 0.35,
    sat_math_25th: 600,
    sat_math_75th: 750,
    programs: { computer: 0.25 },
    retention_rate: 0.92,
    four_year_graduation_rate: 0.75,
    median_earnings_10_yrs: 85000,
    average_net_price_by_income: { '48001-75000': 22000 },
    three_year_repayment_rate: 0.82,
    demographics: { race_ethnicity: { asian: 0.30 } },
    first_generation_share: 0.15,
  } as School;

  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();
  });

  describe('calculateEnhancedScores()', () => {
    it('should calculate all 4 enhanced scores for a student-school pair', () => {
      // Setup mocks
      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(18);
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(17);
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(8);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(9);

      const result = EnhancedMatchingService.calculateEnhancedScores(mockStudent, mockSchool);

      // Should call all 4 scorers
      expect(calculateEnhancedProgramFit).toHaveBeenCalledWith(mockStudent, mockSchool);
      expect(calculateEnhancedFinancialFit).toHaveBeenCalledWith(mockStudent, mockSchool);
      expect(calculateEnhancedOutcomesFit).toHaveBeenCalledWith(mockStudent, mockSchool);
      expect(calculateDiversityFit).toHaveBeenCalledWith(mockStudent, mockSchool);

      // Should return structured result
      expect(result).toEqual({
        programFit: 18,
        financialFit: 17,
        outcomesFit: 8,
        diversityFit: 9,
        totalScore: 52,
        percentageScore: 87, // 52/60 * 100
        letterGrade: 'A',
        emoji: '💎',
        breakdown: {
          programFit: { score: 18, maxScore: 20, percentage: 90 },
          financialFit: { score: 17, maxScore: 20, percentage: 85 },
          outcomesFit: { score: 8, maxScore: 10, percentage: 80 },
          diversityFit: { score: 9, maxScore: 10, percentage: 90 },
        },
      });
    });

    it('should handle missing student data gracefully', () => {
      const incompleteStudent: StudentProfile = {
        gpa: 3.5,
        satScore: 1250,
        major: 'Computer Science',
      } as StudentProfile;

      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(15);
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(0); // No budget
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(6);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(5); // Neutral

      const result = EnhancedMatchingService.calculateEnhancedScores(incompleteStudent, mockSchool);

      expect(result.totalScore).toBe(26);
      expect(result.percentageScore).toBe(43); // 26/60 * 100
      expect(result.letterGrade).toBe('D');
    });

    it('should handle missing school data gracefully', () => {
      const incompleteSchool: School = {
        id: 'incomplete-school',
        name: 'Incomplete School',
      } as School;

      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(0);
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(0);
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(0);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(5);

      const result = EnhancedMatchingService.calculateEnhancedScores(mockStudent, incompleteSchool);

      expect(result.totalScore).toBe(5);
      expect(result.percentageScore).toBe(8);
      expect(result.letterGrade).toBe('F');
    });

    it('should assign correct letter grades across all ranges', () => {
      const testCases = [
        {
          scores: { program: 20, financial: 20, outcomes: 7, diversity: 7 },
          totalScore: 54, expectedGrade: 'A+', emoji: '🏆' // 90%
        },
        {
          scores: { program: 18, financial: 18, outcomes: 7, diversity: 7 },
          totalScore: 50, expectedGrade: 'A', emoji: '💎' // 83%
        },
        {
          scores: { program: 16, financial: 16, outcomes: 7, diversity: 6 },
          totalScore: 45, expectedGrade: 'B+', emoji: '🌟' // 75%
        },
        {
          scores: { program: 15, financial: 15, outcomes: 5, diversity: 5 },
          totalScore: 40, expectedGrade: 'B', emoji: '✨' // 67%
        },
        {
          scores: { program: 12, financial: 12, outcomes: 4, diversity: 4 },
          totalScore: 32, expectedGrade: 'C', emoji: '⚠️' // 53%
        },
        {
          scores: { program: 10, financial: 10, outcomes: 4, diversity: 3 },
          totalScore: 27, expectedGrade: 'D', emoji: '❌' // 45%
        },
        {
          scores: { program: 6, financial: 6, outcomes: 2, diversity: 1 },
          totalScore: 15, expectedGrade: 'F', emoji: '🚨' // 25%
        },
      ];

      testCases.forEach(({ scores, totalScore, expectedGrade, emoji }) => {
        (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(scores.program);
        (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(scores.financial);
        (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(scores.outcomes);
        (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(scores.diversity);

        const result = EnhancedMatchingService.calculateEnhancedScores(mockStudent, mockSchool);

        expect(result.totalScore).toBe(totalScore);
        expect(result.letterGrade).toBe(expectedGrade);
        expect(result.emoji).toBe(emoji);
      });
    });

    it('should never return NaN or Infinity', () => {
      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(NaN);
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(Infinity);
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(-Infinity);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(5);

      const result = EnhancedMatchingService.calculateEnhancedScores(mockStudent, mockSchool);

      expect(Number.isFinite(result.programFit)).toBe(true);
      expect(Number.isFinite(result.financialFit)).toBe(true);
      expect(Number.isFinite(result.outcomesFit)).toBe(true);
      expect(Number.isFinite(result.diversityFit)).toBe(true);
      expect(Number.isFinite(result.totalScore)).toBe(true);
      expect(Number.isFinite(result.percentageScore)).toBe(true);
    });

    it('should respect score boundaries', () => {
      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(20);
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(20);
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(10);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(10);

      const result = EnhancedMatchingService.calculateEnhancedScores(mockStudent, mockSchool);

      expect(result.programFit).toBeLessThanOrEqual(20);
      expect(result.financialFit).toBeLessThanOrEqual(20);
      expect(result.outcomesFit).toBeLessThanOrEqual(10);
      expect(result.diversityFit).toBeLessThanOrEqual(10);
      expect(result.totalScore).toBeLessThanOrEqual(60);
      expect(result.percentageScore).toBeLessThanOrEqual(100);
    });

    it('should be deterministic (same input = same output)', () => {
      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(18);
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(17);
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(8);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(9);

      const result1 = EnhancedMatchingService.calculateEnhancedScores(mockStudent, mockSchool);
      const result2 = EnhancedMatchingService.calculateEnhancedScores(mockStudent, mockSchool);

      expect(result1).toEqual(result2);
    });
  });

  describe('calculateBatchScores()', () => {
    const mockSchools: School[] = [
      { ...mockSchool, id: 'school-1', name: 'School 1' },
      { ...mockSchool, id: 'school-2', name: 'School 2' },
      { ...mockSchool, id: 'school-3', name: 'School 3' },
    ] as School[];

    it('should calculate scores for multiple schools', () => {
      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(18);
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(17);
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(8);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(9);

      const results = EnhancedMatchingService.calculateBatchScores(mockStudent, mockSchools);

      expect(results).toHaveLength(3);
      expect(results[0].schoolId).toBe('school-1');
      expect(results[1].schoolId).toBe('school-2');
      expect(results[2].schoolId).toBe('school-3');
    });

    it('should sort schools by total score (highest first)', () => {
      let callCount = 0;
      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockImplementation(() => {
        callCount++;
        return callCount * 5; // 5, 10, 15
      });
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(10);
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(5);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(5);

      const results = EnhancedMatchingService.calculateBatchScores(mockStudent, mockSchools);

      // Should be sorted: school-3 (35), school-2 (30), school-1 (25)
      expect(results[0].schoolId).toBe('school-3');
      expect(results[0].scores.totalScore).toBe(35);
      expect(results[1].schoolId).toBe('school-2');
      expect(results[1].scores.totalScore).toBe(30);
      expect(results[2].schoolId).toBe('school-1');
      expect(results[2].scores.totalScore).toBe(25);
    });

    it('should handle empty school array', () => {
      const results = EnhancedMatchingService.calculateBatchScores(mockStudent, []);
      expect(results).toEqual([]);
    });

    it('should complete batch processing in <100ms for 100 schools', () => {
      const manySchools: School[] = Array(100).fill(null).map((_, i) => ({
        ...mockSchool,
        id: `school-${i}`,
        name: `School ${i}`,
      }));

      (calculateEnhancedProgramFit as ReturnType<typeof vi.fn>).mockReturnValue(18);
      (calculateEnhancedFinancialFit as ReturnType<typeof vi.fn>).mockReturnValue(17);
      (calculateEnhancedOutcomesFit as ReturnType<typeof vi.fn>).mockReturnValue(8);
      (calculateDiversityFit as ReturnType<typeof vi.fn>).mockReturnValue(9);

      const startTime = performance.now();
      EnhancedMatchingService.calculateBatchScores(mockStudent, manySchools);
      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`   ⚡ Batch processed 100 schools in ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(100);
    });
  });

  describe('getLetterGrade()', () => {
    it('should return correct letter grade for score', () => {
      expect(EnhancedMatchingService.getLetterGrade(54)).toBe('A+'); // 90%
      expect(EnhancedMatchingService.getLetterGrade(50)).toBe('A');  // 83%
      expect(EnhancedMatchingService.getLetterGrade(45)).toBe('B+'); // 75%
      expect(EnhancedMatchingService.getLetterGrade(40)).toBe('B');  // 67%
      expect(EnhancedMatchingService.getLetterGrade(32)).toBe('C');  // 53%
      expect(EnhancedMatchingService.getLetterGrade(27)).toBe('D');  // 45%
      expect(EnhancedMatchingService.getLetterGrade(15)).toBe('F');  // 25%
    });

    it('should handle edge cases', () => {
      expect(EnhancedMatchingService.getLetterGrade(60)).toBe('A+'); // Max score
      expect(EnhancedMatchingService.getLetterGrade(0)).toBe('F');   // Min score
      expect(EnhancedMatchingService.getLetterGrade(-5)).toBe('F');  // Below min
      expect(EnhancedMatchingService.getLetterGrade(65)).toBe('A+'); // Above max
    });
  });

  describe('getEmoji()', () => {
    it('should return correct emoji for letter grade', () => {
      expect(EnhancedMatchingService.getEmoji('A+')).toBe('🏆');
      expect(EnhancedMatchingService.getEmoji('A')).toBe('💎');
      expect(EnhancedMatchingService.getEmoji('B+')).toBe('🌟');
      expect(EnhancedMatchingService.getEmoji('B')).toBe('✨');
      expect(EnhancedMatchingService.getEmoji('C')).toBe('⚠️');
      expect(EnhancedMatchingService.getEmoji('D')).toBe('❌');
      expect(EnhancedMatchingService.getEmoji('F')).toBe('🚨');
    });

    it('should handle unknown letter grades', () => {
      expect(EnhancedMatchingService.getEmoji('Z' as any)).toBe('❓');
      expect(EnhancedMatchingService.getEmoji('' as any)).toBe('❓');
    });
  });

  describe('formatScoreBreakdown()', () => {
    it('should format scores with labels for UI display', () => {
      const scores = {
        programFit: 18,
        financialFit: 17,
        outcomesFit: 8,
        diversityFit: 9,
        totalScore: 52,
        percentageScore: 87,
        letterGrade: 'A' as const,
        emoji: '💎',
        breakdown: {
          programFit: { score: 18, maxScore: 20, percentage: 90 },
          financialFit: { score: 17, maxScore: 20, percentage: 85 },
          outcomesFit: { score: 8, maxScore: 10, percentage: 80 },
          diversityFit: { score: 9, maxScore: 10, percentage: 90 },
        },
      };

      const formatted = EnhancedMatchingService.formatScoreBreakdown(scores);

      expect(formatted).toEqual([
        { label: 'Program Fit', score: 18, maxScore: 20, percentage: 90, icon: '📚' },
        { label: 'Financial Fit', score: 17, maxScore: 20, percentage: 85, icon: '💰' },
        { label: 'Outcomes Fit', score: 8, maxScore: 10, percentage: 80, icon: '🎯' },
        { label: 'Diversity Fit', score: 9, maxScore: 10, percentage: 90, icon: '🌍' },
      ]);
    });
  });
});
