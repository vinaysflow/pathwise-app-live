/**
 * Formatters Utilities Tests
 *
 * Tests for formatCurrency, formatDate, and calculatePercentile
 */

import { describe, it, expect } from 'vitest';
import { formatCurrency, formatDate, calculatePercentile } from '../index';

describe('formatCurrency', () => {
  it('formats basic numbers', () => {
    expect(formatCurrency(1234)).toBe('$1,234');
    expect(formatCurrency(1000000)).toBe('$1,000,000');
    expect(formatCurrency(0)).toBe('$0');
  });

  it('handles decimal formatting', () => {
    expect(formatCurrency(1234.56, { decimals: true })).toBe('$1,234.56');
    expect(formatCurrency(1000, { decimals: true })).toBe('$1,000.00');
  });

  it('rounds to nearest dollar by default', () => {
    expect(formatCurrency(1234.99)).toBe('$1,235');
    expect(formatCurrency(1234.01)).toBe('$1,234');
  });

  it('handles string inputs', () => {
    expect(formatCurrency('1234')).toBe('$1,234');
    expect(formatCurrency('1234.56', { decimals: true })).toBe('$1,234.56');
  });

  it('handles invalid inputs', () => {
    expect(formatCurrency('invalid')).toBe('$0');
    expect(formatCurrency(NaN)).toBe('$0');
  });

  it('handles negative numbers', () => {
    expect(formatCurrency(-1234)).toBe('-$1,234');
    expect(formatCurrency(-1234.56, { decimals: true })).toBe('-$1,234.56');
  });
});

describe('formatDate', () => {
  it('formats Date objects', () => {
    const date = new Date('2025-01-15T14:30:00');
    expect(formatDate(date)).toMatch(/Jan 15, 2025/);
  });

  it('formats ISO strings', () => {
    const date = new Date('2025-01-15T12:00:00Z');
    expect(formatDate(date)).toMatch(/Jan 15, 2025/);
  });

  it('formats timestamps', () => {
    const date = new Date('2025-01-15T12:00:00Z');
    const timestamp = date.getTime();
    expect(formatDate(timestamp)).toMatch(/Jan 15, 2025/);
  });

  it('includes time when requested', () => {
    const date = new Date('2025-01-15T14:30:00');
    const formatted = formatDate(date, { includeTime: true });
    expect(formatted).toMatch(/Jan 15, 2025/);
    expect(formatted).toMatch(/2:30 PM/);
  });

  it('supports long format', () => {
    const date = new Date('2025-01-15T12:00:00Z');
    expect(formatDate(date, { format: 'long' })).toMatch(/January 15, 2025/);
  });

  it('handles invalid dates', () => {
    expect(formatDate('invalid')).toBe('Invalid Date');
    expect(formatDate(NaN)).toBe('Invalid Date');
  });
});

describe('calculatePercentile', () => {
  describe('values between p25 and p75', () => {
    it('calculates for midpoint', () => {
      const result = calculatePercentile(3.7, 3.5, 3.9);
      expect(result).toBeCloseTo(70, 0); // 50 + (0.2/0.4)*40 = 70
    });

    it('returns 50 for p25', () => {
      const result = calculatePercentile(3.5, 3.5, 3.9);
      expect(result).toBe(50);
    });

    it('returns 90 for p75', () => {
      const result = calculatePercentile(3.9, 3.5, 3.9);
      expect(result).toBe(90);
    });
  });

  describe('values above p75', () => {
    it('calculates for values above p75', () => {
      const result = calculatePercentile(4.0, 3.5, 3.9);
      // Above p75 by 0.1, range is 0.4
      // 90 + (0.1/0.4)*10 = 92.5
      expect(result).toBeCloseTo(92.5, 1);
    });

    it('caps at 100', () => {
      const result = calculatePercentile(5.0, 3.5, 3.9);
      expect(result).toBe(100);
    });
  });

  describe('values below p25', () => {
    it('calculates for values below p25', () => {
      const result = calculatePercentile(3.3, 3.5, 3.9);
      // Below p25 by 0.2, range is 0.4
      // 50 - (0.2/0.4)*50 = 25
      expect(result).toBeCloseTo(25, 1);
    });

    it('floors at 0', () => {
      const result = calculatePercentile(2.0, 3.5, 3.9);
      expect(result).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('returns 0 for invalid inputs', () => {
      expect(calculatePercentile(0, 3.5, 3.9)).toBe(0);
      expect(calculatePercentile(3.7, 0, 3.9)).toBe(0);
      expect(calculatePercentile(3.7, 3.5, 0)).toBe(0);
    });

    it('returns 0 when p75 <= p25', () => {
      expect(calculatePercentile(3.7, 3.9, 3.5)).toBe(0);
      expect(calculatePercentile(3.7, 3.5, 3.5)).toBe(0);
    });
  });

  describe('SAT scores', () => {
    it('calculates SAT percentiles', () => {
      expect(calculatePercentile(1200, 1100, 1300)).toBeCloseTo(70, 0);
      expect(calculatePercentile(1400, 1100, 1300)).toBeGreaterThan(90);
      expect(calculatePercentile(1000, 1100, 1300)).toBeLessThan(50);
    });
  });
});
