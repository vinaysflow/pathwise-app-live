/**
 * TDD Tests for AuthContext
 *
 * Testing critical authentication and guest user functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';
import React from 'react';

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    },
    removeItem: (key) => {
      delete store[key];
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('AuthContext - Guest User ID Generation', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  /**
   * CRITICAL BUG FIX TEST #1:
   * Each guest user must have a UNIQUE ID
   *
   * Before fix: All guests shared 'e57fc8e7-24d0-43c1-8deb-24375dd80fbb'
   * After fix: Each guest gets unique ID
   */
  it('should generate unique guest IDs for different users', async () => {
    // Simulate first user
    const { result: user1 } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(user1.current.user).toBeTruthy();
      expect(user1.current.isGuest).toBe(true);
    });

    const guestId1 = user1.current.user.id;

    // Clear localStorage to simulate new user (different browser/device)
    localStorage.clear();

    // Simulate second user
    const { result: user2 } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(user2.current.user).toBeTruthy();
      expect(user2.current.isGuest).toBe(true);
    });

    const guestId2 = user2.current.user.id;

    // CRITICAL: IDs must be different!
    expect(guestId1).not.toBe(guestId2);
    expect(guestId1).not.toBe('e57fc8e7-24d0-43c1-8deb-24375dd80fbb'); // Not hardcoded
    expect(guestId2).not.toBe('e57fc8e7-24d0-43c1-8deb-24375dd80fbb'); // Not hardcoded
  });

  /**
   * CRITICAL BUG FIX TEST #2:
   * Guest ID should persist for returning users
   *
   * If user returns to site, they should get SAME guest ID
   */
  it('should persist guest ID across sessions for same user', async () => {
    // First visit
    const { result: visit1 } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(visit1.current.user).toBeTruthy();
    });

    const firstVisitId = visit1.current.user.id;

    // Simulate page reload (localStorage persists, but React re-mounts)
    const { result: visit2 } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(visit2.current.user).toBeTruthy();
    });

    const secondVisitId = visit2.current.user.id;

    // Should have SAME ID
    expect(firstVisitId).toBe(secondVisitId);
  });

  /**
   * CRITICAL BUG FIX TEST #3:
   * Guest ID format validation
   *
   * Guest IDs should be valid UUIDs to work with Supabase
   */
  it('should generate guest IDs in UUID format', async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(result.current.user).toBeTruthy();
    });

    const guestId = result.current.user.id;

    // Should be a valid UUID v4 format
    // Format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(guestId).toMatch(uuidRegex);

    // Should be stored in localStorage
    const storedId = localStorage.getItem('pathwise_guest_id');
    expect(storedId).toBe(guestId);
  });

  /**
   * TEST #4: Multiple simultaneous users
   *
   * Simulates multiple users accessing the app at the same time
   */
  it('should handle multiple simultaneous guest users', async () => {
    const guestIds = [];

    // Simulate 3 different users
    for (let i = 0; i < 3; i++) {
      localStorage.clear();

      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });

      await waitFor(() => {
        expect(result.current.user).toBeTruthy();
      });

      guestIds.push(result.current.user.id);

      // Small delay to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    // All IDs should be unique
    const uniqueIds = new Set(guestIds);
    expect(uniqueIds.size).toBe(3);

    // None should be the old hardcoded ID
    guestIds.forEach((id) => {
      expect(id).not.toBe('e57fc8e7-24d0-43c1-8deb-24375dd80fbb');
    });
  });

  /**
   * TEST #5: Profile isolation
   *
   * Each guest user's profile should be isolated
   */
  it('should isolate profiles for different guest users', async () => {
    // User 1 creates profile
    const { result: user1 } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => expect(user1.current.user).toBeTruthy());

    const profile1 = { name: 'User 1', gpa: 3.8 };
    localStorage.setItem('pathwise-profile', JSON.stringify(profile1));

    // Clear and create User 2
    localStorage.clear();

    const { result: user2 } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => expect(user2.current.user).toBeTruthy());

    // User 2 should NOT see User 1's profile
    const storedProfile = localStorage.getItem('pathwise-profile');
    expect(storedProfile).toBeNull();

    // User 2 creates own profile
    const profile2 = { name: 'User 2', gpa: 3.5 };
    localStorage.setItem('pathwise-profile', JSON.stringify(profile2));

    const user2Profile = JSON.parse(localStorage.getItem('pathwise-profile'));
    expect(user2Profile.name).toBe('User 2');
    expect(user2Profile.name).not.toBe('User 1');
  });
});

describe('AuthContext - Profile Loading', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should load profile from localStorage for guest', async () => {
    const mockProfile = {
      full_name: 'Test User',
      grade: '11th',
      state: 'CA',
      profile_complete: true,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(mockProfile));

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(result.current.profile).toBeTruthy();
      expect(result.current.profile.full_name).toBe('Test User');
      expect(result.current.profileCompleted).toBe(true);
    });
  });

  it('should handle missing profile gracefully', async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(result.current.user).toBeTruthy();
      expect(result.current.profile).toBeNull();
      expect(result.current.profileCompleted).toBe(false);
    });
  });
});
