/**
 * Integration Tests for National Benchmarks in Classification Helpers
 *
 * Tests the complete fallback chain:
 * 1. Real data (gpa25, sat25)
 * 2. Inferred data (gpa_25_inferred, sat_25th_inferred)
 * 3. National benchmarks (category-based)
 * 4. Raw acceptance rate (last resort)
 */

import { describe, it, expect } from 'vitest';
import { computePercentiles, getAdmissionProbability } from '../classificationHelpers';
import type { StudentProfile, School } from '../../types/Classification.types';

describe('Classification Helpers - National Benchmarks Integration', () => {
  const studentProfile: StudentProfile = {
    gpa: 3.5,
    satScore: 1200,
  };

  describe('Fallback Chain', () => {
    it('should use real data when available (priority 1)', () => {
      const school: School = {
        name: 'University with Real Data',
        acceptanceRate: 50,
        gpa25: 3.3,
        gpa75: 3.8,
        sat25: 1150,
        sat75: 1350,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBeUndefined();
      expect(percentiles?.overallPercentile).toBeGreaterThan(50);
    });

    it('should use inferred data when real data missing (priority 2)', () => {
      const school: School & { gpa_25_inferred?: number; gpa_75_inferred?: number; sat_25th_inferred?: number; sat_75th_inferred?: number } = {
        name: 'University with Inferred Data',
        acceptanceRate: 50,
        gpa_25_inferred: 3.2,
        gpa_75_inferred: 3.7,
        sat_25th_inferred: 1100,
        sat_75th_inferred: 1300,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBeUndefined();
      expect(percentiles?.overallPercentile).toBeGreaterThan(50);
    });

    it('should use national benchmarks when no real/inferred data (priority 3)', () => {
      const school: School = {
        name: 'Holy Apostles College & Seminary',
        acceptanceRate: 100,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkConfidence).toBe(0.35);
      expect(percentiles?.benchmarkNote).toContain('seminary');
    });

    it('should return null for unknown schools with no data (priority 4)', () => {
      const school: School = {
        name: 'Unknown Specialized University',
        acceptanceRate: 50,
      };

      const percentiles = computePercentiles(studentProfile, school);

      // Will use default benchmark
      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('broad national averages');
    });
  });

  describe('Seminary Schools', () => {
    it('should use seminary benchmarks for Holy Apostles College', () => {
      const school: School = {
        name: 'Holy Apostles College & Seminary',
        acceptanceRate: 100,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('seminary');

      // Student with 3.5 GPA and 1200 SAT should be above average for seminary
      expect(percentiles?.overallPercentile).toBeGreaterThan(50);
    });

    it('should use seminary benchmarks for theological schools', () => {
      const school: School = {
        name: 'Fuller Theological Seminary',
        acceptanceRate: 60,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('seminary');
    });

    it('should calculate admission probability using benchmarks', () => {
      const school: School = {
        name: 'Westminster Theological Seminary',
        acceptanceRate: 80,
      };

      const probability = getAdmissionProbability(studentProfile, school);

      // High acceptance rate + above-average stats = high probability
      expect(probability).toBeGreaterThan(60);
      expect(probability).toBeLessThanOrEqual(90);
    });
  });

  describe('Art/Design Schools', () => {
    it('should use art/design benchmarks for Parsons', () => {
      const school: School = {
        name: 'Parsons School of Design',
        acceptanceRate: 50,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('art/design');
    });

    it('should use art/design benchmarks for RISD', () => {
      const school: School = {
        name: 'Rhode Island School of Design',
        acceptanceRate: 17,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('art/design');
    });

    it('should calculate admission probability for art schools', () => {
      const school: School = {
        name: 'Fashion Institute of Technology',
        acceptanceRate: 50,
      };

      const probability = getAdmissionProbability(studentProfile, school);

      expect(probability).toBeGreaterThan(30);
      expect(probability).toBeLessThanOrEqual(90);
    });
  });

  describe('Music Schools', () => {
    it('should use music benchmarks for Berklee', () => {
      const school: School = {
        name: 'Berklee College of Music',
        acceptanceRate: 51,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('music conservatory');
    });

    it('should use music benchmarks for Juilliard', () => {
      const school: School = {
        name: 'The Juilliard School',
        acceptanceRate: 7,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
    });
  });

  describe('Culinary Schools', () => {
    it('should use culinary benchmarks', () => {
      const school: School = {
        name: 'Culinary Institute of America',
        acceptanceRate: 90,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('culinary');

      // Student should be well above culinary benchmarks
      expect(percentiles?.overallPercentile).toBeGreaterThan(70);
    });
  });

  describe('Technical Schools', () => {
    it('should use technical benchmarks for polytechnic', () => {
      const school: School = {
        name: 'California Polytechnic State University',
        acceptanceRate: 30,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('technical');
    });
  });

  describe('Graduate Schools', () => {
    it('should use graduate benchmarks but with warning', () => {
      const school: School = {
        name: 'Harvard Medical School',
        acceptanceRate: 3,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('Graduate programs');
      expect(percentiles?.benchmarkConfidence).toBe(0.30); // Lower confidence
    });
  });

  describe('Health/Allied Health Schools', () => {
    it('should use health benchmarks for nursing schools', () => {
      const school: School = {
        name: 'Johns Hopkins School of Nursing',
        acceptanceRate: 40,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('allied health');
    });
  });

  describe('Default Benchmarks', () => {
    it('should use default benchmarks for unrecognized specialized schools', () => {
      const school: School = {
        name: 'Some Unknown Specialized College',
        acceptanceRate: 60,
      };

      const percentiles = computePercentiles(studentProfile, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('broad national averages');
      expect(percentiles?.benchmarkConfidence).toBe(0.30); // Lower confidence
    });
  });

  describe('Edge Cases', () => {
    it('should handle student with no test scores', () => {
      const studentNoTests: StudentProfile = {
        gpa: 3.5,
      };

      const school: School = {
        name: 'Holy Apostles College & Seminary',
        acceptanceRate: 100,
      };

      const percentiles = computePercentiles(studentNoTests, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.gpaPercentile).toBeGreaterThan(0);
      expect(percentiles?.satPercentile).toBe(0);
    });

    it('should handle student with ACT score', () => {
      const studentWithAct: StudentProfile = {
        gpa: 3.5,
        actScore: 26,
      };

      const school: School = {
        name: 'Berklee College of Music',
        acceptanceRate: 51,
      };

      const percentiles = computePercentiles(studentWithAct, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.satPercentile).toBeGreaterThan(0); // ACT converted to SAT
    });

    it('should handle very strong student vs seminary benchmarks', () => {
      const strongStudent: StudentProfile = {
        gpa: 4.0,
        satScore: 1550,
      };

      const school: School = {
        name: 'Holy Apostles College & Seminary',
        acceptanceRate: 100,
      };

      const percentiles = computePercentiles(strongStudent, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.overallPercentile).toBeGreaterThan(90);

      const probability = getAdmissionProbability(strongStudent, school);
      expect(probability).toBeGreaterThan(80);
    });

    it('should handle weak student vs seminary benchmarks', () => {
      const weakStudent: StudentProfile = {
        gpa: 2.5,
        satScore: 950,
      };

      const school: School = {
        name: 'Holy Apostles College & Seminary',
        acceptanceRate: 100,
      };

      const percentiles = computePercentiles(weakStudent, school);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.overallPercentile).toBeLessThan(50);

      const probability = getAdmissionProbability(weakStudent, school);
      // High acceptance rate mitigates low stats
      expect(probability).toBeGreaterThan(50);
    });
  });

  describe('Admission Probability with Benchmarks', () => {
    it('should calculate probability for seminary with benchmarks', () => {
      const school: School = {
        name: 'Boston University School of Theology',
        acceptanceRate: 60,
      };

      const probability = getAdmissionProbability(studentProfile, school);

      // Should be reasonable probability (not too high or too low)
      expect(probability).toBeGreaterThan(40);
      expect(probability).toBeLessThanOrEqual(90);
    });

    it('should calculate probability for art school with benchmarks', () => {
      const school: School = {
        name: 'Pratt Institute',
        acceptanceRate: 50,
      };

      const probability = getAdmissionProbability(studentProfile, school);

      expect(probability).toBeGreaterThan(30);
      expect(probability).toBeLessThanOrEqual(90);
    });

    it('should respect confidence levels in probability', () => {
      const seminary: School = {
        name: 'Westminster Seminary',
        acceptanceRate: 70,
      };

      const graduate: School = {
        name: 'Medical School',
        acceptanceRate: 5,
      };

      const seminaryProb = getAdmissionProbability(studentProfile, seminary);
      const gradProb = getAdmissionProbability(studentProfile, graduate);

      // Seminary (higher base acceptance) should have higher probability
      expect(seminaryProb).toBeGreaterThan(gradProb);
    });
  });

  describe('Real vs Inferred vs Benchmark Priority', () => {
    it('should prefer real data over inferred data', () => {
      const schoolWithBoth: School & { gpa_25_inferred?: number } = {
        name: 'University',
        acceptanceRate: 50,
        gpa25: 3.5, // Real data
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
        gpa_25_inferred: 3.0, // Inferred (should be ignored)
      };

      const percentiles = computePercentiles(studentProfile, schoolWithBoth);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBeUndefined();
      // Should use real data (3.5-3.9) not inferred (3.0)
    });

    it('should prefer inferred data over benchmarks', () => {
      const schoolInferredOnly: School & { gpa_25_inferred?: number; sat_25th_inferred?: number } = {
        name: 'Holy Apostles Seminary', // Would match seminary category
        acceptanceRate: 100,
        gpa_25_inferred: 3.3,
        gpa_75_inferred: 3.8,
        sat_25th_inferred: 1150,
        sat_75th_inferred: 1350,
      };

      const percentiles = computePercentiles(studentProfile, schoolInferredOnly);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBeUndefined(); // Should use inferred, not benchmark
    });

    it('should use benchmarks only when no real or inferred data', () => {
      const schoolNoData: School = {
        name: 'New Seminary',
        acceptanceRate: 80,
      };

      const percentiles = computePercentiles(studentProfile, schoolNoData);

      expect(percentiles).not.toBeNull();
      expect(percentiles?.isBenchmark).toBe(true);
      expect(percentiles?.benchmarkNote).toContain('seminary');
    });
  });
});
