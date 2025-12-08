/**
 * Edge Case Unit Tests
 * Tests boundary values, missing data, type coercion, and extreme scenarios
 */

import { describe, it, expect } from 'vitest';
import { calculateMatchScoreFrontend } from '../MatchingService';
import type { StudentProfile, School } from '../types';

describe('Edge Case Unit Tests', () => {
  describe('Boundary Value Tests', () => {
    it('should handle SAT score at absolute minimum (400)', () => {
      const student: StudentProfile = {
        sat: 400,
        gpa: 3.5,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'Test University',
        acceptanceRate: 50,
        sat_25th: 900,
        sat_75th: 1200,
        gpa_25: 3.0,
        gpa_75: 3.8,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
      expect(scores.totalScore).toBeLessThanOrEqual(100);
      expect(scores.academicFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle SAT score at absolute maximum (1600)', () => {
      const student: StudentProfile = {
        sat: 1600,
        gpa: 4.0,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'Elite University',
        acceptanceRate: 5,
        sat_25th: 1450,
        sat_75th: 1570,
        gpa_25: 3.9,
        gpa_75: 4.0,
        tuition: 70000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.academicFit).toBeGreaterThan(20); // High academic fit
      expect(scores.totalScore).toBeLessThanOrEqual(100);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle GPA at minimum (0.0)', () => {
      const student: StudentProfile = {
        sat: 1200,
        gpa: 0.0,
        major: 'Business'
      };

      const school: School = {
        id: 1,
        name: 'Test University',
        acceptanceRate: 80,
        sat_25th: 900,
        sat_75th: 1100,
        gpa_25: 2.5,
        gpa_75: 3.5,
        tuition: 30000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.academicFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle GPA at maximum (4.0)', () => {
      const student: StudentProfile = {
        sat: 1500,
        gpa: 4.0,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'Top University',
        acceptanceRate: 10,
        sat_25th: 1400,
        sat_75th: 1550,
        gpa_25: 3.8,
        gpa_75: 4.0,
        tuition: 60000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.academicFit).toBeGreaterThan(25);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle acceptance rate at 100% (open admission)', () => {
      const student: StudentProfile = {
        sat: 1000,
        gpa: 3.0,
        major: 'Liberal Arts'
      };

      const school: School = {
        id: 1,
        name: 'Open Admission College',
        acceptanceRate: 100,
        sat_25th: 800,
        sat_75th: 1100,
        gpa_25: 2.0,
        gpa_75: 3.5,
        tuition: 25000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.totalScore).toBeGreaterThan(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle acceptance rate near 0% (ultra-selective)', () => {
      const student: StudentProfile = {
        sat: 1580,
        gpa: 4.0,
        major: 'Computer Science'
      };

      const school: School = {
        id: 1,
        name: 'Ultra-Selective University',
        acceptanceRate: 0.1,
        sat_25th: 1500,
        sat_75th: 1600,
        gpa_25: 3.95,
        gpa_75: 4.0,
        tuition: 75000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.totalScore).toBeLessThanOrEqual(100);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle budget at $0 (full aid needed)', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        budgetMax: 0
      };

      const school: School = {
        id: 1,
        name: 'Expensive University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 70000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.financialFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.financialFit)).toBe(false);
    });

    it('should handle extremely high budget (unlimited)', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        budgetMax: 999999999
      };

      const school: School = {
        id: 1,
        name: 'Expensive University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 75000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.financialFit).toBeGreaterThan(15); // Should have excellent financial fit
      expect(isNaN(scores.financialFit)).toBe(false);
    });
  });

  describe('Missing Data Handling', () => {
    it('should handle school with no SAT data', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'Test-Optional University',
        acceptanceRate: 30,
        sat_25th: undefined as any,
        sat_75th: undefined as any,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.academicFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle school with no GPA data', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: undefined as any,
        gpa_75: undefined as any,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.academicFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle school with no tuition data', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        budgetMax: 60000
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: undefined as any
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.financialFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle school with no majors array', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000,
        majors: undefined as any
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.programFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle school with empty majors array', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000,
        majors: []
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.programFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle school with no career outcomes data', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000,
        careerOutcomes: undefined
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.outcomesFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle student with no major specified', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: undefined as any
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000,
        majors: ['Engineering', 'Business']
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.programFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle student with no extracurriculars', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        extracurriculars: []
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.activityFit).toBe(0); // Should be 0, not stub value
      expect(isNaN(scores.totalScore)).toBe(false);
    });

    it('should handle student with undefined extracurriculars', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        extracurriculars: undefined as any
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.activityFit).toBe(0);
      expect(isNaN(scores.totalScore)).toBe(false);
    });
  });

  describe('Type Coercion and Bad Data', () => {
    it('should handle SAT as string (bad data)', () => {
      const student: StudentProfile = {
        sat: '1400' as any,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      // Should handle gracefully (either coerce or reject)
      expect(isNaN(scores.totalScore)).toBe(false);
      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
    });

    it('should handle GPA as string (bad data)', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: '3.8' as any,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(isNaN(scores.totalScore)).toBe(false);
      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
    });

    it('should handle negative SAT score (bad data)', () => {
      const student: StudentProfile = {
        sat: -1400,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(isNaN(scores.totalScore)).toBe(false);
      expect(scores.academicFit).toBeGreaterThanOrEqual(0);
    });

    it('should handle NaN SAT score', () => {
      const student: StudentProfile = {
        sat: NaN,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(isNaN(scores.totalScore)).toBe(false);
      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
    });

    it('should handle Infinity values', () => {
      const student: StudentProfile = {
        sat: Infinity as any,
        gpa: 3.8,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(isNaN(scores.totalScore)).toBe(false);
      expect(scores.totalScore).toBeLessThanOrEqual(100);
    });

    it('should handle null values in student profile', () => {
      const student: StudentProfile = {
        sat: null as any,
        gpa: null as any,
        major: 'Engineering'
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(isNaN(scores.totalScore)).toBe(false);
      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Activity Edge Cases', () => {
    it('should handle activity with 0 hours per week', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        extracurriculars: [
          {
            name: 'Club',
            category: 'Academic',
            hoursPerWeek: 0,
            weeksPerYear: 40,
            yearsOfParticipation: 2,
            hasLeadershipRole: false
          }
        ]
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.activityFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.activityFit)).toBe(false);
    });

    it('should handle activity with extreme hours (100+ per week)', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        extracurriculars: [
          {
            name: 'Startup Founder',
            category: 'Entrepreneurship',
            hoursPerWeek: 120, // More than possible
            weeksPerYear: 52,
            yearsOfParticipation: 4,
            hasLeadershipRole: true,
            leadershipTitle: 'Founder',
            awardsReceived: ['National Award']
          }
        ]
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.activityFit).toBeLessThanOrEqual(10); // Should cap at max
      expect(isNaN(scores.activityFit)).toBe(false);
    });

    it('should handle activity with no leadership but awards', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        extracurriculars: [
          {
            name: 'Math Competition',
            category: 'Academic',
            hoursPerWeek: 10,
            weeksPerYear: 30,
            yearsOfParticipation: 3,
            hasLeadershipRole: false,
            awardsReceived: ['National Champion', 'State Champion', 'Regional Champion']
          }
        ]
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.activityFit).toBeGreaterThan(0);
      expect(scores.activityFit).toBeLessThanOrEqual(10);
    });

    it('should handle activity with leadership but no awards', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        extracurriculars: [
          {
            name: 'Student Council',
            category: 'Leadership',
            hoursPerWeek: 15,
            weeksPerYear: 36,
            yearsOfParticipation: 4,
            hasLeadershipRole: true,
            leadershipTitle: 'President',
            awardsReceived: []
          }
        ]
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.activityFit).toBeGreaterThan(0);
      expect(scores.activityFit).toBeLessThanOrEqual(10);
    });

    it('should handle activity with missing optional fields', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        extracurriculars: [
          {
            name: 'Club',
            category: 'Academic',
            hoursPerWeek: 5,
            weeksPerYear: 30,
            yearsOfParticipation: 2,
            hasLeadershipRole: false
            // No leadershipTitle, no awardsReceived
          }
        ]
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.activityFit).toBeGreaterThanOrEqual(0);
      expect(isNaN(scores.activityFit)).toBe(false);
    });
  });

  describe('Score Consistency', () => {
    it('should return identical scores for identical inputs (deterministic)', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering',
        budgetMax: 60000
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 30,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
      };

      const scores1 = calculateMatchScoreFrontend(student, school);
      const scores2 = calculateMatchScoreFrontend(student, school);
      const scores3 = calculateMatchScoreFrontend(student, school);

      expect(scores1.totalScore).toBe(scores2.totalScore);
      expect(scores2.totalScore).toBe(scores3.totalScore);
      expect(scores1.academicFit).toBe(scores2.academicFit);
      expect(scores1.activityFit).toBe(scores2.activityFit);
    });

    it('should never return negative component scores', () => {
      const student: StudentProfile = {
        sat: 400,
        gpa: 0.1,
        major: 'Undecided',
        budgetMax: 0
      };

      const school: School = {
        id: 1,
        name: 'University',
        acceptanceRate: 5,
        sat_25th: 1500,
        sat_75th: 1600,
        gpa_25: 3.95,
        gpa_75: 4.0,
        tuition: 80000
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.academicFit).toBeGreaterThanOrEqual(0);
      expect(scores.financialFit).toBeGreaterThanOrEqual(0);
      expect(scores.programFit).toBeGreaterThanOrEqual(0);
      expect(scores.campusFit).toBeGreaterThanOrEqual(0);
      expect(scores.outcomesFit).toBeGreaterThanOrEqual(0);
      expect(scores.activityFit).toBeGreaterThanOrEqual(0);
      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
    });

    it('should never exceed maximum component scores', () => {
      const student: StudentProfile = {
        sat: 1600,
        gpa: 4.0,
        major: 'Engineering',
        budgetMax: 999999,
        preferredSize: 'large',
        extracurriculars: [
          {
            name: 'Olympic Athlete',
            category: 'Athletics',
            hoursPerWeek: 40,
            weeksPerYear: 52,
            yearsOfParticipation: 4,
            hasLeadershipRole: true,
            leadershipTitle: 'Team Captain',
            awardsReceived: ['Olympic Gold Medal', 'World Champion']
          }
        ]
      };

      const school: School = {
        id: 1,
        name: 'Perfect Match University',
        acceptanceRate: 50,
        sat_25th: 1400,
        sat_75th: 1550,
        gpa_25: 3.7,
        gpa_75: 4.0,
        tuition: 10000,
        size: 'large',
        majors: ['Engineering'],
        fourYearGraduationRate: 95,
        careerOutcomes: {
          medianStartingSalary: 100000,
          employmentRate: 99
        }
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.academicFit).toBeLessThanOrEqual(30);
      expect(scores.financialFit).toBeLessThanOrEqual(25);
      expect(scores.programFit).toBeLessThanOrEqual(20);
      expect(scores.campusFit).toBeLessThanOrEqual(15);
      expect(scores.outcomesFit).toBeLessThanOrEqual(10);
      expect(scores.activityFit).toBeLessThanOrEqual(10);
      expect(scores.totalScore).toBeLessThanOrEqual(100);
    });

    it('should handle score calculation with all missing optional fields', () => {
      const student: StudentProfile = {
        sat: 1400,
        gpa: 3.8,
        major: 'Engineering'
        // No budget, size, activities, etc.
      };

      const school: School = {
        id: 1,
        name: 'Basic University',
        acceptanceRate: 50,
        sat_25th: 1300,
        sat_75th: 1500,
        gpa_25: 3.5,
        gpa_75: 3.9,
        tuition: 50000
        // No size, majors, outcomes, etc.
      };

      const scores = calculateMatchScoreFrontend(student, school);

      expect(scores.totalScore).toBeGreaterThan(0);
      expect(isNaN(scores.totalScore)).toBe(false);
      expect(scores.totalScore).toBeLessThanOrEqual(100);
    });
  });
});
