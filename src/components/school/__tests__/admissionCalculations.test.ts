/**
 * Admission Calculations Tests
 *
 * Tests for percentile and admission probability calculations
 */

import { describe, it, expect } from 'vitest';
import {
  computePercentiles,
  getAdmissionProbability,
  convertActToSat
} from '../utils/admissionCalculations';
import type { School, StudentData } from '../types/School.types';

describe('admissionCalculations', () => {
  describe('computePercentiles', () => {
    const school: School = {
      name: 'Test University',
      location: 'Test City, TS',
      gpa25: 3.5,
      gpa75: 3.9,
      sat25: 1200,
      sat75: 1400
    };

    it('calculates percentiles for average student', () => {
      const student: StudentData = {
        gpa: 3.7,
        satScore: 1300
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBeGreaterThan(0);
      expect(result.gpaPercentile).toBeLessThanOrEqual(100);
      expect(result.satPercentile).toBeGreaterThan(0);
      expect(result.satPercentile).toBeLessThanOrEqual(100);
      expect(result.overallPercentile).toBeGreaterThan(0);
      expect(result.overallPercentile).toBeLessThanOrEqual(100);
    });

    it('calculates 50th percentile for student at midpoint', () => {
      const student: StudentData = {
        gpa: 3.7, // Midpoint of 3.5-3.9
        satScore: 1300 // Midpoint of 1200-1400
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBe(50);
      expect(result.satPercentile).toBe(50);
      expect(result.overallPercentile).toBe(50);
    });

    it('calculates high percentiles for top student', () => {
      const student: StudentData = {
        gpa: 4.0,
        satScore: 1550
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBeGreaterThan(75);
      expect(result.satPercentile).toBeGreaterThan(75);
      expect(result.overallPercentile).toBeGreaterThan(75);
    });

    it('calculates low percentiles for below-average student', () => {
      const student: StudentData = {
        gpa: 3.2,
        satScore: 1100
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBeLessThan(25);
      expect(result.satPercentile).toBeLessThan(25);
      expect(result.overallPercentile).toBeLessThan(25);
    });

    it('returns null percentiles when school data missing', () => {
      const student: StudentData = {
        gpa: 3.7,
        satScore: 1300
      };
      const schoolWithoutData: School = {
        name: 'Test University',
        location: 'Test City, TS'
      };

      const result = computePercentiles(student, schoolWithoutData);

      expect(result.gpaPercentile).toBeNull();
      expect(result.satPercentile).toBeNull();
      expect(result.overallPercentile).toBeNull();
    });

    it('returns null percentiles when student data is 0', () => {
      const student: StudentData = {
        gpa: 0,
        satScore: 0
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBeNull();
      expect(result.satPercentile).toBeNull();
      expect(result.overallPercentile).toBeNull();
    });

    it('calculates GPA percentile only when SAT missing', () => {
      const student: StudentData = {
        gpa: 3.7,
        satScore: 0
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBeGreaterThan(0);
      expect(result.satPercentile).toBeNull();
      expect(result.overallPercentile).toBe(result.gpaPercentile);
    });

    it('calculates SAT percentile only when GPA missing', () => {
      const student: StudentData = {
        gpa: 0,
        satScore: 1300
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBeNull();
      expect(result.satPercentile).toBeGreaterThan(0);
      expect(result.overallPercentile).toBe(result.satPercentile);
    });

    it('handles edge case at 25th percentile', () => {
      const student: StudentData = {
        gpa: 3.5,
        satScore: 1200
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBe(25);
      expect(result.satPercentile).toBe(25);
    });

    it('handles edge case at 75th percentile', () => {
      const student: StudentData = {
        gpa: 3.9,
        satScore: 1400
      };

      const result = computePercentiles(student, school);

      expect(result.gpaPercentile).toBe(75);
      expect(result.satPercentile).toBe(75);
    });
  });

  describe('getAdmissionProbability', () => {
    const school: School = {
      name: 'Test University',
      location: 'Test City, TS',
      acceptanceRate: 50,
      gpa25: 3.5,
      gpa75: 3.9,
      sat25: 1200,
      sat75: 1400
    };

    it('returns acceptance rate when no percentile data', () => {
      const student: StudentData = {
        gpa: 0,
        satScore: 0
      };

      const result = getAdmissionProbability(student, school);

      expect(result).toBe(50);
    });

    it('boosts probability for high achievers (75th+ percentile)', () => {
      const student: StudentData = {
        gpa: 4.0,
        satScore: 1550
      };

      const result = getAdmissionProbability(student, school);

      expect(result).toBeGreaterThan(50);
      expect(result).toBeLessThanOrEqual(100);
    });

    it('slightly boosts probability for above-average students (50-75th percentile)', () => {
      const student: StudentData = {
        gpa: 3.8,
        satScore: 1350
      };

      const result = getAdmissionProbability(student, school);

      expect(result).toBeGreaterThan(50);
      expect(result).toBeLessThanOrEqual(100);
    });

    it('slightly penalizes below-average students (25-50th percentile)', () => {
      const student: StudentData = {
        gpa: 3.6,
        satScore: 1250
      };

      const result = getAdmissionProbability(student, school);

      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThan(50);
    });

    it('significantly penalizes well-below-average students (below 25th)', () => {
      const student: StudentData = {
        gpa: 3.2,
        satScore: 1100
      };

      const result = getAdmissionProbability(student, school);

      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThan(50);
    });

    it('never returns probability below 0', () => {
      const student: StudentData = {
        gpa: 2.0,
        satScore: 800
      };

      const result = getAdmissionProbability(student, school);

      expect(result).toBeGreaterThanOrEqual(0);
    });

    it('never returns probability above 100', () => {
      const student: StudentData = {
        gpa: 4.0,
        satScore: 1600
      };

      const result = getAdmissionProbability(student, school);

      expect(result).toBeLessThanOrEqual(100);
    });

    it('uses default acceptance rate when missing', () => {
      const student: StudentData = {
        gpa: 0,
        satScore: 0
      };
      const schoolWithoutRate: School = {
        name: 'Test University',
        location: 'Test City, TS'
      };

      const result = getAdmissionProbability(student, schoolWithoutRate);

      expect(result).toBe(50);
    });

    it('works with highly selective schools (low acceptance rate)', () => {
      const selectiveSchool: School = {
        ...school,
        acceptanceRate: 5
      };
      const student: StudentData = {
        gpa: 4.0,
        satScore: 1550
      };

      const result = getAdmissionProbability(student, selectiveSchool);

      expect(result).toBeGreaterThan(5);
      expect(result).toBeLessThanOrEqual(100);
    });

    it('works with less selective schools (high acceptance rate)', () => {
      const lessSelectiveSchool: School = {
        ...school,
        acceptanceRate: 80
      };
      const student: StudentData = {
        gpa: 3.7,
        satScore: 1300
      };

      const result = getAdmissionProbability(student, lessSelectiveSchool);

      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(100);
    });
  });

  describe('convertActToSat', () => {
    it('converts ACT 36 to 1590 SAT (per concordance table)', () => {
      const result = convertActToSat(36);
      expect(result).toBe(1590);
    });

    it('converts ACT 24 to 1180 SAT (per concordance table)', () => {
      const result = convertActToSat(24);
      expect(result).toBe(1180);
    });

    it('converts ACT 30 to 1370 SAT (per concordance table)', () => {
      const result = convertActToSat(30);
      expect(result).toBe(1370);
    });

    it('returns an integer', () => {
      const result = convertActToSat(27);
      expect(Number.isInteger(result)).toBe(true);
    });

    it('handles minimum ACT score (returns 590 SAT)', () => {
      const result = convertActToSat(1);
      expect(result).toBe(590);
    });

    it('handles maximum ACT score (returns 1590 SAT)', () => {
      const result = convertActToSat(36);
      expect(result).toBe(1590);
    });

    it('interpolates fractional ACT scores', () => {
      const result = convertActToSat(27.5);
      // Should be between ACT 27 (1280) and ACT 28 (1310)
      expect(result).toBeGreaterThanOrEqual(1280);
      expect(result).toBeLessThanOrEqual(1310);
    });
  });
});
