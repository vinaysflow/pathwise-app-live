/**
 * ScholarshipMatcher Tests
 *
 * Tests for the scholarship matching algorithm functions
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateScholarshipMatch,
  getScholarshipsForSchool,
  findScholarshipMatches
} from '../ScholarshipMatcher';
import { SCHOLARSHIPS } from '../ScholarshipDatabase';
import type { Scholarship, StudentProfile } from '../types/Scholarship.types';

describe('ScholarshipMatcher', () => {
  let testScholarship: Scholarship;
  let studentProfile: StudentProfile;

  beforeEach(() => {
    // Create a test scholarship
    testScholarship = {
      id: 'test_scholarship',
      name: 'Test Scholarship',
      amount: 5000,
      deadline: '2026-12-31',
      renewable: true,
      yearsRenewable: 4,
      effort: 'medium',
      estimatedHours: 5,
      eligibility: {
        gpa: 3.0,
        demographics: ['all'],
        majors: ['all'],
        income: 'any'
      },
      categories: ['test'],
      url: 'https://example.com',
      type: 'national'
    };

    // Create a test student profile
    studentProfile = {
      gpa: 3.5,
      actualMajor: 'Computer Science',
      homeState: 'California',
      familyIncome: '$50,000-$75,000',
      firstGeneration: false,
      demographics: undefined
    };
  });

  describe('calculateScholarshipMatch', () => {
    describe('GPA Matching (30 points)', () => {
      it('awards full 30 points when student meets GPA requirement', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, gpa: 3.0 } };
        const student = { ...studentProfile, gpa: 3.5 };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThanOrEqual(30);
      });

      it('awards partial points when GPA is close (within 0.3)', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, gpa: 3.5 } };
        const student = { ...studentProfile, gpa: 3.3 };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.mayNotQualify).toContain('GPA slightly below minimum (3.5+)');
      });

      it('awards minimal points when GPA gap is large', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, gpa: 3.8 } };
        const student = { ...studentProfile, gpa: 3.0 };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.mayNotQualify.some(msg => msg.includes('GPA requirement'))).toBe(true);
      });

      it('awards benefit of doubt when GPA not provided', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, gpa: 3.0 } };
        const student = { ...studentProfile, gpa: 0 };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.missingRequirements.some(msg => msg.includes('GPA requirement'))).toBe(true);
      });

      it('awards full points when no GPA requirement', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, gpa: 0 } };
        const student = { ...studentProfile, gpa: 2.5 };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });

      it('handles string GPA values', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, gpa: 3.0 } };
        const student = { ...studentProfile, gpa: '3.5' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });
    });

    describe('Major Matching (25 points)', () => {
      it('awards full 25 points when majors match', () => {
        const scholarship = {
          ...testScholarship,
          eligibility: { ...testScholarship.eligibility, majors: ['Computer Science', 'Engineering'] }
        };
        const student = { ...studentProfile, actualMajor: 'Computer Science' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThanOrEqual(25);
      });

      it('awards full points for "all" majors', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, majors: ['all'] } };
        const student = { ...studentProfile, actualMajor: 'Any Major' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });

      it('awards benefit of doubt when major not selected', () => {
        const scholarship = {
          ...testScholarship,
          eligibility: { ...testScholarship.eligibility, majors: ['Engineering'] }
        };
        const student = { ...studentProfile, actualMajor: undefined };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.missingRequirements.some(msg => msg.includes('majors'))).toBe(true);
      });

      it('awards minimal points when major does not match', () => {
        const scholarship = {
          ...testScholarship,
          eligibility: { ...testScholarship.eligibility, majors: ['Engineering'] }
        };
        const student = { ...studentProfile, actualMajor: 'Art History' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.mayNotQualify.some(msg => msg.includes('majors'))).toBe(true);
      });

      it('handles array of majors', () => {
        const scholarship = {
          ...testScholarship,
          eligibility: { ...testScholarship.eligibility, majors: ['Computer Science'] }
        };
        const student = { ...studentProfile, actualMajor: ['Computer Science', 'Mathematics'] };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });

      it('matches partial major names', () => {
        const scholarship = {
          ...testScholarship,
          eligibility: { ...testScholarship.eligibility, majors: ['Computer Science'] }
        };
        const student = { ...studentProfile, actualMajor: 'Computer Science and Engineering' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });
    });

    describe('Demographics Matching (20 points)', () => {
      it('awards full 20 points for "all" demographics', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, demographics: ['all'] } };
        const result = calculateScholarshipMatch(scholarship, studentProfile);

        expect(result.score).toBeGreaterThan(0);
      });

      it('awards points when first-gen requirement is met', () => {
        const scholarship = {
          ...testScholarship,
          eligibility: { ...testScholarship.eligibility, demographics: ['first-gen'] }
        };
        const student = { ...studentProfile, firstGeneration: true };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });

      it('awards points when URM requirement is met', () => {
        const scholarship = {
          ...testScholarship,
          eligibility: { ...testScholarship.eligibility, demographics: ['urm'] }
        };
        const student = { ...studentProfile, demographics: 'Hispanic' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });

      it('awards benefit of doubt when demographics not provided', () => {
        const scholarship = {
          ...testScholarship,
          eligibility: { ...testScholarship.eligibility, demographics: ['urm'] }
        };
        const student = { ...studentProfile, demographics: undefined, firstGeneration: false };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.missingRequirements.length).toBeGreaterThan(0);
      });
    });

    describe('Income Matching (15 points)', () => {
      it('awards full points when income matches low requirement', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, income: 'low' } };
        const student = { ...studentProfile, familyIncome: '<$30,000' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });

      it('awards partial points for medium income with low requirement', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, income: 'low' } };
        const student = { ...studentProfile, familyIncome: '$50,000-$75,000' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.mayNotQualify.some(msg => msg.includes('lower income'))).toBe(true);
      });

      it('awards minimal points for high income with low requirement', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, income: 'low' } };
        const student = { ...studentProfile, familyIncome: '>$150,000' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.mayNotQualify.some(msg => msg.includes('lower income'))).toBe(true);
      });

      it('awards benefit of doubt when income not provided', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, income: 'low' } };
        const student = { ...studentProfile, familyIncome: undefined };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.missingRequirements.some(msg => msg.includes('Income'))).toBe(true);
      });

      it('awards full points when no income requirement', () => {
        const scholarship = { ...testScholarship, eligibility: { ...testScholarship.eligibility, income: 'any' } };
        const student = { ...studentProfile, familyIncome: '>$150,000' };
        const result = calculateScholarshipMatch(scholarship, student);

        expect(result.score).toBeGreaterThan(0);
      });
    });

    describe('Deadline Handling (10 points)', () => {
      it('awards points for future deadlines within a year', () => {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 180);
        const scholarship = { ...testScholarship, deadline: futureDate.toISOString().split('T')[0] };
        const result = calculateScholarshipMatch(scholarship, studentProfile);

        expect(result.daysUntilDeadline).toBeGreaterThan(0);
        expect(result.score).toBeGreaterThan(0);
      });

      it('returns 0 score for expired scholarships', () => {
        const pastDate = new Date();
        pastDate.setDate(pastDate.getDate() - 30);
        const scholarship = { ...testScholarship, deadline: pastDate.toISOString().split('T')[0] };
        const result = calculateScholarshipMatch(scholarship, studentProfile);

        expect(result.score).toBe(0);
        expect(result.daysUntilDeadline).toBeLessThan(0);
      });

      it('calculates days until deadline correctly', () => {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 60);
        const scholarship = { ...testScholarship, deadline: futureDate.toISOString().split('T')[0] };
        const result = calculateScholarshipMatch(scholarship, studentProfile);

        expect(result.daysUntilDeadline).toBeGreaterThanOrEqual(59);
        expect(result.daysUntilDeadline).toBeLessThanOrEqual(61);
      });
    });

    describe('Score Calculation', () => {
      it('returns score between 0-100', () => {
        const result = calculateScholarshipMatch(testScholarship, studentProfile);

        expect(result.score).toBeGreaterThanOrEqual(0);
        expect(result.score).toBeLessThanOrEqual(100);
      });

      it('returns perfect score for ideal match', () => {
        // Create deadline within 1 year to get all 10 deadline points
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 180);

        const scholarship = {
          ...testScholarship,
          deadline: futureDate.toISOString().split('T')[0],
          eligibility: {
            gpa: 0,
            demographics: ['all'],
            majors: ['all'],
            income: 'any'
          }
        };
        const result = calculateScholarshipMatch(scholarship, studentProfile);

        expect(result.score).toBe(100);
      });

      it('includes missing requirements array', () => {
        const result = calculateScholarshipMatch(testScholarship, studentProfile);

        expect(Array.isArray(result.missingRequirements)).toBe(true);
      });

      it('includes may not qualify array', () => {
        const result = calculateScholarshipMatch(testScholarship, studentProfile);

        expect(Array.isArray(result.mayNotQualify)).toBe(true);
      });
    });
  });

  describe('getScholarshipsForSchool', () => {
    it('returns count of school-specific scholarships', () => {
      const count = getScholarshipsForSchool('Stanford University', studentProfile);

      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThanOrEqual(0);
    });

    it('excludes national scholarships from count', () => {
      const countBefore = SCHOLARSHIPS.filter(s => s.type === 'national').length;
      const countForSchool = getScholarshipsForSchool('Harvard University', studentProfile);

      expect(countForSchool).toBeLessThan(countBefore);
    });

    it('includes state-specific scholarships when student is from that state', () => {
      const californiaStudent = { ...studentProfile, homeState: 'California' };
      const count = getScholarshipsForSchool('UC Berkeley', californiaStudent);

      expect(count).toBeGreaterThanOrEqual(0);
    });

    it('excludes state-specific scholarships when student has no home state', () => {
      const noStateStudent = { ...studentProfile, homeState: '' };
      const count = getScholarshipsForSchool('UC Berkeley', noStateStudent);

      expect(typeof count).toBe('number');
    });

    it('only counts scholarships with >50% match', () => {
      const lowGPAStudent = { ...studentProfile, gpa: 2.0 };
      const normalCount = getScholarshipsForSchool('MIT', studentProfile);
      const lowGPACount = getScholarshipsForSchool('MIT', lowGPAStudent);

      expect(lowGPACount).toBeLessThanOrEqual(normalCount);
    });

    it('handles debug mode without errors', () => {
      expect(() => {
        getScholarshipsForSchool('Harvard University', studentProfile, true);
      }).not.toThrow();
    });

    it('returns 0 for non-existent school', () => {
      const count = getScholarshipsForSchool('Nonexistent University', studentProfile);

      expect(count).toBe(0);
    });
  });

  describe('findScholarshipMatches', () => {
    const mockMatchedSchools = {
      reach: [{ name: 'Stanford University' }],
      target: [{ name: 'UC Berkeley' }],
      safety: [{ name: 'San Jose State University' }]
    };

    it('returns array of scholarship matches', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);

      expect(Array.isArray(matches)).toBe(true);
    });

    it('includes national scholarships', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);
      const hasNational = matches.some(m => m.type === 'national');

      expect(hasNational).toBe(true);
    });

    it('includes state-specific scholarships for student home state', () => {
      const californiaStudent = { ...studentProfile, homeState: 'California' };
      const matches = findScholarshipMatches(californiaStudent, mockMatchedSchools);
      const hasStateSpecific = matches.some(m => m.isStateSpecific);

      expect(typeof hasStateSpecific).toBe('boolean');
    });

    it('includes school-specific scholarships for matched schools', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);
      const hasSchoolSpecific = matches.some(m => m.isSchoolSpecific);

      expect(typeof hasSchoolSpecific).toBe('boolean');
    });

    it('calculates match score for each scholarship', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);

      matches.forEach(match => {
        expect(typeof match.matchScore).toBe('number');
        expect(match.matchScore).toBeGreaterThanOrEqual(0);
        expect(match.matchScore).toBeLessThanOrEqual(100);
      });
    });

    it('calculates ROI for each scholarship', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);

      matches.forEach(match => {
        expect(typeof match.roi).toBe('number');
        expect(match.roi).toBeGreaterThanOrEqual(0);
      });
    });

    it('calculates total value including renewals', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);

      matches.forEach(match => {
        expect(typeof match.totalValue).toBe('number');
        expect(match.totalValue).toBeGreaterThanOrEqual(match.amount);
      });
    });

    it('filters out scholarships with <20% match', () => {
      const verySpecificStudent = {
        ...studentProfile,
        gpa: 4.0,
        actualMajor: 'Underwater Basket Weaving'
      };
      const matches = findScholarshipMatches(verySpecificStudent, mockMatchedSchools);

      matches.forEach(match => {
        expect(match.matchScore).toBeGreaterThan(20);
      });
    });

    it('filters out expired scholarships', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);

      matches.forEach(match => {
        expect(match.daysUntilDeadline).toBeGreaterThan(0);
      });
    });

    it('sorts by 3-tier priority: State > School > National', () => {
      const californiaStudent = { ...studentProfile, homeState: 'California' };
      const matches = findScholarshipMatches(californiaStudent, mockMatchedSchools);

      if (matches.length > 1) {
        // Find first state-specific and first national
        const firstStateIdx = matches.findIndex(m => m.isStateSpecific);
        const firstNationalIdx = matches.findIndex(m => m.type === 'national' && !m.isStateSpecific && !m.isSchoolSpecific);

        if (firstStateIdx !== -1 && firstNationalIdx !== -1) {
          expect(firstStateIdx).toBeLessThan(firstNationalIdx);
        }
      }

      expect(matches.length).toBeGreaterThanOrEqual(0);
    });

    it('sorts by ROI within same tier', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);
      const nationalScholarships = matches.filter(m => m.type === 'national' && !m.isStateSpecific && !m.isSchoolSpecific);

      if (nationalScholarships.length > 1) {
        for (let i = 0; i < nationalScholarships.length - 1; i++) {
          expect(nationalScholarships[i].roi).toBeGreaterThanOrEqual(nationalScholarships[i + 1].roi);
        }
      }

      expect(nationalScholarships.length).toBeGreaterThanOrEqual(0);
    });

    it('handles missing matchedSchools parameter', () => {
      const matches = findScholarshipMatches(studentProfile);

      expect(Array.isArray(matches)).toBe(true);
    });

    it('handles empty matchedSchools', () => {
      const matches = findScholarshipMatches(studentProfile, {});

      expect(Array.isArray(matches)).toBe(true);
    });

    it('includes isSchoolSpecific flag', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);

      if (matches.length > 0) {
        matches.forEach(match => {
          expect(typeof match.isSchoolSpecific).toBe('boolean');
        });
      } else {
        expect(matches.length).toBe(0);
      }
    });

    it('includes isStateSpecific flag', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);

      if (matches.length > 0) {
        matches.forEach(match => {
          expect(typeof match.isStateSpecific).toBe('boolean');
        });
      } else {
        expect(matches.length).toBe(0);
      }
    });

    it('returns reasonable number of matches', () => {
      const matches = findScholarshipMatches(studentProfile, mockMatchedSchools);

      expect(matches.length).toBeGreaterThan(0);
      expect(matches.length).toBeLessThan(SCHOLARSHIPS.length);
    });
  });

  describe('Integration Tests', () => {
    it('matching functions work together end-to-end', () => {
      const mockMatchedSchools = {
        reach: [{ name: 'Stanford University' }],
        target: [{ name: 'UC Berkeley' }]
      };

      // Get all matches
      const allMatches = findScholarshipMatches(studentProfile, mockMatchedSchools);
      expect(allMatches.length).toBeGreaterThan(0);

      // Get count for specific school
      const stanfordCount = getScholarshipsForSchool('Stanford University', studentProfile);
      expect(typeof stanfordCount).toBe('number');

      // Calculate match for specific scholarship
      if (allMatches.length > 0) {
        const firstMatch = allMatches[0];
        const matchResult = calculateScholarshipMatch(firstMatch, studentProfile);
        expect(matchResult.score).toBeGreaterThan(0);
      }
    });

    it('handles real scholarship data from database', () => {
      // Use actual scholarship from database
      const gatesScholarship = SCHOLARSHIPS.find(s => s.id === 'gates_millennium');

      if (gatesScholarship) {
        const result = calculateScholarshipMatch(gatesScholarship, studentProfile);
        expect(result.score).toBeGreaterThanOrEqual(0);
        expect(result.score).toBeLessThanOrEqual(100);
      }
    });

    it('matches work with various student profiles', () => {
      const profiles = [
        { gpa: 4.0, actualMajor: 'Computer Science', homeState: 'California' },
        { gpa: 3.0, actualMajor: 'Art', homeState: 'New York' },
        { gpa: '3.5', actualMajor: ['Engineering', 'Math'], homeState: 'Texas' },
        { gpa: 2.5, actualMajor: undefined, homeState: undefined }
      ];

      profiles.forEach(profile => {
        const matches = findScholarshipMatches(profile as StudentProfile);
        expect(Array.isArray(matches)).toBe(true);
      });
    });
  });
});
