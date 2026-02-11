/**
 * profileService Tests
 *
 * Unit tests for ensureProfileExists -- the idempotent check-then-create
 * function that guarantees a public.users row exists for every authenticated user.
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Supabase at the transport level
const mockMaybeSingle = vi.fn();
const mockSelect = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
const mockEq = vi.fn(() => ({ single: mockMaybeSingle, maybeSingle: mockMaybeSingle }));
const mockUpsert = vi.fn(() => ({ select: mockSelect }));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: mockEq,
      })),
      upsert: mockUpsert,
    })),
  },
}));

import { ensureProfileExists } from '../profileService';

describe('ensureProfileExists', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: getUserProfile returns null (no existing row)
    mockEq.mockReturnValue({
      single: vi.fn(() => Promise.resolve({ data: null, error: null })),
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
    });
    // Default: createUserProfile upsert succeeds
    mockMaybeSingle.mockResolvedValue({
      data: { id: 'user-123', email: 'test@example.com', profile_complete: false },
      error: null,
    });
    mockSelect.mockReturnValue({ maybeSingle: mockMaybeSingle });
    mockUpsert.mockReturnValue({ select: mockSelect });
  });

  it('returns existing profile without creating when row already exists', async () => {
    const existingProfile = {
      id: 'user-123',
      email: 'existing@example.com',
      full_name: 'Existing User',
      profile_complete: true,
    };

    mockEq.mockReturnValue({
      single: vi.fn(() => Promise.resolve({ data: existingProfile, error: null })),
      maybeSingle: vi.fn(() => Promise.resolve({ data: existingProfile, error: null })),
    });

    const result = await ensureProfileExists('user-123', {
      email: 'existing@example.com',
      fullName: 'Existing User',
    });

    expect(result.data).toEqual(existingProfile);
    expect(result.error).toBeNull();
    expect(result.created).toBe(false);
    // Should NOT have called upsert
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it('creates profile when no row exists', async () => {
    const createdProfile = {
      id: 'user-456',
      email: 'new@example.com',
      full_name: 'New User',
      profile_complete: false,
    };

    // getUserProfile returns null
    mockEq.mockReturnValue({
      single: vi.fn(() => Promise.resolve({ data: null, error: null })),
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
    });

    // createUserProfile returns the new row
    mockMaybeSingle.mockResolvedValue({ data: createdProfile, error: null });

    const result = await ensureProfileExists('user-456', {
      email: 'new@example.com',
      fullName: 'New User',
    });

    expect(result.data).toEqual(createdProfile);
    expect(result.error).toBeNull();
    expect(result.created).toBe(true);
    // Should have called upsert
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'user-456',
        email: 'new@example.com',
        full_name: 'New User',
        profile_complete: false,
      }),
      expect.objectContaining({
        onConflict: 'id',
      })
    );
  });

  it('creates profile with null fields when metadata is empty', async () => {
    mockEq.mockReturnValue({
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
    });

    mockMaybeSingle.mockResolvedValue({
      data: { id: 'user-789', email: null, full_name: null, profile_complete: false },
      error: null,
    });

    const result = await ensureProfileExists('user-789');

    expect(result.created).toBe(true);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'user-789',
        email: null,
        full_name: null,
      }),
      expect.anything()
    );
  });

  it('returns error and created=false when getUserProfile fails', async () => {
    const fetchError = new Error('Database connection failed');
    mockEq.mockReturnValue({
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: fetchError })),
    });

    // Suppress console.error from profileService
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const result = await ensureProfileExists('user-err', {
      email: 'test@example.com',
    });

    expect(result.data).toBeNull();
    expect(result.error).toBeDefined();
    expect(result.created).toBe(false);
    expect(mockUpsert).not.toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it('returns error and created=true when createUserProfile fails', async () => {
    // getUserProfile returns null (no row)
    mockEq.mockReturnValue({
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
    });

    // createUserProfile fails
    const createError = new Error('Insert failed');
    mockMaybeSingle.mockResolvedValue({ data: null, error: createError });

    // Suppress console.error from profileService
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const result = await ensureProfileExists('user-fail', {
      email: 'test@example.com',
    });

    expect(result.data).toBeNull();
    expect(result.error).toBeDefined();
    expect(result.created).toBe(true);

    consoleSpy.mockRestore();
  });

  it('is idempotent -- calling twice returns same profile', async () => {
    const profile = {
      id: 'user-idem',
      email: 'idem@example.com',
      profile_complete: false,
    };

    // First call: no row, creates it
    mockEq.mockReturnValueOnce({
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
    });
    mockMaybeSingle.mockResolvedValueOnce({ data: profile, error: null });

    const result1 = await ensureProfileExists('user-idem', { email: 'idem@example.com' });
    expect(result1.created).toBe(true);

    // Second call: row now exists
    mockEq.mockReturnValueOnce({
      maybeSingle: vi.fn(() => Promise.resolve({ data: profile, error: null })),
    });

    const result2 = await ensureProfileExists('user-idem', { email: 'idem@example.com' });
    expect(result2.created).toBe(false);
    expect(result2.data).toEqual(profile);
  });
});
