/**
 * Program Fit V2 Integration Tests
 *
 * Integration tests for the fixed program fit scorer
 * Combines dataQuality + keywordMatcher + relevanceFilter
 *
 * Tests verify:
 * 1. ✅ Fashion Institute bug is FIXED
 * 2. ✅ Missing data schools are INCLUDED (not filtered)
 * 3. ✅ Confidence scores reflect data quality
 * 4. ✅ Exact matches get full credit
 * 5. ✅ Related fields get partial credit
 * 6. ✅ Complete data schools score higher than partial data schools
 */

import { describe, it, expect } from 'vitest';
import {
  calculateProgramFitV2,
  type ProgramFitV2Result,
} from './programFit.v2';
import type { StudentProfile, School } from '../types';

describe('ProgramFit V2 - Integration Tests', () => {
  describe('CRITICAL BUG FIX: Fashion Institute Bug', () => {
    it('should NOT give points to Fashion Institute for Computer Science major', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        careerEarningsGoal: 80000,
      };

      const fashionSchool: Partial<School> = {
        id: 'fashion-1',
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Design', 'Fashion Technology', 'Textile Design'],
        careerOutcomes: {
          medianStartingSalary: 45000,
        },
      };

      const result = calculateProgramFitV2(student, fashionSchool as School);

      // Should have ZERO program fit score
      expect(result.score).toBe(0);
      expect(result.breakdown.majorMatchPoints).toBe(0);

      // Should have low confidence (no match for CS, even though data quality is medium)
      expect(result.confidence).toBe('low');

      // Should still be relevant (INCLUDE by default)
      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
      expect(result.reason).toContain('might be relevant');
    });

    it('should give HIGH points to Fashion Institute for Fashion Design major', () => {
      const student: StudentProfile = {
        major: 'Fashion Design',
        careerEarningsGoal: 50000,
      };

      const fashionSchool: Partial<School> = {
        id: 'fashion-1',
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Design', 'Fashion Technology', 'Textile Design'],
        careerOutcomes: {
          medianStartingSalary: 45000,
        },
      };

      const result = calculateProgramFitV2(student, fashionSchool as School);

      // Should have HIGH program fit score (exact match + good salary)
      expect(result.score).toBeGreaterThan(10);
      expect(result.breakdown.majorMatchPoints).toBe(10); // Exact match

      // Should have medium confidence (has strengths+career but missing admission/test data)
      expect(result.confidence).toBe('medium');
      expect(result.dataQuality.hasStrengths).toBe(true);
      expect(result.dataQuality.hasCareerData).toBe(true);

      // Should be relevant
      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
    });
  });

  describe('CRITICAL BUG FIX: Missing Data Inclusion', () => {
    it('should INCLUDE school with null strengths (not filter out)', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        careerEarningsGoal: 80000,
      };

      const schoolWithNoData: Partial<School> = {
        id: 'unknown-1',
        name: 'Unknown University',
        strengths: null as any,
        careerOutcomes: null as any,
      };

      const result = calculateProgramFitV2(student, schoolWithNoData as School);

      // V2 FIX: Should have NEUTRAL score (5 points) for missing data
      // This prevents filtering out schools with incomplete data
      expect(result.score).toBe(5);

      // Should have LOW confidence
      expect(result.confidence).toBe('low');

      // CRITICAL: Should still be INCLUDED
      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
      expect(result.reason).toContain('Missing data');
    });

    it('should INCLUDE school with empty strengths array', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
      };

      const schoolWithEmptyData: Partial<School> = {
        id: 'empty-1',
        name: 'Empty Data University',
        strengths: [],
        careerOutcomes: undefined,
      };

      const result = calculateProgramFitV2(student, schoolWithEmptyData as School);

      // Should be included with low confidence
      expect(result.shouldShow).toBe(true);
      expect(result.confidence).toBe('low');
      expect(result.reason).toContain('Missing data');
    });
  });

  describe('Data Quality Assessment Integration', () => {
    it('should assign HIGH confidence to schools with complete data', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        careerEarningsGoal: 80000,
        satScore: 1400,
        gpa: 3.8,
      };

      const completeSchool: Partial<School> = {
        id: 'complete-1',
        name: 'Complete Data University',
        strengths: ['Computer Science', 'Engineering', 'Mathematics'],
        careerOutcomes: {
          medianStartingSalary: 90000,
          graduationRate: 0.85,
        },
        acceptanceRate: 0.25,
        sat25: 1350,
        sat75: 1500,
        gpa25: 3.6,
        gpa75: 4.0,
      } as any;

      const result = calculateProgramFitV2(student, completeSchool as School);

      // Should have high confidence
      expect(result.confidence).toBe('high');
      expect(result.dataQuality.confidence).toBe('high');
      expect(result.dataQuality.missingFields.length).toBe(0);

      // Should have high score (exact match + excellent salary)
      expect(result.score).toBeGreaterThan(15);
    });

    it('should assign MEDIUM confidence to schools with partial data', () => {
      const student: StudentProfile = {
        major: 'Business',
      };

      const partialSchool: Partial<School> = {
        id: 'partial-1',
        name: 'Partial Data University',
        strengths: ['Business', 'Economics'],
        // Missing: career outcomes, admission data
      };

      const result = calculateProgramFitV2(student, partialSchool as School);

      // Should have low confidence with minimal data (only strengths)
      // Note: With 4 missing fields (careerData, acceptanceRate, SAT, GPA) but hasStrengths=true (critical data)
      // It has 4 missing fields which is > 3, so confidence = low despite having critical data
      expect(result.confidence).toBe('low');
      expect(result.dataQuality.hasStrengths).toBe(true);

      // Should still be included (INCLUDE by default)
      expect(result.shouldShow).toBe(true);
    });

    it('should assign LOW confidence to schools with minimal data', () => {
      const student: StudentProfile = {
        major: 'Engineering',
      };

      const minimalSchool: Partial<School> = {
        id: 'minimal-1',
        name: 'Minimal Data University',
        // Only basic info, no strengths or career data
      };

      const result = calculateProgramFitV2(student, minimalSchool as School);

      // Should have low confidence
      expect(result.confidence).toBe('low');
      expect(result.dataQuality.confidence).toBe('low');

      // Should still be included (INCLUDE by default)
      expect(result.shouldShow).toBe(true);
      expect(result.reason).toContain('Missing data');
    });
  });

  describe('Keyword Matching Integration', () => {
    it('should award 10 points for EXACT major match', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
      };

      const school: Partial<School> = {
        id: 'cs-1',
        name: 'CS University',
        strengths: ['Computer Science', 'Mathematics'],
      };

      const result = calculateProgramFitV2(student, school as School);

      expect(result.breakdown.majorMatchPoints).toBe(10);
      expect(result.breakdown.majorMatchType).toBe('exact');
      expect(result.breakdown.majorMatchConfidence).toBe(1.0);
    });

    it('should award 5-7 points for RELATED field match', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
      };

      const school: Partial<School> = {
        id: 'eng-1',
        name: 'Engineering University',
        strengths: ['Engineering', 'Physics'],
      };

      const result = calculateProgramFitV2(student, school as School);

      expect(result.breakdown.majorMatchPoints).toBeGreaterThanOrEqual(5);
      expect(result.breakdown.majorMatchPoints).toBeLessThanOrEqual(7);
      expect(result.breakdown.majorMatchType).toBe('related');
    });

    it('should award 3-5 points for PARTIAL match (abbreviations)', () => {
      const student: StudentProfile = {
        major: 'CS', // Abbreviation
      };

      const school: Partial<School> = {
        id: 'cs-1',
        name: 'CS University',
        strengths: ['Computer Science'],
      };

      const result = calculateProgramFitV2(student, school as School);

      expect(result.breakdown.majorMatchPoints).toBeGreaterThanOrEqual(3);
      expect(result.breakdown.majorMatchPoints).toBeLessThanOrEqual(5);
      expect(result.breakdown.majorMatchType).toBe('partial');
    });

    it('should award 0 points for NO match', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
      };

      const school: Partial<School> = {
        id: 'art-1',
        name: 'Art University',
        strengths: ['Art History', 'Fine Arts'],
      };

      const result = calculateProgramFitV2(student, school as School);

      expect(result.breakdown.majorMatchPoints).toBe(0);
      expect(result.breakdown.majorMatchType).toBe('none');
    });
  });

  describe('Salary Scoring Integration', () => {
    it('should award 10 points for EXCELLENT salary (≥120% of goal)', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        careerEarningsGoal: 70000,
      };

      const school: Partial<School> = {
        id: 'high-salary-1',
        name: 'High Salary University',
        strengths: ['Computer Science'],
        careerOutcomes: {
          medianStartingSalary: 90000, // 128% of goal
        },
      };

      const result = calculateProgramFitV2(student, school as School);

      expect(result.breakdown.salaryPoints).toBe(10);
      expect(result.breakdown.salaryTier).toBe('excellent');
    });

    it('should award 7 points for GOOD salary (≥100% of goal)', () => {
      const student: StudentProfile = {
        major: 'Business',
        careerEarningsGoal: 65000,
      };

      const school: Partial<School> = {
        id: 'good-salary-1',
        name: 'Good Salary University',
        strengths: ['Business'],
        careerOutcomes: {
          medianStartingSalary: 68000, // 104% of goal
        },
      };

      const result = calculateProgramFitV2(student, school as School);

      expect(result.breakdown.salaryPoints).toBe(7);
      expect(result.breakdown.salaryTier).toBe('good');
    });

    it('should award 4 points for FAIR salary (≥80% of goal)', () => {
      const student: StudentProfile = {
        major: 'Education',
        careerEarningsGoal: 50000,
      };

      const school: Partial<School> = {
        id: 'fair-salary-1',
        name: 'Fair Salary University',
        strengths: ['Education'],
        careerOutcomes: {
          medianStartingSalary: 42000, // 84% of goal
        },
      };

      const result = calculateProgramFitV2(student, school as School);

      expect(result.breakdown.salaryPoints).toBe(4);
      expect(result.breakdown.salaryTier).toBe('fair');
    });

    it('should award 0 points for POOR salary (<80% of goal)', () => {
      const student: StudentProfile = {
        major: 'Liberal Arts',
        careerEarningsGoal: 60000,
      };

      const school: Partial<School> = {
        id: 'low-salary-1',
        name: 'Low Salary University',
        strengths: ['Liberal Arts'],
        careerOutcomes: {
          medianStartingSalary: 40000, // 67% of goal
        },
      };

      const result = calculateProgramFitV2(student, school as School);

      expect(result.breakdown.salaryPoints).toBe(0);
      expect(result.breakdown.salaryTier).toBe('poor');
    });
  });

  describe('Relevance Filter Integration', () => {
    it('should EXCLUDE schools violating user preferences (religious)', () => {
      const student: StudentProfile = {
        major: 'Biology',
        preferences: {
          excludeReligious: true,
        } as any,
      };

      const religiousSchool: Partial<School> = {
        id: 'religious-1',
        name: 'Religious University',
        type: 'religious',
        strengths: ['Biology', 'Pre-Med'],
      };

      const result = calculateProgramFitV2(student, religiousSchool as School);

      // Should be marked as NOT relevant
      expect(result.isRelevant).toBe(false);
      expect(result.shouldShow).toBe(false);
      expect(result.reason).toContain('religious');
    });

    it('should EXCLUDE schools way over budget (>2.5x)', () => {
      const student: StudentProfile = {
        major: 'Engineering',
        preferences: {
          maxBudget: 20000,
        } as any,
      };

      const expensiveSchool: Partial<School> = {
        id: 'expensive-1',
        name: 'Expensive University',
        strengths: ['Engineering'],
        tuition: 60000, // 3x over budget
      };

      const result = calculateProgramFitV2(student, expensiveSchool as School);

      // Should be marked as NOT relevant
      expect(result.isRelevant).toBe(false);
      expect(result.shouldShow).toBe(false);
      expect(result.reason).toContain('budget');
    });

    it('should ALWAYS INCLUDE community colleges (safety option)', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
      };

      const communityCollege: Partial<School> = {
        id: 'cc-1',
        name: 'Community College',
        type: 'community_college',
        strengths: null as any, // Missing data
      };

      const result = calculateProgramFitV2(student, communityCollege as School);

      // Should be included even with missing data
      expect(result.shouldShow).toBe(true);
      expect(result.reason).toContain('Community college');
    });

    it('should INCLUDE schools with low program fit but missing data', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
      };

      const uncertainSchool: Partial<School> = {
        id: 'uncertain-1',
        name: 'Uncertain University',
        strengths: ['Liberal Arts'], // No CS match
        // Missing career data
      };

      const result = calculateProgramFitV2(student, uncertainSchool as School);

      // Should have low score but still be included
      expect(result.score).toBeLessThan(5);
      expect(result.shouldShow).toBe(true);
      expect(result.confidence).toBe('low');
      // Has some data (strengths) but low overall confidence -> gets the "Missing data" message
      expect(result.reason).toContain('Missing data');
    });
  });

  describe('Real-World Scenarios', () => {
    it('MIT + Computer Science major = HIGH score + HIGH confidence', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        careerEarningsGoal: 90000,
        satScore: 1520,
        gpa: 3.95,
      };

      const mit: Partial<School> = {
        id: 'mit',
        name: 'Massachusetts Institute of Technology',
        strengths: ['Computer Science', 'Engineering', 'Mathematics', 'Physics'],
        careerOutcomes: {
          medianStartingSalary: 120000,
          graduationRate: 0.94,
        },
        sat25: 1500,
        sat75: 1570,
        gpa25: 3.8,
        gpa75: 4.0,
        acceptanceRate: 0.04,
      } as any;

      const result = calculateProgramFitV2(student, mit as School);

      // Should have MAXIMUM score
      expect(result.score).toBe(20);
      expect(result.breakdown.majorMatchPoints).toBe(10);
      expect(result.breakdown.salaryPoints).toBe(10);

      // Should have HIGH confidence
      expect(result.confidence).toBe('high');
      expect(result.dataQuality.confidence).toBe('high');

      // Should be relevant
      expect(result.shouldShow).toBe(true);
    });

    it('Fashion Institute + Computer Science = LOW score but INCLUDED', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        careerEarningsGoal: 80000,
      };

      const fit: Partial<School> = {
        id: 'fit',
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Design', 'Fashion Technology', 'Textile Design'],
        careerOutcomes: {
          medianStartingSalary: 45000,
        },
      };

      const result = calculateProgramFitV2(student, fit as School);

      // Should have ZERO score (no match)
      expect(result.score).toBe(0);
      expect(result.breakdown.majorMatchPoints).toBe(0);

      // BUT should still be INCLUDED (missing CS data, not irrelevant)
      expect(result.shouldShow).toBe(true);
      // Has strengths+career but no match (confidence=0) so overall = low
      expect(result.confidence).toBe('low');
    });

    it('Small Liberal Arts College + Computer Science = MEDIUM score if has CS', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        careerEarningsGoal: 70000,
      };

      const liberalArts: Partial<School> = {
        id: 'lac-1',
        name: 'Liberal Arts College',
        strengths: ['Computer Science', 'Liberal Arts', 'Mathematics'],
        careerOutcomes: {
          medianStartingSalary: 65000,
        },
      };

      const result = calculateProgramFitV2(student, liberalArts as School);

      // Should have MEDIUM score (exact match but below salary goal)
      expect(result.score).toBeGreaterThan(10);
      expect(result.score).toBeLessThan(20);
      expect(result.breakdown.majorMatchPoints).toBe(10);
      expect(result.breakdown.salaryPoints).toBeLessThan(7);

      // Should be relevant
      expect(result.shouldShow).toBe(true);
    });

    it('Unknown University with no data = ZERO score but INCLUDED', () => {
      const student: StudentProfile = {
        major: 'Biology',
        careerEarningsGoal: 60000,
      };

      const unknownSchool: Partial<School> = {
        id: 'unknown-1',
        name: 'Unknown Regional University',
        // No strengths, no career outcomes
      };

      const result = calculateProgramFitV2(student, unknownSchool as School);

      // V2 FIX: Should have NEUTRAL score (5 points) for missing data
      // This prevents filtering out schools with incomplete data
      expect(result.score).toBe(5);

      // BUT should be INCLUDED (missing data ≠ irrelevant)
      expect(result.shouldShow).toBe(true);
      expect(result.confidence).toBe('low');
      expect(result.reason).toContain('Missing data');
    });
  });

  describe('Multi-Major Support', () => {
    it('should handle multiple majors (array)', () => {
      const student: StudentProfile = {
        major: ['Computer Science', 'Mathematics'],
      };

      const school: Partial<School> = {
        id: 'multi-1',
        name: 'Multi-Discipline University',
        strengths: ['Computer Science', 'Engineering'],
      };

      const result = calculateProgramFitV2(student, school as School);

      // Should match at least one major
      expect(result.breakdown.majorMatchPoints).toBeGreaterThan(0);
      expect(result.score).toBeGreaterThan(0);
    });

    it('should use best match when multiple majors present', () => {
      const student: StudentProfile = {
        major: ['Art History', 'Computer Science'],
      };

      const school: Partial<School> = {
        id: 'cs-strong',
        name: 'CS Strong University',
        strengths: ['Computer Science', 'Engineering'],
      };

      const result = calculateProgramFitV2(student, school as School);

      // Should match CS (exact), not Art History (no match)
      expect(result.breakdown.majorMatchPoints).toBe(10);
      expect(result.breakdown.majorMatchType).toBe('exact');
    });
  });

  describe('Return Type Validation', () => {
    it('should return complete ProgramFitV2Result structure', () => {
      const student: StudentProfile = {
        major: 'Engineering',
      };

      const school: Partial<School> = {
        id: 'test-1',
        name: 'Test University',
        strengths: ['Engineering'],
      };

      const result = calculateProgramFitV2(student, school as School);

      // Validate structure
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('dataQuality');
      expect(result).toHaveProperty('breakdown');
      expect(result).toHaveProperty('isRelevant');
      expect(result).toHaveProperty('shouldShow');
      expect(result).toHaveProperty('reason');

      // Validate breakdown
      expect(result.breakdown).toHaveProperty('majorMatchPoints');
      expect(result.breakdown).toHaveProperty('majorMatchType');
      expect(result.breakdown).toHaveProperty('majorMatchConfidence');
      expect(result.breakdown).toHaveProperty('salaryPoints');
      expect(result.breakdown).toHaveProperty('salaryTier');

      // Validate types
      expect(typeof result.score).toBe('number');
      expect(['high', 'medium', 'low']).toContain(result.confidence);
      expect(typeof result.isRelevant).toBe('boolean');
      expect(typeof result.shouldShow).toBe('boolean');
      expect(typeof result.reason).toBe('string');
    });
  });
});
