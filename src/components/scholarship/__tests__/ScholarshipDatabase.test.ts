/**
 * ScholarshipDatabase Tests
 *
 * Tests for the scholarship database structure and data integrity
 */

import { describe, it, expect } from 'vitest';
import { SCHOLARSHIPS } from '../ScholarshipDatabase';
import type { Scholarship } from '../types/Scholarship.types';

describe('ScholarshipDatabase', () => {
  describe('Data Structure', () => {
    it('exports SCHOLARSHIPS array', () => {
      expect(SCHOLARSHIPS).toBeDefined();
      expect(Array.isArray(SCHOLARSHIPS)).toBe(true);
    });

    it('contains scholarships', () => {
      expect(SCHOLARSHIPS.length).toBeGreaterThan(0);
    });

    it('has expected number of scholarships', () => {
      // After removing duplicates, should have 142 scholarships
      expect(SCHOLARSHIPS.length).toBe(142);
    });
  });

  describe('Scholarship Schema Validation', () => {
    it('all scholarships have required fields', () => {
      SCHOLARSHIPS.forEach(scholarship => {
        // Required string fields
        expect(scholarship.id).toBeDefined();
        expect(typeof scholarship.id).toBe('string');
        expect(scholarship.id.length).toBeGreaterThan(0);

        expect(scholarship.name).toBeDefined();
        expect(typeof scholarship.name).toBe('string');
        expect(scholarship.name.length).toBeGreaterThan(0);

        expect(scholarship.url).toBeDefined();
        expect(typeof scholarship.url).toBe('string');
        expect(scholarship.url.startsWith('http')).toBe(true);

        expect(scholarship.deadline).toBeDefined();
        expect(typeof scholarship.deadline).toBe('string');

        expect(scholarship.type).toBeDefined();
        expect(['national', 'state', 'school-specific'].includes(scholarship.type)).toBe(true);

        expect(scholarship.effort).toBeDefined();
        expect(['low', 'medium', 'high'].includes(scholarship.effort)).toBe(true);

        // Required number fields
        expect(typeof scholarship.amount).toBe('number');
        expect(scholarship.amount).toBeGreaterThan(0);

        expect(typeof scholarship.estimatedHours).toBe('number');
        expect(scholarship.estimatedHours).toBeGreaterThanOrEqual(0);

        expect(typeof scholarship.yearsRenewable).toBe('number');
        expect(scholarship.yearsRenewable).toBeGreaterThanOrEqual(1);

        // Required boolean fields
        expect(typeof scholarship.renewable).toBe('boolean');

        // Required array fields
        expect(Array.isArray(scholarship.categories)).toBe(true);
        expect(scholarship.categories.length).toBeGreaterThan(0);
      });
    });

    it('all scholarships have valid eligibility criteria', () => {
      SCHOLARSHIPS.forEach(scholarship => {
        expect(scholarship.eligibility).toBeDefined();
        expect(typeof scholarship.eligibility).toBe('object');

        // GPA should be a number between 0 and 4.0
        expect(typeof scholarship.eligibility.gpa).toBe('number');
        expect(scholarship.eligibility.gpa).toBeGreaterThanOrEqual(0);
        expect(scholarship.eligibility.gpa).toBeLessThanOrEqual(4.0);

        // Demographics should be an array
        expect(Array.isArray(scholarship.eligibility.demographics)).toBe(true);
        expect(scholarship.eligibility.demographics.length).toBeGreaterThan(0);

        // Majors should be an array
        expect(Array.isArray(scholarship.eligibility.majors)).toBe(true);
        expect(scholarship.eligibility.majors.length).toBeGreaterThan(0);

        // Income should be valid value
        expect(['low', 'medium', 'high', 'any'].includes(scholarship.eligibility.income)).toBe(true);
      });
    });

    it('renewable scholarships have valid yearsRenewable', () => {
      const renewableScholarships = SCHOLARSHIPS.filter(s => s.renewable);
      expect(renewableScholarships.length).toBeGreaterThan(0);

      renewableScholarships.forEach(scholarship => {
        expect(scholarship.yearsRenewable).toBeGreaterThanOrEqual(1);
        expect(scholarship.yearsRenewable).toBeLessThanOrEqual(4);
      });
    });

    it('non-renewable scholarships have yearsRenewable = 1', () => {
      const nonRenewableScholarships = SCHOLARSHIPS.filter(s => !s.renewable);
      expect(nonRenewableScholarships.length).toBeGreaterThan(0);

      nonRenewableScholarships.forEach(scholarship => {
        expect(scholarship.yearsRenewable).toBe(1);
      });
    });
  });

  describe('Data Integrity', () => {
    it('all scholarship IDs are unique', () => {
      const ids = SCHOLARSHIPS.map(s => s.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('no duplicate google_lime scholarship', () => {
      const googleLimeScholarships = SCHOLARSHIPS.filter(s => s.id === 'google_lime');
      expect(googleLimeScholarships.length).toBe(1);
    });

    it('all deadlines are in valid ISO format', () => {
      SCHOLARSHIPS.forEach(scholarship => {
        const date = new Date(scholarship.deadline);
        expect(date.toString()).not.toBe('Invalid Date');
        expect(scholarship.deadline).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      });
    });

    it('all URLs are valid', () => {
      SCHOLARSHIPS.forEach(scholarship => {
        expect(scholarship.url).toMatch(/^https?:\/\/.+/);
      });
    });

    it('state-specific scholarships have stateRestrictions', () => {
      const stateScholarships = SCHOLARSHIPS.filter(s => s.type === 'state');
      stateScholarships.forEach(scholarship => {
        expect(scholarship.stateRestrictions).toBeDefined();
        expect(Array.isArray(scholarship.stateRestrictions)).toBe(true);
        expect(scholarship.stateRestrictions!.length).toBeGreaterThan(0);
      });
    });

    it('school-specific scholarships have schoolRestrictions', () => {
      const schoolScholarships = SCHOLARSHIPS.filter(s => s.type === 'school-specific');
      schoolScholarships.forEach(scholarship => {
        expect(scholarship.schoolRestrictions).toBeDefined();
        expect(Array.isArray(scholarship.schoolRestrictions)).toBe(true);
        expect(scholarship.schoolRestrictions!.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Scholarship Categories', () => {
    it('includes national scholarships', () => {
      const nationalScholarships = SCHOLARSHIPS.filter(s => s.type === 'national');
      expect(nationalScholarships.length).toBeGreaterThan(0);
    });

    it('includes state-specific scholarships', () => {
      const stateScholarships = SCHOLARSHIPS.filter(s => s.type === 'state');
      expect(stateScholarships.length).toBeGreaterThan(0);
    });

    it('includes school-specific scholarships', () => {
      const schoolScholarships = SCHOLARSHIPS.filter(s => s.type === 'school-specific');
      expect(schoolScholarships.length).toBeGreaterThan(0);
    });

    it('includes STEM scholarships', () => {
      const stemScholarships = SCHOLARSHIPS.filter(s =>
        s.categories.some(cat => cat.toLowerCase().includes('stem'))
      );
      expect(stemScholarships.length).toBeGreaterThan(0);
    });

    it('includes diversity scholarships', () => {
      const diversityScholarships = SCHOLARSHIPS.filter(s =>
        s.categories.some(cat => cat.toLowerCase().includes('diversity'))
      );
      expect(diversityScholarships.length).toBeGreaterThan(0);
    });

    it('includes quick win scholarships', () => {
      const quickWinScholarships = SCHOLARSHIPS.filter(s => s.effort === 'low');
      expect(quickWinScholarships.length).toBeGreaterThan(0);
    });
  });

  describe('Scholarship Amounts', () => {
    it('all amounts are positive numbers', () => {
      SCHOLARSHIPS.forEach(scholarship => {
        expect(scholarship.amount).toBeGreaterThan(0);
        expect(Number.isFinite(scholarship.amount)).toBe(true);
      });
    });

    it('amounts are reasonable (between $100 and $100,000)', () => {
      SCHOLARSHIPS.forEach(scholarship => {
        expect(scholarship.amount).toBeGreaterThanOrEqual(100);
        expect(scholarship.amount).toBeLessThanOrEqual(100000);
      });
    });

    it('includes high-value scholarships (>$20,000)', () => {
      const highValueScholarships = SCHOLARSHIPS.filter(s => s.amount > 20000);
      expect(highValueScholarships.length).toBeGreaterThan(0);
    });

    it('includes moderate-value scholarships ($5,000-$20,000)', () => {
      const moderateValueScholarships = SCHOLARSHIPS.filter(s =>
        s.amount >= 5000 && s.amount <= 20000
      );
      expect(moderateValueScholarships.length).toBeGreaterThan(0);
    });

    it('includes low-value scholarships (<$5,000)', () => {
      const lowValueScholarships = SCHOLARSHIPS.filter(s => s.amount < 5000);
      expect(lowValueScholarships.length).toBeGreaterThan(0);
    });
  });

  describe('Effort Levels', () => {
    it('includes low effort scholarships', () => {
      const lowEffort = SCHOLARSHIPS.filter(s => s.effort === 'low');
      expect(lowEffort.length).toBeGreaterThan(0);
    });

    it('includes medium effort scholarships', () => {
      const mediumEffort = SCHOLARSHIPS.filter(s => s.effort === 'medium');
      expect(mediumEffort.length).toBeGreaterThan(0);
    });

    it('includes high effort scholarships', () => {
      const highEffort = SCHOLARSHIPS.filter(s => s.effort === 'high');
      expect(highEffort.length).toBeGreaterThan(0);
    });

    it('estimated hours correlate with effort level', () => {
      const lowEffort = SCHOLARSHIPS.filter(s => s.effort === 'low');
      const highEffort = SCHOLARSHIPS.filter(s => s.effort === 'high');

      const avgLowHours = lowEffort.reduce((sum, s) => sum + s.estimatedHours, 0) / lowEffort.length;
      const avgHighHours = highEffort.reduce((sum, s) => sum + s.estimatedHours, 0) / highEffort.length;

      expect(avgHighHours).toBeGreaterThan(avgLowHours);
    });
  });

  describe('Specific Scholarships', () => {
    it('includes Gates Millennium Scholars Program', () => {
      const gates = SCHOLARSHIPS.find(s => s.id === 'gates_millennium');
      expect(gates).toBeDefined();
      expect(gates!.name).toBe('Gates Millennium Scholars Program');
      expect(gates!.amount).toBeGreaterThan(20000);
    });

    it('includes Coca-Cola Scholars Program', () => {
      const cocaCola = SCHOLARSHIPS.find(s => s.id === 'coca_cola');
      expect(cocaCola).toBeDefined();
      expect(cocaCola!.name).toBe('Coca-Cola Scholars Program');
    });

    it('includes Jack Kent Cooke Foundation scholarship', () => {
      const cooke = SCHOLARSHIPS.find(s => s.name.includes('Jack Kent Cooke'));
      expect(cooke).toBeDefined();
    });
  });

  describe('Eligibility Criteria Distribution', () => {
    it('includes scholarships with no GPA requirement', () => {
      const noGpaReq = SCHOLARSHIPS.filter(s => s.eligibility.gpa === 0);
      expect(noGpaReq.length).toBeGreaterThan(0);
    });

    it('includes scholarships with GPA requirements', () => {
      const withGpaReq = SCHOLARSHIPS.filter(s => s.eligibility.gpa > 0);
      expect(withGpaReq.length).toBeGreaterThan(0);
    });

    it('includes scholarships for all demographics', () => {
      const allDemographics = SCHOLARSHIPS.filter(s =>
        s.eligibility.demographics.includes('all')
      );
      expect(allDemographics.length).toBeGreaterThan(0);
    });

    it('includes scholarships for specific demographics', () => {
      const specificDemographics = SCHOLARSHIPS.filter(s =>
        !s.eligibility.demographics.includes('all')
      );
      expect(specificDemographics.length).toBeGreaterThan(0);
    });

    it('includes scholarships for all majors', () => {
      const allMajors = SCHOLARSHIPS.filter(s =>
        s.eligibility.majors.includes('all')
      );
      expect(allMajors.length).toBeGreaterThan(0);
    });

    it('includes scholarships for specific majors', () => {
      const specificMajors = SCHOLARSHIPS.filter(s =>
        !s.eligibility.majors.includes('all')
      );
      expect(specificMajors.length).toBeGreaterThan(0);
    });
  });
});
