import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { School } from '../../../types/School.types';
import type { StudentProfile } from '../../../types/StudentProfile.types';
import {
  mockStudent9thGrade,
  mockStudent11thGradeIndia,
  mockReachSchool,
  mockMatchSchool,
  mockSafetySchool,
} from './fixtures/goalTestData';

const mockClassifySchool = vi.fn();
const mockFindSimilarSchools = vi.fn();
const mockConvertGradeToGPA = vi.fn();
const mockCalculateRequirements = vi.fn();
const mockAnalyzeGaps = vi.fn();

vi.mock('../../classification/classifySchool', () => ({
  classifySchool: (...args: any[]) => mockClassifySchool(...args),
}));

vi.mock('../../matching/EnhancedMatchingService', () => ({
  EnhancedMatchingService: {
    findSimilarSchools: (...args: any[]) => mockFindSimilarSchools(...args),
  },
}));

vi.mock('../../india/CredentialEvaluationService', () => ({
  CredentialEvaluationService: {
    convertGradeToGPA: (...args: any[]) => mockConvertGradeToGPA(...args),
  },
}));

vi.mock('../GoalReengineeringService', () => ({
  GoalReengineeringService: {
    calculateRequirements: (...args: any[]) => mockCalculateRequirements(...args),
    analyzeGaps: (...args: any[]) => mockAnalyzeGaps(...args),
  },
}));

import { GoalValidationOrchestrator } from '../GoalValidationOrchestrator';

describe('GoalValidationOrchestrator', () => {
  const requirements = {
    academic: { targetGPA: 3.8, targetSAT: 1400, targetACT: 32 },
    confidence: 80,
    source: 'real',
  };

  const gaps = {
    academic: { gpaGap: 0.3, satGap: 100 },
    timeline: { monthsUntilDeadline: 12, monthsUntilTest: 6 },
    confidence: 80,
    source: 'real',
  };

  beforeEach(() => {
    mockClassifySchool.mockReset();
    mockFindSimilarSchools.mockReset();
    mockConvertGradeToGPA.mockReset();
    mockCalculateRequirements.mockReset();
    mockAnalyzeGaps.mockReset();
    mockCalculateRequirements.mockResolvedValue(requirements);
    mockAnalyzeGaps.mockReturnValue(gaps);
    mockFindSimilarSchools.mockResolvedValue([]);
  });

  describe('validateGoal', () => {
    it('should return REACH classification for ambitious goals', async () => {
      mockClassifySchool.mockReturnValue({ category: 'reach' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockReachSchool as School,
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '11th', country: 'US' }
      );

      expect(result.classification).toBe('reach');
    });

    it('should return MATCH classification for realistic goals', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockMatchSchool as School,
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '11th', country: 'US' }
      );

      expect(result.classification).toBe('match');
    });

    it('should return SAFETY classification for conservative goals', async () => {
      mockClassifySchool.mockReturnValue({ category: 'safety' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockSafetySchool as School,
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '11th', country: 'US' }
      );

      expect(result.classification).toBe('safety');
    });

    it('should include grade-aware messaging for 9th graders', async () => {
      mockClassifySchool.mockReturnValue({ category: 'reach' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockReachSchool as School,
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '9th', country: 'US' }
      );

      expect(result.message.tone).toBe('encouraging');
      expect(result.message.emphasizeTimeline).toBe(true);
    });

    it('should include grade-aware messaging for 11th graders', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockMatchSchool as School,
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '11th', country: 'US' }
      );

      expect(result.message.tone).toBe('strategic');
    });

    it('should include India-specific factors when country is India', async () => {
      mockClassifySchool.mockReturnValue({ category: 'reach' });
      mockConvertGradeToGPA.mockReturnValue({ usGpa: 3.5, confidence: 'medium' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockReachSchool as School,
        'Computer Science',
        mockStudent11thGradeIndia as StudentProfile,
        { grade: '11th', country: 'India' }
      );

      expect(result.india).toBeTruthy();
      expect(result.india?.toeflGap).toBeGreaterThan(0);
      expect(result.india?.convertedGPA).toBe(3.5);
    });

    it('should generate action plan with milestones', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockMatchSchool as School,
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '10th', country: 'US' }
      );

      expect(result.actionPlan?.milestones.length).toBeGreaterThan(0);
      expect(result.firstAction).toBeTruthy();
    });

    it('should find alternatives for REACH schools', async () => {
      mockClassifySchool.mockReturnValue({ category: 'reach' });
      mockFindSimilarSchools.mockResolvedValue([mockMatchSchool]);

      const result = await GoalValidationOrchestrator.validateGoal(
        mockReachSchool as School,
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '11th', country: 'US' }
      );

      expect(mockFindSimilarSchools).toHaveBeenCalled();
      expect(result.alternatives.length).toBeGreaterThan(0);
    });
  });

  describe('validateMultipleGoals', () => {
    it('should validate multiple schools in parallel', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });

      const results = await GoalValidationOrchestrator.validateMultipleGoals(
        [mockMatchSchool as School, mockSafetySchool as School],
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '10th', country: 'US' }
      );

      expect(results).toHaveLength(2);
    });

    it('should handle partial failures gracefully', async () => {
      mockClassifySchool.mockReturnValue({ category: 'reach' });
      mockCalculateRequirements
        .mockRejectedValueOnce(new Error('Failed to load requirements'))
        .mockResolvedValueOnce(requirements);

      const results = await GoalValidationOrchestrator.validateMultipleGoals(
        [mockReachSchool as School, mockMatchSchool as School],
        'Computer Science',
        mockStudent9thGrade as StudentProfile,
        { grade: '11th', country: 'US' }
      );

      expect(results).toHaveLength(2);
      expect(results[0].classification).toBe('reach');
    });
  });

  describe('validateIndiaFactors', () => {
    it('should calculate TOEFL gap correctly', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });
      mockConvertGradeToGPA.mockReturnValue({ usGpa: 3.5, confidence: 'medium' });

      const profile = {
        ...mockStudent11thGradeIndia,
        toeflScore: 90,
      };

      const result = await GoalValidationOrchestrator.validateGoal(
        mockMatchSchool as School,
        'Computer Science',
        profile as StudentProfile,
        { grade: '11th', country: 'India' }
      );

      expect(result.india?.toeflGap).toBe(10);
    });

    it('should convert CBSE percentage to US GPA', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });
      mockConvertGradeToGPA.mockReturnValue({ usGpa: 3.6, confidence: 'high' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockMatchSchool as School,
        'Computer Science',
        mockStudent11thGradeIndia as StudentProfile,
        { grade: '11th', country: 'India' }
      );

      expect(result.india?.convertedGPA).toBe(3.6);
    });

    it('should convert ICSE percentage to US GPA', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });
      mockConvertGradeToGPA.mockReturnValue({ usGpa: 3.7, confidence: 'medium' });

      const icseProfile = {
        ...mockStudent11thGradeIndia,
        indianBoardSystem: 'ICSE',
        indianPercentage: 88,
      };

      const result = await GoalValidationOrchestrator.validateGoal(
        mockMatchSchool as School,
        'Computer Science',
        icseProfile as StudentProfile,
        { grade: '11th', country: 'India' }
      );

      expect(result.india?.convertedGPA).toBe(3.7);
    });

    it('should identify required documents', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });
      mockConvertGradeToGPA.mockReturnValue({ usGpa: 3.6, confidence: 'medium' });

      const result = await GoalValidationOrchestrator.validateGoal(
        mockMatchSchool as School,
        'Computer Science',
        mockStudent11thGradeIndia as StudentProfile,
        { grade: '11th', country: 'India' }
      );

      expect(result.india?.documentsNeeded.length).toBeGreaterThan(0);
    });

    it('should calculate international-friendly score', async () => {
      mockClassifySchool.mockReturnValue({ category: 'match' });
      mockConvertGradeToGPA.mockReturnValue({ usGpa: 3.6, confidence: 'medium' });

      const result = await GoalValidationOrchestrator.validateGoal(
        { ...mockMatchSchool, internationalStudentPercent: 20 } as School,
        'Computer Science',
        mockStudent11thGradeIndia as StudentProfile,
        { grade: '11th', country: 'India' }
      );

      expect(result.india?.internationalFriendlyScore).toBeGreaterThan(0);
    });
  });
});
