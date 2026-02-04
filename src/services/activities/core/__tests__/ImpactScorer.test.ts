import { describe, it, expect, beforeEach } from 'vitest';
import { ImpactScorer } from '../ImpactScorer';
import { ActivityCategory } from '../../types/Activity.types';
import type { Activity } from '../../types/Activity.types';

describe('ImpactScorer', () => {
  let scorer: ImpactScorer;

  beforeEach(() => {
    scorer = new ImpactScorer();
  });

  function createActivity(overrides: Partial<Activity> = {}): Activity {
    return {
      id: `test-${Date.now()}-${Math.random()}`,
      name: 'Test Activity',
      category: ActivityCategory.ACADEMIC_CLUBS,
      hoursPerWeek: 5,
      weeksPerYear: 40,
      yearsOfParticipation: 2,
      hasLeadershipRole: false,
      createdDate: new Date().toISOString(),
      lastUpdatedDate: new Date().toISOString(),
      ...overrides,
    };
  }

  // ========== scoreCommitment TESTS ==========
  describe('scoreCommitment', () => {
    it('should return 0 for zero time commitment', () => {
      const activity = createActivity({ hoursPerWeek: 0, weeksPerYear: 0, yearsOfParticipation: 0 });
      expect(scorer.scoreCommitment(activity)).toBe(0);
    });

    it('should return 25 for 10hrs × 40weeks × 2years (800hrs / 3200max)', () => {
      const activity = createActivity({ hoursPerWeek: 10, weeksPerYear: 40, yearsOfParticipation: 2 });
      expect(scorer.scoreCommitment(activity)).toBeCloseTo(25, 0);
    });

    it('should return 50 for 10hrs × 40weeks × 4years (1600hrs)', () => {
      const activity = createActivity({ hoursPerWeek: 10, weeksPerYear: 40, yearsOfParticipation: 4 });
      expect(scorer.scoreCommitment(activity)).toBeCloseTo(50, 0);
    });

    it('should return 100 for max commitment (20hrs × 40weeks × 4years)', () => {
      const activity = createActivity({ hoursPerWeek: 20, weeksPerYear: 40, yearsOfParticipation: 4 });
      expect(scorer.scoreCommitment(activity)).toBe(100);
    });

    it('should cap at 100 for exceeding max hours', () => {
      const activity = createActivity({ hoursPerWeek: 40, weeksPerYear: 52, yearsOfParticipation: 4 });
      expect(scorer.scoreCommitment(activity)).toBe(100);
    });

    it('should handle undefined hoursPerWeek', () => {
      const activity = createActivity({ hoursPerWeek: undefined });
      expect(() => scorer.scoreCommitment(activity)).not.toThrow();
    });

    it('should handle undefined weeksPerYear', () => {
      const activity = createActivity({ weeksPerYear: undefined });
      expect(() => scorer.scoreCommitment(activity)).not.toThrow();
    });

    it('should handle undefined yearsOfParticipation', () => {
      const activity = createActivity({ yearsOfParticipation: undefined });
      expect(() => scorer.scoreCommitment(activity)).not.toThrow();
    });

    it('should handle fractional hours (2.5 hrs/week)', () => {
      const activity = createActivity({ hoursPerWeek: 2.5 });
      expect(scorer.scoreCommitment(activity)).toBeGreaterThan(0);
    });
  });

  // ========== scoreLeadership TESTS ==========
  describe('scoreLeadership', () => {
    it('should return 0 for non-leadership role', () => {
      const activity = createActivity({ hasLeadershipRole: false });
      expect(scorer.scoreLeadership(activity)).toBe(0);
    });

    it('should return 50 for generic leadership with no title', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: undefined });
      expect(scorer.scoreLeadership(activity)).toBe(50);
    });

    it('should return 100 for President', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'President' });
      expect(scorer.scoreLeadership(activity)).toBe(100);
    });

    it('should return 100 for Founder', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'Founder' });
      expect(scorer.scoreLeadership(activity)).toBe(100);
    });

    it('should return 90 for Captain', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'Captain' });
      expect(scorer.scoreLeadership(activity)).toBe(90);
    });

    it('should return 90 for Director', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'Director' });
      expect(scorer.scoreLeadership(activity)).toBe(90);
    });

    it('should return 100 for Vice President (contains "president")', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'Vice President' });
      expect(scorer.scoreLeadership(activity)).toBe(100);
    });

    it('should return 80 for VP', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'VP of Marketing' });
      expect(scorer.scoreLeadership(activity)).toBe(80);
    });

    it('should return 75 for Lead', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'Team Lead' });
      expect(scorer.scoreLeadership(activity)).toBe(75);
    });

    it('should return 75 for Chair', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'Committee Chair' });
      expect(scorer.scoreLeadership(activity)).toBe(75);
    });

    it('should return 70 for Secretary', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'Secretary' });
      expect(scorer.scoreLeadership(activity)).toBe(70);
    });

    it('should return 70 for Officer', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'Club Officer' });
      expect(scorer.scoreLeadership(activity)).toBe(70);
    });

    it('should handle case-insensitive matching (PRESIDENT)', () => {
      const activity = createActivity({ hasLeadershipRole: true, leadershipTitle: 'PRESIDENT' });
      expect(scorer.scoreLeadership(activity)).toBe(100);
    });

    it('should return 0 when hasLeadershipRole is false even with title', () => {
      const activity = createActivity({ hasLeadershipRole: false, leadershipTitle: 'President' });
      expect(scorer.scoreLeadership(activity)).toBe(0);
    });
  });

  // ========== scoreAchievement TESTS ==========
  describe('scoreAchievement', () => {
    it('should return 0 for no awards', () => {
      const activity = createActivity({ awardsReceived: [] });
      expect(scorer.scoreAchievement(activity)).toBe(0);
    });

    it('should return 0 for undefined awards', () => {
      const activity = createActivity({ awardsReceived: undefined });
      expect(scorer.scoreAchievement(activity)).toBe(0);
    });

    it('should return 40 for national award', () => {
      const activity = createActivity({ awardsReceived: ['National Champion'] });
      expect(scorer.scoreAchievement(activity)).toBe(40);
    });

    it('should return 40 for international award', () => {
      const activity = createActivity({ awardsReceived: ['International Science Fair Winner'] });
      expect(scorer.scoreAchievement(activity)).toBe(40);
    });

    it('should return 40 for world award', () => {
      const activity = createActivity({ awardsReceived: ['World Debate Championship'] });
      expect(scorer.scoreAchievement(activity)).toBe(40);
    });

    it('should return 25 for state award', () => {
      const activity = createActivity({ awardsReceived: ['State Championship'] });
      expect(scorer.scoreAchievement(activity)).toBe(25);
    });

    it('should return 25 for regional award', () => {
      const activity = createActivity({ awardsReceived: ['Regional Winner'] });
      expect(scorer.scoreAchievement(activity)).toBe(25);
    });

    it('should return 10 for local/school award', () => {
      const activity = createActivity({ awardsReceived: ['School MVP'] });
      expect(scorer.scoreAchievement(activity)).toBe(10);
    });

    it('should sum multiple awards (National + State = 65)', () => {
      const activity = createActivity({ awardsReceived: ['National Winner', 'State Finalist'] });
      expect(scorer.scoreAchievement(activity)).toBe(65);
    });

    it('should cap at 100', () => {
      const activity = createActivity({ 
        awardsReceived: ['National 1', 'National 2', 'National 3', 'International 1'] 
      });
      expect(scorer.scoreAchievement(activity)).toBeLessThanOrEqual(100);
    });

    it('should handle case-insensitive matching (NATIONAL)', () => {
      const activity = createActivity({ awardsReceived: ['NATIONAL CHAMPION'] });
      expect(scorer.scoreAchievement(activity)).toBe(40);
    });
  });

  // ========== scoreImpact TESTS ==========
  describe('scoreImpact', () => {
    it('should return 0 for no impact data', () => {
      const activity = createActivity({ peopleImpacted: undefined, impactNarrative: undefined });
      expect(scorer.scoreImpact(activity)).toBe(0);
    });

    it('should return 20 for <50 people impacted', () => {
      const activity = createActivity({ peopleImpacted: 25 });
      expect(scorer.scoreImpact(activity)).toBe(20);
    });

    it('should return 40 for 50-99 people impacted', () => {
      const activity = createActivity({ peopleImpacted: 75 });
      expect(scorer.scoreImpact(activity)).toBe(40);
    });

    it('should return 60 for 100-499 people impacted', () => {
      const activity = createActivity({ peopleImpacted: 250 });
      expect(scorer.scoreImpact(activity)).toBe(60);
    });

    it('should return 80 for 500-999 people impacted', () => {
      const activity = createActivity({ peopleImpacted: 750 });
      expect(scorer.scoreImpact(activity)).toBe(80);
    });

    it('should return 100 for 1000+ people impacted', () => {
      const activity = createActivity({ peopleImpacted: 5000 });
      expect(scorer.scoreImpact(activity)).toBe(100);
    });

    it('should return 30 for narrative >50 chars without people count', () => {
      const activity = createActivity({ 
        impactNarrative: 'I organized a community cleanup that improved our local park environment significantly.',
        peopleImpacted: undefined
      });
      expect(scorer.scoreImpact(activity)).toBe(30);
    });

    it('should prefer people count over narrative', () => {
      const activity = createActivity({ peopleImpacted: 1000, impactNarrative: 'Short' });
      expect(scorer.scoreImpact(activity)).toBe(100);
    });

    it('should handle boundary: exactly 50 people', () => {
      const activity = createActivity({ peopleImpacted: 50 });
      expect(scorer.scoreImpact(activity)).toBe(40);
    });

    it('should handle boundary: exactly 100 people', () => {
      const activity = createActivity({ peopleImpacted: 100 });
      expect(scorer.scoreImpact(activity)).toBe(60);
    });

    it('should handle boundary: exactly 500 people', () => {
      const activity = createActivity({ peopleImpacted: 500 });
      expect(scorer.scoreImpact(activity)).toBe(80);
    });

    it('should handle boundary: exactly 1000 people', () => {
      const activity = createActivity({ peopleImpacted: 1000 });
      expect(scorer.scoreImpact(activity)).toBe(100);
    });

    it('should return 0 for short narrative (<50 chars)', () => {
      const activity = createActivity({ impactNarrative: 'Short text', peopleImpacted: undefined });
      expect(scorer.scoreImpact(activity)).toBe(0);
    });
  });

  // ========== getCategoryMultiplier TESTS ==========
  describe('getCategoryMultiplier', () => {
    it('should return 1.5 for RESEARCH', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.RESEARCH)).toBe(1.5);
    });

    it('should return 1.5 for ENTREPRENEURSHIP', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.ENTREPRENEURSHIP)).toBe(1.5);
    });

    it('should return 1.4 for INTERNATIONAL_EXPERIENCE', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.INTERNATIONAL_EXPERIENCE)).toBe(1.4);
    });

    it('should return 1.3 for COMMUNITY_SERVICE', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.COMMUNITY_SERVICE)).toBe(1.3);
    });

    it('should return 1.3 for STUDENT_GOVERNMENT', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.STUDENT_GOVERNMENT)).toBe(1.3);
    });

    it('should return 1.3 for HEALTHCARE_ACTIVITIES', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.HEALTHCARE_ACTIVITIES)).toBe(1.3);
    });

    it('should return 1.2 for DEBATE', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.DEBATE)).toBe(1.2);
    });

    it('should return 1.2 for STEM_COMPETITIONS', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.STEM_COMPETITIONS)).toBe(1.2);
    });

    it('should return 1.2 for ROBOTICS', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.ROBOTICS)).toBe(1.2);
    });

    it('should return 1.0 for SPORTS', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.SPORTS)).toBe(1.0);
    });

    it('should return 1.0 for ACADEMIC_CLUBS', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.ACADEMIC_CLUBS)).toBe(1.0);
    });

    it('should return 1.0 for MUSIC_ARTS', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.MUSIC_ARTS)).toBe(1.0);
    });

    it('should return 1.0 for OTHER', () => {
      expect(scorer.getCategoryMultiplier(ActivityCategory.OTHER)).toBe(1.0);
    });
  });

  // ========== calculateImpactBreakdown TESTS ==========
  describe('calculateImpactBreakdown', () => {
    it('should return complete breakdown with all fields', () => {
      const activity = createActivity({});
      const breakdown = scorer.calculateImpactBreakdown(activity);
      
      expect(breakdown).toHaveProperty('activityId');
      expect(breakdown).toHaveProperty('activityName');
      expect(breakdown).toHaveProperty('commitmentScore');
      expect(breakdown).toHaveProperty('leadershipScore');
      expect(breakdown).toHaveProperty('achievementScore');
      expect(breakdown).toHaveProperty('impactScore');
      expect(breakdown).toHaveProperty('categoryMultiplier');
      expect(breakdown).toHaveProperty('totalScore');
      expect(breakdown).toHaveProperty('explanation');
    });

    it('should calculate totalScore using formula: (C*0.3 + L*0.25 + A*0.25 + I*0.2) * multiplier', () => {
      const activity = createActivity({
        category: ActivityCategory.RESEARCH,
        hoursPerWeek: 20, weeksPerYear: 40, yearsOfParticipation: 4,
        hasLeadershipRole: true, leadershipTitle: 'President',
        awardsReceived: ['National Winner', 'State Winner'],
        peopleImpacted: 1000
      });
      
      const breakdown = scorer.calculateImpactBreakdown(activity);
      expect(breakdown.totalScore).toBe(100); // Capped at 100
    });

    it('should cap totalScore at 100', () => {
      const activity = createActivity({
        category: ActivityCategory.RESEARCH,
        hoursPerWeek: 40, weeksPerYear: 52, yearsOfParticipation: 4,
        hasLeadershipRole: true, leadershipTitle: 'Founder',
        awardsReceived: ['International 1', 'International 2'],
        peopleImpacted: 10000
      });
      
      const breakdown = scorer.calculateImpactBreakdown(activity);
      expect(breakdown.totalScore).toBeLessThanOrEqual(100);
    });

    it('should throw for null activity', () => {
      expect(() => scorer.calculateImpactBreakdown(null as any)).toThrow();
    });

    it('should throw for undefined activity', () => {
      expect(() => scorer.calculateImpactBreakdown(undefined as any)).toThrow();
    });
  });

  // ========== analyzeDepthBreadth TESTS ==========
  describe('analyzeDepthBreadth', () => {
    it('should return zeros for empty activities', () => {
      const analysis = scorer.analyzeDepthBreadth([]);
      expect(analysis.depthScore).toBe(0);
      expect(analysis.breadthScore).toBe(0);
    });

    it('should identify depth-heavy profile', () => {
      const activities = [
        createActivity({ category: ActivityCategory.RESEARCH, hoursPerWeek: 20, yearsOfParticipation: 4 }),
        createActivity({ category: ActivityCategory.RESEARCH, hoursPerWeek: 15, yearsOfParticipation: 3 })
      ];
      const analysis = scorer.analyzeDepthBreadth(activities);
      expect(analysis.balance).toBe('depth-heavy');
    });

    it('should identify breadth-heavy profile', () => {
      const categories = [
        ActivityCategory.SPORTS, ActivityCategory.DEBATE, ActivityCategory.MUSIC_ARTS,
        ActivityCategory.COMMUNITY_SERVICE, ActivityCategory.ROBOTICS, ActivityCategory.WRITING,
        ActivityCategory.RESEARCH, ActivityCategory.STUDENT_GOVERNMENT
      ];
      const activities = categories.map(cat => createActivity({ category: cat, hoursPerWeek: 2 }));
      const analysis = scorer.analyzeDepthBreadth(activities);
      expect(analysis.balance).toBe('breadth-heavy');
      expect(analysis.breadthCategories.length).toBe(8);
    });

    it('should provide recommendation', () => {
      const activities = [createActivity({})];
      const analysis = scorer.analyzeDepthBreadth(activities);
      expect(analysis.recommendation.length).toBeGreaterThan(10);
    });
  });

  // ========== calculateAllImpacts TESTS ==========
  describe('calculateAllImpacts', () => {
    it('should return empty array for empty input', () => {
      expect(scorer.calculateAllImpacts([])).toEqual([]);
    });

    it('should calculate impacts for all activities', () => {
      const activities = [
        createActivity({ name: 'Activity 1' }),
        createActivity({ name: 'Activity 2' }),
        createActivity({ name: 'Activity 3' })
      ];
      const results = scorer.calculateAllImpacts(activities);
      expect(results).toHaveLength(3);
      expect(results[0].activityName).toBe('Activity 1');
      expect(results[1].activityName).toBe('Activity 2');
      expect(results[2].activityName).toBe('Activity 3');
    });
  });
});
