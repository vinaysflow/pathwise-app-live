/**
 * ApplicationTracker Tests
 *
 * Core functionality tests for the ApplicationTracker service.
 * Focus on critical business rules: 12-school limit, CRUD, validation.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ApplicationTracker } from '../core/ApplicationTracker';
import { ApplicationStatus, ApplicationError, ApplicationErrorCodes } from '../types';
import { MAX_APPLICATIONS } from '../constants';

describe('ApplicationTracker', () => {
  let tracker: ApplicationTracker;

  beforeEach(() => {
    tracker = new ApplicationTracker();
  });

  // ===== 12-SCHOOL LIMIT TESTS (CRITICAL) =====

  describe('12-School Hard Limit', () => {
    it('should allow adding applications up to 12', () => {
      for (let i = 1; i <= 12; i++) {
        const app = tracker.addApplication({
          name: `School ${i}`,
          matchPercentage: 50,
        });
        expect(app).toBeDefined();
        expect(app.schoolName).toBe(`School ${i}`);
      }

      expect(tracker.getApplicationCount()).toBe(12);
    });

    it('should throw error when trying to add 13th school', () => {
      // Add 12 schools
      for (let i = 1; i <= 12; i++) {
        tracker.addApplication({ name: `School ${i}` });
      }

      // Try to add 13th school - should fail
      expect(() => {
        tracker.addApplication({ name: 'School 13' });
      }).toThrow(ApplicationError);

      expect(() => {
        tracker.addApplication({ name: 'School 13' });
      }).toThrow(/Maximum 12 schools allowed/);

      expect(tracker.getApplicationCount()).toBe(12);
    });

    it('should allow adding after removing a school', () => {
      // Add 12 schools
      const apps = [];
      for (let i = 1; i <= 12; i++) {
        apps.push(tracker.addApplication({ name: `School ${i}` }));
      }

      // Remove one school
      tracker.removeApplication(apps[0].id);
      expect(tracker.getApplicationCount()).toBe(11);

      // Should now be able to add another
      const newApp = tracker.addApplication({ name: 'New School' });
      expect(newApp).toBeDefined();
      expect(tracker.getApplicationCount()).toBe(12);
    });

    it('should correctly report canAddApplication status', () => {
      expect(tracker.canAddApplication()).toBe(true);

      // Add 12 schools
      for (let i = 1; i <= 12; i++) {
        tracker.addApplication({ name: `School ${i}` });
      }

      expect(tracker.canAddApplication()).toBe(false);
    });

    it('should correctly report remaining slots', () => {
      expect(tracker.getRemainingSlots()).toBe(12);

      tracker.addApplication({ name: 'School 1' });
      expect(tracker.getRemainingSlots()).toBe(11);

      for (let i = 2; i <= 12; i++) {
        tracker.addApplication({ name: `School ${i}` });
      }

      expect(tracker.getRemainingSlots()).toBe(0);
    });
  });

  // ===== CRUD OPERATIONS =====

  describe('CRUD Operations', () => {
    it('should add application with all default fields', () => {
      const app = tracker.addApplication({
        name: 'Harvard University',
        matchPercentage: 75,
      });

      expect(app.id).toBeDefined();
      expect(app.schoolName).toBe('Harvard University');
      expect(app.matchPercentage).toBe(75);
      expect(app.status).toBe(ApplicationStatus.NOT_STARTED);
      expect(app.progress).toBe(0);
      expect(app.requirements).toHaveLength(5); // Default requirements
      expect(app.primaryDeadline).toBeDefined();
    });

    it('should get application by ID', () => {
      const app = tracker.addApplication({ name: 'School 1' });
      const retrieved = tracker.getApplication(app.id);

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(app.id);
      expect(retrieved?.schoolName).toBe('School 1');
    });

    it('should return null for non-existent application ID', () => {
      const result = tracker.getApplication('non-existent-id');
      expect(result).toBeNull();
    });

    it('should get all applications', () => {
      tracker.addApplication({ name: 'School 1' });
      tracker.addApplication({ name: 'School 2' });
      tracker.addApplication({ name: 'School 3' });

      const all = tracker.getAllApplications();
      expect(all).toHaveLength(3);
    });

    it('should update application', () => {
      const app = tracker.addApplication({ name: 'School 1' });
      const originalDate = app.lastUpdatedDate;

      // Wait a tiny bit to ensure timestamp changes
      const updated = tracker.updateApplication(app.id, {
        progress: 50,
      });

      expect(updated.progress).toBe(50);
      // Verify lastUpdatedDate exists and is recent
      expect(updated.lastUpdatedDate).toBeDefined();
      expect(new Date(updated.lastUpdatedDate).getTime()).toBeGreaterThanOrEqual(
        new Date(originalDate).getTime()
      );
    });

    it('should throw error when updating non-existent application', () => {
      expect(() => {
        tracker.updateApplication('non-existent-id', { progress: 50 });
      }).toThrow(ApplicationError);
    });

    it('should remove application', () => {
      const app = tracker.addApplication({ name: 'School 1' });
      expect(tracker.getApplicationCount()).toBe(1);

      const removed = tracker.removeApplication(app.id);
      expect(removed).toBe(true);
      expect(tracker.getApplicationCount()).toBe(0);
    });

    it('should throw error when removing non-existent application', () => {
      expect(() => {
        tracker.removeApplication('non-existent-id');
      }).toThrow(ApplicationError);
    });
  });

  // ===== DUPLICATE PREVENTION =====

  describe('Duplicate Prevention', () => {
    it('should prevent adding duplicate schools', () => {
      tracker.addApplication({ name: 'Harvard University' });

      expect(() => {
        tracker.addApplication({ name: 'Harvard University' });
      }).toThrow(ApplicationError);

      expect(() => {
        tracker.addApplication({ name: 'Harvard University' });
      }).toThrow(/already in your applications/);
    });

    it('should detect similar school names', () => {
      tracker.addApplication({ name: 'MIT' });

      expect(() => {
        tracker.addApplication({ name: 'mit' }); // Case insensitive
      }).toThrow(ApplicationError);
    });

    it('should correctly identify duplicates', () => {
      tracker.addApplication({ name: 'Harvard University' });

      expect(tracker.isDuplicate('Harvard University')).toBe(true);
      expect(tracker.isDuplicate('Yale University')).toBe(false);
    });
  });

  // ===== PROGRESS CALCULATION =====

  describe('Progress Calculation', () => {
    it('should start with 0% progress', () => {
      const app = tracker.addApplication({ name: 'School 1' });
      expect(app.progress).toBe(0);
    });

    it('should calculate progress when requirements are completed', () => {
      const app = tracker.addApplication({ name: 'School 1' });

      // Complete first requirement (20%)
      const updatedReqs = [...app.requirements];
      updatedReqs[0].completed = true;

      const updated = tracker.updateApplication(app.id, {
        requirements: updatedReqs,
      });

      expect(updated.progress).toBe(20); // 1/5 = 20%
    });

    it('should show 100% progress when all requirements completed', () => {
      const app = tracker.addApplication({ name: 'School 1' });

      // Complete all requirements
      const updatedReqs = app.requirements.map((req) => ({
        ...req,
        completed: true,
      }));

      const updated = tracker.updateApplication(app.id, {
        requirements: updatedReqs,
      });

      expect(updated.progress).toBe(100);
    });
  });

  // ===== QUERYING & FILTERING =====

  describe('Querying and Filtering', () => {
    beforeEach(() => {
      // Add test applications
      const app1 = tracker.addApplication({ name: 'School 1' });
      tracker.updateApplication(app1.id, {
        status: ApplicationStatus.IN_PROGRESS,
      });

      const app2 = tracker.addApplication({ name: 'School 2' });
      tracker.updateApplication(app2.id, {
        status: ApplicationStatus.SUBMITTED,
      });

      tracker.addApplication({ name: 'School 3' }); // NOT_STARTED
    });

    it('should filter by status', () => {
      const inProgress = tracker.getApplicationsByStatus(
        ApplicationStatus.IN_PROGRESS
      );
      expect(inProgress).toHaveLength(1);
      expect(inProgress[0].schoolName).toBe('School 1');

      const submitted = tracker.getApplicationsByStatus(
        ApplicationStatus.SUBMITTED
      );
      expect(submitted).toHaveLength(1);
      expect(submitted[0].schoolName).toBe('School 2');
    });

    it('should query with search filter', () => {
      const results = tracker.queryApplications({
        search: 'School 2',
      });

      expect(results).toHaveLength(1);
      expect(results[0].schoolName).toBe('School 2');
    });

    it('should query with status filter', () => {
      const results = tracker.queryApplications({
        status: ApplicationStatus.IN_PROGRESS,
      });

      expect(results).toHaveLength(1);
      expect(results[0].status).toBe(ApplicationStatus.IN_PROGRESS);
    });

    it('should query with multiple statuses', () => {
      const results = tracker.queryApplications({
        status: [ApplicationStatus.IN_PROGRESS, ApplicationStatus.SUBMITTED],
      });

      expect(results).toHaveLength(2);
    });
  });

  // ===== STATISTICS =====

  describe('Statistics', () => {
    it('should return empty statistics for no applications', () => {
      const stats = tracker.getStatistics();

      expect(stats.total).toBe(0);
      expect(stats.averageMatchPercentage).toBe(0);
      expect(stats.averageProgress).toBe(0);
    });

    it('should calculate statistics correctly', () => {
      tracker.addApplication({ name: 'School 1', matchPercentage: 70 });
      tracker.addApplication({ name: 'School 2', matchPercentage: 80 });
      tracker.addApplication({ name: 'School 3', matchPercentage: 90 });

      const stats = tracker.getStatistics();

      expect(stats.total).toBe(3);
      expect(stats.averageMatchPercentage).toBe(80); // (70 + 80 + 90) / 3
    });

    it('should count applications by status', () => {
      const app1 = tracker.addApplication({ name: 'School 1' });
      const app2 = tracker.addApplication({ name: 'School 2' });

      tracker.updateApplication(app1.id, {
        status: ApplicationStatus.IN_PROGRESS,
      });
      tracker.updateApplication(app2.id, {
        status: ApplicationStatus.SUBMITTED,
      });

      const stats = tracker.getStatistics();

      expect(stats.byStatus[ApplicationStatus.IN_PROGRESS]).toBe(1);
      expect(stats.byStatus[ApplicationStatus.SUBMITTED]).toBe(1);
    });
  });

  // ===== EXPORT/IMPORT =====

  describe('Export/Import', () => {
    it('should export applications to JSON', () => {
      tracker.addApplication({ name: 'School 1' });
      tracker.addApplication({ name: 'School 2' });

      const exported = tracker.exportApplications();

      expect(exported).toBeDefined();
      expect(typeof exported).toBe('string');

      const parsed = JSON.parse(exported);
      expect(parsed.version).toBe('1.0.0');
      expect(parsed.applicationCount).toBe(2);
      expect(parsed.applications).toHaveLength(2);
    });

    it('should import applications from JSON', () => {
      const tracker1 = new ApplicationTracker();
      tracker1.addApplication({ name: 'School 1' });
      tracker1.addApplication({ name: 'School 2' });

      const exported = tracker1.exportApplications();

      const tracker2 = new ApplicationTracker();
      const result = tracker2.importApplications(exported);

      expect(result.success).toBe(true);
      expect(result.imported).toBe(2);
      expect(result.failed).toBe(0);
      expect(tracker2.getApplicationCount()).toBe(2);
    });

    it('should handle invalid import data', () => {
      const result = tracker.importApplications('invalid json');

      expect(result.success).toBe(false);
      expect(result.imported).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  // ===== VALIDATION =====

  describe('Validation', () => {
    it('should validate application with all required fields', () => {
      const app = tracker.addApplication({ name: 'School 1' });
      const validation = tracker.validateApplication(app);

      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should report validation errors for invalid data', () => {
      const app = tracker.addApplication({ name: 'School 1' });

      // Create invalid application (missing school name)
      const invalidApp = { ...app, schoolName: '' };
      const validation = tracker.validateApplication(invalidApp);

      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });
  });

  // ===== SORTING =====

  describe('Sorting', () => {
    it('should sort by school name', () => {
      tracker.addApplication({ name: 'Zebra University' });
      tracker.addApplication({ name: 'Apple College' });
      tracker.addApplication({ name: 'MIT' });

      const sorted = tracker.sortApplications(tracker.getAllApplications(), {
        field: 'schoolName',
        direction: 'asc',
      });

      expect(sorted[0].schoolName).toBe('Apple College');
      expect(sorted[1].schoolName).toBe('MIT');
      expect(sorted[2].schoolName).toBe('Zebra University');
    });

    it('should sort by match percentage', () => {
      tracker.addApplication({ name: 'School 1', matchPercentage: 50 });
      tracker.addApplication({ name: 'School 2', matchPercentage: 90 });
      tracker.addApplication({ name: 'School 3', matchPercentage: 70 });

      const sorted = tracker.sortApplications(tracker.getAllApplications(), {
        field: 'matchPercentage',
        direction: 'desc',
      });

      expect(sorted[0].matchPercentage).toBe(90);
      expect(sorted[1].matchPercentage).toBe(70);
      expect(sorted[2].matchPercentage).toBe(50);
    });
  });
});
