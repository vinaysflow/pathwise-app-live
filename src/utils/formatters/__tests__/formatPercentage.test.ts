/**
 * Format Percentage Tests
 *
 * Tests for formatPercentage utility
 */

import { describe, it, expect } from 'vitest';
import { formatPercentage } from '../formatPercentage';

describe('formatPercentage', () => {
  describe('basic formatting', () => {
    it('formats decimals to percentages', () => {
      expect(formatPercentage(0.85)).toBe('85%');
      expect(formatPercentage(0.5)).toBe('50%');
      expect(formatPercentage(1.0)).toBe('100%');
      expect(formatPercentage(0)).toBe('0%');
    });

    it('handles values greater than 1', () => {
      expect(formatPercentage(1.5)).toBe('150%');
      expect(formatPercentage(2.0)).toBe('200%');
    });

    it('handles negative values', () => {
      expect(formatPercentage(-0.25)).toBe('-25%');
      expect(formatPercentage(-1.0)).toBe('-100%');
    });
  });

  describe('decimal precision', () => {
    it('formats with specified decimal places', () => {
      expect(formatPercentage(0.8567, 1)).toBe('85.7%');
      expect(formatPercentage(0.8567, 2)).toBe('85.67%');
      expect(formatPercentage(0.8567, 3)).toBe('85.670%');
    });

    it('rounds correctly', () => {
      expect(formatPercentage(0.855, 1)).toBe('85.5%');
      expect(formatPercentage(0.856, 1)).toBe('85.6%');
    });

    it('uses 0 decimals by default', () => {
      expect(formatPercentage(0.8567)).toBe('86%');
    });
  });

  describe('string inputs', () => {
    it('handles string inputs', () => {
      expect(formatPercentage('0.85')).toBe('85%');
      expect(formatPercentage('0.5', 1)).toBe('50.0%');
    });

    it('handles invalid strings', () => {
      expect(formatPercentage('invalid')).toBe('0%');
      expect(formatPercentage('')).toBe('0%');
    });
  });

  describe('edge cases', () => {
    it('handles NaN', () => {
      expect(formatPercentage(NaN)).toBe('0%');
    });

    it('handles very small numbers', () => {
      expect(formatPercentage(0.001, 1)).toBe('0.1%');
      expect(formatPercentage(0.0001, 2)).toBe('0.01%');
    });

    it('handles very large numbers', () => {
      expect(formatPercentage(10)).toBe('1000%');
      expect(formatPercentage(100)).toBe('10000%');
    });
  });
});
