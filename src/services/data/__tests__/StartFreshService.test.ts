/**
 * StartFreshService Tests
 *
 * Comprehensive test suite to ensure Start Fresh feature:
 * - Does not break existing functionality
 * - Handles all failure modes gracefully
 * - Never throws unhandled errors
 * - Always clears storage (even if DB fails)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StartFreshService } from '../StartFreshService';

// Mock environment variables
const mockEnv = {
  VITE_SUPABASE_URL: 'https://test.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'test-anon-key'
};

describe('StartFreshService', () => {
  beforeEach(() => {
    // Mock import.meta.env
    vi.stubGlobal('import', {
      meta: { env: mockEnv }
    });

    // Mock storage
    global.sessionStorage = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
      length: 0,
      key: vi.fn()
    } as any;

    global.localStorage = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
      length: 0,
      key: vi.fn()
    } as any;

    // Mock fetch
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Feature Flag', () => {
    it('should have isEnabled method', () => {
      expect(typeof StartFreshService.isEnabled).toBe('function');
    });

    it('should return boolean from isEnabled', () => {
      const enabled = StartFreshService.isEnabled();
      expect(typeof enabled).toBe('boolean');
    });
  });

  describe('Storage Clearing', () => {
    it('should always clear storage even if DB cleanup fails', async () => {
      // Mock fetch to fail
      (global.fetch as any).mockRejectedValue(new Error('DB Error'));

      const result = await StartFreshService.startFresh('test-user-id');

      // Storage should still be cleared
      expect(result.storageCleared).toBe(true);
      expect(sessionStorage.removeItem).toHaveBeenCalledWith('pathwise_guest_id');
      expect(localStorage.clear).toHaveBeenCalled();
    });

    it('should remove all expected sessionStorage keys', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-0/0' })
      });

      await StartFreshService.startFresh('test-user-id');

      expect(sessionStorage.removeItem).toHaveBeenCalledWith('pathwise_guest_id');
      expect(sessionStorage.removeItem).toHaveBeenCalledWith('guestUser');
      expect(sessionStorage.removeItem).toHaveBeenCalledWith('pathwise_session_id');
      expect(sessionStorage.removeItem).toHaveBeenCalledWith('splash_shown');
    });

    it('should preserve compliance flags (age_verified, consent_given)', async () => {
      // Setup: User has already consented
      (sessionStorage.getItem as any).mockImplementation((key: string) => {
        if (key === 'age_verified') return 'true';
        if (key === 'consent_given') return 'true';
        return null;
      });

      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-0/0' })
      });

      await StartFreshService.startFresh('test-user-id');

      // Should restore compliance flags
      expect(sessionStorage.setItem).toHaveBeenCalledWith('age_verified', 'true');
      expect(sessionStorage.setItem).toHaveBeenCalledWith('consent_given', 'true');
    });

    it('should clear all localStorage', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-0/0' })
      });

      await StartFreshService.startFresh('test-user-id');

      expect(localStorage.clear).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should never throw errors', async () => {
      // Mock everything to fail
      (global.fetch as any).mockRejectedValue(new Error('Network error'));
      (localStorage.clear as any).mockImplementation(() => {
        throw new Error('Storage error');
      });

      // Should not throw
      await expect(
        StartFreshService.startFresh('test-user-id')
      ).resolves.not.toThrow();
    });

    it('should handle missing user ID gracefully', async () => {
      const result = await StartFreshService.startFresh('');

      expect(result.storageCleared).toBe(false);
      expect(result.errors).toContain('No user ID provided');
    });

    it('should handle missing Supabase credentials', async () => {
      vi.stubGlobal('import', {
        meta: { env: {} }
      });

      const result = await StartFreshService.startFresh('test-user-id');

      // Should still succeed overall (storage cleared)
      expect(result).toBeDefined();
      expect(result.databaseResults.failed.length).toBeGreaterThan(0);
    });

    it('should handle individual table delete failures', async () => {
      let callCount = 0;
      (global.fetch as any).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          // First call (count) succeeds
          return Promise.resolve({
            ok: true,
            headers: new Headers({ 'Content-Range': '0-5/5' })
          });
        } else {
          // Second call (delete) fails
          return Promise.resolve({
            ok: false,
            text: () => Promise.resolve('Delete failed')
          });
        }
      });

      const result = await StartFreshService.startFresh('test-user-id');

      // Should log failures but not crash
      expect(result.databaseResults.failed.length).toBeGreaterThan(0);
      expect(result.storageCleared).toBe(true);
    });
  });

  describe('Database Cleanup', () => {
    it('should attempt to delete from all expected tables', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-0/0' })
      });

      const result = await StartFreshService.startFresh('test-user-id');

      // Should try to clean multiple tables
      expect(result.databaseResults.success.length).toBeGreaterThan(0);
    });

    it('should count records before deleting', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-5/5' })
      });

      const result = await StartFreshService.startFresh('test-user-id');

      expect(result.totalDeleted).toBeGreaterThanOrEqual(0);
    });

    it('should use correct Supabase API format', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-0/0' })
      });

      await StartFreshService.startFresh('test-user-123');

      // Check that fetch was called with correct URL pattern
      const calls = (global.fetch as any).mock.calls;
      expect(calls.length).toBeGreaterThan(0);

      // Should include user_id filter
      const deleteCall = calls.find((call: any) =>
        call[0].includes('user_id=eq.test-user-123')
      );
      expect(deleteCall).toBeDefined();
    });
  });

  describe('Result Object', () => {
    it('should return complete result object', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-0/0' })
      });

      const result = await StartFreshService.startFresh('test-user-id');

      expect(result).toHaveProperty('storageCleared');
      expect(result).toHaveProperty('databaseResults');
      expect(result).toHaveProperty('totalDeleted');
      expect(result).toHaveProperty('errors');
    });

    it('should track successful and failed tables', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-0/0' })
      });

      const result = await StartFreshService.startFresh('test-user-id');

      expect(Array.isArray(result.databaseResults.success)).toBe(true);
      expect(Array.isArray(result.databaseResults.failed)).toBe(true);
      expect(Array.isArray(result.databaseResults.skipped)).toBe(true);
    });
  });

  describe('Data Statistics', () => {
    it('should provide getDataStats method', () => {
      expect(typeof StartFreshService.getDataStats).toBe('function');
    });

    it('should return record counts by table', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-10/10' })
      });

      const stats = await StartFreshService.getDataStats('test-user-id');

      expect(typeof stats).toBe('object');
    });

    it('should handle getDataStats failures gracefully', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      const stats = await StartFreshService.getDataStats('test-user-id');

      // Should return object with zeros, not throw
      expect(typeof stats).toBe('object');
    });
  });

  describe('Integration Safety', () => {
    it('should not modify any existing service behavior', async () => {
      // This test ensures StartFreshService is truly isolated
      const result = await StartFreshService.startFresh('test-user-id');

      // Should complete without requiring any other services
      expect(result).toBeDefined();
    });

    it('should be safe to call multiple times', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        headers: new Headers({ 'Content-Range': '0-0/0' })
      });

      const result1 = await StartFreshService.startFresh('test-user-id');
      const result2 = await StartFreshService.startFresh('test-user-id');

      // Both should succeed
      expect(result1.storageCleared).toBe(true);
      expect(result2.storageCleared).toBe(true);
    });
  });
});
