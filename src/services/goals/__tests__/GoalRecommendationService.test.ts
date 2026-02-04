import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { StudentGoal } from '../../../types/GoalTypes';
import type { StudentProfile } from '../../../types/StudentProfile.types';
import type { School } from '../../../types/School.types';
import {
  mockMatchSchool,
  mockSafetySchool,
  mockReachSchool,
} from './fixtures/goalTestData';

const mockGetAcademicData = vi.fn();

vi.mock('../../data/SmartDataAggregator', () => ({
  SmartDataAggregator: {
    getAcademicData: (...args: any[]) => mockGetAcademicData(...args),
  },
}));

vi.mock('../../../utils/monitoring', () => ({
  logError: vi.fn(),
}));

import { GoalRecommendationService } from '../GoalRecommendationService';

describe('GoalRecommendationService', () => {
  const baseGoal: StudentGoal = {
    id: 'goal-1',
    userId: 'test-user-id',
    targetSchoolId: '123456',
    targetSchoolName: 'State University',
    targetMajor: 'Computer Science',
    priority: 'target',
    gradeWhenSet: '11th',
    country: 'US',
    isLocked: false,
    isPrimary: true,
    requirements: {
      academic: {
        targetGPA: 3.6,
        targetSAT: 1300,
      },
      confidence: 80,
      source: 'real',
    },
    gaps: {
      academic: { gpaGap: 0.2, satGap: 80 },
      timeline: { monthsUntilDeadline: 12, monthsUntilTest: 6 },
      confidence: 80,
      source: 'real',
    },
    actionPlan: {
      items: [],
      confidence: 80,
      source: 'data-driven',
    },
    progress: {
      milestonesCompleted: [],
      lastUpdated: new Date().toISOString(),
      completionPercentage: 0,
    },
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const profile: StudentProfile = {
    gpa: 3.5,
    satScore: 1250,
    major: 'Computer Science',
  };

  beforeEach(() => {
    mockGetAcademicData.mockReset();
  });

  describe('getRecommendedSchools', () => {
    it('should return recommended schools when requirements exist', async () => {
      mockGetAcademicData.mockImplementation((school: School) => ({
        gpa75: school.gpa75 || 3.6,
        sat75: school.sat75 || 1300,
      }));

      const schools = [
        { ...mockMatchSchool, strengths: ['Computer Science'] } as School,
        { ...mockSafetySchool, strengths: ['History'] } as School,
        { ...mockReachSchool, strengths: ['Computer Science'] } as School,
      ];

      const results = await GoalRecommendationService.getRecommendedSchools(
        baseGoal,
        schools,
        profile
      );

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].matchScore).toBeGreaterThan(0);
    });

    it('should return empty array when no requirements exist', async () => {
      const results = await GoalRecommendationService.getRecommendedSchools(
        { ...baseGoal, requirements: undefined },
        [mockMatchSchool as School],
        profile
      );

      expect(results).toEqual([]);
    });
  });

  describe('getActionRecommendations', () => {
    it('should include GPA and SAT recommendations', () => {
      const actions = GoalRecommendationService.getActionRecommendations(baseGoal, profile);

      expect(actions.some((action) => action.id === 'gpa-improvement')).toBe(true);
      expect(actions.some((action) => action.id === 'sat-prep')).toBe(true);
    });
  });

  describe('getSimilarGoals', () => {
    it('should return similar goals based on priority and major', () => {
      const goals: StudentGoal[] = [
        baseGoal,
        {
          ...baseGoal,
          id: 'goal-2',
          targetSchoolName: 'Another School',
          priority: 'target',
          targetMajor: 'Computer Science',
        },
        {
          ...baseGoal,
          id: 'goal-3',
          targetSchoolName: 'Different Major',
          targetMajor: 'History',
        },
      ];

      const similar = GoalRecommendationService.getSimilarGoals(baseGoal, goals);
      expect(similar.length).toBeGreaterThan(0);
      expect(similar[0].id).toBe('goal-2');
    });
  });
});
