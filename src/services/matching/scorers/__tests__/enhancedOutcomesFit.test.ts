/**
 * Enhanced Outcomes Fit Tests - Level 3 Composite Scorer
 *
 * TDD: Tests written FIRST, implementation follows
 *
 * This scorer uses:
 * - Level 1: getEarningsAfterYears(), getNetPriceForIncome()
 * - Level 2: scoreROI(), scoreGraduationQuality()
 */

import { calculateEnhancedOutcomesFit } from '../enhancedOutcomesFit';
import type { StudentProfile, School } from '../../types/MatchingAlgorithm.types';

describe('calculateEnhancedOutcomesFit', () => {
  describe('high ROI schools', () => {
    const student: StudentProfile = {
      familyIncome: 60000,
      budget: 25000,
    } as StudentProfile;

    it('should score top tier school with excellent ROI highly', () => {
      const mit: School = {
        median_earnings_10_yrs: 150000, // $150K 10 years out
        average_net_price_by_income: {
          '48001-75000': 20000, // $20K/year net price
        },
        four_year_graduation_rate: 0.95, // 95% graduate in 4 years
        six_year_graduation_rate: 0.98,
      } as School;

      const score = calculateEnhancedOutcomesFit(student, mit);

      // ROI: (150K × 6 years) - (20K × 4 years) = 900K - 80K = 820K profit
      // ROI ratio: 820K / 80K = 10.25 (1025% return) → 10 points
      // Grad quality: 95% → 10 points
      // Total: 10 points (max)
      expect(score).toBe(10);
    });

    it('should score good state school well', () => {
      const goodState: School = {
        median_earnings_10_yrs: 80000, // $80K
        average_net_price_by_income: {
          '48001-75000': 15000, // $15K/year
        },
        four_year_graduation_rate: 0.70, // 70% graduate
      } as School;

      const score = calculateEnhancedOutcomesFit(student, goodState);

      // ROI: (80K × 6) - (15K × 4) = 480K - 60K = 420K profit
      // ROI ratio: 420K / 60K = 7.0 (700%) → 10 points
      // Grad quality: 70% → 6 points
      // Weighted: (10 × 0.6) + (6 × 0.4) = 6 + 2.4 = 8.4
      expect(score).toBeGreaterThan(7);
      expect(score).toBeLessThan(9);
    });
  });

  describe('moderate ROI schools', () => {
    const student: StudentProfile = {
      familyIncome: 75000,
      budget: 35000,
    } as StudentProfile;

    it('should score expensive private with moderate earnings fairly', () => {
      const expensivePrivate: School = {
        median_earnings_10_yrs: 70000, // $70K
        average_net_price_by_income: {
          '48001-75000': 40000, // $40K/year (expensive!)
        },
        four_year_graduation_rate: 0.80, // 80%
      } as School;

      const score = calculateEnhancedOutcomesFit(student, expensivePrivate);

      // ROI: (70K × 6) - (40K × 4) = 420K - 160K = 260K profit
      // ROI ratio: 260K / 160K = 1.625 (162%) → 4 points
      // Grad quality: 80% → 8 points
      // Weighted: (4 × 0.6) + (8 × 0.4) = 2.4 + 3.2 = 5.6
      expect(score).toBeGreaterThan(5);
      expect(score).toBeLessThan(7);
    });
  });

  describe('poor ROI schools', () => {
    const student: StudentProfile = {
      familyIncome: 50000,
      budget: 25000,
    } as StudentProfile;

    it('should score expensive school with low earnings poorly', () => {
      const poorValue: School = {
        median_earnings_10_yrs: 45000, // Low earnings
        average_net_price_by_income: {
          '48001-75000': 35000, // High cost
        },
        four_year_graduation_rate: 0.50, // Only 50% graduate
      } as School;

      const score = calculateEnhancedOutcomesFit(student, poorValue);

      // ROI: (45K × 6) - (35K × 4) = 270K - 140K = 130K profit
      // ROI ratio: 130K / 140K = 0.93 (93%) → 1 point
      // Grad quality: 50% → 2 points
      // Weighted: (1 × 0.6) + (2 × 0.4) = 0.6 + 0.8 = 1.4
      expect(score).toBeGreaterThan(1);
      expect(score).toBeLessThan(3);
    });

    it('should give very low score for negative ROI', () => {
      const negativeROI: School = {
        median_earnings_10_yrs: 35000, // Very low
        average_net_price_by_income: {
          '48001-75000': 45000, // Very high cost
        },
        four_year_graduation_rate: 0.40, // Poor grad rate
      } as School;

      const score = calculateEnhancedOutcomesFit(student, negativeROI);

      // ROI: (35K × 6) - (45K × 4) = 210K - 180K = 30K profit
      // ROI ratio: 30K / 180K = 0.17 (17%) → 1 point
      // Grad quality: 40% → 0 points
      // Weighted: (1 × 0.6) + (0 × 0.4) = 0.6
      expect(score).toBeLessThan(2);
      expect(score).toBeGreaterThan(0);
    });
  });

  describe('earnings timeframe handling', () => {
    const student: StudentProfile = {
      familyIncome: 60000,
      budget: 25000,
    } as StudentProfile;

    it('should prefer 10-year earnings if available', () => {
      const school: School = {
        median_earnings_6_yrs: 50000,
        median_earnings_8_yrs: 60000,
        median_earnings_10_yrs: 80000, // Should use this
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
        four_year_graduation_rate: 0.80,
      } as School;

      const score = calculateEnhancedOutcomesFit(student, school);
      expect(score).toBeGreaterThan(7); // Good ROI with 80K
    });

    it('should fallback to 8-year if 10-year missing', () => {
      const school: School = {
        median_earnings_6_yrs: 50000,
        median_earnings_8_yrs: 70000, // Should use this
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
        four_year_graduation_rate: 0.80,
      } as School;

      const score = calculateEnhancedOutcomesFit(student, school);
      expect(score).toBeGreaterThan(6); // Decent ROI with 70K
    });

    it('should fallback to 6-year if others missing', () => {
      const school: School = {
        median_earnings_6_yrs: 60000, // Only this available
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
        four_year_graduation_rate: 0.80,
      } as School;

      const score = calculateEnhancedOutcomesFit(student, school);
      expect(score).toBeGreaterThan(5); // Moderate ROI
    });
  });

  describe('graduation rate impact', () => {
    const student: StudentProfile = {
      familyIncome: 60000,
      budget: 25000,
    } as StudentProfile;

    const baseSchool: School = {
      median_earnings_10_yrs: 80000,
      average_net_price_by_income: {
        '48001-75000': 20000,
      },
    } as School;

    it('should boost score for high graduation rate', () => {
      const highGrad: School = {
        ...baseSchool,
        four_year_graduation_rate: 0.95, // 95% graduate
      } as School;

      const score = calculateEnhancedOutcomesFit(student, highGrad);
      expect(score).toBeGreaterThan(9); // Near max
    });

    it('should penalize low graduation rate', () => {
      const lowGrad: School = {
        ...baseSchool,
        four_year_graduation_rate: 0.45, // Only 45% graduate (< 50% = 0 points)
      } as School;

      const score = calculateEnhancedOutcomesFit(student, lowGrad);
      // ROI 10, grad 0: (10 × 0.6) + (0 × 0.4) = 6.0
      expect(score).toBe(6); // Significantly reduced from high-grad (~9.6)
    });
  });

  describe('edge cases', () => {
    it('should handle missing earnings data', () => {
      const student: StudentProfile = {
        familyIncome: 60000,
        budget: 25000,
      } as StudentProfile;

      const noEarnings: School = {
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
        four_year_graduation_rate: 0.80,
      } as School;

      const score = calculateEnhancedOutcomesFit(student, noEarnings);

      // Can't calculate ROI, only grad rate
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThan(5);
    });

    it('should handle missing graduation rate (use default)', () => {
      const student: StudentProfile = {
        familyIncome: 60000,
        budget: 25000,
      } as StudentProfile;

      const noGradRate: School = {
        median_earnings_10_yrs: 80000,
        average_net_price_by_income: {
          '48001-75000': 20000,
        },
      } as School;

      const score = calculateEnhancedOutcomesFit(student, noGradRate);
      expect(score).toBeGreaterThan(5);
      expect(score).toBeLessThan(10);
    });

    it('should handle zero cost (free school = infinite ROI)', () => {
      const student: StudentProfile = {
        familyIncome: 20000,
        budget: 10000,
      } as StudentProfile;

      const freeSchool: School = {
        median_earnings_10_yrs: 70000,
        average_net_price_by_income: {
          '0-30000': 0, // Free!
        },
        four_year_graduation_rate: 0.85, // 85% grad = 8 points
      } as School;

      const score = calculateEnhancedOutcomesFit(student, freeSchool);
      // ROI 10 (infinite), grad 8: (10 × 0.6) + (8 × 0.4) = 9.2
      expect(score).toBeCloseTo(9.2, 1);
    });

    it('should never return negative score', () => {
      const student: StudentProfile = {
        familyIncome: 50000,
        budget: 25000,
      } as StudentProfile;

      const terrible: School = {
        median_earnings_10_yrs: 25000, // Below cost
        average_net_price_by_income: {
          '48001-75000': 50000,
        },
        four_year_graduation_rate: 0.30,
      } as School;

      const score = calculateEnhancedOutcomesFit(student, terrible);
      expect(score).toBeGreaterThanOrEqual(0);
    });

    it('should never exceed max score of 10', () => {
      const student: StudentProfile = {
        familyIncome: 60000,
        budget: 25000,
      } as StudentProfile;

      const perfect: School = {
        median_earnings_10_yrs: 200000, // Crazy high
        average_net_price_by_income: {
          '48001-75000': 5000, // Super cheap
        },
        four_year_graduation_rate: 1.0, // Perfect grad rate
      } as School;

      const score = calculateEnhancedOutcomesFit(student, perfect);
      expect(score).toBeLessThanOrEqual(10);
    });
  });
});
