import { describe, it, expect } from 'vitest';
import { enrichSchool, estimateTimeToAdd } from '../../portfolioRecommendationEngine';

describe('School Enrichment', () => {
  const mockStudent = { gpa: 3.7, satScore: 1300 };
  const mockPortfolioBalance = {
    safety: 1,
    match: 2,
    reach: 3,
    possible: 0,
    total: 6,
    score: 65,
    riskLevel: 'MODERATE RISK' as const,
    riskColor: 'yellow' as const,
    recommendations: []
  };

  describe('Time Estimation Consistency', () => {
    it('should return consistent time estimates for same school', () => {
      const school = {
        id: 'test-school-1',
        name: 'Test University',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      // Call enrichSchool multiple times
      const result1 = enrichSchool(school, mockStudent, false, mockPortfolioBalance);
      const result2 = enrichSchool(school, mockStudent, false, mockPortfolioBalance);
      const result3 = enrichSchool(school, mockStudent, false, mockPortfolioBalance);

      // Time estimate should be IDENTICAL (not random)
      expect(result1.timeToAdd).toBe(result2.timeToAdd);
      expect(result2.timeToAdd).toBe(result3.timeToAdd);
      expect(result1.supplementCount).toBe(result2.supplementCount);
      expect(result2.supplementCount).toBe(result3.supplementCount);
    });

    it('should not use Math.random() for any enrichment data', () => {
      const school = {
        id: 'test-school-2',
        name: 'Consistency Test U',
        acceptanceRate: 60,
        gpa25: 3.4,
        gpa75: 3.8,
        sat25: 1150,
        sat75: 1350,
      };

      const results = Array.from({ length: 10 }, () =>
        enrichSchool(school, mockStudent, false, mockPortfolioBalance)
      );

      // All results should be identical
      const firstResult = results[0];
      results.forEach((result) => {
        expect(result.timeToAdd).toBe(firstResult.timeToAdd);
        expect(result.supplementCount).toBe(firstResult.supplementCount);
        expect(result.hasCommonApp).toBe(firstResult.hasCommonApp);
      });
    });
  });

  describe('Time Estimation Logic', () => {
    it('should estimate 15 minutes for Common App with no supplement', () => {
      const time = estimateTimeToAdd(true, 0, 0);
      expect(time).toBe(15);
    });

    it('should estimate 45 minutes for Common App with one 250-word supplement', () => {
      const time = estimateTimeToAdd(true, 1, 250);
      expect(time).toBe(45); // 15 base + 30 for supplement
    });

    it('should estimate 60 minutes for Common App with one 500-word supplement', () => {
      const time = estimateTimeToAdd(true, 1, 500);
      expect(time).toBe(60); // 15 base + 45 for long supplement
    });

    it('should estimate 60 minutes for non-Common App school', () => {
      const time = estimateTimeToAdd(false, 0, 0);
      expect(time).toBe(60);
    });

    it('should estimate 105 minutes for Common App with two 500-word supplements', () => {
      const time = estimateTimeToAdd(true, 2, 500);
      expect(time).toBe(105); // 15 base + 45 + 45
    });
  });

  describe('Conservative Estimates (Temporary Fix)', () => {
    it('should use conservative supplement estimate for all schools', () => {
      const school = {
        id: 'conservative-test',
        name: 'Unknown Data School',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const result = enrichSchool(school, mockStudent, false, mockPortfolioBalance);

      // Should assume 1 supplement (conservative)
      expect(result.supplementCount).toBe(1);
      expect(result.supplementWordCount).toBe(250);
      expect(result.timeToAdd).toBe(45); // 15 + 30
    });

    it('should assume Common App for all schools (95% use it)', () => {
      const school = {
        id: 'common-app-test',
        name: 'Typical University',
        acceptanceRate: 55,
        gpa25: 3.6,
        gpa75: 4.0,
        sat25: 1250,
        sat75: 1450,
      };

      const result = enrichSchool(school, mockStudent, false, mockPortfolioBalance);

      expect(result.hasCommonApp).toBe(true);
    });
  });

  describe('Enrichment Integration', () => {
    it('should include classification in enriched school', () => {
      const school = {
        id: 'classification-test',
        name: 'Match School',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const result = enrichSchool(school, mockStudent, false, mockPortfolioBalance);

      expect(result.classification).toBeDefined();
      expect(['safety', 'match', 'reach', 'possible']).toContain(result.classification.category);
      expect(result.classification.chance).toBeGreaterThan(0);
    });

    it('should include balance impact in enriched school', () => {
      const school = {
        id: 'impact-test',
        name: 'Balance Test U',
        acceptanceRate: 60,
        gpa25: 3.4,
        gpa75: 3.8,
        sat25: 1150,
        sat75: 1350,
      };

      const result = enrichSchool(school, mockStudent, false, mockPortfolioBalance);

      expect(result.balanceImpact).toBeDefined();
      expect(typeof result.balanceImpact).toBe('number');
      expect(result.balanceImpact).toBeGreaterThanOrEqual(0);
    });

    it('should include fit reasons in enriched school', () => {
      const school = {
        id: 'fit-test',
        name: 'Fit Test University',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const result = enrichSchool(school, mockStudent, false, mockPortfolioBalance);

      expect(result.fitReasons).toBeDefined();
      expect(Array.isArray(result.fitReasons)).toBe(true);
    });
  });
});
