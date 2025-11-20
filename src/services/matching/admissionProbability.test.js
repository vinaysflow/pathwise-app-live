import { describe, it, expect } from 'vitest';
import {
  calculateGPAFactor,
  calculateGPAFactorEstimated,
  calculateTestScoreFactor,
  classifySchool,
  calculateAdmissionProbability,
} from './admissionProbability';

/**
 * Phase 1.1: Core Algorithm Tests
 * Pure function tests - no database, no React, no side effects
 * Target: 100% coverage
 */

describe('admissionProbability - Pure Functions', () => {

  // Test Suite 1: GPA Factor (Real Data)
  describe('calculateGPAFactor', () => {
    it('should return 2.0 for GPA way above school average', () => {
      const result = calculateGPAFactor(4.0, 3.3, 3.8);
      expect(result).toBe(2.0);
    });

    it('should return 1.5 for GPA above 75th percentile', () => {
      const result = calculateGPAFactor(3.9, 3.3, 3.8);
      expect(result).toBe(1.5);
    });

    it('should return ~1.0 for GPA in middle 50%', () => {
      const result = calculateGPAFactor(3.5, 3.3, 3.8);
      expect(result).toBeGreaterThanOrEqual(0.9);
      expect(result).toBeLessThanOrEqual(1.1);
    });

    it('should return 0.5 for GPA below 25th percentile', () => {
      const result = calculateGPAFactor(3.2, 3.3, 3.8);
      expect(result).toBe(0.5);
    });

    it('should return 0.3 for GPA way below school range', () => {
      const result = calculateGPAFactor(2.8, 3.3, 3.8);
      expect(result).toBe(0.3);
    });

    it('should handle missing GPA data gracefully', () => {
      const result = calculateGPAFactor(3.5, null, null);
      expect(result).toBe(1.0); // Neutral when data missing
    });

    it('should handle weighted GPA correctly', () => {
      const result = calculateGPAFactor(4.5, 4.0, 4.5);
      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThanOrEqual(2.0);
    });
  });

  // Test Suite 2: GPA Factor (Estimated)
  describe('calculateGPAFactorEstimated', () => {
    it('should estimate high GPA requirement for elite schools (<10%)', () => {
      const result = calculateGPAFactorEstimated(3.5, 0.05);
      expect(result).toBeLessThan(1.0); // User likely below estimated requirement
    });

    it('should estimate moderate GPA for selective schools (15-35%)', () => {
      const result = calculateGPAFactorEstimated(3.7, 0.25);
      expect(result).toBeGreaterThan(0.8);
      expect(result).toBeLessThan(1.2);
    });

    it('should estimate lower GPA for less selective schools (>65%)', () => {
      const result = calculateGPAFactorEstimated(3.2, 0.75);
      expect(result).toBeGreaterThan(1.0); // User above estimated requirement
    });
  });

  // Test Suite 3: Test Score Factor
  describe('calculateTestScoreFactor', () => {
    it('should return 2.0 for score way above school average', () => {
      const result = calculateTestScoreFactor(1550, 1200, 1400);
      expect(result).toBe(2.0);
    });

    it('should return ~1.0 for score in middle 50%', () => {
      const result = calculateTestScoreFactor(1300, 1200, 1400);
      expect(result).toBeGreaterThanOrEqual(0.9);
      expect(result).toBeLessThanOrEqual(1.1);
    });

    it('should return 0.3 for score way below school range', () => {
      const result = calculateTestScoreFactor(1000, 1200, 1400);
      expect(result).toBe(0.3);
    });

    it('should handle missing test scores', () => {
      const result = calculateTestScoreFactor(1300, null, null);
      expect(result).toBe(1.0); // Neutral when data missing
    });
  });

  // Test Suite 4: School Classification
  describe('classifySchool', () => {
    it('should classify <5% as unrealistic', () => {
      expect(classifySchool(0.03)).toBe('unrealistic');
      expect(classifySchool(0.04)).toBe('unrealistic');
    });

    it('should classify 5-20% as reach', () => {
      expect(classifySchool(0.05)).toBe('reach');
      expect(classifySchool(0.15)).toBe('reach');
      expect(classifySchool(0.19)).toBe('reach');
    });

    it('should classify 20-70% as match', () => {
      expect(classifySchool(0.20)).toBe('match');
      expect(classifySchool(0.45)).toBe('match');
      expect(classifySchool(0.69)).toBe('match');
    });

    it('should classify >70% as safety', () => {
      expect(classifySchool(0.70)).toBe('safety');
      expect(classifySchool(0.85)).toBe('safety');
    });
  });

  // Test Suite 5: Full Admission Probability
  describe('calculateAdmissionProbability', () => {
    const mockUserProfile = {
      gpa: 3.7,
      gpa_type: 'unweighted',
      sat_score: 1350,
      act_score: null,
    };

    it('should calculate realistic probability for safety school', () => {
      const safetySchool = {
        name: 'Arizona State University',
        acceptance_rate: 0.88,
        sat_25th: 1120,
        sat_75th: 1360,
        gpa_lower: 3.2,
        gpa_upper: 3.7,
      };

      const result = calculateAdmissionProbability(mockUserProfile, safetySchool);

      expect(result.probability).toBeGreaterThan(0.70);
      expect(result.category).toBe('safety');
      expect(result.factors).toBeDefined();
    });

    it('should calculate realistic probability for match school', () => {
      const matchSchool = {
        name: 'UC Davis',
        acceptance_rate: 0.46,
        sat_25th: 1160,
        sat_75th: 1400,
        gpa_lower: 3.5,
        gpa_upper: 3.9,
      };

      const result = calculateAdmissionProbability(mockUserProfile, matchSchool);

      expect(result.probability).toBeGreaterThan(0.30);
      expect(result.probability).toBeLessThan(0.70);
      expect(result.category).toBe('match');
    });

    it('should calculate realistic probability for reach school', () => {
      const reachSchool = {
        name: 'UCLA',
        acceptance_rate: 0.11,
        sat_25th: 1290,
        sat_75th: 1510,
        gpa_lower: 3.9,
        gpa_upper: 4.0,
      };

      const result = calculateAdmissionProbability(mockUserProfile, reachSchool);

      expect(result.probability).toBeGreaterThan(0.05);
      expect(result.probability).toBeLessThan(0.20);
      expect(result.category).toBe('reach');
    });

    it('should calculate unrealistic probability for elite school', () => {
      const eliteSchool = {
        name: 'Harvard University',
        acceptance_rate: 0.034,
        sat_25th: 1460,
        sat_75th: 1580,
        gpa_lower: 3.95,
        gpa_upper: 4.0,
      };

      const result = calculateAdmissionProbability(mockUserProfile, eliteSchool);

      expect(result.probability).toBeLessThan(0.05);
      expect(result.category).toBe('unrealistic');
    });

    it('should handle schools with missing GPA data (use estimation)', () => {
      const schoolMissingGPA = {
        name: 'Some State U',
        acceptance_rate: 0.65,
        sat_25th: 1100,
        sat_75th: 1300,
        gpa_lower: null,
        gpa_upper: null,
      };

      const result = calculateAdmissionProbability(mockUserProfile, schoolMissingGPA);

      expect(result.probability).toBeGreaterThan(0);
      expect(result.metadata.gpaDataSource).toBe('estimated');
    });
  });

  // Test Suite 6: Edge Cases
  describe('Edge Cases', () => {
    it('should handle null user profile gracefully', () => {
      const result = calculateAdmissionProbability(null, { acceptance_rate: 0.5 });
      expect(result.probability).toBe(0);
      expect(result.error).toBeDefined();
    });

    it('should handle null school data gracefully', () => {
      const result = calculateAdmissionProbability({ gpa: 3.5 }, null);
      expect(result.probability).toBe(0);
      expect(result.error).toBeDefined();
    });

    it('should handle invalid acceptance rate', () => {
      const user = { gpa: 3.5, sat_score: 1200 };
      const school = { acceptance_rate: -0.1 };

      const result = calculateAdmissionProbability(user, school);
      expect(result.error).toBeDefined();
    });
  });
});
