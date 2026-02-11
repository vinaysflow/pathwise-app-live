/**
 * Tests for initAppLifecycle
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock @capacitor/core
let mockIsNative = false;
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => mockIsNative,
  },
}));

// Mock supabase
vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    realtime: { connect: vi.fn() },
    auth: { refreshSession: vi.fn().mockResolvedValue({}) },
  },
}));

// Mock @capacitor/app
const mockAddListener = vi.fn().mockResolvedValue({ remove: vi.fn() });
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: mockAddListener,
  },
}));

import { initAppLifecycle } from '../../src/lib/appLifecycle';

describe('initAppLifecycle()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsNative = false;
  });

  it('is a no-op on web (does not register listeners)', async () => {
    mockIsNative = false;
    await initAppLifecycle();
    expect(mockAddListener).not.toHaveBeenCalled();
  });

  it('registers appStateChange listener on native', async () => {
    mockIsNative = true;
    await initAppLifecycle();
    expect(mockAddListener).toHaveBeenCalledWith(
      'appStateChange',
      expect.any(Function)
    );
  });
});
