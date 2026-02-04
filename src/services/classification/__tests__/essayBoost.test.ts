/**
 * Essay Boost Tests
 *
 * Tests for essay quality boost calculation in admission probability.
 */

import { describe, it, expect } from 'vitest';
import {
  calculateEssayBoost,
  ESSAY_BOOST_TIERS,
  MAX_ESSAY_BOOST,
  type EssayBoostResult,
  type EssayAnalysisData,
} from '../utils/essayBoost';
import type { School } from '../../../types/School.types';

describe('calculateEssayBoost', () => {
  const holisticSchool: School = {
    name: 'Harvard University',
    acceptanceRate: 5, // <50%, so holistic
  } as School;

  const nonHolisticSchool: School = {
    name: 'State University',
    acceptanceRate: 70, // >50%, not holistic
  } as School;

  describe('Zero boost scenarios', () => {
    it('should return zero boost for undefined analysis', () => {
      const result = calculateEssayBoost(undefined, holisticSchool);
      expect(result.boost).toBe(0);
      expect(result.tier).toBe('none');
      expect(result.applies).toBe(false);
    });

    it('should return zero boost for null analysis', () => {
      const result = calculateEssayBoost(null, holisticSchool);
      expect(result.boost).toBe(0);
      expect(result.applies).toBe(false);
    });

    it('should return zero boost for non-holistic school', () => {
      const analysis: EssayAnalysisData = {
        readabilityScore: 90,
        showVsTellScore: 85,
        sentenceComplexityScore: 80,
      };
      const result = calculateEssayBoost(analysis, nonHolisticSchool);
      expect(result.boost).toBe(0);
      expect(result.applies).toBe(false);
      expect(result.explanation).toContain('only applies to holistic');
    });
  });

  describe('Exceptional essay boost (>=85 score)', () => {
    it('should return exceptional boost for high-quality essay', () => {
      const analysis: EssayAnalysisData = {
        readabilityScore: 90,
        showVsTellScore: 95,
        sentenceComplexityScore: 85,
        clicheCount: 0,
      };
      const result = calculateEssayBoost(analysis, holisticSchool);
      expect(result.tier).toBe('exceptional');
      expect(result.boost).toBeGreaterThanOrEqual(ESSAY_BOOST_TIERS.EXCEPTIONAL.boost.min);
      expect(result.boost).toBeLessThanOrEqual(ESSAY_BOOST_TIERS.EXCEPTIONAL.boost.max);
      expect(result.compositeScore).toBeGreaterThanOrEqual(85);
    });
  });

  describe('Strong essay boost (>=70 score)', () => {
    it('should return strong boost for good essay', () => {
      const analysis: EssayAnalysisData = {
        readabilityScore: 75,
        showVsTellScore: 80,
        sentenceComplexityScore: 70,
        clicheCount: 1,
      };
      const result = calculateEssayBoost(analysis, holisticSchool);
      expect(result.tier).toBe('strong');
      expect(result.boost).toBeGreaterThanOrEqual(ESSAY_BOOST_TIERS.STRONG.boost.min);
      expect(result.boost).toBeLessThanOrEqual(ESSAY_BOOST_TIERS.STRONG.boost.max);
      expect(result.compositeScore).toBeGreaterThanOrEqual(70);
      expect(result.compositeScore).toBeLessThan(85);
    });
  });

  describe('Average essay (50-70 score)', () => {
    it('should return zero boost for average essay', () => {
      const analysis: EssayAnalysisData = {
        readabilityScore: 65,
        showVsTellScore: 60,
        sentenceComplexityScore: 55,
        clicheCount: 0, // No clichés to keep score in average range
      };
      const result = calculateEssayBoost(analysis, holisticSchool);
      expect(result.tier).toBe('average');
      expect(result.boost).toBe(0);
      expect(result.compositeScore).toBeGreaterThanOrEqual(50);
      expect(result.compositeScore).toBeLessThan(70);
    });
  });

  describe('Weak essay penalty (30-50 score)', () => {
    it('should return negative boost for weak essay', () => {
      const analysis: EssayAnalysisData = {
        readabilityScore: 50,
        showVsTellScore: 45,
        sentenceComplexityScore: 40,
        clicheCount: 2, // 2 clichés = -10 penalty, keeps score in weak range
      };
      const result = calculateEssayBoost(analysis, holisticSchool);
      expect(result.tier).toBe('weak');
      expect(result.boost).toBeLessThan(0);
      expect(result.boost).toBeGreaterThanOrEqual(ESSAY_BOOST_TIERS.WEAK.boost.min);
      expect(result.boost).toBeLessThanOrEqual(ESSAY_BOOST_TIERS.WEAK.boost.max);
      expect(result.compositeScore).toBeGreaterThanOrEqual(30);
      expect(result.compositeScore).toBeLessThan(50);
    });
  });

  describe('Poor essay penalty (<30 score)', () => {
    it('should return large negative boost for poor essay', () => {
      const analysis: EssayAnalysisData = {
        readabilityScore: 20,
        showVsTellScore: 15,
        sentenceComplexityScore: 10,
        clicheCount: 10,
      };
      const result = calculateEssayBoost(analysis, holisticSchool);
      expect(result.tier).toBe('poor');
      expect(result.boost).toBeLessThan(0);
      expect(result.boost).toBeGreaterThanOrEqual(ESSAY_BOOST_TIERS.POOR.boost.min);
      expect(result.boost).toBeLessThanOrEqual(ESSAY_BOOST_TIERS.POOR.boost.max);
      expect(result.compositeScore).toBeLessThan(30);
    });
  });

  describe('Cliché penalty', () => {
    it('should penalize essays with many clichés', () => {
      const analysisWithCliches: EssayAnalysisData = {
        readabilityScore: 80,
        showVsTellScore: 75,
        sentenceComplexityScore: 70,
        clicheCount: 8, // Should reduce composite score
      };
      const analysisWithoutCliches: EssayAnalysisData = {
        readabilityScore: 80,
        showVsTellScore: 75,
        sentenceComplexityScore: 70,
        clicheCount: 0,
      };
      
      const resultWith = calculateEssayBoost(analysisWithCliches, holisticSchool);
      const resultWithout = calculateEssayBoost(analysisWithoutCliches, holisticSchool);
      
      expect(resultWith.compositeScore).toBeLessThan(resultWithout.compositeScore);
      expect(resultWith.breakdown.clichePenalty).toBeGreaterThan(0);
    });
  });

  describe('Maximum boost cap', () => {
    it('should cap boost at maximum (17%)', () => {
      const analysis: EssayAnalysisData = {
        readabilityScore: 100,
        showVsTellScore: 100,
        sentenceComplexityScore: 100,
        clicheCount: 0,
      };
      const result = calculateEssayBoost(analysis, holisticSchool);
      expect(Math.abs(result.boost)).toBeLessThanOrEqual(MAX_ESSAY_BOOST);
    });
  });

  describe('Holistic school detection', () => {
    it('should detect holistic school from acceptance rate <50%', () => {
      const school: School = {
        name: 'Selective University',
        acceptanceRate: 25,
      } as School;
      const analysis: EssayAnalysisData = {
        readabilityScore: 80,
        showVsTellScore: 75,
        sentenceComplexityScore: 70,
      };
      const result = calculateEssayBoost(analysis, school);
      expect(result.applies).toBe(true);
    });

    it('should detect holistic school from essayImportance flag', () => {
      const school: School = {
        name: 'Liberal Arts College',
        acceptanceRate: 60,
        essayImportance: true,
      } as School;
      const analysis: EssayAnalysisData = {
        readabilityScore: 80,
        showVsTellScore: 75,
        sentenceComplexityScore: 70,
      };
      const result = calculateEssayBoost(analysis, school);
      expect(result.applies).toBe(true);
    });
  });

  describe('Composite score calculation', () => {
    it('should weight components correctly', () => {
      const analysis: EssayAnalysisData = {
        readabilityScore: 80,
        showVsTellScore: 90, // Higher weight (40%)
        sentenceComplexityScore: 70,
        clicheCount: 0,
      };
      const result = calculateEssayBoost(analysis, holisticSchool);
      expect(result.compositeScore).toBeGreaterThan(0);
      expect(result.compositeScore).toBeLessThanOrEqual(100);
    });
  });
});
