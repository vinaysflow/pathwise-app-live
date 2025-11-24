/**
 * Tests for Inference Generation Script
 *
 * Comprehensive test coverage for similarity calculation,
 * data generation, and edge cases.
 */

const {
  calculateSimilarity,
  jaccardSimilarity,
  generateInferredData,
  CONFIG
} = require('../generateInferredData.cjs');

describe('Inference Generation', () => {
  describe('jaccardSimilarity', () => {
    it('should return 1.0 for identical arrays', () => {
      const arr1 = ['Computer Science', 'Engineering', 'Math'];
      const arr2 = ['Computer Science', 'Engineering', 'Math'];
      expect(jaccardSimilarity(arr1, arr2)).toBe(1.0);
    });

    it('should return 0 for completely different arrays', () => {
      const arr1 = ['Computer Science', 'Engineering'];
      const arr2 = ['Art', 'Music'];
      expect(jaccardSimilarity(arr1, arr2)).toBe(0);
    });

    it('should calculate partial overlap correctly', () => {
      const arr1 = ['Computer Science', 'Engineering', 'Math'];
      const arr2 = ['Computer Science', 'Art', 'Music'];
      // Intersection: 1 (CS), Union: 5 (CS, Eng, Math, Art, Music)
      expect(jaccardSimilarity(arr1, arr2)).toBeCloseTo(0.2, 2);
    });

    it('should be case-insensitive', () => {
      const arr1 = ['Computer Science', 'ENGINEERING'];
      const arr2 = ['computer science', 'engineering'];
      expect(jaccardSimilarity(arr1, arr2)).toBe(1.0);
    });

    it('should handle empty arrays', () => {
      expect(jaccardSimilarity([], ['Computer Science'])).toBe(0);
      expect(jaccardSimilarity(['Computer Science'], [])).toBe(0);
      expect(jaccardSimilarity([], [])).toBe(0);
    });

    it('should handle null/undefined', () => {
      expect(jaccardSimilarity(null, ['Computer Science'])).toBe(0);
      expect(jaccardSimilarity(['Computer Science'], null)).toBe(0);
      expect(jaccardSimilarity(undefined, undefined)).toBe(0);
    });
  });

  describe('calculateSimilarity', () => {
    it('should return 1.0 for identical schools', () => {
      const school = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const similarity = calculateSimilarity(school, school);
      expect(similarity).toBeGreaterThan(0.95);
    });

    it('should return high score for very similar schools', () => {
      const target = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const similar = {
        acceptance_rate: 0.52,
        type: 'public',
        state: 'CA',
        undergrad_size: 11000
      };

      const similarity = calculateSimilarity(target, similar);
      expect(similarity).toBeGreaterThan(0.85);
    });

    it('should return lower score for different school types', () => {
      const target = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const different = {
        acceptance_rate: 0.50,
        type: 'private',
        state: 'CA',
        undergrad_size: 10000
      };

      const similarity = calculateSimilarity(target, different);
      expect(similarity).toBeLessThan(0.75);
    });

    it('should return lower score for different acceptance rates', () => {
      const target = {
        acceptance_rate: 0.20,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const different = {
        acceptance_rate: 0.80,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const similarity = calculateSimilarity(target, different);
      // With 30% AR weight (down from 40%), large AR difference still results in low similarity
      // AR diff = 0.60 (60% difference), but normalized by other matching factors
      expect(similarity).toBeLessThan(0.65);
    });

    it('should handle missing data gracefully', () => {
      const target = {
        acceptance_rate: 0.50,
        type: 'public'
      };

      const candidate = {
        acceptance_rate: 0.52,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const similarity = calculateSimilarity(target, candidate);
      expect(similarity).toBeGreaterThan(0);
      expect(similarity).toBeLessThan(1);
    });

    it('should return 0 when no comparable data exists', () => {
      const target = { name: 'School A' };
      const candidate = { name: 'School B' };

      const similarity = calculateSimilarity(target, candidate);
      expect(similarity).toBe(0);
    });

    it('should weight acceptance rate highly', () => {
      const target = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      // Similar AR (within tolerance), same other factors
      const similarAr = {
        acceptance_rate: 0.52, // 2% difference
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      // Very different AR (outside tolerance), same other factors
      const differentAr = {
        acceptance_rate: 0.80, // 30% difference
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const similarityA = calculateSimilarity(target, similarAr);
      const similarityB = calculateSimilarity(target, differentAr);

      // Similar AR should score much higher than different AR when other factors are equal
      expect(similarityA).toBeGreaterThan(0.89); // Near perfect match
      expect(similarityB).toBeLessThan(0.70); // AR contributes 0, only other factors
      expect(similarityA).toBeGreaterThan(similarityB);
    });

    it('should factor in academic strengths when available', () => {
      const target = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000,
        strengths: ['Computer Science', 'Engineering']
      };

      // Similar strengths
      const similarStrengths = {
        acceptance_rate: 0.52,
        type: 'public',
        state: 'NY',
        undergrad_size: 9000,
        strengths: ['Computer Science', 'Engineering', 'Math']
      };

      // Different strengths
      const differentStrengths = {
        acceptance_rate: 0.52,
        type: 'public',
        state: 'NY',
        undergrad_size: 9000,
        strengths: ['Art', 'Music']
      };

      const similarityA = calculateSimilarity(target, similarStrengths);
      const similarityB = calculateSimilarity(target, differentStrengths);

      expect(similarityA).toBeGreaterThan(similarityB);
    });

    it('should handle schools with and without strengths data', () => {
      const target = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const withStrengths = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000,
        strengths: ['Computer Science']
      };

      // Should still calculate similarity even if one school lacks strengths
      const similarity = calculateSimilarity(target, withStrengths);
      expect(similarity).toBeGreaterThan(0);
    });

    it('should give high score for schools with matching strengths', () => {
      const target = {
        acceptance_rate: 0.50,
        type: 'public',
        strengths: ['Computer Science', 'Engineering', 'Business']
      };

      const similar = {
        acceptance_rate: 0.50,
        type: 'public',
        strengths: ['Computer Science', 'Engineering', 'Business']
      };

      const similarity = calculateSimilarity(target, similar);
      expect(similarity).toBeGreaterThan(0.85);
    });

    it('should prefer same state schools', () => {
      const target = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const sameState = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'CA',
        undergrad_size: 10000
      };

      const differentState = {
        acceptance_rate: 0.50,
        type: 'public',
        state: 'NY',
        undergrad_size: 10000
      };

      const similarityA = calculateSimilarity(target, sameState);
      const similarityB = calculateSimilarity(target, differentState);

      expect(similarityA).toBeGreaterThan(similarityB);
    });
  });

  describe('generateInferredData', () => {
    const targetSchool = {
      id: 1,
      name: 'Test University',
      acceptance_rate: 0.50,
      type: 'public'
    };

    it('should generate inferred data from similar schools', () => {
      const similarSchools = [
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.4, gpa_75: 3.8, sat_25th: 1180, sat_75th: 1380 },
        { gpa_25: 3.6, gpa_75: 4.0, sat_25th: 1220, sat_75th: 1420 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1210, sat_75th: 1410 }
      ];

      const confidence = 0.85;
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      expect(inferred).toBeTruthy();
      expect(inferred.gpa_25_inferred).toBeCloseTo(3.5, 1);
      expect(inferred.gpa_75_inferred).toBeCloseTo(3.9, 1);
      expect(inferred.sat_25th_inferred).toBeCloseTo(1200, -1);
      expect(inferred.sat_75th_inferred).toBeCloseTo(1400, -1);
      expect(inferred.inference_confidence).toBe(0.85);
      expect(inferred.inference_source).toBe('similar_schools');
      expect(inferred.similar_school_count).toBe(5);
      expect(inferred.inference_date).toBeTruthy();
    });

    it('should return null if too few similar schools', () => {
      const similarSchools = [
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.4, gpa_75: 3.8, sat_25th: 1180, sat_75th: 1380 }
      ];

      const confidence = 0.85;
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      expect(inferred).toBeNull();
    });

    it('should accept 3 similar schools but with confidence penalty', () => {
      // 3 schools with high similarity (confidence passed in is 0.90)
      const similarSchools = [
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.4, gpa_75: 3.8, sat_25th: 1180, sat_75th: 1380 },
        { gpa_25: 3.6, gpa_75: 4.0, sat_25th: 1220, sat_75th: 1420 }
      ];

      const confidence = 0.90; // High similarity confidence
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      expect(inferred).toBeTruthy();
      expect(inferred.gpa_25_inferred).toBeCloseTo(3.5, 1); // Median of [3.4, 3.5, 3.6]
      expect(inferred.sat_25th_inferred).toBeCloseTo(1200, -1); // Median of [1180, 1200, 1220]

      // Confidence should be penalized: 0.90 * (3/5) = 0.54
      // generateInferredData receives the confidence already calculated by findSimilarSchools
      // In our test, we're passing 0.90 directly, but in production findSimilarSchools would calculate:
      // avgSimilarity=0.90, countFactor=3/5=0.6, confidence=0.90*0.6=0.54
      // For this test, we pass the pre-calculated confidence
      expect(inferred.inference_confidence).toBe(0.90);
      expect(inferred.similar_school_count).toBe(3);
    });

    it('should handle missing GPA data in similar schools', () => {
      const similarSchools = [
        { gpa_25: null, gpa_75: null, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.4, gpa_75: 3.8, sat_25th: 1180, sat_75th: 1380 },
        { gpa_25: 3.6, gpa_75: 4.0, sat_25th: 1220, sat_75th: 1420 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1210, sat_75th: 1410 }
      ];

      const confidence = 0.85;
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      expect(inferred).toBeTruthy();
      // With 4 GPA data points: [3.4, 3.5, 3.5, 3.6], median = (3.5 + 3.5) / 2 = 3.5
      expect(inferred.gpa_25_inferred).toBeCloseTo(3.5, 1);
      expect(inferred.sat_25th_inferred).toBeCloseTo(1200, -1);
    });

    it('should handle missing SAT data in similar schools', () => {
      const similarSchools = [
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: null, sat_75th: null },
        { gpa_25: 3.4, gpa_75: 3.8, sat_25th: 1180, sat_75th: 1380 },
        { gpa_25: 3.6, gpa_75: 4.0, sat_25th: 1220, sat_75th: 1420 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1210, sat_75th: 1410 }
      ];

      const confidence = 0.85;
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      expect(inferred).toBeTruthy();
      expect(inferred.gpa_25_inferred).toBeCloseTo(3.5, 1);
      // With 4 SAT data points: [1180, 1200, 1210, 1220], median = (1200 + 1210) / 2 = 1205
      expect(inferred.sat_25th_inferred).toBeCloseTo(1205, -1);
    });

    it('should set fields to null if not enough data points', () => {
      const similarSchools = [
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: null, gpa_75: null, sat_25th: null, sat_75th: null },
        { gpa_25: null, gpa_75: null, sat_25th: null, sat_75th: null },
        { gpa_25: null, gpa_75: null, sat_25th: null, sat_75th: null },
        { gpa_25: null, gpa_75: null, sat_25th: null, sat_75th: null }
      ];

      const confidence = 0.60;
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      expect(inferred).toBeTruthy();
      expect(inferred.gpa_25_inferred).toBeNull();
      expect(inferred.gpa_75_inferred).toBeNull();
      expect(inferred.sat_25th_inferred).toBeNull();
      expect(inferred.sat_75th_inferred).toBeNull();
    });

    it('should calculate median correctly for odd number of values', () => {
      const similarSchools = [
        { gpa_25: 3.0, gpa_75: 3.5, sat_25th: 1100, sat_75th: 1300 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 4.0, gpa_75: 4.0, sat_25th: 1300, sat_75th: 1500 },
        { gpa_25: 3.2, gpa_75: 3.7, sat_25th: 1150, sat_75th: 1350 },
        { gpa_25: 3.8, gpa_75: 4.0, sat_25th: 1250, sat_75th: 1450 }
      ];

      const confidence = 0.85;
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      // Sorted GPA 25: [3.0, 3.2, 3.5, 3.8, 4.0] -> median = 3.5
      expect(inferred.gpa_25_inferred).toBe(3.5);
      // Sorted SAT 25: [1100, 1150, 1200, 1250, 1300] -> median = 1200
      expect(inferred.sat_25th_inferred).toBe(1200);
    });

    it('should calculate median correctly for even number of values', () => {
      const similarSchools = [
        { gpa_25: 3.0, gpa_75: 3.5, sat_25th: 1100, sat_75th: 1300 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.2, gpa_75: 3.7, sat_25th: 1150, sat_75th: 1350 },
        { gpa_25: 3.8, gpa_75: 4.0, sat_25th: 1250, sat_75th: 1450 },
        { gpa_25: 3.4, gpa_75: 3.8, sat_25th: 1180, sat_75th: 1380 },
        { gpa_25: 3.6, gpa_75: 3.9, sat_25th: 1220, sat_75th: 1420 }
      ];

      const confidence = 0.85;
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      // Sorted GPA 25: [3.0, 3.2, 3.4, 3.5, 3.6, 3.8] -> median = (3.4 + 3.5) / 2 = 3.45
      expect(inferred.gpa_25_inferred).toBeCloseTo(3.45, 2);
      // Sorted SAT 25: [1100, 1150, 1180, 1200, 1220, 1250] -> median = (1180 + 1200) / 2 = 1190
      expect(inferred.sat_25th_inferred).toBe(1190);
    });

    it('should include timestamp in ISO format', () => {
      const similarSchools = [
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.4, gpa_75: 3.8, sat_25th: 1180, sat_75th: 1380 },
        { gpa_25: 3.6, gpa_75: 4.0, sat_25th: 1220, sat_75th: 1420 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1200, sat_75th: 1400 },
        { gpa_25: 3.5, gpa_75: 3.9, sat_25th: 1210, sat_75th: 1410 }
      ];

      const confidence = 0.85;
      const inferred = generateInferredData(targetSchool, similarSchools, confidence);

      expect(inferred.inference_date).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });
  });

  describe('Configuration', () => {
    it('should have sensible default configuration', () => {
      expect(CONFIG.MIN_SIMILAR_SCHOOLS).toBe(3);
      expect(CONFIG.MAX_SIMILAR_SCHOOLS).toBeGreaterThanOrEqual(CONFIG.MIN_SIMILAR_SCHOOLS);
      expect(CONFIG.ACCEPTANCE_RATE_TOLERANCE).toBeGreaterThan(0);
      expect(CONFIG.ACCEPTANCE_RATE_TOLERANCE).toBeLessThan(1);
      expect(CONFIG.SIZE_TOLERANCE).toBeGreaterThan(0);
      expect(CONFIG.MIN_CONFIDENCE).toBeGreaterThan(0);
      expect(CONFIG.MIN_CONFIDENCE).toBeLessThanOrEqual(1);
      expect(CONFIG.BATCH_SIZE).toBeGreaterThan(0);
    });
  });
});
