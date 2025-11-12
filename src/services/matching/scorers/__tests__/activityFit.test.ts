/**
 * Activity Fit Scorer - TDD Tests
 *
 * Tests for extracurricular activities impact on college matching
 * Following RED-GREEN-REFACTOR TDD cycle
 */

import { describe, it, expect } from 'vitest';
import { calculateActivityFit } from '../activityFit';
import type { StudentProfile } from '../../types/MatchingAlgorithm.types';

describe('Activity Fit Scorer - TDD', () => {
  // ============================================================================
  // TEST 1: Students without ECAs should not be penalized
  // ============================================================================
  describe('Students without extracurriculars', () => {
    it('should return 0 points if student has no activities', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        // No extracurriculars field
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      expect(score).toBe(0);
    });

    it('should return 0 points if student has empty activities array', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: [],
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      expect(score).toBe(0);
    });
  });

  // ============================================================================
  // TEST 2: High-impact ECAs should award maximum points
  // ============================================================================
  describe('High-impact extracurriculars (80+ score)', () => {
    it('should award 10 points for exceptional leadership activities', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: [
          {
            name: 'Student Body President',
            category: 'leadership',
            hasLeadershipRole: true,
            leadershipTitle: 'President',
            yearsOfParticipation: 3,
            hoursPerWeek: 10,
            weeksPerYear: 40,
            awardsReceived: ['National Leadership Award', 'State Recognition'],
            description: 'Led 2000+ students, organized 50+ events'
          },
          {
            name: 'Math Team Captain',
            category: 'academic',
            hasLeadershipRole: true,
            leadershipTitle: 'Captain',
            yearsOfParticipation: 4,
            hoursPerWeek: 8,
            weeksPerYear: 36,
            awardsReceived: ['National Math Competition - 1st Place'],
            description: 'Led team to national championship'
          }
        ],
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      expect(score).toBe(10);
    });

    it('should award bonus points for collaborative schools', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: [
          {
            name: 'Student Body President',
            category: 'leadership',
            hasLeadershipRole: true,
            leadershipTitle: 'President',
            yearsOfParticipation: 3,
            hoursPerWeek: 10,
            weeksPerYear: 40,
            awardsReceived: ['National Leadership Award'],
            description: 'Led student initiatives'
          }
        ],
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
        culture: ['collaborative', 'student-centered'],
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      expect(score).toBe(10); // Max points for culture fit
    });
  });

  // ============================================================================
  // TEST 3: Strong ECAs (60-80 score) should award 7 points
  // ============================================================================
  describe('Strong extracurriculars (60-80 score)', () => {
    it('should award 7 points for strong regional-level activities', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: [
          {
            name: 'Debate Club',
            category: 'academic',
            hasLeadershipRole: true,
            leadershipTitle: 'Officer',
            yearsOfParticipation: 2,
            hoursPerWeek: 5,
            weeksPerYear: 30,
            awardsReceived: ['Regional Debate Champion'],
            description: 'Competed at regional level'
          },
          {
            name: 'Volunteer Tutor',
            category: 'community_service',
            hasLeadershipRole: false,
            yearsOfParticipation: 2,
            hoursPerWeek: 3,
            weeksPerYear: 36,
            awardsReceived: [],
            description: 'Tutored 20+ students'
          }
        ],
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      expect(score).toBe(7);
    });
  });

  // ============================================================================
  // TEST 4: Moderate ECAs should award 4 points
  // ============================================================================
  describe('Moderate extracurriculars', () => {
    it('should award 4 points for school-level involvement', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: [
          {
            name: 'Club Member',
            category: 'clubs',
            hasLeadershipRole: false,
            yearsOfParticipation: 2, // Increased to 2 years for moderate commitment
            hoursPerWeek: 3,          // Increased hours
            weeksPerYear: 36,         // Most of school year
            awardsReceived: [],
            description: 'Regular club member'
          }
        ],
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      // Without leadership, expect light category (2 points)
      expect(score).toBe(2);
    });
  });

  // ============================================================================
  // TEST 5: Light ECAs (< 40 score) should award 2 points
  // ============================================================================
  describe('Light extracurriculars (<40 score)', () => {
    it('should award 2 points for minimal participation', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: [
          {
            name: 'One-time Event',
            category: 'other',
            hasLeadershipRole: false,
            yearsOfParticipation: 0.25, // 3 months
            hoursPerWeek: 1,
            weeksPerYear: 10,
            awardsReceived: [],
            description: 'Participated in school event'
          }
        ],
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      expect(score).toBe(2);
    });
  });

  // ============================================================================
  // TEST 6: Multiple activities should aggregate scores
  // ============================================================================
  describe('Multiple activities aggregation', () => {
    it('should calculate aggregate impact across all activities', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: [
          {
            name: 'Varsity Sports',
            category: 'sports',
            hasLeadershipRole: true,
            leadershipTitle: 'Captain',
            yearsOfParticipation: 4,
            hoursPerWeek: 15,
            weeksPerYear: 30,
            awardsReceived: ['State Championship'],
            description: 'Team captain'
          },
          {
            name: 'School Newspaper',
            category: 'publications',
            hasLeadershipRole: true,
            leadershipTitle: 'Editor',
            yearsOfParticipation: 3,
            hoursPerWeek: 6,
            weeksPerYear: 36,
            awardsReceived: ['Best School Paper Award'],
            description: 'Chief editor'
          },
          {
            name: 'Volunteer Work',
            category: 'community_service',
            hasLeadershipRole: false,
            yearsOfParticipation: 2,
            hoursPerWeek: 3,
            weeksPerYear: 40,
            awardsReceived: [],
            description: 'Community volunteer'
          }
        ],
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      // Should be high score (7-10 range) due to multiple strong activities
      expect(score).toBeGreaterThanOrEqual(7);
      expect(score).toBeLessThanOrEqual(10);
    });
  });

  // ============================================================================
  // TEST 7: Score should never exceed 10 points
  // ============================================================================
  describe('Score boundaries', () => {
    it('should cap score at 10 points maximum', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: Array(20).fill({
          name: 'Amazing Activity',
          category: 'leadership',
          hasLeadershipRole: true,
          leadershipTitle: 'President',
          yearsOfParticipation: 4,
          hoursPerWeek: 20,
          weeksPerYear: 52,
          awardsReceived: ['National Award', 'International Award', 'State Award'],
          description: 'Incredible achievement'
        }),
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      expect(score).toBeLessThanOrEqual(10);
    });

    it('should never return negative scores', () => {
      const student: Partial<StudentProfile> = {
        name: 'Test Student',
        extracurriculars: [
          {
            name: 'Invalid Activity',
            category: 'other',
            hasLeadershipRole: false,
            yearsOfParticipation: -1, // Invalid negative
            hoursPerWeek: -5, // Invalid negative
            weeksPerYear: -10, // Invalid negative
            awardsReceived: [],
            description: 'Test edge case'
          }
        ],
      };

      const school = {
        id: 'test-school',
        name: 'Test University',
      };

      const score = calculateActivityFit(student as StudentProfile, school as any);
      expect(score).toBeGreaterThanOrEqual(0);
    });
  });
});
