/**
 * Unit Tests - Budget Parsing
 *
 * Comprehensive tests for parseBudget function
 * Target: 8+ tests
 */

import { describe, it, expect } from 'vitest';
import { parseBudget } from '../../utils/budgetParsing';

describe('parseBudget', () => {
  describe('Number Passthrough', () => {
    it('should return numbers unchanged', () => {
      expect(parseBudget(50000)).toBe(50000);
      expect(parseBudget(75000)).toBe(75000);
      expect(parseBudget(100000)).toBe(100000);
    });
  });

  describe('Bracket String Conversion', () => {
    it('should convert "0-30k" to 30000 (upper bound)', () => {
      expect(parseBudget('0-30k')).toBe(30000);
    });

    it('should convert "30k-48k" to 40000 (midpoint)', () => {
      expect(parseBudget('30k-48k')).toBe(40000);
    });

    it('should convert "48k-75k" to 60000 (midpoint)', () => {
      expect(parseBudget('48k-75k')).toBe(60000);
    });

    it('should convert "75k-110k" to 90000 (midpoint)', () => {
      expect(parseBudget('75k-110k')).toBe(90000);
    });

    it('should convert "110k+" to 110000 (minimum)', () => {
      expect(parseBudget('110k+')).toBe(110000);
    });
  });

  describe('Default Value Handling', () => {
    it('should return 50000 for null', () => {
      expect(parseBudget(null)).toBe(50000);
    });

    it('should return 50000 for undefined', () => {
      expect(parseBudget(undefined)).toBe(50000);
    });

    it('should return 50000 for empty string', () => {
      expect(parseBudget('')).toBe(50000);
    });

    it('should return 50000 for invalid string', () => {
      expect(parseBudget('invalid')).toBe(50000);
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero', () => {
      expect(parseBudget(0)).toBe(0);
    });

    it('should handle very large numbers', () => {
      expect(parseBudget(1000000)).toBe(1000000);
    });

    it('should handle string with spaces', () => {
      expect(parseBudget('  75k-110k  ')).toBe(90000);
    });
  });

  describe('Performance', () => {
    it('should process 1000 conversions quickly', () => {
      const testValues = [
        50000, '0-30k', '48k-75k', '110k+', null, 75000
      ];

      const startTime = performance.now();
      for (let i = 0; i < 1000; i++) {
        parseBudget(testValues[i % testValues.length]);
      }
      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(10);
    });
  });
});
