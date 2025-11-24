/**
 * Program Fit Algorithm Tests
 *
 * TDD Approach: Write tests FIRST to define expected behavior
 * Then implement fixes to make tests pass
 */

import { describe, it, expect } from 'vitest';
import { calculateProgramFit } from './programFit';
import type { StudentProfile, School } from '../types';

describe('Program Fit Algorithm - Comprehensive Tests', () => {
  // ==========================================
  // TEST SUITE #1: Fashion Institute Bug Fix
  // ==========================================
  describe('Fashion Institute Bug - Keyword Matching', () => {
    const computerScienceStudent: StudentProfile = {
      major: ['Computer Science'],
      gpa: 3.5,
      satScore: 1290,
    };

    const softwareEngineeringStudent: StudentProfile = {
      major: ['Software Engineering'],
      gpa: 3.5,
      satScore: 1290,
    };

    const fashionStudent: StudentProfile = {
      major: ['Fashion Design'],
      gpa: 3.5,
      satScore: 1200,
    };

    it('should NOT match Fashion Institute of Technology to Computer Science major', () => {
      const fashionInstitute: School = {
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Technology', 'Fashion Design', 'Textile Development'],
        acceptanceRate: 0.50,
      };

      const score = calculateProgramFit(computerScienceStudent, fashionInstitute);

      // Fashion school should NOT match CS (score should be < 2)
      expect(score).toBeLessThan(2);
      expect(score).toBeGreaterThanOrEqual(0);
    });

    it('should NOT match Fashion Institute to Software Engineering major', () => {
      const fashionInstitute: School = {
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Technology', 'Fashion Design'],
        acceptanceRate: 0.50,
      };

      const score = calculateProgramFit(softwareEngineeringStudent, fashionInstitute);

      expect(score).toBeLessThan(2);
    });

    it('SHOULD match Fashion Institute to Fashion Design major', () => {
      const fashionInstitute: School = {
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Technology', 'Fashion Design', 'Textile Development'],
        acceptanceRate: 0.50,
      };

      const score = calculateProgramFit(fashionStudent, fashionInstitute);

      // Should match (score should be >= 5 for exact match)
      expect(score).toBeGreaterThanOrEqual(5);
    });

    it('should match MIT to Computer Science major', () => {
      const mit: School = {
        name: 'MIT',
        strengths: ['Computer Science', 'Engineering', 'Mathematics'],
        acceptanceRate: 0.04,
      };

      const score = calculateProgramFit(computerScienceStudent, mit);

      // Should match strongly (exact match = 5 points)
      expect(score).toBeGreaterThanOrEqual(5);
    });
  });

  // ==========================================
  // TEST SUITE #2: Missing Data Handling
  // ==========================================
  describe('Missing Data Handling', () => {
    const student: StudentProfile = {
      major: ['Computer Science'],
      gpa: 3.5,
      satScore: 1290,
    };

    it('should handle schools with null strengths gracefully', () => {
      const stanford: School = {
        name: 'Stanford University',
        strengths: null as any, // Missing data
        acceptanceRate: 0.04,
      };

      const score = calculateProgramFit(student, stanford);

      // Should return 0 (no data to match), not throw error
      expect(score).toBe(0);
    });

    it('should handle schools with empty strengths array', () => {
      const unknownSchool: School = {
        name: 'Unknown College',
        strengths: [],
        acceptanceRate: 0.60,
      };

      const score = calculateProgramFit(student, unknownSchool);

      expect(score).toBe(0);
    });

    it('should handle schools with undefined strengths', () => {
      const incompleteSchool: School = {
        name: 'Incomplete Data College',
        strengths: undefined as any,
        acceptanceRate: 0.50,
      };

      const score = calculateProgramFit(student, incompleteSchool);

      expect(score).toBe(0);
    });

    it('should NOT throw error for any missing data combination', () => {
      const student: StudentProfile = {
        major: null as any,
        gpa: 3.5,
      };

      const school: School = {
        name: 'Test School',
        strengths: null as any,
        acceptanceRate: 0.50,
      };

      // Should not throw
      expect(() => calculateProgramFit(student, school)).not.toThrow();
    });
  });

  // ==========================================
  // TEST SUITE #3: Exact vs Partial Matching
  // ==========================================
  describe('Exact vs Partial Matching', () => {
    it('should give full credit for exact major match', () => {
      const student: StudentProfile = {
        major: ['Computer Science'],
        gpa: 3.5,
        satScore: 1290,
      };

      const school: School = {
        name: 'Tech University',
        strengths: ['Computer Science', 'Mathematics'],
        acceptanceRate: 0.30,
      };

      const score = calculateProgramFit(student, school);

      // Exact match = 5 points
      expect(score).toBeGreaterThanOrEqual(5);
    });

    it('should give partial credit for related field match', () => {
      const student: StudentProfile = {
        major: ['Computer Science'],
        gpa: 3.5,
      };

      const school: School = {
        name: 'Engineering School',
        strengths: ['Engineering', 'Mathematics'],  // Related but not exact
        acceptanceRate: 0.40,
      };

      const score = calculateProgramFit(student, school);

      // Related match = 2.5 points (0.5 * 5)
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThan(5);
    });

    it('should handle multi-word major names correctly', () => {
      const student: StudentProfile = {
        major: ['Mechanical Engineering'],
        gpa: 3.7,
      };

      const school: School = {
        name: 'Engineering College',
        strengths: ['Mechanical Engineering', 'Civil Engineering'],
        acceptanceRate: 0.35,
      };

      const score = calculateProgramFit(student, school);

      expect(score).toBeGreaterThanOrEqual(5);
    });

    it('should NOT match unrelated fields', () => {
      const student: StudentProfile = {
        major: ['Biology'],
        gpa: 3.5,
      };

      const school: School = {
        name: 'Business School',
        strengths: ['Business', 'Finance', 'Marketing'],
        acceptanceRate: 0.40,
      };

      const score = calculateProgramFit(student, school);

      expect(score).toBe(0);
    });
  });

  // ==========================================
  // TEST SUITE #4: User's Actual Profile
  // ==========================================
  describe('User Actual Profile (3.5 GPA / 1290 SAT)', () => {
    const userProfile: StudentProfile = {
      major: ['Computer Science', 'Software Engineering'],
      gpa: 3.5,
      satScore: 1290,
      homeState: 'California',
    };

    it('should match Stanford (even with missing data)', () => {
      const stanford: School = {
        name: 'Stanford University',
        strengths: null as any,  // Missing data
        acceptanceRate: 0.04,
      };

      const score = calculateProgramFit(userProfile, stanford);

      // Should return 0 (no data), but NOT throw error
      expect(score).toBe(0);
    });

    it('should match Berkeley CS program', () => {
      const berkeley: School = {
        name: 'UC Berkeley',
        strengths: ['Computer Science', 'Engineering', 'Mathematics'],
        acceptanceRate: 0.11,
      };

      const score = calculateProgramFit(userProfile, berkeley);

      // Should match strongly (has CS in strengths)
      expect(score).toBeGreaterThanOrEqual(5);
    });

    it('should match Cal Poly SLO', () => {
      const calPoly: School = {
        name: 'California Polytechnic State University',
        strengths: ['Engineering', 'Computer Science', 'Architecture'],
        acceptanceRate: 0.30,
      };

      const score = calculateProgramFit(userProfile, calPoly);

      expect(score).toBeGreaterThanOrEqual(5);
    });

    it('should NOT match fashion schools', () => {
      const fashionSchool: School = {
        name: 'Fashion Institute',
        strengths: ['Fashion Design', 'Fashion Technology'],
        acceptanceRate: 0.50,
      };

      const score = calculateProgramFit(userProfile, fashionSchool);

      expect(score).toBeLessThan(2);
    });
  });

  // ==========================================
  // TEST SUITE #5: Edge Cases
  // ==========================================
  describe('Edge Cases', () => {
    it('should handle multiple majors correctly', () => {
      const student: StudentProfile = {
        major: ['Computer Science', 'Mathematics', 'Physics'],
        gpa: 4.0,
        satScore: 1550,
      };

      const school: School = {
        name: 'Tech University',
        strengths: ['Computer Science', 'Engineering'],
        acceptanceRate: 0.20,
      };

      const score = calculateProgramFit(student, school);

      // Should match at least one major
      expect(score).toBeGreaterThanOrEqual(5);
    });

    it('should handle case-insensitive matching', () => {
      const student: StudentProfile = {
        major: ['computer science'],  // lowercase
        gpa: 3.5,
      };

      const school: School = {
        name: 'Test School',
        strengths: ['COMPUTER SCIENCE'],  // uppercase
        acceptanceRate: 0.50,
      };

      const score = calculateProgramFit(student, school);

      expect(score).toBeGreaterThanOrEqual(5);
    });

    it('should handle similar-sounding but different majors', () => {
      const student: StudentProfile = {
        major: ['Computer Science'],
        gpa: 3.5,
      };

      const school: School = {
        name: 'Library Science College',
        strengths: ['Library Science', 'Information Science'],  // Contains "Science" but not CS
        acceptanceRate: 0.60,
      };

      const score = calculateProgramFit(student, school);

      // Should NOT match strongly (not computer science)
      expect(score).toBeLessThan(5);
    });

    it('should cap score at maximum (20 points)', () => {
      const student: StudentProfile = {
        major: ['Computer Science'],
        gpa: 4.0,
        careerEarningsGoal: 50000,  // Low goal
      };

      const school: School = {
        name: 'High Paying Tech School',
        strengths: ['Computer Science'],
        acceptanceRate: 0.30,
        careerOutcomes: {
          medianStartingSalary: 150000,  // Way above goal
        },
      };

      const score = calculateProgramFit(student, school);

      // Should cap at 20 (10 for major + 10 for salary)
      expect(score).toBeLessThanOrEqual(20);
    });
  });

  // ==========================================
  // TEST SUITE #6: Regression Tests
  // ==========================================
  describe('Regression Tests - Existing Functionality', () => {
    it('should maintain backward compatibility with valid data', () => {
      const student: StudentProfile = {
        major: ['Engineering'],
        gpa: 3.8,
        satScore: 1400,
      };

      const school: School = {
        name: 'Engineering College',
        strengths: ['Engineering', 'Mathematics'],
        acceptanceRate: 0.35,
      };

      const score = calculateProgramFit(student, school);

      // Should work as before
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(20);
    });

    it('should not break salary matching logic', () => {
      const student: StudentProfile = {
        major: ['Computer Science'],
        gpa: 3.5,
        careerEarningsGoal: 70000,
      };

      const school: School = {
        name: 'Tech School',
        strengths: ['Computer Science'],
        acceptanceRate: 0.40,
        careerOutcomes: {
          medianStartingSalary: 85000,
        },
      };

      const score = calculateProgramFit(student, school);

      // Should include salary points (10 for major + salary bonus)
      expect(score).toBeGreaterThan(5);
    });
  });
});
