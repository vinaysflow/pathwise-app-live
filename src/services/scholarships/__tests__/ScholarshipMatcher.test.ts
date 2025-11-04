import { describe, it, expect, beforeEach } from 'vitest';
import { ScholarshipMatcher } from '../core/ScholarshipMatcher';
import { Scholarship, StudentProfile } from '../types';

describe('ScholarshipMatcher', () => {
  let matcher: ScholarshipMatcher;
  let testScholarship: Scholarship;
  let testStudent: StudentProfile;

  beforeEach(() => {
    matcher = new ScholarshipMatcher();

    testScholarship = {
      id: 'test-scholarship',
      name: 'Test Scholarship',
      organization: 'Test Foundation',
      amount: 10000,
      amountType: 'fixed',
      deadline: new Date('2025-12-01'),
      isRenewable: true,
      renewableYears: 4,
      url: 'https://example.com',
      description: 'Test scholarship for testing',
      eligibility: {
        minGPA: 3.5,
        minSAT: 1200,
        majors: ['Computer Science', 'Engineering'],
        states: ['CA', 'NY'],
        classYear: ['junior', 'senior']
      },
      requirements: ['Test requirement'],
      applicationProcess: ['Apply online'],
      tags: ['test', 'stem']
    };

    testStudent = {
      id: 'test-student',
      name: 'Test Student',
      gpa: 3.8,
      satScore: 1400,
      classYear: 'senior',
      major: ['Computer Science'],
      state: 'CA'
    };
  });

  describe('evaluateScholarship', () => {
    it('should return eligible match for qualifying student', () => {
      const match = matcher.evaluateScholarship(testStudent, testScholarship);

      expect(match.eligibilityMet).toBe(true);
      expect(match.matchPercentage).toBeGreaterThan(90);
      expect(match.matchScore).toBeGreaterThan(0);
      expect(match.eligibleCriteria.length).toBeGreaterThan(0);
      expect(match.ineligibleCriteria.length).toBe(0);
    });

    it('should return ineligible match for non-qualifying student', () => {
      testStudent.gpa = 2.5; // Below minimum
      const match = matcher.evaluateScholarship(testStudent, testScholarship);

      expect(match.eligibilityMet).toBe(false);
      expect(match.ineligibleCriteria.length).toBeGreaterThan(0);
      expect(match.ineligibleCriteria.some(c => c.criterion === 'GPA')).toBe(true);
    });

    it('should check GPA requirement', () => {
      testStudent.gpa = 3.5;
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'GPA')).toBe(true);

      testStudent.gpa = 3.4;
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'GPA')).toBe(true);
    });

    it('should check SAT requirement', () => {
      testStudent.satScore = 1200;
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'SAT')).toBe(true);

      testStudent.satScore = 1100;
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'SAT')).toBe(true);
    });

    it('should check major requirement', () => {
      testStudent.major = ['Computer Science'];
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'Major')).toBe(true);

      testStudent.major = ['History'];
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'Major')).toBe(true);
    });

    it('should check state requirement', () => {
      testStudent.state = 'CA';
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'State')).toBe(true);

      testStudent.state = 'TX';
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'State')).toBe(true);
    });

    it('should check class year requirement', () => {
      testStudent.classYear = 'senior';
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'Class Year')).toBe(true);

      testStudent.classYear = 'freshman';
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'Class Year')).toBe(true);
    });

    it('should check ethnicity requirement', () => {
      testScholarship.eligibility.ethnicities = ['African American', 'Hispanic/Latino'];
      testStudent.ethnicity = 'African American';
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'Ethnicity')).toBe(true);

      testStudent.ethnicity = 'Asian American';
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'Ethnicity')).toBe(true);
    });

    it('should check gender requirement', () => {
      testScholarship.eligibility.genders = ['Female'];
      testStudent.gender = 'Female';
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'Gender')).toBe(true);

      testStudent.gender = 'Male';
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'Gender')).toBe(true);
    });

    it('should check first generation requirement', () => {
      testScholarship.eligibility.firstGeneration = true;
      testStudent.firstGeneration = true;
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'First Generation')).toBe(true);

      testStudent.firstGeneration = false;
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'First Generation')).toBe(true);
    });

    it('should check financial need requirement', () => {
      testScholarship.eligibility.financialNeed = true;
      testStudent.financialNeed = true;
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match.eligibleCriteria.some(c => c.criterion === 'Financial Need')).toBe(true);

      testStudent.financialNeed = false;
      const match2 = matcher.evaluateScholarship(testStudent, testScholarship);
      expect(match2.ineligibleCriteria.some(c => c.criterion === 'Financial Need')).toBe(true);
    });

    it('should calculate match percentage correctly', () => {
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      const totalCriteria = match.eligibleCriteria.length + match.ineligibleCriteria.length;
      const expectedPercentage = (match.eligibleCriteria.length / totalCriteria) * 100;
      expect(match.matchPercentage).toBe(expectedPercentage);
    });

    it('should set recommended flag for high-scoring eligible matches', () => {
      const match = matcher.evaluateScholarship(testStudent, testScholarship);
      if (match.eligibilityMet && match.matchScore >= 70) {
        expect(match.recommended).toBe(true);
      } else {
        expect(match.recommended).toBe(false);
      }
    });

    it('should award bonus points for high scholarship amounts', () => {
      const highValueScholarship = { ...testScholarship, amount: 50000 };
      const lowValueScholarship = { ...testScholarship, amount: 2000 };

      const highMatch = matcher.evaluateScholarship(testStudent, highValueScholarship);
      const lowMatch = matcher.evaluateScholarship(testStudent, lowValueScholarship);

      expect(highMatch.matchScore).toBeGreaterThan(lowMatch.matchScore);
    });

    it('should award bonus points for renewable scholarships', () => {
      const renewableScholarship = { ...testScholarship, isRenewable: true };
      const nonRenewableScholarship = { ...testScholarship, isRenewable: false };

      const renewableMatch = matcher.evaluateScholarship(testStudent, renewableScholarship);
      const nonRenewableMatch = matcher.evaluateScholarship(testStudent, nonRenewableScholarship);

      expect(renewableMatch.matchScore).toBeGreaterThan(nonRenewableMatch.matchScore);
    });
  });

  describe('matchScholarships', () => {
    it('should return only eligible scholarships', () => {
      const scholarships: Scholarship[] = [
        testScholarship,
        { ...testScholarship, id: 'test-2', eligibility: { minGPA: 4.0 } }
      ];

      const matches = matcher.matchScholarships(testStudent, scholarships);
      expect(matches.length).toBe(1);
      expect(matches[0].scholarship.id).toBe('test-scholarship');
    });

    it('should sort matches by match score descending', () => {
      const highValueScholarship = {
        ...testScholarship,
        id: 'high-value',
        amount: 50000,
        isRenewable: true
      };
      const lowValueScholarship = {
        ...testScholarship,
        id: 'low-value',
        amount: 2000,
        isRenewable: false
      };

      const matches = matcher.matchScholarships(testStudent, [lowValueScholarship, highValueScholarship]);
      expect(matches[0].scholarship.id).toBe('high-value');
      expect(matches[1].scholarship.id).toBe('low-value');
    });

    it('should return empty array when no scholarships match', () => {
      testStudent.gpa = 2.0;
      const matches = matcher.matchScholarships(testStudent, [testScholarship]);
      expect(matches.length).toBe(0);
    });
  });

  describe('getRecommendedScholarships', () => {
    it('should return only recommended scholarships', () => {
      const scholarships: Scholarship[] = [
        testScholarship,
        { ...testScholarship, id: 'test-2', amount: 50000, isRenewable: true }
      ];

      const recommended = matcher.getRecommendedScholarships(testStudent, scholarships);
      expect(recommended.every(m => m.recommended)).toBe(true);
    });

    it('should respect limit parameter', () => {
      const scholarships = Array.from({ length: 20 }, (_, i) => ({
        ...testScholarship,
        id: `test-${i}`,
        amount: 10000 + i * 1000
      }));

      const recommended = matcher.getRecommendedScholarships(testStudent, scholarships, 5);
      expect(recommended.length).toBeLessThanOrEqual(5);
    });
  });

  describe('getHighValueScholarships', () => {
    it('should return only scholarships above minimum amount', () => {
      const scholarships: Scholarship[] = [
        { ...testScholarship, id: 'low', amount: 5000 },
        { ...testScholarship, id: 'high', amount: 15000 }
      ];

      const highValue = matcher.getHighValueScholarships(testStudent, scholarships, 10000);
      expect(highValue.length).toBe(1);
      expect(highValue[0].scholarship.id).toBe('high');
    });

    it('should use default minimum of 10000', () => {
      const scholarships: Scholarship[] = [
        { ...testScholarship, id: 'test-1', amount: 9000 },
        { ...testScholarship, id: 'test-2', amount: 11000 }
      ];

      const highValue = matcher.getHighValueScholarships(testStudent, scholarships);
      expect(highValue.length).toBe(1);
      expect(highValue[0].scholarship.amount).toBeGreaterThanOrEqual(10000);
    });
  });
});
