/**
 * importUserData Utility Tests
 *
 * Tests for the user data import functionality
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { importUserData } from '../importUserData';
import { STORAGE_KEYS } from '../DataManagement.types';
import type { UserData } from '../DataManagement.types';

describe('importUserData', () => {
  let localStorageMock: Record<string, string>;
  let mockFileReader: any;

  beforeEach(() => {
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

    // Mock FileReader
    mockFileReader = {
      onload: null,
      onerror: null,
      readAsText: vi.fn(),
      result: null
    };

    class MockFileReader {
      public onload: ((event: any) => void) | null = null;
      public onerror: ((event: any) => void) | null = null;
      public result: any = null;

      readAsText(blob: Blob) {
        mockFileReader.readAsText(blob);
        setTimeout(() => {
          if (this.onload) {
            const content = (blob as any)._content || '{}';
            this.result = content;
            this.onload({ target: { result: content } });
          }
        }, 0);
      }
    }

    global.FileReader = MockFileReader as any;

    // Mock File constructor to store content
    global.File = class MockFile extends Blob {
      constructor(parts: BlobPart[], filename: string, options?: FilePropertyBag) {
        super(parts, options);
        (this as any)._content = parts[0];
        (this as any).name = filename;
      }
    } as any;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Basic Functionality', () => {
    it('returns a promise', () => {
      const mockFile = new File(['{}'], 'test.json', { type: 'application/json' });
      const result = importUserData(mockFile);

      expect(result).toBeInstanceOf(Promise);
    });

    it('resolves with true on successful import', async () => {
      const validData: UserData = {
        profile: {
          formData: { name: 'John' },
          applicationResults: [],
          xp: 100,
          premiumInsights: false
        },
        data: {
          outcomes: [],
          historicalData: {}
        },
        metadata: {
          exportDate: '2025-10-31',
          version: '2.0',
          source: 'MyPathWiz'
        }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json', { type: 'application/json' });

      const result = await importUserData(mockFile);

      expect(result).toBe(true);
    });

    it('reads file as text', async () => {
      const validData: UserData = {
        profile: { formData: {}, applicationResults: [], xp: 0, premiumInsights: false },
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(mockFileReader.readAsText).toHaveBeenCalledWith(mockFile);
    });
  });

  describe('Data Validation', () => {
    it('rejects when profile is missing', async () => {
      const invalidData = {
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(invalidData)], 'test.json');

      await expect(importUserData(mockFile)).rejects.toThrow('Invalid data format');
    });

    it('rejects when metadata is missing', async () => {
      const invalidData = {
        profile: { formData: {}, applicationResults: [], xp: 0, premiumInsights: false },
        data: { outcomes: [], historicalData: {} }
      };

      const mockFile = new File([JSON.stringify(invalidData)], 'test.json');

      await expect(importUserData(mockFile)).rejects.toThrow('Invalid data format');
    });

    it('rejects invalid JSON', async () => {
      const mockFile = new File(['invalid json{'], 'test.json');

      await expect(importUserData(mockFile)).rejects.toThrow();
    });

    it('rejects empty file', async () => {
      const mockFile = new File([''], 'test.json');

      await expect(importUserData(mockFile)).rejects.toThrow();
    });

    it('rejects null data', async () => {
      const mockFile = new File(['null'], 'test.json');

      await expect(importUserData(mockFile)).rejects.toThrow();
    });
  });

  describe('Data Import', () => {
    it('imports formData to localStorage', async () => {
      const validData: UserData = {
        profile: {
          formData: { name: 'Jane', age: 17 },
          applicationResults: [],
          xp: 0,
          premiumInsights: false
        },
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.FORM_DATA,
        JSON.stringify({ name: 'Jane', age: 17 })
      );
    });

    it('imports applicationResults to localStorage', async () => {
      const validData: UserData = {
        profile: {
          formData: {},
          applicationResults: [{ school: 'MIT', status: 'accepted' }],
          xp: 0,
          premiumInsights: false
        },
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.USER_RESULTS,
        JSON.stringify([{ school: 'MIT', status: 'accepted' }])
      );
    });

    it('imports XP to localStorage', async () => {
      const validData: UserData = {
        profile: {
          formData: {},
          applicationResults: [],
          xp: 1500,
          premiumInsights: false
        },
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.XP,
        '1500'
      );
    });

    it('imports premiumInsights to localStorage', async () => {
      const validData: UserData = {
        profile: {
          formData: {},
          applicationResults: [],
          xp: 0,
          premiumInsights: true
        },
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.PREMIUM_INSIGHTS,
        'true'
      );
    });

    it('imports outcomes to localStorage', async () => {
      const validData: UserData = {
        profile: { formData: {}, applicationResults: [], xp: 0, premiumInsights: false },
        data: {
          outcomes: [{ gpa: 4.0, sat: 1500 }],
          historicalData: {}
        },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.OUTCOMES,
        JSON.stringify([{ gpa: 4.0, sat: 1500 }])
      );
    });

    it('imports historicalData to localStorage', async () => {
      const validData: UserData = {
        profile: { formData: {}, applicationResults: [], xp: 0, premiumInsights: false },
        data: {
          outcomes: [],
          historicalData: { 'Harvard': { admissionRate: 0.03 } }
        },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.HISTORICAL_DATA,
        JSON.stringify({ 'Harvard': { admissionRate: 0.03 } })
      );
    });

    it('imports historicalDataTimestamp to localStorage', async () => {
      const validData: UserData = {
        profile: { formData: {}, applicationResults: [], xp: 0, premiumInsights: false },
        data: {
          outcomes: [],
          historicalData: {},
          historicalDataTimestamp: '2025-10-30T12:00:00Z'
        },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.HISTORICAL_DATA_TIMESTAMP,
        '2025-10-30T12:00:00Z'
      );
    });
  });

  describe('Optional Fields', () => {
    it('skips import if formData is missing', async () => {
      const validData: UserData = {
        profile: {
          formData: undefined as any,
          applicationResults: [],
          xp: 0,
          premiumInsights: false
        },
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).not.toHaveBeenCalledWith(
        STORAGE_KEYS.FORM_DATA,
        expect.anything()
      );
    });

    it('skips import if historicalDataTimestamp is missing', async () => {
      const validData: UserData = {
        profile: { formData: {}, applicationResults: [], xp: 0, premiumInsights: false },
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(localStorage.setItem).not.toHaveBeenCalledWith(
        STORAGE_KEYS.HISTORICAL_DATA_TIMESTAMP,
        expect.anything()
      );
    });
  });

  describe('Logging', () => {
    it('logs success message on successful import', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      const validData: UserData = {
        profile: { formData: {}, applicationResults: [], xp: 0, premiumInsights: false },
        data: { outcomes: [], historicalData: {} },
        metadata: { exportDate: '2025-10-31', version: '2.0', source: 'MyPathWiz' }
      };

      const mockFile = new File([JSON.stringify(validData)], 'test.json');

      await importUserData(mockFile);

      expect(consoleSpy).toHaveBeenCalledWith('💾 User data imported successfully');

      consoleSpy.mockRestore();
    });

    it('logs error message on failure', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const mockFile = new File(['invalid'], 'test.json');

      await expect(importUserData(mockFile)).rejects.toThrow();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Error importing user data'),
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Complete Import', () => {
    it('imports all fields when fully populated', async () => {
      const completeData: UserData = {
        profile: {
          formData: { name: 'Complete User', email: 'user@test.com' },
          applicationResults: [{ school: 'Stanford', status: 'pending' }],
          xp: 2500,
          premiumInsights: true
        },
        data: {
          outcomes: [{ gpa: 3.95, sat: 1550, act: 35 }],
          historicalData: { 'Yale': { admissionRate: 0.05 }, 'Princeton': { admissionRate: 0.04 } },
          historicalDataTimestamp: '2025-10-31T10:00:00Z'
        },
        metadata: {
          exportDate: '2025-10-31T12:00:00Z',
          version: '2.0',
          source: 'MyPathWiz College Planning Platform'
        }
      };

      const mockFile = new File([JSON.stringify(completeData)], 'complete-backup.json');

      const result = await importUserData(mockFile);

      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalledTimes(7);
    });
  });
});
