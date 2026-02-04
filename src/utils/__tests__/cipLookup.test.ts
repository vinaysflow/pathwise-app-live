import { describe, expect, it } from 'vitest';
import {
  getCIPFromMajor,
  getScorecard4DigitCIP,
  getMajorsByCareerPath,
  getBroadCategoryLabel,
  isValidCIPCode,
} from '../cipLookup';

describe('CIP Lookup Utilities', () => {
  describe('getCIPFromMajor', () => {
    it('finds exact match', () => {
      const result = getCIPFromMajor('Computer Science');
      expect(result?.code).toBe('11.0701');
      expect(result?.scorecardKey).toBe('computer');
    });

    it('finds alias match', () => {
      const result = getCIPFromMajor('cs');
      expect(result?.code).toBe('11.0701');
    });

    it('is case insensitive', () => {
      const result = getCIPFromMajor('BIOLOGY');
      expect(result?.code).toBe('26.0101');
    });

    it('returns null for unknown major', () => {
      const result = getCIPFromMajor('Underwater Basket Weaving');
      expect(result).toBeNull();
    });
  });

  describe('getScorecard4DigitCIP', () => {
    it('returns 4-digit code for API queries', () => {
      expect(getScorecard4DigitCIP('Computer Science')).toBe('1107');
      expect(getScorecard4DigitCIP('Biology')).toBe('2601');
    });
  });

  describe('getMajorsByCareerPath', () => {
    it('returns majors for pre-med', () => {
      const results = getMajorsByCareerPath('pre-med');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some((r) => r.title.includes('Biology'))).toBe(true);
    });
  });

  describe('getBroadCategoryLabel', () => {
    it('returns the label for a known category', () => {
      expect(getBroadCategoryLabel('11')).toBe('Computer and Information Sciences');
    });
  });

  describe('isValidCIPCode', () => {
    it('validates CIP code format', () => {
      expect(isValidCIPCode('11.0701')).toBe(true);
      expect(isValidCIPCode('110701')).toBe(false);
    });
  });
});
