/**
 * ApplicationsService Notification Integration Tests (TDD)
 *
 * Tests that ApplicationsService correctly integrates with NotificationScheduler
 * for deadline notification management.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ApplicationsService } from '../ApplicationsService';
import { NotificationScheduler } from '../../notifications/NotificationScheduler';

// Mock NotificationScheduler
vi.mock('../../notifications/NotificationScheduler', () => ({
  NotificationScheduler: {
    scheduleForApplication: vi.fn(),
    rescheduleForApplication: vi.fn(),
    cancelScheduleForApplication: vi.fn()
  }
}));

// Mock fetch globally
global.fetch = vi.fn();

describe('ApplicationsService - Notification Integration', () => {
  const SUPABASE_URL = 'https://test.supabase.co';
  const SUPABASE_KEY = 'test-key';

  beforeEach(() => {
    vi.clearAllMocks();

    // Set environment variables
    import.meta.env.VITE_SUPABASE_URL = SUPABASE_URL;
    import.meta.env.VITE_SUPABASE_ANON_KEY = SUPABASE_KEY;
  });

  describe('create()', () => {
    it('should schedule notifications when application is created with deadline', async () => {
      // Arrange
      const mockApplication = {
        user_id: 'user-123',
        school_id: 'school-456',
        school_name: 'MIT',
        deadline: '2024-01-15',
        status: 'in_progress'
      };

      const mockCreatedApplication = {
        id: 'app-789',
        ...mockApplication,
        created_at: new Date().toISOString()
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [mockCreatedApplication]
      });

      // Act
      await ApplicationsService.create(mockApplication);

      // Assert
      expect(NotificationScheduler.scheduleForApplication).toHaveBeenCalledWith(
        'user-123',
        'app-789',
        new Date('2024-01-15')
      );
      expect(NotificationScheduler.scheduleForApplication).toHaveBeenCalledTimes(1);
    });

    it('should NOT schedule notifications when application has no deadline', async () => {
      // Arrange
      const mockApplication = {
        user_id: 'user-123',
        school_id: 'school-456',
        school_name: 'MIT',
        deadline: null,
        status: 'in_progress'
      };

      const mockCreatedApplication = {
        id: 'app-789',
        ...mockApplication,
        created_at: new Date().toISOString()
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [mockCreatedApplication]
      });

      // Act
      await ApplicationsService.create(mockApplication);

      // Assert
      expect(NotificationScheduler.scheduleForApplication).not.toHaveBeenCalled();
    });

    it('should handle notification scheduling errors gracefully', async () => {
      // Arrange
      const mockApplication = {
        user_id: 'user-123',
        school_id: 'school-456',
        deadline: '2024-01-15',
        status: 'in_progress'
      };

      const mockCreatedApplication = {
        id: 'app-789',
        ...mockApplication
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [mockCreatedApplication]
      });

      (NotificationScheduler.scheduleForApplication as any).mockRejectedValueOnce(
        new Error('Notification service unavailable')
      );

      // Act - should not throw, just log error
      await expect(
        ApplicationsService.create(mockApplication)
      ).resolves.not.toThrow();

      // Assert - application was still created
      expect(global.fetch).toHaveBeenCalled();
    });
  });

  describe('update()', () => {
    it('should reschedule notifications when deadline is updated', async () => {
      // Arrange
      const applicationId = 'app-789';
      const updates = {
        deadline: '2024-02-15'
      };

      const mockUpdatedApplication = {
        id: applicationId,
        user_id: 'user-123',
        school_id: 'school-456',
        deadline: '2024-02-15',
        updated_at: new Date().toISOString()
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [mockUpdatedApplication]
      });

      // Act
      await ApplicationsService.update(applicationId, updates);

      // Assert
      expect(NotificationScheduler.rescheduleForApplication).toHaveBeenCalledWith(
        applicationId,
        new Date('2024-02-15')
      );
      expect(NotificationScheduler.rescheduleForApplication).toHaveBeenCalledTimes(1);
    });

    it('should NOT reschedule when deadline is not updated', async () => {
      // Arrange
      const applicationId = 'app-789';
      const updates = {
        status: 'submitted'
      };

      const mockUpdatedApplication = {
        id: applicationId,
        status: 'submitted',
        updated_at: new Date().toISOString()
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [mockUpdatedApplication]
      });

      // Act
      await ApplicationsService.update(applicationId, updates);

      // Assert
      expect(NotificationScheduler.rescheduleForApplication).not.toHaveBeenCalled();
    });

    it('should handle rescheduling errors gracefully', async () => {
      // Arrange
      const applicationId = 'app-789';
      const updates = {
        deadline: '2024-02-15'
      };

      const mockUpdatedApplication = {
        id: applicationId,
        deadline: '2024-02-15'
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [mockUpdatedApplication]
      });

      (NotificationScheduler.rescheduleForApplication as any).mockRejectedValueOnce(
        new Error('Rescheduling failed')
      );

      // Act - should not throw
      await expect(
        ApplicationsService.update(applicationId, updates)
      ).resolves.not.toThrow();
    });
  });

  describe('delete()', () => {
    it('should cancel scheduled notifications when application is deleted', async () => {
      // Arrange
      const applicationId = 'app-789';

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => ''
      });

      // Act
      await ApplicationsService.delete(applicationId);

      // Assert
      expect(NotificationScheduler.cancelScheduleForApplication).toHaveBeenCalledWith(
        applicationId
      );
      expect(NotificationScheduler.cancelScheduleForApplication).toHaveBeenCalledTimes(1);
    });

    it('should handle cancellation errors gracefully', async () => {
      // Arrange
      const applicationId = 'app-789';

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => ''
      });

      (NotificationScheduler.cancelScheduleForApplication as any).mockRejectedValueOnce(
        new Error('Cancellation failed')
      );

      // Act - should not throw
      await expect(
        ApplicationsService.delete(applicationId)
      ).resolves.not.toThrow();

      // Assert - deletion still succeeded
      expect(global.fetch).toHaveBeenCalled();
    });
  });
});
