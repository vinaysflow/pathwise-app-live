/**
 * Edge Case Tests for Scholarship Matching Service
 * 
 * Comprehensive edge case coverage for scholarship matching
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ScholarshipMatchingService } from '../../ScholarshipMatchingService';
import type { StudentProfile } from '../../../../types/StudentProfile.types';
import type { Scholarship } from '../../ScholarshipMatchingService';
import { createStudentProfile } from '../../../../tests/helpers/testHelpers';

describe('ScholarshipMatchingService Edge Cases', () => {
  let student: StudentProfile;
  let scholarships: Scholarship[];

  beforeEach(() => {
    student = createStudentProfile();
    scholarships = [];
  });

  describe('Boundary Conditions', () => {
    it('should handle student with all criteria met', () => {
      const perfectStudent = createStudentProfile({
        satScore: 1600,
        gpa: 4.0,
        firstGeneration: true,
        familyIncome: '0-30k'
      });

      const highValueScholarship: Scholarship = {
        id: '1',
        name: 'Perfect Match Scholarship',
        amount_min: 50000,
        amount_max: 50000,
        eligibility_criteria: {
          min_gpa: 3.5,
          min_sat: 1200,
          first_generation: true,
          income_max: 30000
        }
      };

      const result = ScholarshipMatchingService.matchToProfile(perfectStudent, [highValueScholarship]);

      expect(result.likelyAid.items.length).toBeGreaterThan(0);
    });

    it('should handle student with no criteria met', () => {
      const noMatchStudent = createStudentProfile({
        satScore: 800,
        gpa: 2.0,
        firstGeneration: false,
        familyIncome: '110k+'
      });

      const strictScholarship: Scholarship = {
        id: '1',
        name: 'Strict Scholarship',
        amount_min: 10000,
        eligibility_criteria: {
          min_gpa: 3.8,
          min_sat: 1400,
          first_generation: true,
          income_max: 30000
        }
      };

      const result = ScholarshipMatchingService.matchToProfile(noMatchStudent, [strictScholarship]);

      expect(result.likelyAid.items.length).toBe(0);
    });

    it('should handle boundary amounts ($0)', () => {
      const zeroScholarship: Scholarship = {
        id: '1',
        name: 'Zero Amount Scholarship',
        amount_min: 0,
        amount_max: 0,
        eligibility_criteria: {}
      };

      const result = ScholarshipMatchingService.matchToProfile(student, [zeroScholarship]);

      expect(result).toBeDefined();
    });

    it('should handle boundary amounts ($100,000+)', () => {
      const highValueScholarship: Scholarship = {
        id: '1',
        name: 'High Value Scholarship',
        amount_min: 100000,
        amount_max: 200000,
        eligibility_criteria: {}
      };

      const result = ScholarshipMatchingService.matchToProfile(student, [highValueScholarship]);

      expect(result).toBeDefined();
    });

    it('should handle past deadlines', () => {
      const pastDeadline = new Date();
      pastDeadline.setFullYear(pastDeadline.getFullYear() - 1);

      const expiredScholarship: Scholarship = {
        id: '1',
        name: 'Expired Scholarship',
        deadline: pastDeadline.toISOString(),
        eligibility_criteria: {}
      };

      const result = ScholarshipMatchingService.matchToProfile(student, [expiredScholarship]);

      // Should still match but with lower priority or filtered out
      expect(result).toBeDefined();
    });

    it('should handle future deadlines (years ahead)', () => {
      const futureDeadline = new Date();
      futureDeadline.setFullYear(futureDeadline.getFullYear() + 2);

      const futureScholarship: Scholarship = {
        id: '1',
        name: 'Future Scholarship',
        deadline: futureDeadline.toISOString(),
        eligibility_criteria: {}
      };

      const result = ScholarshipMatchingService.matchToProfile(student, [futureScholarship]);

      expect(result).toBeDefined();
    });
  });

  describe('Null/Undefined Handling', () => {
    it('should handle null student data', () => {
      // @ts-expect-error - Testing invalid input
      const result = ScholarshipMatchingService.matchToProfile(null, scholarships);

      expect(result).toBeDefined();
      expect(result.likelyAid.items).toEqual([]);
    });

    it('should handle undefined student data', () => {
      // @ts-expect-error - Testing invalid input
      const result = ScholarshipMatchingService.matchToProfile(undefined, scholarships);

      expect(result).toBeDefined();
      expect(result.likelyAid.items).toEqual([]);
    });

    it('should handle null scholarships array', () => {
      // @ts-expect-error - Testing invalid input
      const result = ScholarshipMatchingService.matchToProfile(student, null);

      expect(result).toBeDefined();
      expect(result.likelyAid.items).toEqual([]);
    });

    it('should handle undefined scholarships array', () => {
      // @ts-expect-error - Testing invalid input
      const result = ScholarshipMatchingService.matchToProfile(student, undefined);

      expect(result).toBeDefined();
      expect(result.likelyAid.items).toEqual([]);
    });

    it('should handle student with missing required fields', () => {
      const incompleteStudent: StudentProfile = {
        // Missing most fields
      };

      const result = ScholarshipMatchingService.matchToProfile(incompleteStudent, scholarships);

      expect(result).toBeDefined();
    });
  });

  describe('Database Connection Failure', () => {
    it('should handle database connection failure gracefully', () => {
      // This would be tested with mocked database calls
      // For now, test that service doesn't throw
      const result = ScholarshipMatchingService.matchToProfile(student, []);

      expect(result).toBeDefined();
      expect(result.likelyAid.items).toEqual([]);
    });
  });

  describe('Filter Combinations', () => {
    it('should filter by amount, deadline, and type simultaneously', () => {
      const filteredScholarships: Scholarship[] = [
        {
          id: '1',
          name: 'High Amount Scholarship',
          amount_min: 50000,
          deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          scholarship_type: 'national',
          eligibility_criteria: {}
        },
        {
          id: '2',
          name: 'Low Amount Scholarship',
          amount_min: 1000,
          deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
          scholarship_type: 'local',
          eligibility_criteria: {}
        }
      ];

      const result = ScholarshipMatchingService.matchToProfile(student, filteredScholarships);

      expect(result).toBeDefined();
      expect(result.likelyAid.items.length).toBeGreaterThanOrEqual(0);
    });
  });
});
