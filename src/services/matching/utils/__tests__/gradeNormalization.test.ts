import { describe, it, expect } from 'vitest';
import { getGradeMultiplier, projectFutureSAT, projectFutureGPA, generateGradeContext } from '../gradeNormalization';

/**
 * LEGO 1.1: Grade Multiplier Calculator Tests
 *
 * Purpose: Calculate grade-based multipliers for normalizing test scores
 *
 * Logic:
 * - 9th grade: 1.20x (expect +150 SAT growth by junior year)
 * - 10th grade: 1.10x (expect +75 SAT growth by junior year)
 * - 11th grade: 1.00x (baseline, no projection needed)
 * - 12th grade: 0.95x (already at peak, slight discount for completion stress)
 *
 * Zero-Breakage Guarantee:
 * - Default to 1.00 for invalid/missing grades (no change to current behavior)
 * - Pure function: No side effects, predictable outputs
 */

describe('Lego 1.1: getGradeMultiplier', () => {
  describe('Valid grade levels', () => {
    it('should return 1.20 for 9th grade', () => {
      expect(getGradeMultiplier('9th')).toBe(1.20);
    });

    it('should return 1.10 for 10th grade', () => {
      expect(getGradeMultiplier('10th')).toBe(1.10);
    });

    it('should return 1.00 for 11th grade (baseline)', () => {
      expect(getGradeMultiplier('11th')).toBe(1.00);
    });

    it('should return 0.95 for 12th grade', () => {
      expect(getGradeMultiplier('12th')).toBe(0.95);
    });
  });

  describe('Edge cases and invalid inputs', () => {
    it('should default to 1.00 for invalid grade string', () => {
      expect(getGradeMultiplier('invalid')).toBe(1.00);
    });

    it('should default to 1.00 for empty string', () => {
      expect(getGradeMultiplier('')).toBe(1.00);
    });

    it('should default to 1.00 for undefined', () => {
      expect(getGradeMultiplier(undefined as any)).toBe(1.00);
    });

    it('should default to 1.00 for null', () => {
      expect(getGradeMultiplier(null as any)).toBe(1.00);
    });
  });

  describe('Alternative grade formats', () => {
    it('should handle numeric grade "9" without suffix', () => {
      expect(getGradeMultiplier('9')).toBe(1.20);
    });

    it('should handle numeric grade "10" without suffix', () => {
      expect(getGradeMultiplier('10')).toBe(1.10);
    });

    it('should handle numeric grade "11" without suffix', () => {
      expect(getGradeMultiplier('11')).toBe(1.00);
    });

    it('should handle numeric grade "12" without suffix', () => {
      expect(getGradeMultiplier('12')).toBe(0.95);
    });
  });
});

/**
 * LEGO 1.2: Future Stats Projector Tests
 *
 * Purpose: Project future SAT/GPA scores based on current grade level
 *
 * Business Logic:
 * - Apply grade multipliers to current scores to estimate junior-year performance
 * - Cap SAT at 1600 (test maximum)
 * - Cap unweighted GPA at 4.0, weighted GPA at 5.0
 * - Return current score unchanged if grade is invalid (zero-breakage)
 *
 * Example Use Case:
 * - 9th grader with SAT 1200 → projected 1350 by junior year (1200 × 1.20, capped)
 * - 10th grader with GPA 3.5 → projected 3.85 by junior year (3.5 × 1.10)
 */

describe('Lego 1.2: projectFutureSAT', () => {
  describe('Valid SAT projections', () => {
    it('should project 9th grade SAT 1200 to 1440 (capped at 1440)', () => {
      // 1200 × 1.20 = 1440
      expect(projectFutureSAT(1200, '9th')).toBe(1440);
    });

    it('should project 10th grade SAT 1300 to 1430', () => {
      // 1300 × 1.10 = 1430
      expect(projectFutureSAT(1300, '10th')).toBe(1430);
    });

    it('should keep 11th grade SAT unchanged (baseline)', () => {
      // 1400 × 1.00 = 1400
      expect(projectFutureSAT(1400, '11th')).toBe(1400);
    });

    it('should cap projected SAT at 1600', () => {
      // 1500 × 1.20 = 1800, but capped at 1600
      expect(projectFutureSAT(1500, '9th')).toBe(1600);
    });
  });

  describe('Edge cases', () => {
    it('should return current SAT for invalid grade (zero-breakage)', () => {
      expect(projectFutureSAT(1200, 'invalid')).toBe(1200);
    });

    it('should return current SAT for undefined grade', () => {
      expect(projectFutureSAT(1200, undefined)).toBe(1200);
    });
  });
});

describe('Lego 1.2: projectFutureGPA', () => {
  describe('Valid GPA projections', () => {
    it('should project 9th grade GPA 3.5 to 4.0 (capped)', () => {
      // 3.5 × 1.20 = 4.2, but capped at 4.0 for unweighted
      expect(projectFutureGPA(3.5, '9th', false)).toBe(4.0);
    });

    it('should project 10th grade GPA 3.2 to 3.52', () => {
      // 3.2 × 1.10 = 3.52
      expect(projectFutureGPA(3.2, '10th', false)).toBe(3.52);
    });

    it('should keep 11th grade GPA unchanged (baseline)', () => {
      // 3.8 × 1.00 = 3.8
      expect(projectFutureGPA(3.8, '11th', false)).toBe(3.8);
    });

    it('should cap weighted GPA at 5.0', () => {
      // 4.5 × 1.20 = 5.4, but capped at 5.0 for weighted
      expect(projectFutureGPA(4.5, '9th', true)).toBe(5.0);
    });
  });

  describe('Edge cases', () => {
    it('should return current GPA for invalid grade (zero-breakage)', () => {
      expect(projectFutureGPA(3.5, 'invalid', false)).toBe(3.5);
    });

    it('should return current GPA for undefined grade', () => {
      expect(projectFutureGPA(3.5, undefined, false)).toBe(3.5);
    });
  });
});

/**
 * LEGO 1.3: Grade Context Generator Tests
 *
 * Purpose: Generate human-readable messages explaining grade adjustments
 *
 * Business Logic:
 * - Provide context for why scores are being adjusted
 * - Build confidence in the matching algorithm
 * - Explain projections in student-friendly language
 *
 * Example Output:
 * - "Your SAT score is expected to improve by ~200 points by junior year"
 * - "No adjustment needed - you're a junior!"
 */

describe('Lego 1.3: generateGradeContext', () => {
  describe('Context messages for different grades', () => {
    it('should generate encouraging message for 9th grader', () => {
      const context = generateGradeContext('9th');
      expect(context).toContain('9th grade');
      expect(context).toContain('improve');
      expect(context).toContain('junior year');
    });

    it('should generate encouraging message for 10th grader', () => {
      const context = generateGradeContext('10th');
      expect(context).toContain('10th grade');
      expect(context).toContain('improve');
      expect(context).toContain('junior year');
    });

    it('should generate baseline message for 11th grader', () => {
      const context = generateGradeContext('11th');
      expect(context).toContain('junior');
      expect(context).toContain('current');
    });

    it('should generate completion message for 12th grader', () => {
      const context = generateGradeContext('12th');
      expect(context).toContain('senior');
      expect(context).toContain('application');
    });

    it('should generate default message for invalid grade', () => {
      const context = generateGradeContext('invalid');
      expect(context).toContain('current');
      expect(context.length).toBeGreaterThan(0);
    });
  });
});
