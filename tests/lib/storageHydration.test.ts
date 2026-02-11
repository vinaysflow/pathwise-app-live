/**
 * Storage Hydration Cache Tests
 *
 * Tests the hydrateStorage() function and its effect on storageAdapter
 * sync methods (getItem, setItem, removeItem, key, length, clear).
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Mock @capacitor/core BEFORE importing storage module
// ---------------------------------------------------------------------------
let mockIsNative = false;

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => mockIsNative,
  },
}));

// Mock Preferences plugin
const mockPreferencesStore: Record<string, string> = {};
const mockPreferences = {
  keys: vi.fn(async () => ({ keys: Object.keys(mockPreferencesStore) })),
  get: vi.fn(async ({ key }: { key: string }) => ({
    value: mockPreferencesStore[key] ?? null,
  })),
  set: vi.fn(async ({ key, value }: { key: string; value: string }) => {
    mockPreferencesStore[key] = value;
  }),
  remove: vi.fn(async ({ key }: { key: string }) => {
    delete mockPreferencesStore[key];
  }),
  clear: vi.fn(async () => {
    Object.keys(mockPreferencesStore).forEach((k) => delete mockPreferencesStore[k]);
  }),
};

vi.mock('@capacitor/preferences', () => ({
  Preferences: mockPreferences,
}));

// Import AFTER mocks
import { hydrateStorage, storageAdapter, sessionAdapter } from '../../src/lib/storage';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function resetPreferencesStore(data: Record<string, string> = {}) {
  Object.keys(mockPreferencesStore).forEach((k) => delete mockPreferencesStore[k]);
  Object.assign(mockPreferencesStore, data);
}

describe('hydrateStorage()', () => {
  beforeEach(() => {
    localStorage.clear();
    resetPreferencesStore();
    vi.clearAllMocks();
  });

  describe('on web (isNative = false)', () => {
    beforeEach(() => {
      mockIsNative = false;
    });

    it('resolves immediately without calling Preferences', async () => {
      await hydrateStorage();
      expect(mockPreferences.keys).not.toHaveBeenCalled();
      expect(mockPreferences.get).not.toHaveBeenCalled();
    });

    it('getItem still delegates to localStorage', () => {
      localStorage.setItem('test-key', 'test-value');
      expect(storageAdapter.getItem('test-key')).toBe('test-value');
    });

    it('setItem still delegates to localStorage', () => {
      storageAdapter.setItem('hello', 'world');
      expect(localStorage.getItem('hello')).toBe('world');
    });

    it('length returns localStorage.length', () => {
      localStorage.setItem('a', '1');
      localStorage.setItem('b', '2');
      expect(storageAdapter.length).toBe(2);
    });
  });
});

describe('storageAdapter sync methods (web)', () => {
  beforeEach(() => {
    mockIsNative = false;
    localStorage.clear();
  });

  it('getItem returns null for missing key', () => {
    expect(storageAdapter.getItem('missing')).toBeNull();
  });

  it('setItem + getItem round-trips', () => {
    storageAdapter.setItem('k', 'v');
    expect(storageAdapter.getItem('k')).toBe('v');
  });

  it('removeItem deletes key', () => {
    storageAdapter.setItem('k', 'v');
    storageAdapter.removeItem('k');
    expect(storageAdapter.getItem('k')).toBeNull();
  });

  it('key() returns key at index', () => {
    localStorage.setItem('alpha', '1');
    expect(storageAdapter.key(0)).toBe('alpha');
  });

  it('length reflects localStorage size', () => {
    expect(storageAdapter.length).toBe(0);
    localStorage.setItem('x', '1');
    expect(storageAdapter.length).toBe(1);
  });
});

describe('sessionAdapter sync methods (web)', () => {
  beforeEach(() => {
    mockIsNative = false;
    sessionStorage.clear();
  });

  it('getItem returns null for missing key', () => {
    expect(sessionAdapter.getItem('missing')).toBeNull();
  });

  it('setItem + getItem round-trips', () => {
    sessionAdapter.setItem('k', 'v');
    expect(sessionAdapter.getItem('k')).toBe('v');
  });
});
