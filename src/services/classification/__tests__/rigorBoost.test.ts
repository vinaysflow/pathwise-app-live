/**
 * Rigor Boost Tests
 *
 * Tests for course rigor boost calculation in admission probability.
 */

import { describe, it, expect } from 'vitest';
import {
  calculateRigorBoost,
  RIGOR_BOOSTS,
  MAX_RIGOR_BOOST,
  type RigorBoostResult,
} from '../utils/rigorBoost';
import type { StudentProfile } from '../../../types/StudentProfile.types';

describe('calculateRigorBoost', () => {
  describe('Zero boost scenarios', () => {
    it('should return zero boost for undefined profile', () => {
      const result = calculateRigorBoost(undefined);
      expect(result.boost).toBe(0);
      expect(result.apIBCount).toBe(0);
      expect(result.courseRigor).toBe('unknown');
      expect(result.hasIBDiploma).toBe(false);
    });

    it('should return zero boost for null profile', () => {
      const result = calculateRigorBoost(null);
      expect(result.boost).toBe(0);
      expect(result.apIBCount).toBe(0);
    });

    it('should return zero boost for profile with no AP/IB courses', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        currentCourses: ['English', 'Math', 'Science'],
      };
      const result = calculateRigorBoost(profile);
      expect(result.boost).toBe(0);
      expect(result.apIBCount).toBe(0);
      expect(result.courseRigor).toBe('low');
    });
  });

  describe('AP count boost', () => {
    it('should return boost for 10+ AP courses', () => {
      const profile: StudentProfile = {
        gpa: 3.8,
        apIBCount: 12,
      };
      const result = calculateRigorBoost(profile);
      expect(result.apIBCount).toBe(12);
      expect(result.breakdown.apCountBoost).toBe(RIGOR_BOOSTS.AP_COUNT_10_PLUS);
      expect(result.boost).toBeGreaterThan(0);
    });

    it('should return boost for 5-9 AP courses', () => {
      const profile: StudentProfile = {
        gpa: 3.7,
        apIBCount: 7,
      };
      const result = calculateRigorBoost(profile);
      expect(result.apIBCount).toBe(7);
      expect(result.breakdown.apCountBoost).toBe(RIGOR_BOOSTS.AP_COUNT_5_TO_9);
    });

    it('should return boost for 1-4 AP courses', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        apIBCount: 3,
      };
      const result = calculateRigorBoost(profile);
      expect(result.apIBCount).toBe(3);
      expect(result.breakdown.apCountBoost).toBe(RIGOR_BOOSTS.AP_COUNT_1_TO_4);
    });

    it('should extract AP count from apCount field', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        apCount: 5,
      } as any;
      const result = calculateRigorBoost(profile);
      expect(result.apIBCount).toBe(5);
    });

    it('should extract AP count from apCourses array', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        apCourses: ['AP Biology', 'AP Chemistry', 'AP Physics'],
      } as any;
      const result = calculateRigorBoost(profile);
      expect(result.apIBCount).toBe(3);
    });

    it('should extract AP count from currentCourses array with AP prefix', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        currentCourses: ['AP English', 'AP Math', 'AP History', 'Regular Science'],
      };
      const result = calculateRigorBoost(profile);
      expect(result.apIBCount).toBe(3);
    });
  });

  describe('Course rigor boost', () => {
    it('should return high rigor boost', () => {
      const profile: StudentProfile = {
        gpa: 3.8,
        courseRigor: 'high',
        apIBCount: 5,
      };
      const result = calculateRigorBoost(profile);
      expect(result.courseRigor).toBe('high');
      expect(result.breakdown.rigorBoost).toBe(RIGOR_BOOSTS.RIGOR_HIGH);
    });

    it('should return medium rigor boost', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        courseRigor: 'medium',
      };
      const result = calculateRigorBoost(profile);
      expect(result.courseRigor).toBe('medium');
      expect(result.breakdown.rigorBoost).toBe(RIGOR_BOOSTS.RIGOR_MEDIUM);
    });

    it('should infer high rigor from 3+ AP courses', () => {
      const profile: StudentProfile = {
        gpa: 3.7,
        apIBCount: 4,
      };
      const result = calculateRigorBoost(profile);
      expect(result.courseRigor).toBe('high');
    });

    it('should infer medium rigor from 1-2 AP courses', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        apIBCount: 2,
      };
      const result = calculateRigorBoost(profile);
      expect(result.courseRigor).toBe('medium');
    });
  });

  describe('IB Diploma boost', () => {
    it('should detect IB Diploma from flag', () => {
      const profile: StudentProfile = {
        gpa: 3.8,
        hasIBDiploma: true,
      } as any;
      const result = calculateRigorBoost(profile);
      expect(result.hasIBDiploma).toBe(true);
      expect(result.breakdown.ibDiplomaBoost).toBe(RIGOR_BOOSTS.IB_DIPLOMA);
    });

    it('should detect IB Diploma from 6+ IB courses', () => {
      const profile: StudentProfile = {
        gpa: 3.8,
        currentCourses: [
          'IB English',
          'IB Math',
          'IB Science',
          'IB History',
          'IB Language',
          'IB Theory of Knowledge',
        ],
      };
      const result = calculateRigorBoost(profile);
      expect(result.hasIBDiploma).toBe(true);
      expect(result.breakdown.ibDiplomaBoost).toBe(RIGOR_BOOSTS.IB_DIPLOMA);
    });
  });

  describe('Maximum boost cap', () => {
    it('should cap boost at maximum (10%)', () => {
      const profile: StudentProfile = {
        gpa: 4.0,
        apIBCount: 15,
        courseRigor: 'high',
        hasIBDiploma: true,
      } as any;
      const result = calculateRigorBoost(profile);
      expect(result.boost).toBeLessThanOrEqual(MAX_RIGOR_BOOST);
    });
  });

  describe('Combined boosts', () => {
    it('should combine AP count, rigor, and IB Diploma boosts', () => {
      const profile: StudentProfile = {
        gpa: 3.9,
        apIBCount: 8,
        courseRigor: 'high',
        hasIBDiploma: true,
      } as any;
      const result = calculateRigorBoost(profile);
      expect(result.breakdown.apCountBoost).toBeGreaterThan(0);
      expect(result.breakdown.rigorBoost).toBeGreaterThan(0);
      expect(result.breakdown.ibDiplomaBoost).toBeGreaterThan(0);
      expect(result.boost).toBeGreaterThan(0);
    });
  });

  describe('Explanation generation', () => {
    it('should include AP count and rigor in explanation', () => {
      const profile: StudentProfile = {
        gpa: 3.7,
        apIBCount: 6,
        courseRigor: 'high',
      };
      const result = calculateRigorBoost(profile);
      expect(result.explanation).toContain('Rigor boost');
      expect(result.explanation).toContain('AP/IB');
    });
  });
});
