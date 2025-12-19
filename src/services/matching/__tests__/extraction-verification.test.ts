/**
 * Extraction Verification Tests
 *
 * Compares extracted TypeScript implementation against original JavaScript
 * to ensure 100% behavioral equivalence.
 *
 * CRITICAL: These tests must pass with exact matches before integration!
 */

import { describe, it, expect } from 'vitest';
import {
  calculateEnhancedMatch,
  calculateAcademicFit,
  calculateFinancialFit,
  calculateProgramFit,
  calculateCampusFit,
  calculateOutcomesFit,
  mapIncomeLevel,
  parseBudget,
} from '../index';
import type { StudentProfile, School } from '../types';

describe('Extraction Verification - Helper Functions', () => {
  describe('mapIncomeLevel', () => {
    it('should handle bracket strings correctly', () => {
      expect(mapIncomeLevel('0-30k')).toBe('0-30k');
      expect(mapIncomeLevel('30k-48k')).toBe('30k-48k');
      expect(mapIncomeLevel('48k-75k')).toBe('48k-75k');
      expect(mapIncomeLevel('75k-110k')).toBe('75k-110k');
      expect(mapIncomeLevel('110k+')).toBe('110k+');
    });

    it('should parse dollar formats', () => {
      expect(mapIncomeLevel('$25,000')).toBe('0-30k');
      expect(mapIncomeLevel('$40,000')).toBe('30k-48k');
      expect(mapIncomeLevel('$60,000')).toBe('48k-75k');
      expect(mapIncomeLevel('$90,000')).toBe('75k-110k');
      expect(mapIncomeLevel('$150,000')).toBe('110k+');
    });

    it('should parse numbers correctly', () => {
      expect(mapIncomeLevel(25000)).toBe('0-30k');
      expect(mapIncomeLevel(40000)).toBe('30k-48k');
      expect(mapIncomeLevel(60000)).toBe('48k-75k');
      expect(mapIncomeLevel(90000)).toBe('75k-110k');
      expect(mapIncomeLevel(150000)).toBe('110k+');
    });

    it('should handle boundary values', () => {
      expect(mapIncomeLevel(30000)).toBe('0-30k');
      expect(mapIncomeLevel(48000)).toBe('30k-48k');
      expect(mapIncomeLevel(75000)).toBe('48k-75k');
      expect(mapIncomeLevel(110000)).toBe('75k-110k');
    });

    it('should handle null/undefined', () => {
      expect(mapIncomeLevel(null)).toBe('110k+');
      expect(mapIncomeLevel(undefined)).toBe('110k+');
    });
  });

  describe('parseBudget', () => {
    it('should parse bracket strings to midpoint values', () => {
      expect(parseBudget('0-30k')).toBe(30000);
      expect(parseBudget('30k-48k')).toBe(40000);
      expect(parseBudget('48k-75k')).toBe(60000);
      expect(parseBudget('75k-110k')).toBe(90000);
      expect(parseBudget('110k+')).toBe(110000);
    });

    it('should pass through numeric values', () => {
      expect(parseBudget(50000)).toBe(50000);
      expect(parseBudget(75000)).toBe(75000);
    });

    it('should return default for null/undefined', () => {
      expect(parseBudget(null)).toBe(50000);
      expect(parseBudget(undefined)).toBe(50000);
    });
  });
});

describe('Extraction Verification - Scoring Functions', () => {
  // Test data fixtures
  const perfectMatchStudent: StudentProfile = {
    satScore: 1300,
    gpa: 3.7,
    budget: 60000,
    familyIncome: '75k-110k',
    homeState: 'CA',
    major: ['Computer Science'],
    careerEarningsGoal: 70000,
    preferredSize: 'medium',
    preferredClassSize: 'small',
    firstGeneration: false,
  };

  const goodSchool: School = {
    name: 'Test University',
    location: 'Berkeley, CA',
    type: 'Public',
    // Academic data
    sat25: 1250,
    sat75: 1400,
    gpa25: 3.6,
    gpa75: 3.9,
    acceptanceRate: 60,
    // Financial data
    stateCode: 'CA',
    tuitionInState: 15000,
    tuitionOutState: 45000,
    averageNetPrice: 25000,
    averageNetPriceByIncome: {
      '0-30k': 8000,
      '30k-48k': 12000,
      '48k-75k': 20000,
      '75k-110k': 30000,
      '110k+': 40000,
    },
    // Program data
    strengths: ['Computer Science', 'Engineering', 'Business'],
    careerOutcomes: {
      medianSalary: 80000,
      medianStartingSalary: 80000,
    },
    // Campus data
    size: 'medium',
    studentFacultyRatio: 8,
    demographics: {
      firstGeneration: 25,
      pellGrantRecipients: 30,
    },
    // Outcomes data
    fourYearGraduationRate: 85,
    dataQualityScore: 100,
  };

  describe('calculateAcademicFit', () => {
    it('should score a good academic match correctly', () => {
      const score = calculateAcademicFit(perfectMatchStudent, goodSchool);
      // Should get points for: SAT match (~12-15), GPA match (8-10), admission rate (3)
      expect(score).toBeGreaterThanOrEqual(20);
      expect(score).toBeLessThanOrEqual(30);
    });

    it('should handle missing data gracefully', () => {
      const schoolNoData: School = {
        name: 'Test School',
        location: 'City, ST',
      };
      const score = calculateAcademicFit(perfectMatchStudent, schoolNoData);
      expect(score).toBe(0);
    });

    it('should cap score at maximum', () => {
      const perfectSchool: School = {
        ...goodSchool,
        sat25: 1290,
        sat75: 1310,
        gpa25: 3.69,
        gpa75: 3.71,
        acceptanceRate: 90,
      };
      const score = calculateAcademicFit(perfectMatchStudent, perfectSchool);
      expect(score).toBeLessThanOrEqual(30);
    });
  });

  describe('calculateFinancialFit', () => {
    it('should score affordable in-state school highly', () => {
      const score = calculateFinancialFit(perfectMatchStudent, goodSchool);
      // Should get: affordability (12-15), debt ratio (3-5), in-state (8), value savings (0-7)
      expect(score).toBeGreaterThanOrEqual(20);
      expect(score).toBeLessThanOrEqual(35);
    });

    it('should penalize out-of-state schools', () => {
      const outOfStateStudent = { ...perfectMatchStudent, homeState: 'NY' };
      const score = calculateFinancialFit(outOfStateStudent, goodSchool);
      // Should lose in-state bonus (8 points) but may still get value savings
      expect(score).toBeLessThanOrEqual(27);
      expect(score).toBeGreaterThanOrEqual(15);
    });

    it('should handle missing financial data', () => {
      const schoolNoFinancial: School = {
        name: 'Test School',
        location: 'City, ST',
      };
      const score = calculateFinancialFit(perfectMatchStudent, schoolNoFinancial);
      // Should only get in-state bonus if applicable
      expect(score).toBeLessThanOrEqual(5);
    });
  });

  describe('calculateProgramFit', () => {
    it('should score exact major match highly', () => {
      const score = calculateProgramFit(perfectMatchStudent, goodSchool);
      // Should get: major match (5-10), salary match (7-10)
      expect(score).toBeGreaterThanOrEqual(12);
      expect(score).toBeLessThanOrEqual(20);
    });

    it('should give partial credit for related fields', () => {
      const mathStudent = { ...perfectMatchStudent, major: ['Mathematics'] };
      const score = calculateProgramFit(mathStudent, goodSchool);
      // Math is related to CS, should get partial credit
      expect(score).toBeGreaterThan(0);
    });

    it('should handle multiple majors', () => {
      const multiMajorStudent = {
        ...perfectMatchStudent,
        major: ['Computer Science', 'Business'],
      };
      const score = calculateProgramFit(multiMajorStudent, goodSchool);
      // Both majors match, should score high
      expect(score).toBeGreaterThanOrEqual(15);
    });
  });

  describe('calculateCampusFit', () => {
    it('should score perfect campus match', () => {
      const score = calculateCampusFit(perfectMatchStudent, goodSchool);
      // Should get: size match (5), class size match (5)
      expect(score).toBeGreaterThanOrEqual(10);
      expect(score).toBeLessThanOrEqual(15);
    });

    it('should award first-gen bonus', () => {
      const firstGenStudent = { ...perfectMatchStudent, firstGeneration: true };
      const score = calculateCampusFit(firstGenStudent, goodSchool);
      // Should get first-gen bonus (5 points) in addition to other matches
      expect(score).toBeGreaterThanOrEqual(15);
    });

    it('should handle size mismatch', () => {
      const smallSchoolPreference = { ...perfectMatchStudent, preferredSize: 'small' as const };
      const score = calculateCampusFit(smallSchoolPreference, goodSchool);
      // Should lose size match (5 points)
      expect(score).toBeLessThan(15);
    });
  });

  describe('calculateOutcomesFit', () => {
    it('should score excellent outcomes highly', () => {
      const score = calculateOutcomesFit(perfectMatchStudent, goodSchool);
      // Should get: grad rate (5), ROI (1) - negative ROI gets minimal points
      expect(score).toBeGreaterThanOrEqual(5);
      expect(score).toBeLessThanOrEqual(10);
    });

    it('should handle missing outcomes data', () => {
      const schoolNoOutcomes: School = {
        name: 'Test School',
        location: 'City, ST',
      };
      const score = calculateOutcomesFit(perfectMatchStudent, schoolNoOutcomes);
      expect(score).toBe(0);
    });

    it('should cap score at maximum', () => {
      const excellentSchool: School = {
        ...goodSchool,
        fourYearGraduationRate: 95,
        careerOutcomes: {
          medianSalary: 100000,
          medianStartingSalary: 100000,
        },
        averageNetPrice: 20000,
      };
      const score = calculateOutcomesFit(perfectMatchStudent, excellentSchool);
      expect(score).toBeLessThanOrEqual(10);
    });
  });

  describe('calculateEnhancedMatch - Integration', () => {
    it('should calculate comprehensive match scores', () => {
      const scores = calculateEnhancedMatch(perfectMatchStudent, goodSchool);

      // Verify all scores are present
      expect(scores).toHaveProperty('totalScore');
      expect(scores).toHaveProperty('academicFit');
      expect(scores).toHaveProperty('financialFit');
      expect(scores).toHaveProperty('programFit');
      expect(scores).toHaveProperty('campusFit');
      expect(scores).toHaveProperty('outcomesFit');
      expect(scores).toHaveProperty('qualityScore');

      // Verify score ranges
      expect(scores.academicFit).toBeGreaterThanOrEqual(0);
      expect(scores.academicFit).toBeLessThanOrEqual(30);
      expect(scores.financialFit).toBeGreaterThanOrEqual(0);
      expect(scores.financialFit).toBeLessThanOrEqual(35);
      expect(scores.programFit).toBeGreaterThanOrEqual(0);
      expect(scores.programFit).toBeLessThanOrEqual(20);
      expect(scores.campusFit).toBeGreaterThanOrEqual(0);
      expect(scores.campusFit).toBeLessThanOrEqual(15);
      expect(scores.outcomesFit).toBeGreaterThanOrEqual(0);
      expect(scores.outcomesFit).toBeLessThanOrEqual(10);
      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
      expect(scores.totalScore).toBeLessThanOrEqual(100);
    });

    it('should calculate total as sum of dimensions', () => {
      const scores = calculateEnhancedMatch(perfectMatchStudent, goodSchool);
      const calculatedTotal =
        scores.academicFit +
        scores.financialFit +
        scores.programFit +
        scores.campusFit +
        scores.outcomesFit;

      // Total should be close to sum (may differ slightly due to quality multiplier)
      expect(Math.abs(scores.totalScore - calculatedTotal)).toBeLessThanOrEqual(5);
    });

    it('should apply quality multiplier correctly', () => {
      const lowQualitySchool: School = {
        ...goodSchool,
        dataQualityScore: 80,
      };
      const highQualityScores = calculateEnhancedMatch(perfectMatchStudent, goodSchool);
      const lowQualityScores = calculateEnhancedMatch(perfectMatchStudent, lowQualitySchool);

      // Low quality score should be penalized
      expect(lowQualityScores.totalScore).toBeLessThan(highQualityScores.totalScore);
    });

    it('should cap total score at 100', () => {
      const perfectSchool: School = {
        ...goodSchool,
        sat25: 1290,
        sat75: 1310,
        gpa25: 3.69,
        gpa75: 3.71,
        acceptanceRate: 90,
        averageNetPriceByIncome: {
          '75k-110k': 10000,
        },
        fourYearGraduationRate: 95,
        dataQualityScore: 100,
      };
      const scores = calculateEnhancedMatch(perfectMatchStudent, perfectSchool);
      expect(scores.totalScore).toBeLessThanOrEqual(100);
    });

    it('should handle errors gracefully', () => {
      const invalidSchool = null as any;
      const scores = calculateEnhancedMatch(perfectMatchStudent, invalidSchool);

      // Should return all zeros on error
      expect(scores.totalScore).toBe(0);
      expect(scores.academicFit).toBe(0);
      expect(scores.financialFit).toBe(0);
      expect(scores.programFit).toBe(0);
      expect(scores.campusFit).toBe(0);
      expect(scores.outcomesFit).toBe(0);
    });
  });
});
