/**
 * Activity Boost Tests
 *
 * Tests for activity boost calculation in admission probability.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateActivityBoost,
  ACTIVITY_BOOST_TIERS,
  MAX_ACTIVITY_BOOST,
  type ActivityBoostResult,
} from '../utils/activityBoost';
import type { Activity } from '../../activities/types/Activity.types';
import { ActivityCategory } from '../../activities/types/Activity.types';

describe('calculateActivityBoost', () => {
  describe('Zero boost scenarios', () => {
    it('should return zero boost for undefined activities', () => {
      const result = calculateActivityBoost(undefined);
      expect(result.boost).toBe(0);
      expect(result.tier).toBe(4);
      expect(result.activitiesAnalyzed).toBe(0);
      expect(result.explanation).toContain('No activities provided');
    });

    it('should return zero boost for null activities', () => {
      const result = calculateActivityBoost(null as any);
      expect(result.boost).toBe(0);
      expect(result.tier).toBe(4);
      expect(result.activitiesAnalyzed).toBe(0);
    });

    it('should return zero boost for empty array', () => {
      const result = calculateActivityBoost([]);
      expect(result.boost).toBe(0);
      expect(result.tier).toBe(4);
      expect(result.activitiesAnalyzed).toBe(0);
    });
  });

  describe('Tier 1 boost (>=80 score)', () => {
    it('should return Tier 1 boost for exceptional activities', () => {
      const activities: Activity[] = [
        {
          id: '1',
          name: 'Research Project',
          category: ActivityCategory.RESEARCH,
          hoursPerWeek: 15,
          weeksPerYear: 40,
          yearsOfParticipation: 3,
          hasLeadershipRole: true,
          leadershipTitle: 'Lead Researcher',
          awardsReceived: ['National Science Fair Winner'],
          peopleImpacted: 1000,
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
      ];

      const result = calculateActivityBoost(activities);
      expect(result.tier).toBe(1);
      expect(result.boost).toBe(ACTIVITY_BOOST_TIERS.TIER_1.boost);
      expect(result.averageImpactScore).toBeGreaterThanOrEqual(80);
      expect(result.activitiesAnalyzed).toBe(1);
      expect(result.explanation).toContain('Tier 1');
    });
  });

  describe('Tier 2 boost (>=60 score)', () => {
    it('should return Tier 2 boost for strong activities', () => {
      const activities: Activity[] = [
        {
          id: '1',
          name: 'Community Service Organization',
          category: ActivityCategory.COMMUNITY_SERVICE,
          hoursPerWeek: 12,
          weeksPerYear: 40,
          yearsOfParticipation: 2,
          hasLeadershipRole: true,
          leadershipTitle: 'Director',
          awardsReceived: ['Regional Recognition'],
          peopleImpacted: 200,
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
      ];

      const result = calculateActivityBoost(activities);
      expect(result.tier).toBe(2);
      expect(result.boost).toBe(ACTIVITY_BOOST_TIERS.TIER_2.boost);
      expect(result.averageImpactScore).toBeGreaterThanOrEqual(60);
      expect(result.averageImpactScore).toBeLessThan(80);
    });
  });

  describe('Tier 3 boost (>=40 score)', () => {
    it('should return Tier 3 boost for moderate activities', () => {
      const activities: Activity[] = [
        {
          id: '1',
          name: 'Student Government',
          category: ActivityCategory.STUDENT_GOVERNMENT,
          hoursPerWeek: 10,
          weeksPerYear: 40,
          yearsOfParticipation: 2,
          hasLeadershipRole: true,
          leadershipTitle: 'Vice President',
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
      ];

      const result = calculateActivityBoost(activities);
      expect(result.tier).toBe(3);
      expect(result.boost).toBe(ACTIVITY_BOOST_TIERS.TIER_3.boost);
      expect(result.averageImpactScore).toBeGreaterThanOrEqual(40);
      expect(result.averageImpactScore).toBeLessThan(60);
    });
  });

  describe('Tier 4 boost (<40 score)', () => {
    it('should return Tier 4 boost for minimal activities', () => {
      const activities: Activity[] = [
        {
          id: '1',
          name: 'Club Member',
          category: ActivityCategory.ACADEMIC_CLUBS,
          hoursPerWeek: 2,
          weeksPerYear: 10,
          yearsOfParticipation: 1,
          hasLeadershipRole: false,
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
      ];

      const result = calculateActivityBoost(activities);
      expect(result.tier).toBe(4);
      expect(result.boost).toBe(0);
      expect(result.averageImpactScore).toBeLessThan(40);
    });
  });

  describe('Maximum boost cap', () => {
    it('should cap boost at maximum (18%)', () => {
      // Create multiple exceptional activities that would exceed cap
      const activities: Activity[] = [
        {
          id: '1',
          name: 'Research Project 1',
          category: ActivityCategory.RESEARCH,
          hoursPerWeek: 20,
          weeksPerYear: 40,
          yearsOfParticipation: 4,
          hasLeadershipRole: true,
          leadershipTitle: 'Founder',
          awardsReceived: ['International Award'],
          peopleImpacted: 5000,
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
        {
          id: '2',
          name: 'Research Project 2',
          category: ActivityCategory.RESEARCH,
          hoursPerWeek: 20,
          weeksPerYear: 40,
          yearsOfParticipation: 4,
          hasLeadershipRole: true,
          leadershipTitle: 'Founder',
          awardsReceived: ['International Award'],
          peopleImpacted: 5000,
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
      ];

      const result = calculateActivityBoost(activities);
      expect(result.boost).toBeLessThanOrEqual(MAX_ACTIVITY_BOOST);
    });
  });

  describe('Activity format normalization', () => {
    it('should handle ecDepth format', () => {
      const ecDepthActivities = [
        {
          name: 'Debate Team',
          category: 'Debate',
          level: 'Captain',
          years: 3,
          hours: '10',
        },
      ];

      const result = calculateActivityBoost(ecDepthActivities);
      expect(result.activitiesAnalyzed).toBeGreaterThan(0);
      expect(result.boost).toBeGreaterThanOrEqual(0);
    });

    it('should handle extracurriculars format', () => {
      const extracurriculars = [
        {
          name: 'Student Council',
          category: 'Student Government',
          hasLeadershipRole: true,
          leadershipTitle: 'President',
          yearsOfParticipation: 2,
          hoursPerWeek: 8,
          weeksPerYear: 40,
        },
      ];

      const result = calculateActivityBoost(extracurriculars);
      expect(result.activitiesAnalyzed).toBeGreaterThan(0);
    });

    it('should handle malformed activity data gracefully', () => {
      const malformed = [
        { invalid: 'data' },
        { name: null },
        { name: '' },
      ];

      const result = calculateActivityBoost(malformed);
      // Should not throw, should return zero or minimal boost
      expect(result.boost).toBeGreaterThanOrEqual(0);
      expect(result.boost).toBeLessThanOrEqual(MAX_ACTIVITY_BOOST);
    });
  });

  describe('Multiple activities averaging', () => {
    it('should average scores across multiple activities', () => {
      const activities: Activity[] = [
        {
          id: '1',
          name: 'High Impact Activity',
          category: ActivityCategory.RESEARCH,
          hoursPerWeek: 20,
          weeksPerYear: 40,
          yearsOfParticipation: 4,
          hasLeadershipRole: true,
          leadershipTitle: 'Founder',
          peopleImpacted: 1000,
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
        {
          id: '2',
          name: 'Low Impact Activity',
          category: ActivityCategory.SPORTS,
          hoursPerWeek: 2,
          weeksPerYear: 10,
          yearsOfParticipation: 1,
          hasLeadershipRole: false,
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
      ];

      const result = calculateActivityBoost(activities);
      expect(result.activitiesAnalyzed).toBe(2);
      // Average should be between high and low
      expect(result.averageImpactScore).toBeGreaterThan(0);
      expect(result.averageImpactScore).toBeLessThan(100);
    });
  });

  describe('Explanation generation', () => {
    it('should include activity count and score in explanation', () => {
      const activities: Activity[] = [
        {
          id: '1',
          name: 'Test Activity',
          category: ActivityCategory.COMMUNITY_SERVICE,
          hoursPerWeek: 10,
          weeksPerYear: 40,
          yearsOfParticipation: 2,
          hasLeadershipRole: true,
          createdDate: new Date().toISOString(),
          lastUpdatedDate: new Date().toISOString(),
        },
      ];

      const result = calculateActivityBoost(activities);
      expect(result.explanation).toContain('activity');
      expect(result.explanation).toContain(String(result.activitiesAnalyzed));
      expect(result.explanation).toContain('Tier');
    });
  });
});
