import { describe, it, expect, vi, afterEach } from 'vitest';

// Mock Supabase to prevent real DB calls
vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => ({ data: null, error: null }) }) }) }),
  },
}));

import { ContextAssemblerService } from '../ContextAssemblerService';

describe('ContextAssemblerService.fetchExplorationContext', () => {
  afterEach(() => {
    localStorage.removeItem('pathwise-underclassmen_assessment_results');
    localStorage.removeItem('underclassmen_assessment_results');
  });

  it('returns undefined when no assessment data exists', async () => {
    const result = await (ContextAssemblerService as any).fetchExplorationContext('test-user');
    expect(result).toBeUndefined();
  });

  it('maps MicroAssessmentResult fields correctly', async () => {
    const mockAssessment = {
      grade: 9,
      overallScore: 72,
      strengths: ['Strong math foundation', 'Good study habits'],
      weaknesses: ['Limited extracurriculars', 'No test prep started'],
      careerMajor: {
        interests: ['Science', 'Technology'],
        careerPathways: ['Engineering'],
        score: 55,
      },
      activities: {
        recommendations: ['Join robotics club', 'Start community service'],
        activityStrategy: ['Focus on leadership roles'],
        score: 65,
      },
      academicReadiness: { score: 70 },
      testPrep: { score: 60 },
      collegeReadiness: { score: 50 },
      actionPlan: [],
      timeline: [],
    };

    localStorage.setItem('pathwise-underclassmen_assessment_results', JSON.stringify(mockAssessment));

    const result = await (ContextAssemblerService as any).fetchExplorationContext('test-user');

    expect(result).toBeDefined();
    expect(result.assessmentCompleted).toBe(true);
    expect(result.riasecScores).toBeUndefined();
    expect(result.topInterests).toContain('Science');
    expect(result.topInterests).toContain('Technology');
    expect(result.topInterests).toContain('Engineering');
    expect(result.explorationProfile.strengthAreas).toContain('Strong math foundation');
    expect(result.explorationProfile.growthAreas).toContain('Limited extracurriculars');
    expect(result.explorationProfile.suggestedActivities).toContain('Join robotics club');
  });

  it('handles malformed data gracefully', async () => {
    localStorage.setItem('pathwise-underclassmen_assessment_results', '{"garbage": true}');
    const result = await (ContextAssemblerService as any).fetchExplorationContext('test-user');
    // Should return something (assessmentCompleted: true) since the key exists
    // but with empty arrays, not throw
    expect(result?.assessmentCompleted).toBe(true);
    expect(result?.topInterests).toEqual([]);
  });

  it('handles invalid JSON gracefully', async () => {
    localStorage.setItem('pathwise-underclassmen_assessment_results', 'not json');
    const result = await (ContextAssemblerService as any).fetchExplorationContext('test-user');
    expect(result).toBeUndefined();
  });
});
