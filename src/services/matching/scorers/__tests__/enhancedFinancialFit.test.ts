/**
 * Enhanced Financial Fit Tests - Level 3 Composite Scorer
 *
 * TDD: Tests written FIRST, implementation follows
 *
 * This scorer uses:
 * - Level 1: getNetPriceForIncome()
 * - Level 2: scoreAffordability(), scoreDebtBurden()
 */

import { calculateEnhancedFinancialFit } from '../enhancedFinancialFit';
import type { StudentProfile, School } from '../../types/MatchingAlgorithm.types';

describe('calculateEnhancedFinancialFit', () => {
  describe('low-income students ($25K)', () => {
    const lowIncomeStudent: StudentProfile = {
      familyIncome: 25000,
      budget: 15000,
    } as StudentProfile;

    it('should score affordable private school highly', () => {
      const affordablePrivate: School = {
        average_net_price_by_income: {
          '0-30000': 8000, // Only $8K for low income!
        },
        median_debt_completers: 15000,
        three_year_repayment_rate: 0.75, // 75% repaying
        tuition_out_of_state: 60000, // Sticker price irrelevant
      } as School;

      const score = calculateEnhancedFinancialFit(lowIncomeStudent, affordablePrivate);

      // Should be highly affordable: 8K < 15K budget
      // Plus debt bonus for 75% repayment
      expect(score).toBeGreaterThan(22);
      expect(score).toBeLessThanOrEqual(25);
    });

    it('should score expensive school lower even with aid', () => {
      const expensiveSchool: School = {
        average_net_price_by_income: {
          '0-30000': 25000, // Still $25K after aid
        },
        median_debt_completers: 40000,
        three_year_repayment_rate: 0.30, // Only 30% repaying
      } as School;

      const score = calculateEnhancedFinancialFit(lowIncomeStudent, expensiveSchool);

      // Over budget + debt penalty
      expect(score).toBeLessThan(15);
    });
  });

  describe('middle-income students ($75K)', () => {
    const middleIncomeStudent: StudentProfile = {
      familyIncome: 75000,
      budget: 30000,
    } as StudentProfile;

    it('should use correct income bracket (48-75K)', () => {
      const school: School = {
        average_net_price_by_income: {
          '0-30000': 5000,
          '30001-48000': 15000,
          '48001-75000': 25000, // Should use this bracket
          '75001-110000': 35000,
          '110001-plus': 50000,
        },
        median_debt_completers: 20000,
        three_year_repayment_rate: 0.70,
      } as School;

      const score = calculateEnhancedFinancialFit(middleIncomeStudent, school);

      // 25K net price vs 30K budget = affordable
      expect(score).toBeGreaterThan(20);
    });
  });

  describe('high-income students ($150K)', () => {
    const highIncomeStudent: StudentProfile = {
      familyIncome: 150000,
      budget: 70000,
    } as StudentProfile;

    it('should use 110K+ bracket', () => {
      const eliteSchool: School = {
        average_net_price_by_income: {
          '110001-plus': 65000, // Full sticker price
        },
        median_debt_completers: 25000,
        three_year_repayment_rate: 0.80,
      } as School;

      const score = calculateEnhancedFinancialFit(highIncomeStudent, eliteSchool);

      // 65K vs 70K budget = affordable
      expect(score).toBeGreaterThan(20);
    });

    it('should handle schools that cost more than budget', () => {
      const veryExpensive: School = {
        average_net_price_by_income: {
          '110001-plus': 85000, // Over budget
        },
        median_debt_completers: 30000,
        three_year_repayment_rate: 0.75, // +5 bonus
      } as School;

      const score = calculateEnhancedFinancialFit(highIncomeStudent, veryExpensive);

      // Over budget but manageable debt: ~16.5 affordability + 5 debt = ~21.5
      expect(score).toBeGreaterThan(20);
      expect(score).toBeLessThan(23);
    });
  });

  describe('debt burden impact', () => {
    const student: StudentProfile = {
      familyIncome: 60000,
      budget: 25000,
    } as StudentProfile;

    it('should boost score for low debt burden (high repayment)', () => {
      const lowDebtSchool: School = {
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
        median_debt_completers: 15000,
        three_year_repayment_rate: 0.85, // 85% repaying = good
      } as School;

      const score = calculateEnhancedFinancialFit(student, lowDebtSchool);

      // Affordable + debt bonus (+5)
      expect(score).toBeGreaterThan(24);
    });

    it('should penalize high debt burden (low repayment)', () => {
      const highDebtSchool: School = {
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
        median_debt_completers: 50000,
        three_year_repayment_rate: 0.25, // Only 25% repaying = risky
      } as School;

      const score = calculateEnhancedFinancialFit(student, highDebtSchool);

      // Affordable but debt penalty (-3)
      expect(score).toBeLessThan(20);
    });
  });

  describe('fallback behavior', () => {
    const student: StudentProfile = {
      familyIncome: 50000,
      budget: 25000,
    } as StudentProfile;

    it('should fallback to avg_net_price if brackets missing', () => {
      const noBrackets: School = {
        avg_net_price: 22000,
        tuition_out_of_state: 45000,
      } as School;

      const score = calculateEnhancedFinancialFit(student, noBrackets);

      // 22K < 25K = affordable
      expect(score).toBeGreaterThan(18);
    });

    it('should fallback to tuition if no net price data', () => {
      const noNetPrice: School = {
        tuition_out_of_state: 35000,
      } as School;

      const score = calculateEnhancedFinancialFit(student, noNetPrice);

      // 35K > 25K = over budget, but proportional
      expect(score).toBeGreaterThan(10);
      expect(score).toBeLessThan(18);
    });

    it('should handle missing debt data gracefully', () => {
      const noDebt: School = {
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
        // No debt/repayment data
      } as School;

      const score = calculateEnhancedFinancialFit(student, noDebt);

      // Should still calculate affordability score
      expect(score).toBeGreaterThan(15);
      expect(score).toBeLessThanOrEqual(25);
    });
  });

  describe('edge cases', () => {
    it('should handle missing familyIncome (use budget)', () => {
      const noIncome: StudentProfile = {
        budget: 20000,
      } as StudentProfile;

      const school: School = {
        avg_net_price: 18000,
      } as School;

      const score = calculateEnhancedFinancialFit(noIncome, school);
      expect(score).toBeGreaterThan(15);
    });

    it('should handle $0 budget', () => {
      const zeroBudget: StudentProfile = {
        familyIncome: 15000,
        budget: 0,
      } as StudentProfile;

      const school: School = {
        average_net_price_by_income: {
          '0-30000': 5000,
        },
      } as School;

      const score = calculateEnhancedFinancialFit(zeroBudget, school);
      expect(score).toBe(0); // Can't afford anything
    });

    it('should handle completely free school', () => {
      const student: StudentProfile = {
        familyIncome: 20000,
        budget: 10000,
      } as StudentProfile;

      const freeSchool: School = {
        average_net_price_by_income: {
          '0-30000': 0, // Free!
        },
        three_year_repayment_rate: 0.90,
      } as School;

      const score = calculateEnhancedFinancialFit(student, freeSchool);
      expect(score).toBe(25); // Max score
    });

    it('should never return negative score', () => {
      const student: StudentProfile = {
        familyIncome: 30000,
        budget: 10000,
      } as StudentProfile;

      const veryExpensive: School = {
        average_net_price_by_income: {
          '0-30000': 50000,
        },
        three_year_repayment_rate: 0.20, // Penalty
      } as School;

      const score = calculateEnhancedFinancialFit(student, veryExpensive);
      expect(score).toBeGreaterThanOrEqual(0);
    });

    it('should never exceed max score of 25', () => {
      const richStudent: StudentProfile = {
        familyIncome: 200000,
        budget: 100000,
      } as StudentProfile;

      const cheapSchool: School = {
        average_net_price_by_income: {
          '110001-plus': 5000, // Super cheap
        },
        three_year_repayment_rate: 1.0, // Perfect repayment
      } as School;

      const score = calculateEnhancedFinancialFit(richStudent, cheapSchool);
      expect(score).toBeLessThanOrEqual(25);
    });
  });

  describe('income string parsing', () => {
    it('should handle income as string "75k-110k"', () => {
      const student: StudentProfile = {
        familyIncome: '75k-110k',
        budget: 35000,
      } as StudentProfile;

      const school: School = {
        average_net_price_by_income: {
          '75001-110000': 30000,
        },
      } as School;

      const score = calculateEnhancedFinancialFit(student, school);
      expect(score).toBeGreaterThan(18);
    });

    it('should handle budget as string', () => {
      const student: StudentProfile = {
        familyIncome: 80000,
        budget: '30k-40k',
      } as StudentProfile;

      const school: School = {
        average_net_price_by_income: {
          '75001-110000': 35000,
        },
      } as School;

      const score = calculateEnhancedFinancialFit(student, school);
      expect(score).toBeGreaterThan(15);
    });
  });
});
