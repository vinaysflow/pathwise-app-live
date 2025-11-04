import { describe, it, expect, beforeEach } from 'vitest';
import { ScholarshipTracker } from '../core/ScholarshipTracker';
import { ScholarshipApplication } from '../types';

describe('ScholarshipTracker', () => {
  let tracker: ScholarshipTracker;
  let testApplication: Omit<ScholarshipApplication, 'id'>;

  beforeEach(() => {
    tracker = new ScholarshipTracker();
    localStorage.clear();

    testApplication = {
      scholarshipId: 'test-scholarship',
      scholarshipName: 'Test Scholarship',
      organization: 'Test Foundation',
      amount: 10000,
      deadline: new Date('2025-12-01'),
      status: 'researching',
      priority: 'high',
      notes: 'Test notes'
    };
  });

  describe('addApplication', () => {
    it('should add new application', () => {
      const app = tracker.addApplication(testApplication);

      expect(app).toBeDefined();
      expect(app.id).toBeDefined();
      expect(app.scholarshipId).toBe(testApplication.scholarshipId);
      expect(app.scholarshipName).toBe(testApplication.scholarshipName);
      expect(app.status).toBe('researching');
    });

    it('should generate unique IDs', () => {
      const app1 = tracker.addApplication(testApplication);
      const app2 = tracker.addApplication(testApplication);

      expect(app1.id).not.toBe(app2.id);
    });

  });

  describe('updateApplication', () => {
    it('should update existing application', () => {
      const app = tracker.addApplication(testApplication);
      const updated = tracker.updateApplication(app.id, {
        status: 'applying',
        notes: 'Updated notes'
      });

      expect(updated).toBeDefined();
      expect(updated?.status).toBe('applying');
      expect(updated?.notes).toBe('Updated notes');
      expect(updated?.scholarshipId).toBe(testApplication.scholarshipId);
    });

    it('should return null for non-existent application', () => {
      const updated = tracker.updateApplication('non-existent-id', { status: 'applying' });
      expect(updated).toBeNull();
    });

    it('should allow setting dates', () => {
      const app = tracker.addApplication(testApplication);
      const appliedDate = new Date('2025-06-01');
      const updated = tracker.updateApplication(app.id, {
        appliedDate,
        status: 'applying'
      });

      expect(updated?.appliedDate).toEqual(appliedDate);
    });

    it('should allow setting award amount', () => {
      const app = tracker.addApplication(testApplication);
      const updated = tracker.updateApplication(app.id, {
        status: 'awarded',
        awardAmount: 12000
      });

      expect(updated?.awardAmount).toBe(12000);
    });
  });

  describe('removeApplication', () => {
    it('should remove existing application', () => {
      const app = tracker.addApplication(testApplication);
      const removed = tracker.removeApplication(app.id);

      expect(removed).toBe(true);
      expect(tracker.getApplication(app.id)).toBeNull();
    });

    it('should return false for non-existent application', () => {
      const removed = tracker.removeApplication('non-existent-id');
      expect(removed).toBe(false);
    });
  });

  describe('getApplication', () => {
    it('should retrieve application by ID', () => {
      const app = tracker.addApplication(testApplication);
      const retrieved = tracker.getApplication(app.id);

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(app.id);
      expect(retrieved?.scholarshipName).toBe(testApplication.scholarshipName);
    });

    it('should return null for non-existent application', () => {
      const retrieved = tracker.getApplication('non-existent-id');
      expect(retrieved).toBeNull();
    });
  });

  describe('getAllApplications', () => {
    it('should return all applications', () => {
      tracker.addApplication(testApplication);
      tracker.addApplication({ ...testApplication, scholarshipId: 'test-2' });

      const apps = tracker.getAllApplications();
      expect(apps.length).toBe(2);
    });

    it('should return empty array when no applications', () => {
      const apps = tracker.getAllApplications();
      expect(apps).toEqual([]);
    });

    it('should return copy of applications array', () => {
      tracker.addApplication(testApplication);
      const apps1 = tracker.getAllApplications();
      const apps2 = tracker.getAllApplications();

      expect(apps1).not.toBe(apps2);
      expect(apps1).toEqual(apps2);
    });
  });

  describe('getApplicationsByStatus', () => {
    beforeEach(() => {
      tracker.addApplication({ ...testApplication, status: 'researching' });
      tracker.addApplication({ ...testApplication, status: 'applying' });
      tracker.addApplication({ ...testApplication, status: 'submitted' });
      tracker.addApplication({ ...testApplication, status: 'researching' });
    });

    it('should filter applications by status', () => {
      const researching = tracker.getApplicationsByStatus('researching');
      expect(researching.length).toBe(2);
      expect(researching.every(a => a.status === 'researching')).toBe(true);
    });

    it('should return empty array for status with no applications', () => {
      const awarded = tracker.getApplicationsByStatus('awarded');
      expect(awarded).toEqual([]);
    });

    it('should work with all status types', () => {
      const statuses: ScholarshipApplication['status'][] = [
        'researching',
        'applying',
        'submitted',
        'awarded',
        'rejected',
        'waitlisted'
      ];

      statuses.forEach(status => {
        const results = tracker.getApplicationsByStatus(status);
        expect(Array.isArray(results)).toBe(true);
      });
    });
  });

  describe('getStatistics', () => {
    it('should calculate total scholarships', () => {
      tracker.addApplication(testApplication);
      tracker.addApplication({ ...testApplication, scholarshipId: 'test-2' });

      const stats = tracker.getStatistics();
      expect(stats.totalScholarships).toBe(2);
    });

    it('should calculate applied scholarships', () => {
      tracker.addApplication({ ...testApplication, status: 'applying' });
      tracker.addApplication({ ...testApplication, status: 'submitted' });
      tracker.addApplication({ ...testApplication, status: 'researching' });

      const stats = tracker.getStatistics();
      expect(stats.appliedScholarships).toBe(2);
    });

    it('should calculate awarded scholarships', () => {
      tracker.addApplication({ ...testApplication, status: 'awarded', awardAmount: 5000 });
      tracker.addApplication({ ...testApplication, status: 'awarded', awardAmount: 10000 });
      tracker.addApplication({ ...testApplication, status: 'rejected' });

      const stats = tracker.getStatistics();
      expect(stats.awardedScholarships).toBe(2);
    });

    it('should calculate total award amount', () => {
      tracker.addApplication({ ...testApplication, status: 'awarded', awardAmount: 5000 });
      tracker.addApplication({ ...testApplication, status: 'awarded', awardAmount: 10000 });
      tracker.addApplication({ ...testApplication, status: 'rejected' });

      const stats = tracker.getStatistics();
      expect(stats.totalAwardAmount).toBe(15000);
    });

    it('should return zero statistics for empty tracker', () => {
      const stats = tracker.getStatistics();

      expect(stats.totalScholarships).toBe(0);
      expect(stats.appliedScholarships).toBe(0);
      expect(stats.awardedScholarships).toBe(0);
      expect(stats.totalAwardAmount).toBe(0);
    });

    it('should handle missing award amounts', () => {
      tracker.addApplication({ ...testApplication, status: 'awarded' });
      tracker.addApplication({ ...testApplication, status: 'awarded', awardAmount: 5000 });

      const stats = tracker.getStatistics();
      expect(stats.totalAwardAmount).toBe(5000);
    });
  });

  describe('localStorage persistence', () => {
    it('should handle corrupt localStorage data gracefully', () => {
      localStorage.setItem('pathwise-scholarship-apps', 'invalid-json');

      const newTracker = new ScholarshipTracker();
      const apps = newTracker.getAllApplications();

      expect(apps).toEqual([]);
    });

    it('should handle missing localStorage data', () => {
      localStorage.clear();

      const newTracker = new ScholarshipTracker();
      const apps = newTracker.getAllApplications();

      expect(apps).toEqual([]);
    });
  });
});
