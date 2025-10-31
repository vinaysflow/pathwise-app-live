/**
 * exportUserData Utility Tests
 *
 * Tests for the user data export functionality
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { exportUserData } from '../exportUserData';
import { STORAGE_KEYS } from '../DataManagement.types';

// Mock DOM APIs
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

describe('exportUserData', () => {
  let mockLink: HTMLAnchorElement;
  let appendChildSpy: any;
  let removeChildSpy: any;
  let clickSpy: any;
  let localStorageMock: Record<string, string>;
  let capturedBlobData: any[];

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    capturedBlobData = [];

    // Mock localStorage
    localStorageMock = {};
    global.localStorage = {
      getItem: vi.fn((key: string) => localStorageMock[key] || null),
      setItem: vi.fn((key: string, value: string) => {
        localStorageMock[key] = value;
      }),
      removeItem: vi.fn((key: string) => {
        delete localStorageMock[key];
      }),
      clear: vi.fn(() => {
        localStorageMock = {};
      }),
      length: 0,
      key: vi.fn()
    } as any;

    // Mock Blob to capture data
    global.Blob = class MockBlob {
      constructor(parts: any[], options: any) {
        capturedBlobData = parts;
        return {} as any;
      }
    } as any;

    // Mock document methods
    mockLink = {
      href: '',
      download: '',
      click: vi.fn()
    } as any;

    clickSpy = mockLink.click;
    appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink);
    removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink);
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Basic Functionality', () => {
    it('returns true on successful export', () => {
      const result = exportUserData();
      expect(result).toBe(true);
    });

    it('creates download link and triggers click', () => {
      exportUserData();

      expect(appendChildSpy).toHaveBeenCalledWith(mockLink);
      expect(clickSpy).toHaveBeenCalled();
      expect(removeChildSpy).toHaveBeenCalledWith(mockLink);
    });

    it('sets correct filename with date', () => {
      const dateSpy = vi.spyOn(Date.prototype, 'toISOString').mockReturnValue('2025-10-31T00:00:00.000Z');

      exportUserData();

      expect(mockLink.download).toBe('mypathwiz-backup-2025-10-31.json');

      dateSpy.mockRestore();
    });

    it('logs success message', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      exportUserData();

      expect(consoleSpy).toHaveBeenCalledWith('💾 User data exported successfully');

      consoleSpy.mockRestore();
    });
  });

  describe('Data Collection', () => {
    it('collects formData from localStorage', () => {
      localStorageMock[STORAGE_KEYS.FORM_DATA] = JSON.stringify({ name: 'John', age: 18 });

      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.formData).toEqual({ name: 'John', age: 18 });
    });

    it('collects applicationResults from localStorage', () => {
      localStorageMock[STORAGE_KEYS.USER_RESULTS] = JSON.stringify([{ school: 'MIT', status: 'accepted' }]);

      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.applicationResults).toEqual([{ school: 'MIT', status: 'accepted' }]);
    });

    it('collects XP from localStorage', () => {
      localStorageMock[STORAGE_KEYS.XP] = '1500';

      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.xp).toBe(1500);
    });

    it('collects premiumInsights flag from localStorage', () => {
      localStorageMock[STORAGE_KEYS.PREMIUM_INSIGHTS] = 'true';

      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.premiumInsights).toBe(true);
    });

    it('collects outcomes from localStorage', () => {
      localStorageMock[STORAGE_KEYS.OUTCOMES] = JSON.stringify([{ gpa: 4.0, sat: 1500 }]);

      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.data.outcomes).toEqual([{ gpa: 4.0, sat: 1500 }]);
    });

    it('collects historicalData from localStorage', () => {
      localStorageMock[STORAGE_KEYS.HISTORICAL_DATA] = JSON.stringify({ 'MIT': { admissionRate: 0.04 } });

      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.data.historicalData).toEqual({ 'MIT': { admissionRate: 0.04 } });
    });

    it('collects historicalDataTimestamp from localStorage', () => {
      localStorageMock[STORAGE_KEYS.HISTORICAL_DATA_TIMESTAMP] = '2025-10-31';

      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.data.historicalDataTimestamp).toBe('2025-10-31');
    });
  });

  describe('Metadata', () => {
    it('includes export date in ISO format', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.metadata.exportDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('includes version 2.0', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.metadata.version).toBe('2.0');
    });

    it('includes source as MyPathWiz', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.metadata.source).toBe('MyPathWiz College Planning Platform');
    });
  });

  describe('Default Values', () => {
    it('uses empty object for missing formData', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.formData).toEqual({});
    });

    it('uses empty array for missing applicationResults', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.applicationResults).toEqual([]);
    });

    it('uses 0 for missing XP', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.xp).toBe(0);
    });

    it('uses false for missing premiumInsights', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.premiumInsights).toBe(false);
    });

    it('uses empty array for missing outcomes', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.data.outcomes).toEqual([]);
    });

    it('uses empty object for missing historicalData', () => {
      exportUserData();

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.data.historicalData).toEqual({});
    });
  });

  describe('JSON Formatting', () => {
    it('formats JSON with 2-space indentation', () => {
      exportUserData();

      const jsonString = capturedBlobData[0];
      expect(jsonString).toContain('\n  ');
    });

    it('produces valid JSON', () => {
      exportUserData();

      const jsonString = capturedBlobData[0];
      expect(() => JSON.parse(jsonString)).not.toThrow();
    });
  });

  describe('Error Handling', () => {
    it('returns false on error', () => {
      vi.spyOn(document, 'createElement').mockImplementation(() => {
        throw new Error('Mock error');
      });

      const result = exportUserData();

      expect(result).toBe(false);
    });

    it('logs error message on failure', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      vi.spyOn(document, 'createElement').mockImplementation(() => {
        throw new Error('Mock error');
      });

      exportUserData();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Error exporting user data'),
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });

    it('handles invalid JSON in localStorage gracefully', () => {
      localStorageMock[STORAGE_KEYS.FORM_DATA] = 'invalid json{';

      const result = exportUserData();

      // Should return false due to JSON.parse error
      expect(result).toBe(false);
    });
  });

  describe('DOM Cleanup', () => {
    it('removes link from DOM after download', () => {
      exportUserData();

      expect(appendChildSpy).toHaveBeenCalledTimes(1);
      expect(removeChildSpy).toHaveBeenCalledTimes(1);
    });

    it('cleans up in correct order', () => {
      exportUserData();

      const appendOrder = appendChildSpy.mock.invocationCallOrder[0];
      const clickOrder = clickSpy.mock.invocationCallOrder[0];
      const removeOrder = removeChildSpy.mock.invocationCallOrder[0];

      expect(appendOrder).toBeLessThan(clickOrder);
      expect(clickOrder).toBeLessThan(removeOrder);
    });
  });

  describe('Complete Export', () => {
    it('exports all data when localStorage is fully populated', () => {
      localStorageMock[STORAGE_KEYS.FORM_DATA] = JSON.stringify({ name: 'Jane' });
      localStorageMock[STORAGE_KEYS.USER_RESULTS] = JSON.stringify([{ school: 'Harvard' }]);
      localStorageMock[STORAGE_KEYS.XP] = '2000';
      localStorageMock[STORAGE_KEYS.PREMIUM_INSIGHTS] = 'true';
      localStorageMock[STORAGE_KEYS.OUTCOMES] = JSON.stringify([{ gpa: 3.9 }]);
      localStorageMock[STORAGE_KEYS.HISTORICAL_DATA] = JSON.stringify({ 'Yale': {} });
      localStorageMock[STORAGE_KEYS.HISTORICAL_DATA_TIMESTAMP] = '2025-10-30';

      const result = exportUserData();

      expect(result).toBe(true);

      const exportedData = JSON.parse(capturedBlobData[0]);
      expect(exportedData.profile.formData.name).toBe('Jane');
      expect(exportedData.profile.applicationResults[0].school).toBe('Harvard');
      expect(exportedData.profile.xp).toBe(2000);
      expect(exportedData.profile.premiumInsights).toBe(true);
      expect(exportedData.data.outcomes[0].gpa).toBe(3.9);
      expect(exportedData.data.historicalData.Yale).toBeDefined();
      expect(exportedData.data.historicalDataTimestamp).toBe('2025-10-30');
    });
  });
});
