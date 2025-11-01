/**
 * Unit Tests - Income Mapping
 *
 * Comprehensive tests for mapIncomeLevel function
 * Target: 12 tests
 */

import { describe, it, expect } from 'vitest';
import { mapIncomeLevel } from '../../utils/incomeMapping';

describe('mapIncomeLevel', () => {
  describe('Bracket String Passthrough', () => {
    it('should return "0-30k" unchanged', () => {
      expect(mapIncomeLevel('0-30k')).toBe('0-30k');
    });

    it('should return "30k-48k" unchanged', () => {
      expect(mapIncomeLevel('30k-48k')).toBe('30k-48k');
    });

    it('should return "48k-75k" unchanged', () => {
      expect(mapIncomeLevel('48k-75k')).toBe('48k-75k');
    });

    it('should return "75k-110k" unchanged', () => {
      expect(mapIncomeLevel('75k-110k')).toBe('75k-110k');
    });

    it('should return "110k+" unchanged', () => {
      expect(mapIncomeLevel('110k+')).toBe('110k+');
    });
  });

  describe('Dollar Format Parsing', () => {
    it('should parse "$25,000" to "0-30k"', () => {
      expect(mapIncomeLevel('$25,000')).toBe('0-30k');
    });

    it('should parse "$40,000" to "30k-48k"', () => {
      expect(mapIncomeLevel('$40,000')).toBe('30k-48k');
    });

    it('should parse "$60,000" to "48k-75k"', () => {
      expect(mapIncomeLevel('$60,000')).toBe('48k-75k');
    });

    it('should parse "$90,000" to "75k-110k"', () => {
      expect(mapIncomeLevel('$90,000')).toBe('75k-110k');
    });

    it('should parse "$150,000" to "110k+"', () => {
      expect(mapIncomeLevel('$150,000')).toBe('110k+');
    });
  });

  describe('K Suffix Format', () => {
    it('should parse "25k" to "0-30k"', () => {
      expect(mapIncomeLevel('25k')).toBe('0-30k');
    });

    it('should parse "40k" to "30k-48k"', () => {
      expect(mapIncomeLevel('40k')).toBe('30k-48k');
    });

    it('should parse "60k" to "48k-75k"', () => {
      expect(mapIncomeLevel('60k')).toBe('48k-75k');
    });

    it('should parse "90k" to "75k-110k"', () => {
      expect(mapIncomeLevel('90k')).toBe('75k-110k');
    });

    it('should parse "150k" to "110k+"', () => {
      expect(mapIncomeLevel('150k')).toBe('110k+');
    });
  });

  describe('Raw Number Conversion', () => {
    it('should map 10000 to "0-30k"', () => {
      expect(mapIncomeLevel(10000)).toBe('0-30k');
    });

    it('should map 25000 to "0-30k"', () => {
      expect(mapIncomeLevel(25000)).toBe('0-30k');
    });

    it('should map 35000 to "30k-48k"', () => {
      expect(mapIncomeLevel(35000)).toBe('30k-48k');
    });

    it('should map 50000 to "48k-75k"', () => {
      expect(mapIncomeLevel(50000)).toBe('48k-75k');
    });

    it('should map 80000 to "75k-110k"', () => {
      expect(mapIncomeLevel(80000)).toBe('75k-110k');
    });

    it('should map 150000 to "110k+"', () => {
      expect(mapIncomeLevel(150000)).toBe('110k+');
    });

    it('should map 200000 to "110k+"', () => {
      expect(mapIncomeLevel(200000)).toBe('110k+');
    });
  });

  describe('Boundary Conditions', () => {
    it('should map exactly 30000 to "0-30k" (inclusive lower bound)', () => {
      expect(mapIncomeLevel(30000)).toBe('0-30k');
    });

    it('should map exactly 48000 to "30k-48k" (inclusive lower bound)', () => {
      expect(mapIncomeLevel(48000)).toBe('30k-48k');
    });

    it('should map exactly 75000 to "48k-75k" (inclusive lower bound)', () => {
      expect(mapIncomeLevel(75000)).toBe('48k-75k');
    });

    it('should map exactly 110000 to "75k-110k" (inclusive lower bound)', () => {
      expect(mapIncomeLevel(110000)).toBe('75k-110k');
    });

    it('should map 30001 to "30k-48k" (boundary crossing)', () => {
      expect(mapIncomeLevel(30001)).toBe('30k-48k');
    });

    it('should map 48001 to "48k-75k" (boundary crossing)', () => {
      expect(mapIncomeLevel(48001)).toBe('48k-75k');
    });

    it('should map 75001 to "75k-110k" (boundary crossing)', () => {
      expect(mapIncomeLevel(75001)).toBe('75k-110k');
    });

    it('should map 110001 to "110k+" (boundary crossing)', () => {
      expect(mapIncomeLevel(110001)).toBe('110k+');
    });
  });

  describe('Edge Cases', () => {
    it('should return "110k+" for null', () => {
      expect(mapIncomeLevel(null)).toBe('110k+');
    });

    it('should return "110k+" for undefined', () => {
      expect(mapIncomeLevel(undefined)).toBe('110k+');
    });

    it('should return "110k+" for invalid string "abc"', () => {
      expect(mapIncomeLevel('abc')).toBe('110k+');
    });

    it('should return "110k+" for empty string', () => {
      expect(mapIncomeLevel('')).toBe('110k+');
    });

    it('should return "110k+" for NaN', () => {
      expect(mapIncomeLevel(NaN)).toBe('110k+');
    });

    it('should map 0 to "0-30k"', () => {
      expect(mapIncomeLevel(0)).toBe('0-30k');
    });

    it('should map negative number to "0-30k"', () => {
      expect(mapIncomeLevel(-1000)).toBe('0-30k');
    });
  });

  describe('Mixed Format Handling', () => {
    it('should parse "$25k" correctly', () => {
      expect(mapIncomeLevel('$25k')).toBe('0-30k');
    });

    it('should parse "$90k" correctly', () => {
      expect(mapIncomeLevel('$90k')).toBe('75k-110k');
    });

    it('should parse string with spaces "$75,000 "', () => {
      expect(mapIncomeLevel('$75,000 ')).toBe('48k-75k');
    });
  });

  describe('Performance', () => {
    it('should process 1000 conversions in <10ms', () => {
      const testValues = [
        25000, 40000, 60000, 90000, 150000,
        '0-30k', '48k-75k', '110k+',
        '$50,000', '80k',
      ];

      const startTime = performance.now();
      for (let i = 0; i < 1000; i++) {
        mapIncomeLevel(testValues[i % testValues.length]);
      }
      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(10);
    });
  });
});
