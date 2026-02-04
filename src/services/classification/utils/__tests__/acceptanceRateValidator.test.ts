/**
 * Tests for Acceptance Rate Validator
 *
 * Ensures acceptance rates are always in correct decimal format (0.0-1.0)
 */

import { describe, it, expect } from 'vitest';
import { validateAcceptanceRate, strictValidateAcceptanceRate, validateSchoolAcceptanceRates } from '../acceptanceRateValidator';

describe('acceptanceRateValidator', () => {
  describe('validateAcceptanceRate', () => {
    it('should accept correct percent format (0-100)', () => {
      const testCases = [
        { input: 8.73, expected: 8.73, description: 'UCLA 8.73%' },
        { input: 50.0, expected: 50.0, description: '50%' },
        { input: 3.91, expected: 3.91, description: 'Stanford 3.91%' },
        { input: 100.0, expected: 100.0, description: '100%' },
      ];

      testCases.forEach(({ input, expected, description }) => {
        const result = validateAcceptanceRate(input, description);
        expect(result.isValid).toBe(true);
        expect(result.correctedValue).toBe(expected);
        expect(result.wasFixed).toBe(false);
      });
    });

    it('should auto-correct decimal format (0.0-1.0)', () => {
      const testCases = [
        { input: 0.0873, expected: 8.73, description: 'UCLA as decimal' },
        { input: 0.50, expected: 50.0, description: '50% as decimal' },
        { input: 0.0391, expected: 3.91, description: 'Stanford as decimal' },
        { input: 1.0, expected: 100.0, description: '100% as decimal' },
      ];

      testCases.forEach(({ input, expected, description }) => {
        const result = validateAcceptanceRate(input, description);
        expect(result.isValid).toBe(false);
        expect(result.correctedValue).toBeCloseTo(expected, 2);
        expect(result.wasFixed).toBe(true);
        expect(result.error).toContain('Decimal format');
      });
    });

    it('should auto-correct basis points format (>100)', () => {
      const testCases = [
        { input: 873, expected: 8.73, description: 'UCLA as basis points' },
        { input: 5000, expected: 50.0, description: '50% as basis points' },
        { input: 391, expected: 3.91, description: 'Stanford as basis points' },
      ];

      testCases.forEach(({ input, expected, description }) => {
        const result = validateAcceptanceRate(input, description);
        expect(result.isValid).toBe(false);
        expect(result.correctedValue).toBeCloseTo(expected, 2);
        expect(result.wasFixed).toBe(true);
        expect(result.error).toContain('Basis points format');
      });
    });

    it('should handle edge cases with basis points that exceed 10000', () => {
      // If someone stores absurd basis points, default to 50%
      const result = validateAcceptanceRate(15000);
      expect(result.isValid).toBe(false);
      expect(result.correctedValue).toBe(50);
      expect(result.wasFixed).toBe(true);
    });

    it('should handle null/undefined with default', () => {
      const nullResult = validateAcceptanceRate(null);
      expect(nullResult.isValid).toBe(false);
      expect(nullResult.correctedValue).toBe(50);
      expect(nullResult.wasFixed).toBe(true);

      const undefinedResult = validateAcceptanceRate(undefined);
      expect(undefinedResult.isValid).toBe(false);
      expect(undefinedResult.correctedValue).toBe(50);
      expect(undefinedResult.wasFixed).toBe(true);
    });

    it('should handle negative values', () => {
      const result = validateAcceptanceRate(-10);
      expect(result.isValid).toBe(false);
      expect(result.correctedValue).toBe(50);
      expect(result.wasFixed).toBe(true);
      expect(result.error).toContain('Negative');
    });

    it('should treat zero as missing data', () => {
      const result = validateAcceptanceRate(0);
      expect(result.isValid).toBe(false);
      expect(result.correctedValue).toBe(50);
      expect(result.wasFixed).toBe(true);
      expect(result.error).toContain('zero');
    });

    it('should preserve school name in validation result', () => {
      const result = validateAcceptanceRate(873, 'UCLA');
      expect(result.originalValue).toBe(873);
      expect(result.correctedValue).toBeCloseTo(8.73, 2);
    });
  });

  describe('strictValidateAcceptanceRate', () => {
    it('should return value unchanged for correct format', () => {
      expect(strictValidateAcceptanceRate(8.73, 'UCLA')).toBe(8.73);
      expect(strictValidateAcceptanceRate(50.0, 'Some School')).toBe(50.0);
    });

    it('should throw error for decimal format', () => {
      expect(() => strictValidateAcceptanceRate(0.0873, 'UCLA')).toThrow(
        /Invalid acceptance rate format.*UCLA.*0\.0873/
      );
    });

    it('should throw error for basis points format', () => {
      expect(() => strictValidateAcceptanceRate(873, 'UCLA')).toThrow(
        /Invalid acceptance rate format.*UCLA.*873/
      );
    });

    it('should throw error for negative values', () => {
      expect(() => strictValidateAcceptanceRate(-10, 'Bad School')).toThrow(
        /Invalid acceptance rate format.*Bad School.*-10/
      );
    });
  });

  describe('validateSchoolAcceptanceRates', () => {
    it('should validate batch of schools and return summary', () => {
      const schools = [
        { name: 'UCLA', acceptance_rate: 8.73 }, // Valid
        { name: 'Berkeley', acceptance_rate: 0.1166 }, // Decimal format
        { name: 'Stanford', acceptance_rate: 391 }, // Basis points
        { name: 'MIT', acceptance_rate: 4.0 }, // Valid
        { name: 'Bad School', acceptance_rate: undefined }, // Missing
      ];

      const summary = validateSchoolAcceptanceRates(schools);

      expect(summary.totalSchools).toBe(5);
      expect(summary.validCount).toBe(2); // UCLA, MIT
      expect(summary.fixedCount).toBe(3); // Berkeley, Stanford, Bad School
      expect(summary.errorCount).toBe(3);
      expect(summary.errors).toHaveLength(3);

      // Check error details
      const berkeleyError = summary.errors.find(e => e.schoolName === 'Berkeley');
      expect(berkeleyError?.error).toContain('Decimal format');
      expect(berkeleyError?.originalValue).toBe(0.1166);

      const stanfordError = summary.errors.find(e => e.schoolName === 'Stanford');
      expect(stanfordError?.error).toContain('Basis points format');
      expect(stanfordError?.originalValue).toBe(391);
    });

    it('should handle empty array', () => {
      const summary = validateSchoolAcceptanceRates([]);
      expect(summary.totalSchools).toBe(0);
      expect(summary.validCount).toBe(0);
      expect(summary.fixedCount).toBe(0);
      expect(summary.errorCount).toBe(0);
    });
  });

  describe('real-world regression scenarios', () => {
    it('should catch the UCLA/Berkeley/Stanford bug from production', () => {
      // This is the actual bug we had in production
      const schools = [
        { name: 'University of California-Los Angeles', acceptance_rate: 873 },
        { name: 'University of California-Berkeley', acceptance_rate: 1166 },
        { name: 'Stanford University', acceptance_rate: 391 },
        { name: 'California Institute of Technology', acceptance_rate: 300 },
      ];

      const summary = validateSchoolAcceptanceRates(schools);

      expect(summary.validCount).toBe(0); // All were wrong
      expect(summary.fixedCount).toBe(4); // All got fixed

      // Verify corrections
      const uclaResult = validateAcceptanceRate(873, 'UCLA');
      expect(uclaResult.correctedValue).toBeCloseTo(8.73, 2); // 8.73%

      const berkeleyResult = validateAcceptanceRate(1166, 'Berkeley');
      expect(berkeleyResult.correctedValue).toBeCloseTo(11.66, 2); // 11.66%

      const stanfordResult = validateAcceptanceRate(391, 'Stanford');
      expect(stanfordResult.correctedValue).toBeCloseTo(3.91, 2); // 3.91%

      const caltechResult = validateAcceptanceRate(300, 'Caltech');
      expect(caltechResult.correctedValue).toBeCloseTo(3.0, 1); // 3%
    });

    it('should prevent the "391% acceptance rate" display bug', () => {
      // Stanford showed as "391%" in the UI
      const result = validateAcceptanceRate(391, 'Stanford');

      // Should auto-correct to percent
      expect(result.correctedValue).toBeCloseTo(3.91, 2);
      expect(result.wasFixed).toBe(true);

      // Displayed as percentage should now be 3.91%
      const displayPercentage = result.correctedValue;
      expect(displayPercentage).toBeCloseTo(3.91, 2);
    });
  });
});
