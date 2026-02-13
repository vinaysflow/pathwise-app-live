import { describe, it, expect } from 'vitest';
import type {
  CounselorClientContext,
  InteractionSignals,
  CounselorMessageMetadata,
} from '../contracts/CounselorContract';
import { getMockCounselorContext } from '../contracts/CounselorContract';

describe('CounselorContract', () => {
  it('CounselorClientContext with ONLY original fields compiles (regression)', () => {
    // If this stops compiling, a required field was accidentally added
    const ctx: CounselorClientContext = {
      studentContext: {
        grade: 11,
        gradeLevel: 'junior',
        gpaRange: [3.5, 4.0],
        testScoreRange: { sat: [1350, 1450] },
        testType: 'SAT',
        state: 'CA',
        residencyCountry: 'US',
        majorInterests: ['CS'],
        budget: 50000,
        firstGeneration: false,
        internationalStatus: false,
        educationSystem: 'US',
        disabilityStatus: false,
        iepActive: false,
        accommodations: null,
      },
      applicationState: {
        totalApplications: 1,
        submittedCount: 0,
        reachCount: 1,
        matchCount: 0,
        safetyCount: 0,
        portfolioBalanceScore: 50,
        upcomingDeadlines: [],
        essaysInProgress: [],
      },
    };

    expect(ctx.studentContext.grade).toBe(11);
    // V2 fields should be undefined when not provided
    expect(ctx.explorationContext).toBeUndefined();
    expect(ctx.matchingIntelligence).toBeUndefined();
    expect(ctx.goalProgress).toBeUndefined();
    expect(ctx.scholarshipContext).toBeUndefined();
    expect(ctx.narrativeContext).toBeUndefined();
    expect(ctx.graphSummary).toBeUndefined();
  });

  it('CounselorClientContext with all new optional fields compiles', () => {
    const ctx: CounselorClientContext = {
      studentContext: {
        grade: 10,
        gradeLevel: 'sophomore',
        gpaRange: [3.0, 3.5],
        testScoreRange: null,
        testType: null,
        state: 'NY',
        residencyCountry: 'US',
        majorInterests: ['Biology'],
        budget: null,
        firstGeneration: true,
        internationalStatus: false,
        educationSystem: 'US',
        disabilityStatus: false,
        iepActive: false,
        accommodations: null,
      },
      applicationState: {
        totalApplications: 0,
        submittedCount: 0,
        reachCount: 0,
        matchCount: 0,
        safetyCount: 0,
        portfolioBalanceScore: 0,
        upcomingDeadlines: [],
        essaysInProgress: [],
      },
      explorationContext: {
        assessmentCompleted: true,
        riasecScores: { R: 5, I: 8, A: 3, S: 6, E: 4, C: 2 },
        topInterests: ['Biology', 'Chemistry'],
        explorationProfile: {
          strengthAreas: ['Science'],
          growthAreas: ['Writing'],
          suggestedActivities: ['Science fair'],
        },
      },
      matchingIntelligence: {
        topSchools: [{
          schoolName: 'MIT',
          schoolId: 'mit-001',
          classification: 'reach',
          fitScore: 85,
          dimensions: { academic: 90, financial: 70 },
          dealBreakers: [],
          explanation: 'Strong STEM fit',
          medianEarnings10yr: 120000,
        }],
        portfolioBalanceScore: 65,
        portfolioGrade: 'B',
      },
      goalProgress: {
        activeGoals: [{
          id: 'g1',
          title: 'Finish SAT prep',
          category: 'testing',
          progress: 60,
          nextAction: 'Complete practice test 3',
          dueDate: '2026-04-01',
        }],
        completedGoalCount: 2,
        stalledGoals: [],
        overallProgress: 45,
      },
      scholarshipContext: {
        matchedCount: 5,
        totalPotentialAid: 25000,
        nearestDeadline: '2026-03-15',
        topMatches: [{
          name: 'STEM Leaders Award',
          amount: 10000,
          deadline: '2026-03-15',
          matchScore: 92,
        }],
      },
      narrativeContext: {
        positioningStatement: 'A first-gen student passionate about biotech',
        themes: ['first-generation', 'STEM', 'community service'],
        gradeWhenCreated: 10,
      },
      graphSummary: {
        engagementScore: 78,
        lastCounselorAt: '2026-02-08T10:00:00Z',
        topicsDiscussed: ['testing', 'school research'],
        procrastinationSignals: [],
        nudgePreference: 'gentle',
        interactionCount: 12,
      },
    };

    expect(ctx.explorationContext?.assessmentCompleted).toBe(true);
    expect(ctx.matchingIntelligence?.topSchools).toHaveLength(1);
    expect(ctx.goalProgress?.overallProgress).toBe(45);
    expect(ctx.scholarshipContext?.matchedCount).toBe(5);
    expect(ctx.narrativeContext?.themes).toContain('STEM');
    expect(ctx.graphSummary?.nudgePreference).toBe('gentle');
  });

  it('InteractionSignals interface shape validates', () => {
    const signals: InteractionSignals = {
      engagementQuality: 'high',
      topicsCovered: ['essay review', 'school list'],
      behavioralObservations: ['asked follow-up questions'],
      messageCount: 8,
    };

    expect(signals.engagementQuality).toBe('high');
    expect(signals.topicsCovered).toHaveLength(2);
    expect(signals.behavioralObservations).toHaveLength(1);
    expect(signals.messageCount).toBe(8);

    // Verify it can be assigned to CounselorMessageMetadata
    const metadata: CounselorMessageMetadata = {
      interactionSignals: signals,
    };
    expect(metadata.interactionSignals).toBe(signals);
  });

  it('getMockCounselorContext() returns valid data (no breaking changes)', () => {
    const ctx = getMockCounselorContext();

    // Original fields are present
    expect(ctx.studentContext).toBeDefined();
    expect(ctx.studentContext.grade).toBe(11);
    expect(ctx.applicationState).toBeDefined();
    expect(ctx.applicationState.totalApplications).toBe(8);
    expect(ctx.behavioralSignals).toBeDefined();
    expect(ctx.behavioralSignals?.engagementLevel).toBe('medium');

    // V2 fields are undefined (mock was not changed)
    expect(ctx.explorationContext).toBeUndefined();
    expect(ctx.matchingIntelligence).toBeUndefined();
    expect(ctx.goalProgress).toBeUndefined();
    expect(ctx.scholarshipContext).toBeUndefined();
    expect(ctx.narrativeContext).toBeUndefined();
    expect(ctx.graphSummary).toBeUndefined();
  });
});
