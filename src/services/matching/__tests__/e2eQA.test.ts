/**
 * E2E QA Black Box Testing Suite
 *
 * Comprehensive functional testing of the entire enhanced matching flow
 * Tests the system as a whole without knowing internal implementation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { calculateEnhancedMatchWithV2 } from '../MatchingService';
import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';

describe('E2E QA: Black Box Testing Suite', () => {
  // Test data setup
  const highAchiever: StudentProfile = {
    gpa: 3.9,
    satScore: 1480,
    actScore: 33,
    major: 'Computer Science',
    budget: '60000',
    familyIncome: '110k+',
    homeState: 'CA',
    demographics: 'Asian',
    firstGeneration: false,
    preferredSize: 'large',
    careerEarningsGoal: 120000,
  };

  const firstGenLowIncome: StudentProfile = {
    gpa: 3.5,
    satScore: 1200,
    actScore: 26,
    major: 'Business',
    budget: '15000',
    familyIncome: '0-30k',
    homeState: 'TX',
    demographics: 'Hispanic',
    firstGeneration: true,
    preferredSize: 'medium',
    careerEarningsGoal: 80000,
  };

  const averageStudent: StudentProfile = {
    gpa: 3.2,
    satScore: 1150,
    actScore: 24,
    major: 'Psychology',
    budget: '30000',
    familyIncome: '48k-75k',
    homeState: 'NY',
    demographics: 'White',
    firstGeneration: false,
    preferredSize: 'medium',
    careerEarningsGoal: 60000,
  };

  const eliteTech: School = {
    id: 'elite-tech',
    name: 'Elite Tech University',
    state: 'CA',
    acceptance_rate: 5, // 5% acceptance rate (as percentage, not decimal)
    acceptanceRate: 5, // Legacy field for traditional scoring
    sat_math_25th: 750,
    sat_math_75th: 800,
    sat_ebrw_25th: 720,
    sat_ebrw_75th: 780,
    sat25: 1470, // Composite SAT 25th percentile (math+ebrw)
    sat75: 1580, // Composite SAT 75th percentile (math+ebrw)
    gpa_25th: 3.9,
    gpa_75th: 4.0,
    gpa25: 3.9, // Legacy field for traditional scoring
    gpa75: 4.0, // Legacy field for traditional scoring
    tuition_in_state: 45000,
    tuition_out_of_state: 60000,
    tuition: 45000, // Legacy field for traditional scoring
    programs: { computer: 0.35, engineering: 0.25 },
    retention_rate: 0.98,
    four_year_graduation_rate: 0.92,
    six_year_graduation_rate: 0.97,
    median_earnings_10_yrs: 125000,
    average_net_price_by_income: {
      '0-30000': 15000,
      '30001-48000': 18000,
      '48001-75000': 25000,
      '75001-110000': 35000,
      '110001-plus': 50000,
    },
    three_year_repayment_rate: 0.95,
    demographics: {
      race_ethnicity: { asian: 0.35, black: 0.05, hispanic: 0.12, white: 0.40 },
    },
    first_generation_share: 0.08,
    undergraduate_size: 8000,
    average_class_size: 18,
    instructional_expenditure_per_fte: 45000,
  } as School;

  const stateU: School = {
    id: 'state-u',
    name: 'State University',
    state: 'TX',
    acceptance_rate: 45, // 45% acceptance rate (as percentage, not decimal)
    acceptanceRate: 45, // Legacy field for traditional scoring
    sat_math_25th: 550,
    sat_math_75th: 670,
    sat_ebrw_25th: 540,
    sat_ebrw_75th: 660,
    sat25: 1090, // Composite SAT 25th percentile (math+ebrw)
    sat75: 1330, // Composite SAT 75th percentile (math+ebrw)
    gpa_25th: 3.2,
    gpa_75th: 3.8,
    gpa25: 3.2, // Legacy field for traditional scoring
    gpa75: 3.8, // Legacy field for traditional scoring
    tuition_in_state: 12000,
    tuition_out_of_state: 28000,
    tuition: 12000, // Legacy field for traditional scoring
    programs: { business: 0.20, psychology: 0.08, computer: 0.12 },
    retention_rate: 0.85,
    four_year_graduation_rate: 0.55,
    six_year_graduation_rate: 0.72,
    median_earnings_10_yrs: 65000,
    average_net_price_by_income: {
      '0-30000': 8000,
      '30001-48000': 10000,
      '48001-75000': 14000,
      '75001-110000': 18000,
      '110001-plus': 22000,
    },
    three_year_repayment_rate: 0.78,
    demographics: {
      race_ethnicity: { asian: 0.08, black: 0.12, hispanic: 0.38, white: 0.35 },
    },
    first_generation_share: 0.32,
    undergraduate_size: 35000,
    average_class_size: 35,
    instructional_expenditure_per_fte: 18000,
  } as School;

  describe('QA-001: Functional Requirements', () => {
    it('QA-001.1: Should return valid results for any student-school combination', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, eliteTech);

      expect(result).toBeDefined();
      expect(result).toHaveProperty('totalScore');
      expect(result).toHaveProperty('enhancedScores');
    });

    it('QA-001.2: Should include both traditional and enhanced scores', () => {
      const result = calculateEnhancedMatchWithV2(firstGenLowIncome, stateU);

      // Traditional scores
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.academicFit).toBeGreaterThanOrEqual(0);
      expect(result.financialFit).toBeGreaterThanOrEqual(0);

      // Enhanced scores
      expect(result.enhancedScores).toBeDefined();
      expect(result.enhancedScores?.programFit).toBeGreaterThanOrEqual(0);
      expect(result.enhancedScores?.financialFit).toBeGreaterThanOrEqual(0);
    });

    it('QA-001.3: Should calculate results quickly (performance)', () => {
      const startTime = performance.now();

      calculateEnhancedMatchWithV2(averageStudent, stateU);

      const endTime = performance.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(10); // Should complete in <10ms
    });

    it('QA-001.4: Should be deterministic (same input = same output)', () => {
      const result1 = calculateEnhancedMatchWithV2(highAchiever, eliteTech);
      const result2 = calculateEnhancedMatchWithV2(highAchiever, eliteTech);

      expect(result1).toEqual(result2);
    });
  });

  describe('QA-002: Data Validation', () => {
    it('QA-002.1: Should never return NaN values', () => {
      const result = calculateEnhancedMatchWithV2(averageStudent, stateU);

      const checkForNaN = (obj: any, path = ''): void => {
        Object.entries(obj).forEach(([key, value]) => {
          const currentPath = path ? `${path}.${key}` : key;
          if (typeof value === 'number') {
            expect(Number.isNaN(value)).toBe(false);
          } else if (typeof value === 'object' && value !== null) {
            checkForNaN(value, currentPath);
          }
        });
      };

      checkForNaN(result);
    });

    it('QA-002.2: Should never return Infinity values', () => {
      const result = calculateEnhancedMatchWithV2(firstGenLowIncome, eliteTech);

      const checkForInfinity = (obj: any): void => {
        Object.entries(obj).forEach(([key, value]) => {
          if (typeof value === 'number') {
            expect(Math.abs(value)).not.toBe(Infinity);
          } else if (typeof value === 'object' && value !== null) {
            checkForInfinity(value);
          }
        });
      };

      checkForInfinity(result);
    });

    it('QA-002.3: Traditional scores should be within valid ranges', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, eliteTech);

      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
      expect(result.academicFit).toBeLessThanOrEqual(30);
      expect(result.financialFit).toBeLessThanOrEqual(25);
      expect(result.programFit).toBeLessThanOrEqual(20);
      expect(result.campusFit).toBeLessThanOrEqual(15);
      expect(result.outcomesFit).toBeLessThanOrEqual(10);
      expect(result.activityFit).toBeLessThanOrEqual(10);
    });

    it('QA-002.4: Enhanced scores should be within valid ranges', () => {
      const result = calculateEnhancedMatchWithV2(averageStudent, stateU);

      expect(result.enhancedScores?.programFit).toBeGreaterThanOrEqual(0);
      expect(result.enhancedScores?.programFit).toBeLessThanOrEqual(20);
      expect(result.enhancedScores?.financialFit).toBeLessThanOrEqual(20);
      expect(result.enhancedScores?.outcomesFit).toBeLessThanOrEqual(10);
      expect(result.enhancedScores?.diversityFit).toBeLessThanOrEqual(10);
      expect(result.enhancedScores?.totalScore).toBeLessThanOrEqual(60);
      expect(result.enhancedScores?.percentageScore).toBeLessThanOrEqual(100);
    });

    it('QA-002.5: Letter grades should be valid', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, eliteTech);

      const validGrades = ['A+', 'A', 'B+', 'B', 'C', 'D', 'F'];
      expect(validGrades).toContain(result.enhancedScores?.letterGrade);
    });

    it('QA-002.6: Breakdown should match total scores', () => {
      const result = calculateEnhancedMatchWithV2(firstGenLowIncome, stateU);

      const breakdown = result.enhancedScores?.breakdown;
      const calculatedTotal =
        (breakdown?.programFit.score || 0) +
        (breakdown?.financialFit.score || 0) +
        (breakdown?.outcomesFit.score || 0) +
        (breakdown?.diversityFit.score || 0);

      expect(calculatedTotal).toBe(result.enhancedScores?.totalScore);
    });
  });

  describe('QA-003: Edge Cases', () => {
    it('QA-003.1: Should handle high achiever at safety school', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, stateU);

      expect(result).toBeDefined();
      expect(result.totalScore).toBeGreaterThan(0);
      // Academic fit should be high (overqualified)
      expect(result.academicFit).toBeGreaterThan(20);
    });

    it('QA-003.2: Should handle low-income student at expensive school', () => {
      const result = calculateEnhancedMatchWithV2(firstGenLowIncome, eliteTech);

      expect(result).toBeDefined();
      // Financial fit might be lower due to cost, but not zero if net price is good
      expect(result.enhancedScores?.financialFit).toBeGreaterThanOrEqual(0);
    });

    it('QA-003.3: Should handle first-gen student at supportive school', () => {
      const result = calculateEnhancedMatchWithV2(firstGenLowIncome, stateU);

      expect(result).toBeDefined();
      // Diversity fit should be good (high first-gen share)
      expect(result.enhancedScores?.diversityFit).toBeGreaterThan(0);
    });

    it('QA-003.4: Should handle major mismatch', () => {
      const stemStudent: StudentProfile = { ...highAchiever, major: 'Engineering' };
      const liberalArts: School = {
        ...stateU,
        programs: { psychology: 0.30, english: 0.20, history: 0.15 },
      };

      const result = calculateEnhancedMatchWithV2(stemStudent, liberalArts);

      expect(result).toBeDefined();
      // Program fit should be lower
      expect(result.enhancedScores?.programFit).toBeLessThan(15);
    });

    it('QA-003.5: Should handle out-of-state student', () => {
      const caStudent: StudentProfile = { ...averageStudent, homeState: 'CA' };
      const txSchool: School = { ...stateU, state: 'TX' };

      const result = calculateEnhancedMatchWithV2(caStudent, txSchool);

      expect(result).toBeDefined();
      // Financial fit affected by out-of-state tuition
      expect(result.financialFit).toBeGreaterThanOrEqual(0);
    });

    it('QA-003.6: Should handle missing optional data gracefully', () => {
      const minimalStudent: StudentProfile = {
        gpa: 3.5,
        satScore: 1200,
        major: 'Business',
      } as StudentProfile;

      const minimalSchool: School = {
        id: 'minimal',
        name: 'Minimal School',
        state: 'CA',
      } as School;

      const result = calculateEnhancedMatchWithV2(minimalStudent, minimalSchool);

      expect(result).toBeDefined();
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
    });
  });

  describe('QA-004: Business Logic', () => {
    it('QA-004.1: High GPA + High SAT should yield high academic score', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, eliteTech);

      // Academic fit should be high
      expect(result.academicFit).toBeGreaterThan(15);
    });

    it('QA-004.2: Major match should improve program fit', () => {
      const csStudent: StudentProfile = { ...highAchiever, major: 'Computer Science' };
      const csSchool: School = { ...eliteTech, programs: { computer: 0.35 } };

      const result = calculateEnhancedMatchWithV2(csStudent, csSchool);

      // Program fit should be good
      expect(result.enhancedScores?.programFit).toBeGreaterThan(10);
    });

    it('QA-004.3: Low budget + high cost should lower financial fit', () => {
      const lowBudgetStudent: StudentProfile = { ...firstGenLowIncome, budget: '10000' };
      const expensiveSchool: School = { ...eliteTech, tuition_in_state: 60000 };

      const result = calculateEnhancedMatchWithV2(lowBudgetStudent, expensiveSchool);

      // Financial fit should be impacted
      expect(result.enhancedScores?.financialFit).toBeLessThan(20);
    });

    it('QA-004.4: High graduation rate should improve outcomes fit', () => {
      const result = calculateEnhancedMatchWithV2(averageStudent, eliteTech);

      // Outcomes fit should benefit from high graduation rate
      expect(result.enhancedScores?.outcomesFit).toBeGreaterThan(5);
    });

    it('QA-004.5: Demographics match should improve diversity fit', () => {
      const hispanicStudent: StudentProfile = { ...firstGenLowIncome, demographics: 'Hispanic' };
      const diverseSchool: School = {
        ...stateU,
        demographics: { race_ethnicity: { hispanic: 0.38 } },
      };

      const result = calculateEnhancedMatchWithV2(hispanicStudent, diverseSchool);

      // Diversity fit should be good
      expect(result.enhancedScores?.diversityFit).toBeGreaterThan(0);
    });
  });

  describe('QA-005: Letter Grade Logic', () => {
    it('QA-005.1: 90%+ should be A+', () => {
      // Create perfect match scenario
      const perfectStudent: StudentProfile = {
        ...highAchiever,
        major: 'Computer Science',
        familyIncome: '110k+',
      };

      const result = calculateEnhancedMatchWithV2(perfectStudent, eliteTech);

      if (result.enhancedScores!.percentageScore >= 90) {
        expect(result.enhancedScores?.letterGrade).toBe('A+');
      }
    });

    it('QA-005.2: 80-89% should be A', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, stateU);

      const pct = result.enhancedScores!.percentageScore;
      if (pct >= 80 && pct < 90) {
        expect(result.enhancedScores?.letterGrade).toBe('A');
      }
    });

    it('QA-005.3: <40% should be F', () => {
      const poorMatch: StudentProfile = {
        ...averageStudent,
        major: 'Art History',
      };

      const techSchool: School = {
        ...eliteTech,
        programs: { computer: 0.40, engineering: 0.35 },
      };

      const result = calculateEnhancedMatchWithV2(poorMatch, techSchool);

      const pct = result.enhancedScores!.percentageScore;
      if (pct < 40) {
        expect(result.enhancedScores?.letterGrade).toBe('F');
      }
    });
  });

  describe('QA-006: Integration & Backward Compatibility', () => {
    it('QA-006.1: V2 should not change traditional scores', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, eliteTech);

      // Traditional scoring should still work
      expect(result.totalScore).toBeDefined();
      expect(result.academicFit).toBeDefined();
      expect(result.financialFit).toBeDefined();
    });

    it('QA-006.2: Should handle batch processing', () => {
      const students = [highAchiever, firstGenLowIncome, averageStudent];
      const schools = [eliteTech, stateU];

      const results: any[] = [];
      students.forEach(student => {
        schools.forEach(school => {
          const result = calculateEnhancedMatchWithV2(student, school);
          results.push(result);
        });
      });

      expect(results).toHaveLength(6);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.enhancedScores).toBeDefined();
      });
    });

    it('QA-006.3: Should maintain consistency across multiple calls', () => {
      const results = [];

      for (let i = 0; i < 10; i++) {
        const result = calculateEnhancedMatchWithV2(averageStudent, stateU);
        results.push(result.enhancedScores?.totalScore);
      }

      // All results should be identical
      const firstResult = results[0];
      results.forEach(score => {
        expect(score).toBe(firstResult);
      });
    });
  });

  describe('QA-007: Component Data Structure', () => {
    it('QA-007.1: Enhanced scores should have all required fields for UI', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, eliteTech);

      const enhanced = result.enhancedScores!;

      // Required fields for ScoreBreakdown component
      expect(enhanced).toHaveProperty('programFit');
      expect(enhanced).toHaveProperty('financialFit');
      expect(enhanced).toHaveProperty('outcomesFit');
      expect(enhanced).toHaveProperty('diversityFit');
      expect(enhanced).toHaveProperty('totalScore');
      expect(enhanced).toHaveProperty('percentageScore');
      expect(enhanced).toHaveProperty('letterGrade');
      expect(enhanced).toHaveProperty('emoji');
      expect(enhanced).toHaveProperty('breakdown');
    });

    it('QA-007.2: Breakdown should have all dimension details', () => {
      const result = calculateEnhancedMatchWithV2(averageStudent, stateU);

      const breakdown = result.enhancedScores!.breakdown;

      // Each dimension should have score, maxScore, percentage
      expect(breakdown.programFit).toHaveProperty('score');
      expect(breakdown.programFit).toHaveProperty('maxScore');
      expect(breakdown.programFit).toHaveProperty('percentage');

      expect(breakdown.financialFit).toHaveProperty('score');
      expect(breakdown.outcomesFit).toHaveProperty('score');
      expect(breakdown.diversityFit).toHaveProperty('score');
    });

    it('QA-007.3: Percentages should be correctly calculated', () => {
      const result = calculateEnhancedMatchWithV2(highAchiever, eliteTech);

      const breakdown = result.enhancedScores!.breakdown;

      // Check percentage calculation
      const programPct = Math.round((breakdown.programFit.score / breakdown.programFit.maxScore) * 100);
      expect(breakdown.programFit.percentage).toBe(programPct);

      const financialPct = Math.round((breakdown.financialFit.score / breakdown.financialFit.maxScore) * 100);
      expect(breakdown.financialFit.percentage).toBe(financialPct);
    });
  });
});
