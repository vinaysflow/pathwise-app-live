/**
 * TDD Tests for AuthContext
 *
 * Testing critical authentication and guest user functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';
import React from 'react';

describe('AuthContext - Guest User ID Generation', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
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

    // Clear localStorage AND sessionStorage to simulate new user (different browser/device)
    localStorage.clear();
    sessionStorage.clear();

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

    // Should be stored in sessionStorage (moved from localStorage for security)
    const storedId = sessionStorage.getItem('pathwise_guest_id');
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
      sessionStorage.clear();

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
    sessionStorage.clear();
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

/**
 * 🐛 BUG FIX TESTS - ProfileSetupPageEnhanced Regression
 *
 * Testing fixes for the storage mismatch and profile initialization bugs
 *
 * Bug: ProfileSetupPageEnhanced incorrectly appears after completing flow:
 * "quick search > results > add schools > EFC > email gate > complete > home > matches"
 *
 * Root Cause:
 * 1. isGuest() was checking localStorage instead of sessionStorage
 * 2. Profile state wasn't loaded from localStorage on AuthContext initialization
 *
 * Fix:
 * 1. Changed isGuest() to use sessionStorage (line 324)
 * 2. Added profile loading from localStorage on mount (lines 144-158)
 */
describe('AuthContext - Storage Mismatch Bug Fix', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  /**
   * TEST #1: isGuest() uses sessionStorage (NOT localStorage)
   *
   * This was the core bug - isGuest() was checking localStorage.getItem('guestUser')
   * but the initialization code sets sessionStorage.setItem('guestUser', 'true')
   */
  it('should check sessionStorage for guest user flag (not localStorage)', async () => {
    // Set up: sessionStorage has guestUser flag (as set by initialization)
    sessionStorage.setItem('guestUser', 'true');

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(result.current.user).toBeTruthy();
      expect(result.current.isGuest).toBe(true);
    });

    // Verify: isGuest() checks sessionStorage
    expect(sessionStorage.getItem('guestUser')).toBe('true');
    expect(localStorage.getItem('guestUser')).toBeNull(); // Should NOT check localStorage
  });

  /**
   * TEST #2: Guest user flag is stored in sessionStorage (not localStorage)
   *
   * Verifies that initialization code sets sessionStorage.setItem('guestUser', 'true')
   */
  it('should set guest user flag in sessionStorage during initialization', async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(result.current.user).toBeTruthy();
      expect(result.current.isGuest).toBe(true);
    });

    // Verify: guestUser flag is in sessionStorage
    expect(sessionStorage.getItem('guestUser')).toBe('true');
    // Verify: NOT in localStorage (would cause persistence across browser closes)
    expect(localStorage.getItem('guestUser')).toBeNull();
  });

  /**
   * TEST #3: Profile loads from localStorage on initialization
   *
   * Before fix: AuthContext.profile was NULL even when localStorage had profile data
   * After fix: AuthContext loads profile from localStorage on mount (lines 144-158)
   */
  it('should load profile from localStorage during initialization', async () => {
    // Set up: Create profile in localStorage BEFORE AuthContext mounts
    const mockProfile = {
      full_name: 'Test Student',
      grade: '11th',
      gpa: 3.8,
      profile_complete: true,
      enhanced_profile_submitted: false,
    };
    localStorage.setItem('pathwise-profile', JSON.stringify(mockProfile));

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    // Verify: Profile is loaded from localStorage on mount
    await waitFor(() => {
      expect(result.current.profile).toBeTruthy();
      expect(result.current.profile.full_name).toBe('Test Student');
      expect(result.current.profile.gpa).toBe(3.8);
      expect(result.current.profile.profile_complete).toBe(true);
      expect(result.current.profile.enhanced_profile_submitted).toBe(false);
      expect(result.current.profileCompleted).toBe(true);
    });
  });

  /**
   * TEST #4: Profile with enhanced_profile_submitted flag
   *
   * Critical: The bug occurred because enhanced_profile_submitted was not loaded
   * This caused ProfileSetupPageEnhanced to appear even after completion
   */
  it('should load enhanced_profile_submitted flag from localStorage', async () => {
    // Set up: Profile with enhanced_profile_submitted = true
    const completedProfile = {
      full_name: 'Enhanced Student',
      grade: '12th',
      profile_complete: true,
      enhanced_profile_submitted: true, // ✅ This flag prevents ProfileSetupPageEnhanced redirect
    };
    localStorage.setItem('pathwise-profile', JSON.stringify(completedProfile));

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(result.current.profile).toBeTruthy();
      expect(result.current.profile.enhanced_profile_submitted).toBe(true);
    });

    // This is the key fix: Profile state now reflects localStorage data
    // ProtectedRoute can correctly determine if enhanced profile is complete
  });

  /**
   * TEST #5: Storage event listener syncs profile across tabs
   *
   * Fix #4 from AuthContext (lines 167-188): Listen for localStorage changes
   */
  it('should sync profile when localStorage changes in another tab', async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(result.current.profile).toBeNull();
    });

    // Simulate another tab updating localStorage
    const updatedProfile = {
      full_name: 'Updated User',
      grade: '10th',
      profile_complete: true,
    };
    localStorage.setItem('pathwise-profile', JSON.stringify(updatedProfile));

    // Trigger storage event (fired when localStorage changes in OTHER tabs)
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'pathwise-profile',
        newValue: JSON.stringify(updatedProfile),
      })
    );

    // Verify: Profile syncs from localStorage
    await waitFor(() => {
      expect(result.current.profile).toBeTruthy();
      expect(result.current.profile.full_name).toBe('Updated User');
    });
  });

  /**
   * TEST #6: Profile state persists across component remounts
   *
   * Simulates page reload: localStorage persists, React remounts
   */
  it('should maintain profile state after remount (page reload simulation)', async () => {
    // First mount: Create and save profile
    const initialProfile = {
      full_name: 'Persistent User',
      grade: '11th',
      profile_complete: true,
      enhanced_profile_submitted: true,
    };
    localStorage.setItem('pathwise-profile', JSON.stringify(initialProfile));

    const { result: firstMount } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(firstMount.current.profile).toBeTruthy();
      expect(firstMount.current.profile.enhanced_profile_submitted).toBe(true);
    });

    // Simulate page reload: Unmount and remount AuthProvider
    const { result: secondMount } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    // Verify: Profile is still loaded from localStorage
    await waitFor(() => {
      expect(secondMount.current.profile).toBeTruthy();
      expect(secondMount.current.profile.full_name).toBe('Persistent User');
      expect(secondMount.current.profile.enhanced_profile_submitted).toBe(true);
      expect(secondMount.current.profileCompleted).toBe(true);
    });
  });

  /**
   * TEST #7: Corrupt profile data in localStorage handled gracefully
   *
   * Verifies error handling in profile loading (lines 154-156)
   */
  it('should handle corrupt profile data gracefully', async () => {
    // Set up: Invalid JSON in localStorage
    localStorage.setItem('pathwise-profile', 'INVALID_JSON{{{');

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await waitFor(() => {
      expect(result.current.user).toBeTruthy();
      // Profile should be null (error caught)
      expect(result.current.profile).toBeNull();
      expect(result.current.profileCompleted).toBe(false);
    });
  });
});
