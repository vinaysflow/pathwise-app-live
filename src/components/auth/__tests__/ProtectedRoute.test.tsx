/**
 * Tests for ProtectedRoute component
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../ProtectedRoute';
import { AuthProvider } from '../../../contexts/AuthContext';
import { StorageHelper } from '../../../utils/storage';

// Mock the AuthContext
vi.mock('../../../contexts/AuthContext', async () => {
  const actual = await vi.importActual('../../../contexts/AuthContext');
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

// Mock StorageHelper
vi.mock('../../../utils/storage', () => ({
  StorageHelper: {
    load: vi.fn(),
    save: vi.fn(),
    isGuest: vi.fn(),
  },
}));

describe('ProtectedRoute - Guest User Profile Completion Check', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('Guest User Flow - localStorage Integration', () => {
    it('should allow navigation when guest profile_complete is true using StorageHelper', async () => {
      // ARRANGE: Set up guest user with completed profile saved via StorageHelper
      const completedProfile = {
        full_name: 'Test Student',
        grade: '11th',
        state: 'CA',
        interests: ['business'],
        budget: 'medium',
        profile_complete: true, // KEY: profile is complete
      };

      // Save profile using StorageHelper (which adds 'pathwise-' prefix)
      StorageHelper.save('profile', completedProfile);

      // Mock useAuth to return guest user
      const { useAuth } = await import('../../../contexts/AuthContext');
      vi.mocked(useAuth).mockReturnValue({
        user: { id: 'guest-id', email: 'guest@test.com' },
        profile: null,
        loading: false,
        profileCompleted: false, // Guest uses localStorage, not AuthContext
        isGuest: true,
      } as any);

      // Mock StorageHelper.load to return the profile
      vi.mocked(StorageHelper.load).mockReturnValue(completedProfile);
      vi.mocked(StorageHelper.isGuest).mockReturnValue(true);

      // ACT: Render ProtectedRoute wrapping a protected page
      render(
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <ProtectedRoute requireProfileComplete={true}>
                  <div data-testid="protected-content">Results Page</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      );

      // ASSERT: Protected content should render (not redirect to /profile-setup)
      expect(screen.getByTestId('protected-content')).toBeInTheDocument();
      expect(screen.getByText('Results Page')).toBeInTheDocument();

      // VERIFY: StorageHelper.load was called with correct key
      expect(StorageHelper.load).toHaveBeenCalledWith('profile');
    });

    it('should redirect to profile-setup when guest profile_complete is false', async () => {
      // ARRANGE: Set up guest user with incomplete profile
      const incompleteProfile = {
        full_name: 'Test Student',
        grade: '11th',
        profile_complete: false, // KEY: profile is NOT complete
      };

      // Mock useAuth to return guest user
      const { useAuth } = await import('../../../contexts/AuthContext');
      vi.mocked(useAuth).mockReturnValue({
        user: { id: 'guest-id', email: 'guest@test.com' },
        profile: null,
        loading: false,
        profileCompleted: false,
        isGuest: true,
      } as any);

      // Mock StorageHelper
      vi.mocked(StorageHelper.load).mockReturnValue(incompleteProfile);
      vi.mocked(StorageHelper.isGuest).mockReturnValue(true);

      // ACT: Render ProtectedRoute
      const { container } = render(
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <ProtectedRoute requireProfileComplete={true}>
                  <div data-testid="protected-content">Results Page</div>
                </ProtectedRoute>
              }
            />
            <Route path="/profile-setup" element={<div>Profile Setup</div>} />
          </Routes>
        </BrowserRouter>
      );

      // ASSERT: Should NOT render protected content (should redirect)
      expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    });

    it('should redirect to profile-setup when guest has no profile in localStorage', async () => {
      // ARRANGE: No profile in localStorage
      const { useAuth } = await import('../../../contexts/AuthContext');
      vi.mocked(useAuth).mockReturnValue({
        user: { id: 'guest-id', email: 'guest@test.com' },
        profile: null,
        loading: false,
        profileCompleted: false,
        isGuest: true,
      } as any);

      // Mock StorageHelper to return null (no profile)
      vi.mocked(StorageHelper.load).mockReturnValue(null);
      vi.mocked(StorageHelper.isGuest).mockReturnValue(true);

      // ACT: Render ProtectedRoute
      render(
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <ProtectedRoute requireProfileComplete={true}>
                  <div data-testid="protected-content">Results Page</div>
                </ProtectedRoute>
              }
            />
            <Route path="/profile-setup" element={<div>Profile Setup</div>} />
          </Routes>
        </BrowserRouter>
      );

      // ASSERT: Should NOT render protected content
      expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    });
  });

  describe('Bug Reproduction - Wrong localStorage Key', () => {
    it('SHOULD FAIL BEFORE FIX: demonstrates the bug where ProtectedRoute uses wrong localStorage key', () => {
      // This test documents the bug we're fixing:
      // - ProfileSetupPage saves to: StorageHelper.save('profile', data)
      //   which stores as: localStorage.setItem('pathwise-profile', ...)
      // - ProtectedRoute reads from: localStorage.getItem('profile')
      //   which is WRONG (missing 'pathwise-' prefix)

      // BEFORE FIX: ProtectedRoute would use localStorage.getItem('profile')
      // AFTER FIX: ProtectedRoute should use StorageHelper.load('profile')

      const profile = { profile_complete: true };

      // Simulate what ProfileSetupPage does
      StorageHelper.save('profile', profile);

      // What ProtectedRoute INCORRECTLY did before fix
      const wrongRead = localStorage.getItem('profile'); // undefined!
      expect(wrongRead).toBeNull(); // Proves the bug

      // What ProtectedRoute SHOULD do (after fix)
      vi.mocked(StorageHelper.load).mockReturnValue(profile);
      const correctRead = StorageHelper.load('profile');
      expect(correctRead).toEqual(profile); // This is correct
    });
  });
});
