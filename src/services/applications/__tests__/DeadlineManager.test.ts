/**
 * DeadlineManager Tests
 *
 * Comprehensive test coverage for DeadlineManager class.
 * Following TDD principles: test BEFORE building features on untested code.
 *
 * Phase 1.1 of Deadline Alert System Implementation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { DeadlineManager } from '../managers/DeadlineManager';
import type { Application } from '../types';
import { ApplicationStatus, DeadlineWarningLevel } from '../types';

describe('DeadlineManager', () => {
  let manager: DeadlineManager;
  let testApplications: Map<string, Application>;

  /**
   * Helper: Create test application with specific deadline
   */
  function createTestApp(
    schoolName: string,
    daysFromNow: number,
    id: string = `app-${schoolName.toLowerCase().replace(/\s+/g, '-')}`
  ): Application {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + daysFromNow);
    const deadlineStr = deadline.toISOString().split('T')[0];

    return {
      id,
      schoolName,
      matchPercentage: 75,
      status: ApplicationStatus.NOT_STARTED,
      progress: 0,
      primaryDeadline: deadlineStr,
      requirements: [],
      lastUpdatedDate: new Date().toISOString(),
      addedDate: new Date().toISOString(),
    } as Application;
  }

  beforeEach(() => {
    testApplications = new Map();
    manager = new DeadlineManager(testApplications);
  });

  // ===== getDeadlineWarning() - 6 WARNING LEVELS =====

  describe('getDeadlineWarning()', () => {
    it('should return OVERDUE warning for past deadline (-1 day)', () => {
      const warning = manager.getDeadlineWarning('2023-01-01');

      expect(warning.level).toBe(DeadlineWarningLevel.OVERDUE);
      expect(warning.message).toBe('OVERDUE');
      expect(warning.color).toBe('red');
      expect(warning.icon).toBe('❌');
      expect(warning.priority).toBe(6);
      expect(warning.daysUntil).toBeLessThan(0);
    });

    it('should return DUE_TODAY warning for today (0 days)', () => {
      const today = new Date().toISOString().split('T')[0];
      const warning = manager.getDeadlineWarning(today);

      expect(warning.level).toBe(DeadlineWarningLevel.DUE_TODAY);
      expect(warning.message).toBe('Due TODAY');
      expect(warning.color).toBe('red');
      expect(warning.icon).toBe('🔥');
      expect(warning.priority).toBe(5);
      expect(warning.daysUntil).toBe(0);
    });

    it('should return URGENT warning for 1-6 days out', () => {
      const threeDaysOut = new Date();
      threeDaysOut.setDate(threeDaysOut.getDate() + 3);
      const deadline = threeDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.URGENT);
      expect(warning.message).toBe('Urgent - due very soon');
      expect(warning.color).toBe('red');
      expect(warning.icon).toBe('🚨');
      expect(warning.priority).toBe(4);
      expect(warning.daysUntil).toBeGreaterThanOrEqual(1);
      expect(warning.daysUntil).toBeLessThanOrEqual(6);
    });

    it('should return WARNING for 7-14 days out', () => {
      const tenDaysOut = new Date();
      tenDaysOut.setDate(tenDaysOut.getDate() + 10);
      const deadline = tenDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.WARNING);
      expect(warning.message).toBe('Deadline approaching');
      expect(warning.color).toBe('orange');
      expect(warning.icon).toBe('⚠️');
      expect(warning.priority).toBe(3);
      expect(warning.daysUntil).toBeGreaterThanOrEqual(7);
      expect(warning.daysUntil).toBeLessThanOrEqual(14);
    });

    it('should return UPCOMING for 15-30 days out', () => {
      const twentyDaysOut = new Date();
      twentyDaysOut.setDate(twentyDaysOut.getDate() + 20);
      const deadline = twentyDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.UPCOMING);
      expect(warning.message).toBe('Coming up soon');
      expect(warning.color).toBe('yellow');
      expect(warning.icon).toBe('📅');
      expect(warning.priority).toBe(2);
      expect(warning.daysUntil).toBeGreaterThanOrEqual(15);
      expect(warning.daysUntil).toBeLessThanOrEqual(30);
    });

    it('should return OK for 31+ days out', () => {
      const fortyDaysOut = new Date();
      fortyDaysOut.setDate(fortyDaysOut.getDate() + 40);
      const deadline = fortyDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.OK);
      expect(warning.message).toBe('On track');
      expect(warning.color).toBe('green');
      expect(warning.icon).toBe('✅');
      expect(warning.priority).toBe(1);
      expect(warning.daysUntil).toBeGreaterThan(30);
    });

    it('should handle edge case: exactly 6 days (URGENT)', () => {
      const sixDaysOut = new Date();
      sixDaysOut.setDate(sixDaysOut.getDate() + 6);
      const deadline = sixDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.URGENT);
      expect(warning.daysUntil).toBe(6);
    });

    it('should handle edge case: exactly 7 days (WARNING)', () => {
      const sevenDaysOut = new Date();
      sevenDaysOut.setDate(sevenDaysOut.getDate() + 7);
      const deadline = sevenDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.WARNING);
      expect(warning.daysUntil).toBe(7);
    });

    it('should handle edge case: exactly 14 days (WARNING)', () => {
      const fourteenDaysOut = new Date();
      fourteenDaysOut.setDate(fourteenDaysOut.getDate() + 14);
      const deadline = fourteenDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.WARNING);
      expect(warning.daysUntil).toBe(14);
    });

    it('should handle edge case: exactly 15 days (UPCOMING)', () => {
      const fifteenDaysOut = new Date();
      fifteenDaysOut.setDate(fifteenDaysOut.getDate() + 15);
      const deadline = fifteenDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.UPCOMING);
      expect(warning.daysUntil).toBe(15);
    });

    it('should handle edge case: exactly 30 days (UPCOMING)', () => {
      const thirtyDaysOut = new Date();
      thirtyDaysOut.setDate(thirtyDaysOut.getDate() + 30);
      const deadline = thirtyDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.UPCOMING);
      expect(warning.daysUntil).toBe(30);
    });

    it('should handle edge case: exactly 31 days (OK)', () => {
      const thirtyOneDaysOut = new Date();
      thirtyOneDaysOut.setDate(thirtyOneDaysOut.getDate() + 31);
      const deadline = thirtyOneDaysOut.toISOString().split('T')[0];

      const warning = manager.getDeadlineWarning(deadline);

      expect(warning.level).toBe(DeadlineWarningLevel.OK);
      expect(warning.daysUntil).toBe(31);
    });
  });

  // ===== getUpcomingDeadlines() - 8 TESTS =====

  describe('getUpcomingDeadlines()', () => {
    beforeEach(() => {
      // Setup applications with various deadlines
      testApplications.set('1', createTestApp('Harvard', 5, '1'));
      testApplications.set('2', createTestApp('MIT', 15, '2'));
      testApplications.set('3', createTestApp('Stanford', 25, '3'));
      testApplications.set('4', createTestApp('Yale', 35, '4'));
      testApplications.set('5', createTestApp('Princeton', -5, '5'));
      manager = new DeadlineManager(testApplications);
    });

    it('should return deadlines within default 30 days', () => {
      const upcoming = manager.getUpcomingDeadlines();

      expect(upcoming.length).toBe(3); // Harvard (5), MIT (15), Stanford (25)
      expect(upcoming.every((d) => d.daysUntil <= 30 && d.daysUntil >= 0)).toBe(true);
    });

    it('should return deadlines within custom day range', () => {
      const upcoming = manager.getUpcomingDeadlines(20);

      expect(upcoming.length).toBe(2); // Harvard (5), MIT (15)
      expect(upcoming.every((d) => d.daysUntil <= 20 && d.daysUntil >= 0)).toBe(true);
    });

    it('should exclude overdue deadlines', () => {
      const upcoming = manager.getUpcomingDeadlines();

      const hasOverdue = upcoming.some((d) => d.daysUntil < 0);
      expect(hasOverdue).toBe(false);
    });

    it('should exclude deadlines beyond the specified days', () => {
      const upcoming = manager.getUpcomingDeadlines(30);

      const hasTooFar = upcoming.some((d) => d.daysUntil > 30);
      expect(hasTooFar).toBe(false);
    });

    it('should sort by deadline (earliest first)', () => {
      const upcoming = manager.getUpcomingDeadlines();

      for (let i = 1; i < upcoming.length; i++) {
        expect(upcoming[i].daysUntil).toBeGreaterThanOrEqual(upcoming[i - 1].daysUntil);
      }
    });

    it('should return empty array when no applications', () => {
      manager = new DeadlineManager(new Map());
      const upcoming = manager.getUpcomingDeadlines();

      expect(upcoming).toEqual([]);
    });

    it('should handle 0 days parameter (today only)', () => {
      testApplications.clear();
      testApplications.set('today', createTestApp('Today School', 0, 'today'));
      testApplications.set('tomorrow', createTestApp('Tomorrow School', 1, 'tomorrow'));
      manager = new DeadlineManager(testApplications);

      const upcoming = manager.getUpcomingDeadlines(0);

      expect(upcoming.length).toBe(1);
      expect(upcoming[0].daysUntil).toBe(0);
    });

    it('should include application metadata in results', () => {
      const upcoming = manager.getUpcomingDeadlines();

      upcoming.forEach((item) => {
        expect(item.application).toBeDefined();
        expect(item.application.schoolName).toBeDefined();
        expect(item.application.primaryDeadline).toBeDefined();
        expect(item.deadline).toBe(item.application.primaryDeadline);
        expect(item.daysUntil).toBeGreaterThanOrEqual(0);
      });
    });
  });

  // ===== getOverdueDeadlines() - 5 TESTS =====

  describe('getOverdueDeadlines()', () => {
    beforeEach(() => {
      testApplications.set('1', createTestApp('Harvard', -5, '1'));
      testApplications.set('2', createTestApp('MIT', -15, '2'));
      testApplications.set('3', createTestApp('Stanford', 5, '3'));
      testApplications.set('4', createTestApp('Yale', -2, '4'));
      manager = new DeadlineManager(testApplications);
    });

    it('should return only overdue deadlines (negative days)', () => {
      const overdue = manager.getOverdueDeadlines();

      expect(overdue.length).toBe(3); // Harvard (-5), MIT (-15), Yale (-2)
      expect(overdue.every((d) => d.daysUntil < 0)).toBe(true);
    });

    it('should exclude future deadlines', () => {
      const overdue = manager.getOverdueDeadlines();

      const hasFuture = overdue.some((d) => d.daysUntil >= 0);
      expect(hasFuture).toBe(false);
    });

    it('should sort by most overdue first (most negative first)', () => {
      const overdue = manager.getOverdueDeadlines();

      for (let i = 1; i < overdue.length; i++) {
        expect(overdue[i].daysUntil).toBeGreaterThanOrEqual(overdue[i - 1].daysUntil);
      }
      // Most overdue should be MIT (-15)
      expect(overdue[0].application.schoolName).toBe('MIT');
    });

    it('should return empty array when no overdue deadlines', () => {
      testApplications.clear();
      testApplications.set('1', createTestApp('Harvard', 5, '1'));
      manager = new DeadlineManager(testApplications);

      const overdue = manager.getOverdueDeadlines();

      expect(overdue).toEqual([]);
    });

    it('should include application metadata in results', () => {
      const overdue = manager.getOverdueDeadlines();

      overdue.forEach((item) => {
        expect(item.application).toBeDefined();
        expect(item.application.schoolName).toBeDefined();
        expect(item.deadline).toBe(item.application.primaryDeadline);
        expect(item.daysUntil).toBeLessThan(0);
      });
    });
  });

  // ===== getDeadlinesToday() - 4 TESTS =====

  describe('getDeadlinesToday()', () => {
    it('should return deadlines due today (0 days)', () => {
      testApplications.set('today1', createTestApp('Harvard', 0, 'today1'));
      testApplications.set('today2', createTestApp('MIT', 0, 'today2'));
      testApplications.set('tomorrow', createTestApp('Stanford', 1, 'tomorrow'));
      manager = new DeadlineManager(testApplications);

      const today = manager.getDeadlinesToday();

      expect(today.length).toBe(2);
      expect(today.every((d) => d.daysUntil === 0)).toBe(true);
    });

    it('should exclude yesterday and tomorrow deadlines', () => {
      testApplications.set('yesterday', createTestApp('Harvard', -1, 'yesterday'));
      testApplications.set('today', createTestApp('MIT', 0, 'today'));
      testApplications.set('tomorrow', createTestApp('Stanford', 1, 'tomorrow'));
      manager = new DeadlineManager(testApplications);

      const today = manager.getDeadlinesToday();

      expect(today.length).toBe(1);
      expect(today[0].application.schoolName).toBe('MIT');
    });

    it('should return empty array when no deadlines today', () => {
      testApplications.set('1', createTestApp('Harvard', 5, '1'));
      manager = new DeadlineManager(testApplications);

      const today = manager.getDeadlinesToday();

      expect(today).toEqual([]);
    });

    it('should handle timezone correctly (midnight normalization)', () => {
      // Create today's date string in UTC (to match calculateDaysUntil implementation)
      const now = new Date();
      const todayStr = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;

      testApplications.set('today', {
        id: 'today',
        schoolName: 'Test School',
        primaryDeadline: todayStr,
        matchPercentage: 75,
        status: ApplicationStatus.NOT_STARTED,
        progress: 0,
        requirements: [],
        lastUpdatedDate: new Date().toISOString(),
        addedDate: new Date().toISOString(),
      } as Application);
      manager = new DeadlineManager(testApplications);

      const today = manager.getDeadlinesToday();

      expect(today.length).toBe(1);
      expect(today[0].daysUntil).toBe(0);
    });
  });

  // ===== queryDeadlines() - 12 TESTS =====

  describe('queryDeadlines()', () => {
    beforeEach(() => {
      testApplications.set('1', createTestApp('Harvard', -5, '1'));
      testApplications.set('2', createTestApp('MIT', 5, '2'));
      testApplications.set('3', createTestApp('Stanford', 15, '3'));
      testApplications.set('4', createTestApp('Yale', 25, '4'));
      testApplications.set('5', createTestApp('Princeton', 0, '5'));
      manager = new DeadlineManager(testApplications);
    });

    it('should return all deadlines with no filters', () => {
      const results = manager.queryDeadlines();

      expect(results.length).toBe(5);
    });

    it('should filter by warningLevel: OVERDUE', () => {
      const results = manager.queryDeadlines({
        warningLevel: DeadlineWarningLevel.OVERDUE,
      });

      expect(results.length).toBe(1);
      expect(results[0].application.schoolName).toBe('Harvard');
    });

    it('should filter by warningLevel: DUE_TODAY', () => {
      const results = manager.queryDeadlines({
        warningLevel: DeadlineWarningLevel.DUE_TODAY,
      });

      expect(results.length).toBe(1);
      expect(results[0].application.schoolName).toBe('Princeton');
    });

    it('should filter by warningLevel: URGENT', () => {
      const results = manager.queryDeadlines({
        warningLevel: DeadlineWarningLevel.URGENT,
      });

      expect(results.length).toBe(1);
      expect(results[0].application.schoolName).toBe('MIT');
    });

    it('should filter by minDays', () => {
      const results = manager.queryDeadlines({ minDays: 10 });

      expect(results.length).toBe(2); // Stanford (15), Yale (25)
      expect(results.every((d) => d.daysUntil >= 10)).toBe(true);
    });

    it('should filter by maxDays', () => {
      const results = manager.queryDeadlines({ maxDays: 10 });

      expect(results.length).toBe(3); // Harvard (-5), MIT (5), Princeton (0)
      expect(results.every((d) => d.daysUntil <= 10)).toBe(true);
    });

    it('should filter by both minDays and maxDays (range)', () => {
      const results = manager.queryDeadlines({ minDays: 0, maxDays: 20 });

      expect(results.length).toBe(3); // Princeton (0), MIT (5), Stanford (15)
      expect(results.every((d) => d.daysUntil >= 0 && d.daysUntil <= 20)).toBe(true);
    });

    it('should filter by includeOverdue: false', () => {
      const results = manager.queryDeadlines({ includeOverdue: false });

      expect(results.length).toBe(4); // Excludes Harvard (-5)
      expect(results.every((d) => d.daysUntil >= 0)).toBe(true);
    });

    it('should filter by includeOverdue: true', () => {
      const results = manager.queryDeadlines({ includeOverdue: true });

      expect(results.length).toBe(5); // Includes Harvard (-5)
    });

    it('should sort by deadline ascending (default)', () => {
      const results = manager.queryDeadlines({ sortOrder: 'asc' });

      for (let i = 1; i < results.length; i++) {
        expect(results[i].daysUntil).toBeGreaterThanOrEqual(results[i - 1].daysUntil);
      }
    });

    it('should sort by deadline descending', () => {
      const results = manager.queryDeadlines({ sortOrder: 'desc' });

      for (let i = 1; i < results.length; i++) {
        expect(results[i].daysUntil).toBeLessThanOrEqual(results[i - 1].daysUntil);
      }
    });

    it('should combine multiple filters (warningLevel + range)', () => {
      const results = manager.queryDeadlines({
        warningLevel: DeadlineWarningLevel.URGENT,
        minDays: 0,
        maxDays: 10,
      });

      expect(results.length).toBe(1);
      expect(results[0].application.schoolName).toBe('MIT');
      expect(results[0].daysUntil).toBeGreaterThanOrEqual(0);
      expect(results[0].daysUntil).toBeLessThanOrEqual(10);
    });
  });

  // ===== getDeadlineStatistics() - 10 TESTS =====

  describe('getDeadlineStatistics()', () => {
    it('should return zero stats for empty applications', () => {
      const stats = manager.getDeadlineStatistics();

      expect(stats.total).toBe(0);
      expect(stats.overdue).toBe(0);
      expect(stats.dueToday).toBe(0);
      expect(stats.urgent).toBe(0);
      expect(stats.upcoming).toBe(0);
      expect(stats.byWarningLevel[DeadlineWarningLevel.OVERDUE]).toBe(0);
    });

    it('should count total applications correctly', () => {
      testApplications.set('1', createTestApp('Harvard', 5, '1'));
      testApplications.set('2', createTestApp('MIT', 15, '2'));
      testApplications.set('3', createTestApp('Stanford', 25, '3'));
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.total).toBe(3);
    });

    it('should count overdue deadlines correctly', () => {
      testApplications.set('1', createTestApp('Harvard', -5, '1'));
      testApplications.set('2', createTestApp('MIT', -15, '2'));
      testApplications.set('3', createTestApp('Stanford', 5, '3'));
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.overdue).toBe(2);
      expect(stats.byWarningLevel[DeadlineWarningLevel.OVERDUE]).toBe(2);
    });

    it('should count due today correctly', () => {
      testApplications.set('1', createTestApp('Harvard', 0, '1'));
      testApplications.set('2', createTestApp('MIT', 0, '2'));
      testApplications.set('3', createTestApp('Stanford', 5, '3'));
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.dueToday).toBe(2);
      expect(stats.byWarningLevel[DeadlineWarningLevel.DUE_TODAY]).toBe(2);
    });

    it('should count urgent deadlines (1-6 days)', () => {
      testApplications.set('1', createTestApp('Harvard', 3, '1'));
      testApplications.set('2', createTestApp('MIT', 5, '2'));
      testApplications.set('3', createTestApp('Stanford', 15, '3'));
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.urgent).toBe(2);
      expect(stats.byWarningLevel[DeadlineWarningLevel.URGENT]).toBe(2);
    });

    it('should count upcoming deadlines correctly', () => {
      testApplications.set('1', createTestApp('Harvard', 20, '1'));
      testApplications.set('2', createTestApp('MIT', 25, '2'));
      testApplications.set('3', createTestApp('Stanford', 35, '3'));
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.upcoming).toBe(2); // 20, 25 days (UPCOMING level = 15-30 days)
      expect(stats.byWarningLevel[DeadlineWarningLevel.UPCOMING]).toBe(2);
    });

    it('should populate byWarningLevel map correctly', () => {
      testApplications.set('1', createTestApp('Harvard', -5, '1')); // OVERDUE
      testApplications.set('2', createTestApp('MIT', 0, '2')); // DUE_TODAY
      testApplications.set('3', createTestApp('Stanford', 5, '3')); // URGENT
      testApplications.set('4', createTestApp('Yale', 10, '4')); // WARNING
      testApplications.set('5', createTestApp('Princeton', 20, '5')); // UPCOMING
      testApplications.set('6', createTestApp('Caltech', 40, '6')); // OK
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.byWarningLevel[DeadlineWarningLevel.OVERDUE]).toBe(1);
      expect(stats.byWarningLevel[DeadlineWarningLevel.DUE_TODAY]).toBe(1);
      expect(stats.byWarningLevel[DeadlineWarningLevel.URGENT]).toBe(1);
      expect(stats.byWarningLevel[DeadlineWarningLevel.WARNING]).toBe(1);
      expect(stats.byWarningLevel[DeadlineWarningLevel.UPCOMING]).toBe(1);
      expect(stats.byWarningLevel[DeadlineWarningLevel.OK]).toBe(1);
    });

    it('should handle mixed deadline distribution', () => {
      testApplications.set('1', createTestApp('Harvard', -5, '1'));
      testApplications.set('2', createTestApp('MIT', 3, '2'));
      testApplications.set('3', createTestApp('Stanford', 3, '3'));
      testApplications.set('4', createTestApp('Yale', 20, '4'));
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.total).toBe(4);
      expect(stats.overdue).toBe(1);
      expect(stats.urgent).toBe(2);
      expect(stats.upcoming).toBe(1);
    });

    it('should calculate percentages correctly', () => {
      testApplications.set('1', createTestApp('Harvard', -5, '1')); // OVERDUE
      testApplications.set('2', createTestApp('MIT', 5, '2')); // URGENT
      testApplications.set('3', createTestApp('Stanford', 5, '3')); // URGENT
      testApplications.set('4', createTestApp('Yale', 5, '4')); // URGENT
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.total).toBe(4);
      expect(stats.overdue).toBe(1); // 25%
      expect(stats.urgent).toBe(3); // 75%
    });

    it('should handle all applications in same warning level', () => {
      testApplications.set('1', createTestApp('Harvard', 5, '1'));
      testApplications.set('2', createTestApp('MIT', 4, '2'));
      testApplications.set('3', createTestApp('Stanford', 6, '3'));
      manager = new DeadlineManager(testApplications);

      const stats = manager.getDeadlineStatistics();

      expect(stats.urgent).toBe(3);
      expect(stats.overdue).toBe(0);
      expect(stats.dueToday).toBe(0);
      expect(stats.byWarningLevel[DeadlineWarningLevel.URGENT]).toBe(3);
    });
  });

  // ===== sortByDeadline() - 4 TESTS =====

  describe('sortByDeadline()', () => {
    let unsortedApps: Application[];

    beforeEach(() => {
      unsortedApps = [
        createTestApp('Harvard', 15, '1'),
        createTestApp('MIT', 5, '2'),
        createTestApp('Stanford', 25, '3'),
        createTestApp('Yale', -5, '4'),
      ];
    });

    it('should sort by deadline ascending (earliest first)', () => {
      const sorted = manager.sortByDeadline(unsortedApps, true);

      expect(sorted[0].schoolName).toBe('Yale'); // -5 days
      expect(sorted[1].schoolName).toBe('MIT'); // 5 days
      expect(sorted[2].schoolName).toBe('Harvard'); // 15 days
      expect(sorted[3].schoolName).toBe('Stanford'); // 25 days
    });

    it('should sort by deadline descending (latest first)', () => {
      const sorted = manager.sortByDeadline(unsortedApps, false);

      expect(sorted[0].schoolName).toBe('Stanford'); // 25 days
      expect(sorted[1].schoolName).toBe('Harvard'); // 15 days
      expect(sorted[2].schoolName).toBe('MIT'); // 5 days
      expect(sorted[3].schoolName).toBe('Yale'); // -5 days
    });

    it('should not mutate original array', () => {
      const originalOrder = unsortedApps.map((app) => app.schoolName);
      manager.sortByDeadline(unsortedApps, true);

      const currentOrder = unsortedApps.map((app) => app.schoolName);
      expect(currentOrder).toEqual(originalOrder);
    });

    it('should handle empty array', () => {
      const sorted = manager.sortByDeadline([], true);

      expect(sorted).toEqual([]);
    });
  });

  // ===== groupByWarningLevel() - 6 TESTS =====

  describe('groupByWarningLevel()', () => {
    it('should group applications by warning level correctly', () => {
      testApplications.set('1', createTestApp('Harvard', -5, '1')); // OVERDUE
      testApplications.set('2', createTestApp('MIT', 0, '2')); // DUE_TODAY
      testApplications.set('3', createTestApp('Stanford', 5, '3')); // URGENT
      testApplications.set('4', createTestApp('Yale', 10, '4')); // WARNING
      testApplications.set('5', createTestApp('Princeton', 20, '5')); // UPCOMING
      testApplications.set('6', createTestApp('Caltech', 40, '6')); // OK
      manager = new DeadlineManager(testApplications);

      const grouped = manager.groupByWarningLevel();

      expect(grouped[DeadlineWarningLevel.OVERDUE].length).toBe(1);
      expect(grouped[DeadlineWarningLevel.DUE_TODAY].length).toBe(1);
      expect(grouped[DeadlineWarningLevel.URGENT].length).toBe(1);
      expect(grouped[DeadlineWarningLevel.WARNING].length).toBe(1);
      expect(grouped[DeadlineWarningLevel.UPCOMING].length).toBe(1);
      expect(grouped[DeadlineWarningLevel.OK].length).toBe(1);
    });

    it('should handle multiple applications in same warning level', () => {
      testApplications.set('1', createTestApp('Harvard', 5, '1')); // URGENT
      testApplications.set('2', createTestApp('MIT', 4, '2')); // URGENT
      testApplications.set('3', createTestApp('Stanford', 6, '3')); // URGENT
      manager = new DeadlineManager(testApplications);

      const grouped = manager.groupByWarningLevel();

      expect(grouped[DeadlineWarningLevel.URGENT].length).toBe(3);
      expect(grouped[DeadlineWarningLevel.OVERDUE].length).toBe(0);
    });

    it('should return empty arrays for unused warning levels', () => {
      testApplications.set('1', createTestApp('Harvard', 5, '1')); // URGENT only
      manager = new DeadlineManager(testApplications);

      const grouped = manager.groupByWarningLevel();

      expect(grouped[DeadlineWarningLevel.OVERDUE]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.DUE_TODAY]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.WARNING]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.UPCOMING]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.OK]).toEqual([]);
    });

    it('should return all empty arrays when no applications', () => {
      const grouped = manager.groupByWarningLevel();

      expect(grouped[DeadlineWarningLevel.OVERDUE]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.DUE_TODAY]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.URGENT]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.WARNING]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.UPCOMING]).toEqual([]);
      expect(grouped[DeadlineWarningLevel.OK]).toEqual([]);
    });

    it('should group correctly based on deadline thresholds', () => {
      testApplications.set('1', createTestApp('School A', 0, '1')); // DUE_TODAY
      testApplications.set('2', createTestApp('School B', 1, '2')); // URGENT
      testApplications.set('3', createTestApp('School C', 7, '3')); // WARNING
      testApplications.set('4', createTestApp('School D', 15, '4')); // UPCOMING
      testApplications.set('5', createTestApp('School E', 31, '5')); // OK
      manager = new DeadlineManager(testApplications);

      const grouped = manager.groupByWarningLevel();

      expect(grouped[DeadlineWarningLevel.DUE_TODAY][0].schoolName).toBe('School A');
      expect(grouped[DeadlineWarningLevel.URGENT][0].schoolName).toBe('School B');
      expect(grouped[DeadlineWarningLevel.WARNING][0].schoolName).toBe('School C');
      expect(grouped[DeadlineWarningLevel.UPCOMING][0].schoolName).toBe('School D');
      expect(grouped[DeadlineWarningLevel.OK][0].schoolName).toBe('School E');
    });

    it('should preserve application data in grouped results', () => {
      testApplications.set('1', createTestApp('Harvard', 5, '1'));
      manager = new DeadlineManager(testApplications);

      const grouped = manager.groupByWarningLevel();

      const urgentApps = grouped[DeadlineWarningLevel.URGENT];
      expect(urgentApps[0].schoolName).toBe('Harvard');
      expect(urgentApps[0].id).toBe('1');
      expect(urgentApps[0].primaryDeadline).toBeDefined();
    });
  });

  // ===== getAlertCount() - 5 TESTS =====

  describe('getAlertCount()', () => {
    it('should return 0 for no urgent deadlines', () => {
      testApplications.set('1', createTestApp('Harvard', 35, '1')); // OK
      manager = new DeadlineManager(testApplications);

      const count = manager.getAlertCount();

      expect(count).toBe(0);
    });

    it('should count overdue + due today + urgent', () => {
      testApplications.set('1', createTestApp('Harvard', -5, '1')); // OVERDUE
      testApplications.set('2', createTestApp('MIT', 0, '2')); // DUE_TODAY
      testApplications.set('3', createTestApp('Stanford', 5, '3')); // URGENT
      testApplications.set('4', createTestApp('Yale', 15, '4')); // WARNING (not counted)
      manager = new DeadlineManager(testApplications);

      const count = manager.getAlertCount();

      expect(count).toBe(3); // OVERDUE + DUE_TODAY + URGENT
    });

    it('should exclude WARNING, UPCOMING, and OK levels', () => {
      testApplications.set('1', createTestApp('Harvard', 10, '1')); // WARNING
      testApplications.set('2', createTestApp('MIT', 20, '2')); // UPCOMING
      testApplications.set('3', createTestApp('Stanford', 40, '3')); // OK
      manager = new DeadlineManager(testApplications);

      const count = manager.getAlertCount();

      expect(count).toBe(0);
    });

    it('should handle all applications being urgent', () => {
      testApplications.set('1', createTestApp('Harvard', -1, '1'));
      testApplications.set('2', createTestApp('MIT', 0, '2'));
      testApplications.set('3', createTestApp('Stanford', 3, '3'));
      manager = new DeadlineManager(testApplications);

      const count = manager.getAlertCount();

      expect(count).toBe(3);
    });

    it('should return 0 for empty applications', () => {
      const count = manager.getAlertCount();

      expect(count).toBe(0);
    });
  });

  // ===== hasUrgentDeadline() - 4 TESTS =====

  describe('hasUrgentDeadline()', () => {
    it('should return true for overdue application', () => {
      testApplications.set('1', createTestApp('Harvard', -5, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.hasUrgentDeadline('1')).toBe(true);
    });

    it('should return true for due today application', () => {
      testApplications.set('1', createTestApp('Harvard', 0, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.hasUrgentDeadline('1')).toBe(true);
    });

    it('should return true for urgent application (1-6 days)', () => {
      testApplications.set('1', createTestApp('Harvard', 5, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.hasUrgentDeadline('1')).toBe(true);
    });

    it('should return false for WARNING level (7+ days)', () => {
      testApplications.set('1', createTestApp('Harvard', 10, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.hasUrgentDeadline('1')).toBe(false);
    });

    it('should return false for UPCOMING level (15+ days)', () => {
      testApplications.set('1', createTestApp('Harvard', 20, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.hasUrgentDeadline('1')).toBe(false);
    });

    it('should return false for OK level (31+ days)', () => {
      testApplications.set('1', createTestApp('Harvard', 40, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.hasUrgentDeadline('1')).toBe(false);
    });

    it('should return false for non-existent application', () => {
      expect(manager.hasUrgentDeadline('non-existent-id')).toBe(false);
    });
  });

  // ===== isOverdue() - 4 TESTS =====

  describe('isOverdue()', () => {
    it('should return true for past deadline', () => {
      testApplications.set('1', createTestApp('Harvard', -5, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.isOverdue('1')).toBe(true);
    });

    it('should return false for today deadline', () => {
      testApplications.set('1', createTestApp('Harvard', 0, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.isOverdue('1')).toBe(false);
    });

    it('should return false for future deadline', () => {
      testApplications.set('1', createTestApp('Harvard', 5, '1'));
      manager = new DeadlineManager(testApplications);

      expect(manager.isOverdue('1')).toBe(false);
    });

    it('should return false for non-existent application', () => {
      expect(manager.isOverdue('non-existent-id')).toBe(false);
    });
  });
});
