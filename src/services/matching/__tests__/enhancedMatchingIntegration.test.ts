/**
 * Enhanced Matching Integration Tests - Level 4
 *
 * TDD: Tests written FIRST, implementation follows
 *
 * Tests the full matching pipeline with all enhanced scorers:
 * - Enhanced Program Fit (Level 3)
 * - Enhanced Financial Fit (Level 3)
 * - Enhanced Outcomes Fit (Level 3)
 * - Diversity Fit (Level 3)
 *
 * Goal: Verify enhanced scorers work together correctly
 */

import { calculateEnhancedProgramFit } from '../scorers/enhancedProgramFit';
import { calculateEnhancedFinancialFit } from '../scorers/enhancedFinancialFit';
import { calculateEnhancedOutcomesFit } from '../scorers/enhancedOutcomesFit';
import { calculateDiversityFit } from '../scorers/diversityFit';
import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';

describe('Enhanced Matching Integration', () => {
  describe('MIT - Top tier CS school', () => {
    const csStudent: StudentProfile = {
      major: 'Computer Science',
      familyIncome: '75k-110k',
      budget: 30000,
    } as StudentProfile;

    const mit: School = {
      name: 'Massachusetts Institute of Technology',
      programs: {
        computer: 0.30, // 30% CS students
        engineering: 0.35,
      },
      retention_rate: 0.98,
      four_year_graduation_rate: 0.95,
      median_earnings_10_yrs: 150000,
      average_net_price_by_income: {
        '75001-110000': 20000, // $20K/year net price
      },
      demographics: {
        race_ethnicity: {
          white: 0.35,
          asian: 0.30,
          hispanic: 0.15,
          black: 0.10,
        },
      },
      first_generation_share: 0.15,
    } as School;

    it('should score all components highly', () => {
      const programScore = calculateEnhancedProgramFit(csStudent, mit);
      const financialScore = calculateEnhancedFinancialFit(csStudent, mit);
      const outcomesScore = calculateEnhancedOutcomesFit(csStudent, mit);

      // MIT should excel in all areas
      expect(programScore).toBeGreaterThan(18); // 20 max
      expect(financialScore).toBeGreaterThan(15); // 20 max (good affordability with fin aid)
      expect(outcomesScore).toBeGreaterThan(9); // 10 max (excellent ROI)
    });

    it('should give neutral diversity score when no preference', () => {
      const diversityScore = calculateDiversityFit(csStudent, mit);
      expect(diversityScore).toBe(5); // Neutral
    });

    it('should boost diversity score for Asian student', () => {
      const asianStudent: StudentProfile = {
        ...csStudent,
        demographics: 'Asian',
      } as StudentProfile;

      const diversityScore = calculateDiversityFit(asianStudent, mit);
      expect(diversityScore).toBeGreaterThan(8); // 30% Asian representation
    });
  });

  describe('State University - Good value school', () => {
    const student: StudentProfile = {
      major: 'Business',
      familyIncome: 50000,
      budget: 15000,
    } as StudentProfile;

    const stateU: School = {
      name: 'State University',
      programs: {
        business_marketing: 0.20, // 20% business students
        education: 0.15,
      },
      retention_rate: 0.85,
      four_year_graduation_rate: 0.70,
      median_earnings_10_yrs: 70000,
      average_net_price_by_income: {
        '48001-75000': 12000, // $12K/year - affordable!
      },
      demographics: {
        race_ethnicity: {
          white: 0.50,
          asian: 0.15,
          hispanic: 0.20,
          black: 0.10,
        },
      },
      first_generation_share: 0.30,
    } as School;

    it('should score moderate on program, high on financial', () => {
      const programScore = calculateEnhancedProgramFit(student, stateU);
      const financialScore = calculateEnhancedFinancialFit(student, stateU);

      expect(programScore).toBeGreaterThan(12); // Good but not elite
      expect(programScore).toBeLessThan(18);

      expect(financialScore).toBeGreaterThan(18); // Excellent affordability
    });

    it('should score well on outcomes (good ROI)', () => {
      const outcomesScore = calculateEnhancedOutcomesFit(student, stateU);

      // ROI: (70K × 6) - (12K × 4) = 420K - 48K = 372K profit
      // Ratio: 372K / 48K = 7.75 (775%) → 10 points
      // Grad: 70% → 6 points
      // Weighted: (10 × 0.6) + (6 × 0.4) = 8.4
      expect(outcomesScore).toBeGreaterThan(7);
      expect(outcomesScore).toBeLessThan(9);
    });

    it('should score highly for first-gen Hispanic student', () => {
      const hispanicFirstGen: StudentProfile = {
        ...student,
        demographics: 'Hispanic',
        firstGeneration: true,
      } as StudentProfile;

      const diversityScore = calculateDiversityFit(hispanicFirstGen, stateU);

      // Hispanic: 20% representation → ~8 points
      // First-gen: 30% support → 10 points
      // Average: 9 points
      expect(diversityScore).toBeGreaterThan(8);
      expect(diversityScore).toBeLessThanOrEqual(10);
    });
  });

  describe('Expensive Private - Poor ROI', () => {
    const student: StudentProfile = {
      major: 'Psychology',
      familyIncome: 60000,
      budget: 25000,
    } as StudentProfile;

    const expensivePrivate: School = {
      name: 'Expensive Private College',
      programs: {
        psychology: 0.15, // 15% psych students
        arts: 0.20,
      },
      retention_rate: 0.80,
      four_year_graduation_rate: 0.75,
      median_earnings_10_yrs: 50000, // Low earnings
      average_net_price_by_income: {
        '48001-75000': 45000, // $45K/year - very expensive!
      },
      demographics: {
        race_ethnicity: {
          white: 0.70,
          asian: 0.10,
          hispanic: 0.10,
          black: 0.05,
        },
      },
      first_generation_share: 0.08,
    } as School;

    it('should score moderate on program', () => {
      const programScore = calculateEnhancedProgramFit(student, expensivePrivate);

      expect(programScore).toBeGreaterThan(10); // Decent program presence
      expect(programScore).toBeLessThan(16);
    });

    it('should score poorly on financial fit', () => {
      const financialScore = calculateEnhancedFinancialFit(student, expensivePrivate);

      // $45K/year vs $25K budget = 80% over budget
      expect(financialScore).toBeLessThan(12); // Poor affordability
    });

    it('should score poorly on outcomes (bad ROI)', () => {
      const outcomesScore = calculateEnhancedOutcomesFit(student, expensivePrivate);

      // ROI: (50K × 6) - (45K × 4) = 300K - 180K = 120K profit
      // Ratio: 120K / 180K = 0.67 (67%) → 1 point
      // Grad: 75% → 7 points
      // Weighted: (1 × 0.6) + (7 × 0.4) = 3.4
      expect(outcomesScore).toBeLessThan(5);
    });

    it('should give neutral/low diversity score', () => {
      const diversityScore = calculateDiversityFit(student, expensivePrivate);
      expect(diversityScore).toBe(5); // Neutral (no preference)
    });
  });

  describe('HBCU - Diversity focus', () => {
    const blackStudent: StudentProfile = {
      major: 'Biology',
      familyIncome: 45000,
      budget: 20000,
      demographics: 'Black',
      firstGeneration: true,
    } as StudentProfile;

    const hbcu: School = {
      name: 'Howard University',
      programs: {
        biological: 0.12,
        health: 0.25,
      },
      retention_rate: 0.88,
      four_year_graduation_rate: 0.68,
      median_earnings_10_yrs: 65000,
      average_net_price_by_income: {
        '30001-48000': 18000,
      },
      demographics: {
        race_ethnicity: {
          black: 0.88, // 88% Black
          white: 0.02,
          hispanic: 0.04,
          asian: 0.02,
        },
      },
      first_generation_share: 0.35, // Strong first-gen support
    } as School;

    it('should score diversity fit perfectly', () => {
      const diversityScore = calculateDiversityFit(blackStudent, hbcu);

      // Black: 88% representation → 10 points
      // First-gen: 35% support → 10 points
      // Average: 10 points
      expect(diversityScore).toBe(10);
    });

    it('should score well on financial and outcomes', () => {
      const financialScore = calculateEnhancedFinancialFit(blackStudent, hbcu);
      const outcomesScore = calculateEnhancedOutcomesFit(blackStudent, hbcu);

      expect(financialScore).toBeGreaterThan(15); // Within budget
      expect(outcomesScore).toBeGreaterThan(6); // Decent ROI
    });

    it('should score moderate on program fit', () => {
      const programScore = calculateEnhancedProgramFit(blackStudent, hbcu);

      expect(programScore).toBeGreaterThan(10); // 12% biology presence
      expect(programScore).toBeLessThan(16);
    });
  });

  describe('Community College - Budget option', () => {
    const lowIncomeStudent: StudentProfile = {
      major: 'Nursing',
      familyIncome: 25000,
      budget: 10000,
    } as StudentProfile;

    const communityCollege: School = {
      name: 'Community College',
      programs: {
        health: 0.30, // Strong nursing/health
      },
      retention_rate: 0.65,
      four_year_graduation_rate: 0.40,
      median_earnings_6_yrs: 45000, // Only 6-year data
      average_net_price_by_income: {
        '0-30000': 5000, // Very affordable!
      },
      demographics: {
        race_ethnicity: {
          hispanic: 0.40,
          white: 0.30,
          black: 0.15,
          asian: 0.10,
        },
      },
      first_generation_share: 0.50, // Very strong first-gen
    } as School;

    it('should score very high on financial fit', () => {
      const financialScore = calculateEnhancedFinancialFit(lowIncomeStudent, communityCollege);

      expect(financialScore).toBe(20); // Perfect affordability
    });

    it('should score moderate on outcomes despite low graduation rate', () => {
      const outcomesScore = calculateEnhancedOutcomesFit(lowIncomeStudent, communityCollege);

      // Low cost offsets low graduation rate
      expect(outcomesScore).toBeGreaterThan(4);
      expect(outcomesScore).toBeLessThan(7);
    });

    it('should score well on program if nursing/health', () => {
      const programScore = calculateEnhancedProgramFit(lowIncomeStudent, communityCollege);

      expect(programScore).toBeGreaterThan(10); // 30% health programs
    });

    it('should score highly for Hispanic first-gen student', () => {
      const hispanicFirstGen: StudentProfile = {
        ...lowIncomeStudent,
        demographics: 'Hispanic',
        firstGeneration: true,
      } as StudentProfile;

      const diversityScore = calculateDiversityFit(hispanicFirstGen, communityCollege);

      // Hispanic: 40% representation → 10 points
      // First-gen: 50% support → 10 points
      // Average: 10 points
      expect(diversityScore).toBe(10);
    });
  });

  describe('Edge cases - Missing data', () => {
    const student: StudentProfile = {
      major: 'Engineering',
      familyIncome: 60000,
      budget: 25000,
    } as StudentProfile;

    const incompleteSchool: School = {
      name: 'Incomplete School Data',
      // Only basic data available
    } as School;

    it('should handle missing programs data gracefully', () => {
      const programScore = calculateEnhancedProgramFit(student, incompleteSchool);
      expect(programScore).toBe(0); // No program data = no match
    });

    it('should handle missing financial data gracefully', () => {
      const financialScore = calculateEnhancedFinancialFit(student, incompleteSchool);
      expect(financialScore).toBeGreaterThanOrEqual(0);
      expect(financialScore).toBeLessThanOrEqual(20);
    });

    it('should handle missing outcomes data gracefully', () => {
      const outcomesScore = calculateEnhancedOutcomesFit(student, incompleteSchool);
      expect(outcomesScore).toBeGreaterThanOrEqual(0);
      expect(outcomesScore).toBeLessThanOrEqual(10);
    });

    it('should handle missing diversity data gracefully', () => {
      const diversityScore = calculateDiversityFit(student, incompleteSchool);
      expect(diversityScore).toBe(5); // Neutral
    });
  });

  describe('Score consistency', () => {
    const student: StudentProfile = {
      major: 'Computer Science',
      familyIncome: 75000,
      budget: 30000,
    } as StudentProfile;

    const school: School = {
      name: 'Test School',
      programs: { computer: 0.25 },
      retention_rate: 0.85,
      four_year_graduation_rate: 0.75,
      median_earnings_10_yrs: 80000,
      average_net_price_by_income: {
        '75001-110000': 25000,
      },
    } as School;

    it('should return consistent scores on repeated calls', () => {
      // Pure functions should be deterministic
      const scores1 = {
        program: calculateEnhancedProgramFit(student, school),
        financial: calculateEnhancedFinancialFit(student, school),
        outcomes: calculateEnhancedOutcomesFit(student, school),
        diversity: calculateDiversityFit(student, school),
      };

      const scores2 = {
        program: calculateEnhancedProgramFit(student, school),
        financial: calculateEnhancedFinancialFit(student, school),
        outcomes: calculateEnhancedOutcomesFit(student, school),
        diversity: calculateDiversityFit(student, school),
      };

      expect(scores1).toEqual(scores2);
    });

    it('should never return NaN or Infinity', () => {
      const programScore = calculateEnhancedProgramFit(student, school);
      const financialScore = calculateEnhancedFinancialFit(student, school);
      const outcomesScore = calculateEnhancedOutcomesFit(student, school);
      const diversityScore = calculateDiversityFit(student, school);

      expect(Number.isFinite(programScore)).toBe(true);
      expect(Number.isFinite(financialScore)).toBe(true);
      expect(Number.isFinite(outcomesScore)).toBe(true);
      expect(Number.isFinite(diversityScore)).toBe(true);
    });

    it('should respect score boundaries', () => {
      const programScore = calculateEnhancedProgramFit(student, school);
      const financialScore = calculateEnhancedFinancialFit(student, school);
      const outcomesScore = calculateEnhancedOutcomesFit(student, school);
      const diversityScore = calculateDiversityFit(student, school);

      // Program and Financial: 0-20
      expect(programScore).toBeGreaterThanOrEqual(0);
      expect(programScore).toBeLessThanOrEqual(20);
      expect(financialScore).toBeGreaterThanOrEqual(0);
      expect(financialScore).toBeLessThanOrEqual(20);

      // Outcomes and Diversity: 0-10
      expect(outcomesScore).toBeGreaterThanOrEqual(0);
      expect(outcomesScore).toBeLessThanOrEqual(10);
      expect(diversityScore).toBeGreaterThanOrEqual(0);
      expect(diversityScore).toBeLessThanOrEqual(10);
    });
  });

  describe('Combined scoring scenarios', () => {
    it('should identify top overall match (high scores across all areas)', () => {
      const idealStudent: StudentProfile = {
        major: 'Computer Science',
        familyIncome: 60000,
        budget: 25000,
        demographics: 'Asian',
        firstGeneration: true,
      } as StudentProfile;

      const idealSchool: School = {
        name: 'Ideal Match',
        programs: { computer: 0.35 },
        retention_rate: 0.95,
        four_year_graduation_rate: 0.90,
        median_earnings_10_yrs: 120000,
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
        demographics: {
          race_ethnicity: { asian: 0.40 },
        },
        first_generation_share: 0.30,
      } as School;

      const programScore = calculateEnhancedProgramFit(idealStudent, idealSchool);
      const financialScore = calculateEnhancedFinancialFit(idealStudent, idealSchool);
      const outcomesScore = calculateEnhancedOutcomesFit(idealStudent, idealSchool);
      const diversityScore = calculateDiversityFit(idealStudent, idealSchool);

      // All scores should be high
      expect(programScore).toBeGreaterThan(18);
      expect(financialScore).toBeGreaterThan(18);
      expect(outcomesScore).toBeGreaterThan(9);
      expect(diversityScore).toBeGreaterThan(9);

      // Total score would be very high (simulating 0-100 scale)
      const totalScore = programScore + financialScore + outcomesScore + diversityScore;
      expect(totalScore).toBeGreaterThan(55); // Out of 60 max
    });

    it('should identify poor overall match (low scores across all areas)', () => {
      const mismatchStudent: StudentProfile = {
        major: 'Computer Science',
        familyIncome: 40000,
        budget: 15000,
        demographics: 'Hispanic',
        firstGeneration: true,
      } as StudentProfile;

      const poorSchool: School = {
        name: 'Poor Match',
        programs: { arts: 0.30 }, // No CS program
        retention_rate: 0.60,
        four_year_graduation_rate: 0.45,
        median_earnings_10_yrs: 40000,
        average_net_price_by_income: {
          '30001-48000': 35000, // Too expensive
        },
        demographics: {
          race_ethnicity: { white: 0.85, hispanic: 0.05 },
        },
        first_generation_share: 0.05,
      } as School;

      const programScore = calculateEnhancedProgramFit(mismatchStudent, poorSchool);
      const financialScore = calculateEnhancedFinancialFit(mismatchStudent, poorSchool);
      const outcomesScore = calculateEnhancedOutcomesFit(mismatchStudent, poorSchool);
      const diversityScore = calculateDiversityFit(mismatchStudent, poorSchool);

      // All scores should be low
      expect(programScore).toBe(0); // No CS program
      expect(financialScore).toBeLessThan(10); // Too expensive
      expect(outcomesScore).toBeLessThan(3); // Poor ROI
      expect(diversityScore).toBeLessThanOrEqual(4); // Low representation

      // Total score would be very low
      const totalScore = programScore + financialScore + outcomesScore + diversityScore;
      expect(totalScore).toBeLessThan(20); // Out of 60 max
    });
  });
});
