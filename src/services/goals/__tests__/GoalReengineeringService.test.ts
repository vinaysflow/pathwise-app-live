import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { School } from '../../../types/School.types';
import type { StudentProfile } from '../../../types/StudentProfile.types';

const mockGetAcademicData = vi.fn();
const mockGetProgramData = vi.fn();

vi.mock('../../data/SmartDataAggregator', () => ({
  SmartDataAggregator: {
    getAcademicData: (...args: any[]) => mockGetAcademicData(...args),
    getProgramData: (...args: any[]) => mockGetProgramData(...args),
  },
}));

vi.mock('../../../utils/monitoring', () => ({
  logError: vi.fn(),
}));

import { GoalReengineeringService } from '../GoalReengineeringService';

describe('GoalReengineeringService', () => {
  const baseSchool: School = {
    name: 'Test University',
    location: 'Test City, ST',
  } as School;

  beforeEach(() => {
    mockGetAcademicData.mockReset();
    mockGetProgramData.mockReset();
  });

  describe('calculateRequirements', () => {
    it('should return GPA requirements from school data', async () => {
      mockGetAcademicData.mockReturnValue({
        gpa75: 3.8,
        gpa25: 3.5,
        sat75: 1400,
        sat25: 1200,
        confidence: 80,
        source: 'real',
      });
      mockGetProgramData.mockReturnValue({ programs: [] });

      const requirements = await GoalReengineeringService.calculateRequirements(
        baseSchool,
        'Computer Science',
        'US'
      );

      expect(requirements.academic.targetGPA).toBe(3.8);
    });

    it('should return SAT requirements from school data', async () => {
      mockGetAcademicData.mockReturnValue({
        gpa75: 3.8,
        gpa25: 3.5,
        sat75: 1450,
        sat25: 1250,
        confidence: 80,
        source: 'real',
      });
      mockGetProgramData.mockReturnValue({ programs: [] });

      const requirements = await GoalReengineeringService.calculateRequirements(
        baseSchool,
        'Computer Science',
        'US'
      );

      expect(requirements.academic.targetSAT).toBe(1450);
    });

    it('should handle missing school data with defaults', async () => {
      mockGetAcademicData.mockReturnValue({
        gpa75: null,
        gpa25: null,
        sat75: null,
        sat25: null,
        confidence: 10,
        source: 'default',
      });
      mockGetProgramData.mockReturnValue({ programs: [] });

      const requirements = await GoalReengineeringService.calculateRequirements(
        baseSchool,
        'Computer Science',
        'US'
      );

      expect(requirements.academic.targetGPA).toBe(3.5);
      expect(requirements.academic.targetSAT).toBe(1200);
    });
  });

  describe('analyzeGaps', () => {
    it('should calculate GPA gap correctly', () => {
      const gaps = GoalReengineeringService.analyzeGaps(
        { gpa: 3.4, satScore: 1200, grade: '11th' } as StudentProfile,
        {
          academic: { targetGPA: 3.8, targetSAT: 1400 },
          confidence: 80,
          source: 'real',
        },
        true
      );

      expect(gaps.academic?.gpaGap).toBeCloseTo(0.4, 2);
    });

    it('should calculate SAT gap correctly', () => {
      const gaps = GoalReengineeringService.analyzeGaps(
        { gpa: 3.6, satScore: 1200, grade: '11th' } as StudentProfile,
        {
          academic: { targetGPA: 3.7, targetSAT: 1400 },
          confidence: 80,
          source: 'real',
        },
        true
      );

      expect(gaps.academic?.satGap).toBe(200);
    });

    it('should return no gaps when student exceeds requirements', () => {
      const gaps = GoalReengineeringService.analyzeGaps(
        { gpa: 4.0, satScore: 1500, grade: '11th' } as StudentProfile,
        {
          academic: { targetGPA: 3.6, targetSAT: 1300 },
          confidence: 80,
          source: 'real',
        },
        true
      );

      expect((gaps.academic?.gpaGap || 0)).toBeLessThanOrEqual(0);
      expect((gaps.academic?.satGap || 0)).toBeLessThanOrEqual(0);
    });
  });

  describe('generateActionPlan', () => {
    it('should prioritize largest gaps first', () => {
      const gaps = GoalReengineeringService.analyzeGaps(
        { gpa: 3.2, satScore: 1100, grade: '11th' } as StudentProfile,
        {
          academic: { targetGPA: 3.8, targetSAT: 1400 },
          confidence: 90,
          source: 'real',
        },
        true
      );

      const actionPlan = GoalReengineeringService.generateActionPlan(
        gaps,
        {
          academic: { targetGPA: 3.8, targetSAT: 1400, targetACT: 32 },
          confidence: 90,
          source: 'real',
        },
        { grade: '11th' } as StudentProfile,
        true
      );

      expect(actionPlan.items.length).toBeGreaterThan(0);
      expect(actionPlan.items[0].category).toBe('academic');
    });

    it('should include grade-appropriate actions', () => {
      const gaps = GoalReengineeringService.analyzeGaps(
        { gpa: 3.6, satScore: 1200, grade: '9th' } as StudentProfile,
        {
          academic: { targetGPA: 3.9, targetSAT: 1400 },
          confidence: 90,
          source: 'real',
        },
        true
      );

      const actionPlan = GoalReengineeringService.generateActionPlan(
        gaps,
        {
          academic: { targetGPA: 3.9, targetSAT: 1400, targetACT: 32 },
          confidence: 90,
          source: 'real',
        },
        { grade: '9th' } as StudentProfile,
        true
      );

      const satItem = actionPlan.items.find((item) => item.category === 'test-prep');
      expect(satItem?.gradeLevel).toBe('10th');
    });

    it('should include timeline for improvement', () => {
      const gaps = GoalReengineeringService.analyzeGaps(
        { gpa: 3.4, satScore: 1200, grade: '10th' } as StudentProfile,
        {
          academic: { targetGPA: 3.8, targetSAT: 1400 },
          confidence: 80,
          source: 'real',
        },
        true
      );

      expect(gaps.timeline.monthsUntilDeadline).toBeGreaterThan(0);
      expect(gaps.timeline.monthsUntilTest).toBeGreaterThan(0);
    });
  });
});
