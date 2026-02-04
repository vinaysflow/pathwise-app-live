/**
 * Outcome Service Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OutcomeService } from '../OutcomeService';
import type { ProfileSnapshot, AdmissionDecision } from '../types/Outcome.types';

describe('OutcomeService', () => {
  const userId = 'test-user-123';
  const profileSnapshot: ProfileSnapshot = {
    gpa: 3.7,
    satScore: 1400,
    major: 'Computer Science',
  };

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  describe('recordOutcome', () => {
    it('should record an outcome', () => {
      const outcome = OutcomeService.recordOutcome(
        userId,
        'school-1',
        'Test University',
        'accepted',
        profileSnapshot
      );

      expect(outcome.id).toBeTruthy();
      expect(outcome.userId).toBe(userId);
      expect(outcome.schoolId).toBe('school-1');
      expect(outcome.decision).toBe('accepted');
    });

    it('should store outcome in localStorage', () => {
      OutcomeService.recordOutcome(
        userId,
        'school-1',
        'Test University',
        'accepted',
        profileSnapshot
      );

      const outcomes = OutcomeService.getUserOutcomes(userId);
      expect(outcomes).toHaveLength(1);
      expect(outcomes[0].schoolId).toBe('school-1');
    });
  });

  describe('getUserOutcomes', () => {
    it('should return empty array for user with no outcomes', () => {
      const outcomes = OutcomeService.getUserOutcomes(userId);
      expect(outcomes).toHaveLength(0);
    });

    it('should return all outcomes for a user', () => {
      OutcomeService.recordOutcome(userId, 'school-1', 'School 1', 'accepted', profileSnapshot);
      OutcomeService.recordOutcome(userId, 'school-2', 'School 2', 'rejected', profileSnapshot);

      const outcomes = OutcomeService.getUserOutcomes(userId);
      expect(outcomes).toHaveLength(2);
    });
  });

  describe('getSchoolOutcome', () => {
    it('should return outcome for specific school', () => {
      OutcomeService.recordOutcome(userId, 'school-1', 'School 1', 'accepted', profileSnapshot);

      const outcome = OutcomeService.getSchoolOutcome(userId, 'school-1');
      expect(outcome).toBeTruthy();
      expect(outcome?.schoolId).toBe('school-1');
    });

    it('should return null if no outcome for school', () => {
      const outcome = OutcomeService.getSchoolOutcome(userId, 'school-999');
      expect(outcome).toBeNull();
    });
  });

  describe('deleteOutcome', () => {
    it('should delete an outcome', () => {
      const outcome = OutcomeService.recordOutcome(
        userId,
        'school-1',
        'School 1',
        'accepted',
        profileSnapshot
      );

      const deleted = OutcomeService.deleteOutcome(userId, outcome.id);
      expect(deleted).toBe(true);

      const outcomes = OutcomeService.getUserOutcomes(userId);
      expect(outcomes).toHaveLength(0);
    });
  });

  describe('getSchoolStats', () => {
    it('should return stats for a school', () => {
      OutcomeService.recordOutcome(userId, 'school-1', 'School 1', 'accepted', profileSnapshot);
      OutcomeService.recordOutcome('user-2', 'school-1', 'School 1', 'rejected', profileSnapshot);

      const stats = OutcomeService.getSchoolStats('school-1');
      expect(stats).toBeTruthy();
      expect(stats?.totalReports).toBe(2);
      expect(stats?.accepted).toBe(1);
      expect(stats?.rejected).toBe(1);
    });
  });

  describe('exportOutcomes', () => {
    it('should export outcomes as JSON', () => {
      OutcomeService.recordOutcome(userId, 'school-1', 'School 1', 'accepted', profileSnapshot);

      const exported = OutcomeService.exportOutcomes(userId);
      const parsed = JSON.parse(exported);

      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed).toHaveLength(1);
    });
  });
});
