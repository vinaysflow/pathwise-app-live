/**
 * Score Calculators Tests - Level 2 Building Blocks
 *
 * TDD: These tests are written FIRST, then implementation follows
 *
 * Philosophy: Pure functions that take extracted data and return scores
 * Input: Simple primitives (numbers, strings)
 * Output: Scores (0-10, 0-20, etc.)
 */

import {
  scoreProgramStrength,
  scoreAffordability,
  scoreROI,
  scoreDiversityFit,
  scoreGraduationQuality,
  scoreDebtBurden,
} from '../scoreCalculators';

describe('scoreProgramStrength', () => {
  it('should give 10 points for CS powerhouse (20%+ students)', () => {
    expect(scoreProgramStrength(0.30)).toBe(10); // 30% CS students
    expect(scoreProgramStrength(0.20)).toBe(10); // 20% CS students (boundary)
  });

  it('should give 7 points for strong program (10-20%)', () => {
    expect(scoreProgramStrength(0.15)).toBe(7);
    expect(scoreProgramStrength(0.10)).toBe(7); // Boundary
  });

  it('should give 4 points for moderate program (5-10%)', () => {
    expect(scoreProgramStrength(0.07)).toBe(4);
    expect(scoreProgramStrength(0.05)).toBe(4); // Boundary
  });

  it('should give 1 point for weak program (<5%)', () => {
    expect(scoreProgramStrength(0.03)).toBe(1);
    expect(scoreProgramStrength(0.01)).toBe(1);
  });

  it('should give 0 points if program not offered', () => {
    expect(scoreProgramStrength(0)).toBe(0);
  });

  it('should handle edge case: 100% in one major', () => {
    expect(scoreProgramStrength(1.0)).toBe(10);
  });

  it('should handle negative percentage (treat as 0)', () => {
    expect(scoreProgramStrength(-0.05)).toBe(0);
  });

  it('should handle >100% (cap at max score)', () => {
    expect(scoreProgramStrength(1.5)).toBe(10);
  });
});

describe('scoreAffordability', () => {
  describe('within budget scenarios', () => {
    it('should give 20 points if exactly at budget', () => {
      expect(scoreAffordability(25000, 25000)).toBe(20);
    });

    it('should give 20 points if well under budget', () => {
      expect(scoreAffordability(15000, 30000)).toBe(20);
      expect(scoreAffordability(5000, 50000)).toBe(20);
    });
  });

  describe('slightly over budget scenarios', () => {
    it('should give 15 points if within 15% over budget', () => {
      expect(scoreAffordability(28000, 25000)).toBe(15); // 12% over
      expect(scoreAffordability(28750, 25000)).toBe(15); // 15% over (boundary)
    });
  });

  describe('over budget scenarios', () => {
    it('should scale proportionally if >15% over budget', () => {
      // 50% over budget: score = 20 * (25000 / 37500) = 13.33
      expect(scoreAffordability(37500, 25000)).toBeCloseTo(13.33, 1);
    });

    it('should give low score for 2x budget', () => {
      // 2x budget: score = 20 * (25000 / 50000) = 10
      expect(scoreAffordability(50000, 25000)).toBe(10);
    });

    it('should give minimal score for 4x budget', () => {
      // 4x budget: score = 20 * (25000 / 100000) = 5
      expect(scoreAffordability(100000, 25000)).toBe(5);
    });
  });

  describe('edge cases', () => {
    it('should handle $0 budget (return 0)', () => {
      expect(scoreAffordability(30000, 0)).toBe(0);
    });

    it('should handle $0 cost (free school = max score)', () => {
      expect(scoreAffordability(0, 25000)).toBe(20);
    });

    it('should handle both $0 (neutral)', () => {
      expect(scoreAffordability(0, 0)).toBe(20);
    });

    it('should never return negative score', () => {
      expect(scoreAffordability(1000000, 10000)).toBeGreaterThanOrEqual(0);
    });

    it('should never exceed max score', () => {
      expect(scoreAffordability(5000, 100000)).toBeLessThanOrEqual(20);
    });
  });
});

describe('scoreROI', () => {
  it('should give 10 points for excellent ROI (300%+)', () => {
    expect(scoreROI(3.5)).toBe(10);
    expect(scoreROI(3.0)).toBe(10); // Boundary
  });

  it('should give 7 points for good ROI (200-300%)', () => {
    expect(scoreROI(2.5)).toBe(7);
    expect(scoreROI(2.0)).toBe(7); // Boundary
  });

  it('should give 4 points for fair ROI (100-200%)', () => {
    expect(scoreROI(1.5)).toBe(4);
    expect(scoreROI(1.0)).toBe(4); // Boundary
  });

  it('should give 1 point for poor ROI (0-100%)', () => {
    expect(scoreROI(0.5)).toBe(1);
    expect(scoreROI(0.1)).toBe(1);
  });

  it('should give 0 points for negative ROI', () => {
    expect(scoreROI(-0.5)).toBe(0);
    expect(scoreROI(-2.0)).toBe(0);
  });

  it('should handle extreme positive ROI', () => {
    expect(scoreROI(10.0)).toBe(10); // Cap at max
  });

  it('should handle zero ROI', () => {
    expect(scoreROI(0)).toBe(1); // Treat as poor but not negative
  });
});

describe('scoreDiversityFit', () => {
  describe('high representation preference', () => {
    it('should give 10 points for 20%+ representation', () => {
      expect(scoreDiversityFit(0.25, 'high')).toBe(10);
      expect(scoreDiversityFit(0.20, 'high')).toBe(10); // Boundary
    });

    it('should give 7 points for 10-20% representation', () => {
      expect(scoreDiversityFit(0.15, 'high')).toBe(7);
      expect(scoreDiversityFit(0.10, 'high')).toBe(7); // Boundary
    });

    it('should give 4 points for 5-10% representation', () => {
      expect(scoreDiversityFit(0.07, 'high')).toBe(4);
      expect(scoreDiversityFit(0.05, 'high')).toBe(4); // Boundary
    });

    it('should give 1 point for <5% representation', () => {
      expect(scoreDiversityFit(0.03, 'high')).toBe(1);
    });
  });

  describe('moderate representation preference', () => {
    it('should prefer 10-30% range (balanced diversity)', () => {
      expect(scoreDiversityFit(0.20, 'moderate')).toBe(10); // Ideal
      expect(scoreDiversityFit(0.15, 'moderate')).toBe(10);
      expect(scoreDiversityFit(0.10, 'moderate')).toBe(8); // Boundary
    });

    it('should score lower for very low representation', () => {
      expect(scoreDiversityFit(0.03, 'moderate')).toBe(3);
    });

    it('should score lower for very high representation', () => {
      expect(scoreDiversityFit(0.60, 'moderate')).toBe(5); // Too homogeneous
    });
  });

  describe('neutral preference', () => {
    it('should give consistent neutral score regardless of percentage', () => {
      expect(scoreDiversityFit(0.05, 'neutral')).toBe(5);
      expect(scoreDiversityFit(0.25, 'neutral')).toBe(5);
      expect(scoreDiversityFit(0.80, 'neutral')).toBe(5);
    });
  });

  describe('edge cases', () => {
    it('should handle 0% representation', () => {
      expect(scoreDiversityFit(0, 'high')).toBe(0);
      expect(scoreDiversityFit(0, 'moderate')).toBe(0);
    });

    it('should handle 100% representation', () => {
      expect(scoreDiversityFit(1.0, 'high')).toBe(10);
      expect(scoreDiversityFit(1.0, 'moderate')).toBe(3); // Too homogeneous
    });

    it('should handle invalid preference (default to neutral)', () => {
      expect(scoreDiversityFit(0.25, 'invalid' as any)).toBe(5);
    });
  });
});

describe('scoreGraduationQuality', () => {
  it('should give 10 points for excellent graduation rate (90%+)', () => {
    expect(scoreGraduationQuality(0.95)).toBe(10);
    expect(scoreGraduationQuality(0.90)).toBe(10); // Boundary
  });

  it('should give 8 points for strong graduation rate (80-90%)', () => {
    expect(scoreGraduationQuality(0.85)).toBe(8);
    expect(scoreGraduationQuality(0.80)).toBe(8); // Boundary
  });

  it('should give 6 points for good graduation rate (70-80%)', () => {
    expect(scoreGraduationQuality(0.75)).toBe(6);
    expect(scoreGraduationQuality(0.70)).toBe(6); // Boundary
  });

  it('should give 4 points for moderate graduation rate (60-70%)', () => {
    expect(scoreGraduationQuality(0.65)).toBe(4);
    expect(scoreGraduationQuality(0.60)).toBe(4); // Boundary
  });

  it('should give 2 points for low graduation rate (50-60%)', () => {
    expect(scoreGraduationQuality(0.55)).toBe(2);
    expect(scoreGraduationQuality(0.50)).toBe(2); // Boundary
  });

  it('should give 0 points for very low graduation rate (<50%)', () => {
    expect(scoreGraduationQuality(0.40)).toBe(0);
    expect(scoreGraduationQuality(0.20)).toBe(0);
  });

  it('should handle 100% graduation rate', () => {
    expect(scoreGraduationQuality(1.0)).toBe(10);
  });

  it('should handle 0% graduation rate', () => {
    expect(scoreGraduationQuality(0)).toBe(0);
  });

  it('should handle negative rate (treat as 0)', () => {
    expect(scoreGraduationQuality(-0.1)).toBe(0);
  });

  it('should handle >100% rate (cap at max)', () => {
    expect(scoreGraduationQuality(1.5)).toBe(10);
  });
});

describe('scoreDebtBurden', () => {
  describe('repayment rate scoring', () => {
    it('should give +5 bonus for high repayment (70%+)', () => {
      expect(scoreDebtBurden(0.80)).toBe(5);
      expect(scoreDebtBurden(0.70)).toBe(5); // Boundary
    });

    it('should give 0 for moderate repayment (40-70%)', () => {
      expect(scoreDebtBurden(0.60)).toBe(0);
      expect(scoreDebtBurden(0.50)).toBe(0);
      expect(scoreDebtBurden(0.40)).toBe(0); // Boundary
    });

    it('should give -3 penalty for low repayment (<40%)', () => {
      expect(scoreDebtBurden(0.30)).toBe(-3);
      expect(scoreDebtBurden(0.20)).toBe(-3);
    });
  });

  describe('edge cases', () => {
    it('should handle 100% repayment rate', () => {
      expect(scoreDebtBurden(1.0)).toBe(5);
    });

    it('should handle 0% repayment rate', () => {
      expect(scoreDebtBurden(0)).toBe(-3);
    });

    it('should handle negative rate (treat as 0)', () => {
      expect(scoreDebtBurden(-0.1)).toBe(-3);
    });

    it('should handle >100% rate (cap at max bonus)', () => {
      expect(scoreDebtBurden(1.5)).toBe(5);
    });
  });
});
