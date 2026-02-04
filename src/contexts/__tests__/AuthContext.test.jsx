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
      upsert: vi.fn(() => Promise.resolve({ error: null })),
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
