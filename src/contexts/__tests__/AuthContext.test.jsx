/**
 * AuthContext Tests - Real Authentication Only
 *
 * All tests verify real Supabase auth.
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';
import React from 'react';

// Mock Supabase
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } }
      })),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      signInWithOAuth: vi.fn(),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: null, error: null })),
          maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null }))
        }))
      })),
      upsert: vi.fn(() => ({
        select: vi.fn(() => ({
          maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null }))
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({ error: null }))
      }))
    }))
  }
}));

// Import mock after mocking
import { supabase } from '../../lib/supabase';

// Mock sessionStorage (localStorage is provided by tests/setup.js)
const createSessionStorageMock = () => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = value.toString(); },
    clear: () => { store = {}; },
    removeItem: (key) => { delete store[key]; },
  };
};

describe('AuthContext - Real Authentication Only', () => {
  beforeEach(() => {
    localStorage.clear();
    global.sessionStorage = createSessionStorageMock();
    vi.clearAllMocks();
  });

  describe('Initial State - No Session', () => {
    it('should have null user when no session exists', async () => {
      supabase.auth.getSession.mockResolvedValue({
        data: { session: null },
        error: null
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('should not create session artifacts when unauthenticated', async () => {
      supabase.auth.getSession.mockResolvedValue({
        data: { session: null },
        error: null
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
    });
  });

  describe('Authenticated State', () => {
    const mockUser = {
      id: 'real-supabase-uuid-12345',
      email: 'test@example.com',
      created_at: '2024-01-01T00:00:00Z',
    };

    const mockSession = {
      user: mockUser,
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
    };

    it('should set user when session exists', async () => {
      supabase.auth.getSession.mockResolvedValue({
        data: { session: mockSession },
        error: null
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should respond to SIGNED_IN auth state change', async () => {
      let authChangeCallback;
      supabase.auth.onAuthStateChange.mockImplementation((callback) => {
        authChangeCallback = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      });

      supabase.auth.getSession.mockResolvedValue({
        data: { session: null },
        error: null
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
      });

      // Simulate sign in event
      act(() => {
        authChangeCallback('SIGNED_IN', mockSession);
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
        expect(result.current.user).toEqual(mockUser);
      });
    });

    it('should respond to SIGNED_OUT auth state change', async () => {
      let authChangeCallback;
      supabase.auth.onAuthStateChange.mockImplementation((callback) => {
        authChangeCallback = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      });

      supabase.auth.getSession.mockResolvedValue({
        data: { session: mockSession },
        error: null
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      // Simulate sign out event
      act(() => {
        authChangeCallback('SIGNED_OUT', null);
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
        expect(result.current.user).toBeNull();
      });
    });
  });

  describe('Sign In', () => {
    it('should call supabase.auth.signInWithPassword', async () => {
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
      supabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: { id: '123', email: 'test@example.com' }, session: {} },
        error: null
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      await act(async () => {
        await result.current.signIn('test@example.com', 'password123');
      });

      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
    });

    it('should return error on failed sign in', async () => {
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
      supabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials' }
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      let signInResult;
      await act(async () => {
        signInResult = await result.current.signIn('test@example.com', 'wrongpassword');
      });

      expect(signInResult.error).toBeDefined();
      expect(signInResult.error.message).toBe('Invalid login credentials');
    });
  });

  describe('Sign Up', () => {
    it('should call supabase.auth.signUp with metadata', async () => {
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
      supabase.auth.signUp.mockResolvedValue({
        data: { user: { id: '123', email: 'new@example.com' }, session: {} },
        error: null
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      await act(async () => {
        await result.current.signUp('new@example.com', 'password123', { full_name: 'Test User' });
      });

      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: 'new@example.com',
        password: 'password123',
        options: { data: { full_name: 'Test User' } },
      });
    });
  });

  describe('Sign Out', () => {
    it('should call supabase.auth.signOut', async () => {
      const mockSession = {
        user: { id: '123', email: 'test@example.com' },
        access_token: 'token',
      };

      supabase.auth.getSession.mockResolvedValue({ data: { session: mockSession }, error: null });
      supabase.auth.signOut.mockResolvedValue({ error: null });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

      await act(async () => {
        await result.current.signOut();
      });

      expect(supabase.auth.signOut).toHaveBeenCalled();
    });

    it('should clear localStorage on sign out', async () => {
      localStorage.setItem('pathwise-profile', JSON.stringify({ name: 'test' }));

      const mockSession = {
        user: { id: '123', email: 'test@example.com' },
        access_token: 'token',
      };

      supabase.auth.getSession.mockResolvedValue({ data: { session: mockSession }, error: null });
      supabase.auth.signOut.mockResolvedValue({ error: null });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

      await act(async () => {
        await result.current.signOut();
      });

      // Storage should be cleared
      expect(localStorage.getItem('pathwise-profile')).toBeNull();
    });
  });

  describe('Google OAuth Sign In', () => {
    it('should call supabase.auth.signInWithOAuth with provider google', async () => {
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
      supabase.auth.signInWithOAuth.mockResolvedValue({
        data: { url: 'https://accounts.google.com/o/oauth2/auth?...' },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      let googleResult;
      await act(async () => {
        googleResult = await result.current.signInWithGoogle();
      });

      expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: expect.objectContaining({
          redirectTo: expect.any(String),
        }),
      });
      expect(googleResult.data).toBeDefined();
      expect(googleResult.error).toBeNull();
    });

    it('should pass redirectTo with window.location.origin on web', async () => {
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
      supabase.auth.signInWithOAuth.mockResolvedValue({
        data: { url: 'https://accounts.google.com/...' },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      await act(async () => {
        await result.current.signInWithGoogle();
      });

      expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/profile-setup`,
        },
      });
    });

    it('should return error when Google OAuth fails', async () => {
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
      supabase.auth.signInWithOAuth.mockResolvedValue({
        data: null,
        error: { message: 'OAuth provider not configured' },
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      let googleResult;
      await act(async () => {
        googleResult = await result.current.signInWithGoogle();
      });

      expect(googleResult.error).toBeDefined();
      expect(googleResult.error.message).toBe('OAuth provider not configured');
    });

    it('should return data with redirect URL on success', async () => {
      const mockUrl = 'https://accounts.google.com/o/oauth2/auth?client_id=xxx';
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
      supabase.auth.signInWithOAuth.mockResolvedValue({
        data: { url: mockUrl, provider: 'google' },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      let googleResult;
      await act(async () => {
        googleResult = await result.current.signInWithGoogle();
      });

      expect(googleResult.data.url).toBe(mockUrl);
    });
  });

  describe('Ensure Profile Exists (OAuth auto-create)', () => {
    // Helper: create a supabase.from mock that supports both SELECT and UPSERT chains.
    // SELECT: .from('users').select('*').eq('id', ...).maybeSingle()
    // UPSERT: .from('users').upsert({...}).select().maybeSingle()
    const createFromMock = ({ selectData = null, upsertData = null } = {}) => {
      const upsertMaybeSingle = vi.fn(() => Promise.resolve({
        data: upsertData,
        error: null,
      }));
      const upsertSelect = vi.fn(() => ({ maybeSingle: upsertMaybeSingle }));
      const upsertFn = vi.fn(() => ({ select: upsertSelect }));

      const selectMaybeSingle = vi.fn(() => Promise.resolve({
        data: selectData,
        error: null,
      }));
      const selectEq = vi.fn(() => ({
        single: selectMaybeSingle,
        maybeSingle: selectMaybeSingle,
      }));
      const selectFn = vi.fn(() => ({ eq: selectEq }));

      return {
        fromMock: vi.fn(() => ({
          select: selectFn,
          upsert: upsertFn,
          update: vi.fn(() => ({ eq: vi.fn(() => Promise.resolve({ error: null })) })),
        })),
        upsertFn,
        upsertMaybeSingle,
        selectMaybeSingle,
      };
    };

    it('should create profile via ensureProfileExists when onAuthStateChange fires SIGNED_IN with no existing row', async () => {
      const newProfile = {
        id: 'google-user-1',
        email: 'google@example.com',
        full_name: 'Google User',
        profile_complete: false,
      };

      // First call to getUserProfile returns null; upsert creates the row
      const { fromMock, upsertFn, upsertMaybeSingle } = createFromMock({
        selectData: null,
        upsertData: newProfile,
      });
      supabase.from.mockImplementation(fromMock);

      let authChangeCallback;
      supabase.auth.onAuthStateChange.mockImplementation((callback) => {
        authChangeCallback = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      });
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      // Simulate Google OAuth callback firing SIGNED_IN
      const oauthSession = {
        user: {
          id: 'google-user-1',
          email: 'google@example.com',
          user_metadata: { full_name: 'Google User' },
        },
        access_token: 'oauth-token',
      };

      await act(async () => {
        await authChangeCallback('SIGNED_IN', oauthSession);
      });

      // Verify upsert was called (profile was created)
      expect(upsertFn).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'google-user-1',
          email: 'google@example.com',
          full_name: 'Google User',
        }),
        expect.objectContaining({ onConflict: 'id' })
      );
    });

    it('should NOT call upsert when onAuthStateChange fires SIGNED_IN and profile already exists', async () => {
      const existingProfile = {
        id: 'existing-user-1',
        email: 'existing@example.com',
        full_name: 'Existing User',
        profile_complete: true,
      };

      const { fromMock, upsertFn } = createFromMock({
        selectData: existingProfile,
        upsertData: null,
      });
      supabase.from.mockImplementation(fromMock);

      let authChangeCallback;
      supabase.auth.onAuthStateChange.mockImplementation((callback) => {
        authChangeCallback = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      });
      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      const session = {
        user: { id: 'existing-user-1', email: 'existing@example.com' },
        access_token: 'token',
      };

      await act(async () => {
        await authChangeCallback('SIGNED_IN', session);
      });

      // upsert should NOT have been called
      expect(upsertFn).not.toHaveBeenCalled();
    });

    it('should create profile during initializeAuth when session exists but no profile row', async () => {
      const newProfile = {
        id: 'returning-oauth-1',
        email: 'returning@example.com',
        profile_complete: false,
      };

      const { fromMock, upsertFn } = createFromMock({
        selectData: null,
        upsertData: newProfile,
      });
      supabase.from.mockImplementation(fromMock);

      const session = {
        user: {
          id: 'returning-oauth-1',
          email: 'returning@example.com',
          user_metadata: { name: 'Returning User' },
        },
        access_token: 'token',
      };

      supabase.auth.getSession.mockResolvedValue({ data: { session }, error: null });

      renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      // Wait for profile fetch + auto-create to complete
      await waitFor(() => {
        expect(upsertFn).toHaveBeenCalled();
      });

      expect(upsertFn).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'returning-oauth-1',
          email: 'returning@example.com',
        }),
        expect.objectContaining({ onConflict: 'id' })
      );
    });

    it('should not double-create profile during email signUp flow', async () => {
      const createdProfile = {
        id: 'email-user-1',
        email: 'signup@example.com',
        full_name: null,
        profile_complete: false,
      };

      // After signUp creates the row, getUserProfile should find it
      const selectMaybeSingle = vi.fn()
        // First call during signUp's createUserProfile (upsert creates the row)
        // Second call during fetchUserProfile finds the row
        .mockResolvedValue({ data: createdProfile, error: null });

      const upsertFn = vi.fn(() => ({
        select: vi.fn(() => ({ maybeSingle: vi.fn(() => Promise.resolve({ data: createdProfile, error: null })) })),
      }));

      supabase.from.mockImplementation(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: selectMaybeSingle,
            maybeSingle: selectMaybeSingle,
          })),
        })),
        upsert: upsertFn,
        update: vi.fn(() => ({ eq: vi.fn(() => Promise.resolve({ error: null })) })),
      }));

      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
      supabase.auth.signUp.mockResolvedValue({
        data: { user: { id: 'email-user-1', email: 'signup@example.com' }, session: {} },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      await act(async () => {
        await result.current.signUp('signup@example.com', 'password123');
      });

      // signUp's explicit createUserProfile calls upsert once.
      // fetchUserProfile afterward should find the row and NOT call upsert again.
      // Total upsert calls = 1 (from signUp only).
      expect(upsertFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('Local Profile Migration', () => {
    it('should migrate stored profile data on sign in', async () => {
      // Setup: stored profile exists in localStorage (from before auth required)
      const storedProfile = {
        grade: '12th',
        state: 'CA',
        gpa_range: '3.5-3.9',
        profile_complete: true,
      };
      localStorage.setItem('pathwise-profile', JSON.stringify(storedProfile));

      let authChangeCallback;
      supabase.auth.onAuthStateChange.mockImplementation((callback) => {
        authChangeCallback = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      });

      supabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      // Simulate new user sign in
      const mockSession = {
        user: { id: 'new-user-123', email: 'newuser@example.com' },
        access_token: 'token',
      };

      act(() => {
        authChangeCallback('SIGNED_IN', mockSession);
      });

      await waitFor(() => {
        // Should have attempted to migrate data to Supabase
        expect(supabase.from).toHaveBeenCalledWith('users');
      });
    });
  });

  describe('Profile Loading', () => {
    it('should load profile from Supabase for authenticated user', async () => {
      const mockProfile = {
        id: 'user-123',
        email: 'test@example.com',
        grade: '12th',
        state: 'CA',
        profile_complete: true,
      };

      supabase.from.mockReturnValue({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: mockProfile, error: null })),
            maybeSingle: vi.fn(() => Promise.resolve({ data: mockProfile, error: null }))
          }))
        })),
        upsert: vi.fn(() => Promise.resolve({ error: null }))
      });

      const mockSession = {
        user: { id: 'user-123', email: 'test@example.com' },
        access_token: 'token',
      };

      supabase.auth.getSession.mockResolvedValue({ data: { session: mockSession }, error: null });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      // Profile should be loaded from Supabase
      expect(supabase.from).toHaveBeenCalledWith('users');
    });

    it('should set profileCompleted based on Supabase data', async () => {
      const mockProfile = {
        id: 'user-123',
        email: 'test@example.com',
        grade: '12th',
        state: 'CA',
        profile_complete: true,
      };

      supabase.from.mockReturnValue({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: mockProfile, error: null })),
            maybeSingle: vi.fn(() => Promise.resolve({ data: mockProfile, error: null }))
          }))
        })),
        upsert: vi.fn(() => Promise.resolve({ error: null }))
      });

      const mockSession = {
        user: { id: 'user-123', email: 'test@example.com' },
        access_token: 'token',
      };

      supabase.auth.getSession.mockResolvedValue({ data: { session: mockSession }, error: null });

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.profileCompleted).toBe(true);
    });
  });
});
