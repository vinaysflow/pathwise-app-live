/**
 * Auth Test Utilities
 *
 * Shared helpers for testing authenticated flows.
 */

import { vi } from 'vitest';

export const mockAuthenticatedUser = {
  id: 'test-user-uuid-12345',
  email: 'testuser@example.com',
  created_at: '2024-01-01T00:00:00Z',
};

export const mockAuthenticatedSession = {
  user: mockAuthenticatedUser,
  access_token: 'mock-access-token',
  refresh_token: 'mock-refresh-token',
  expires_at: Date.now() + 3600000,
};

export const mockCompletedProfile = {
  id: mockAuthenticatedUser.id,
  email: mockAuthenticatedUser.email,
  grade: '12th',
  state: 'CA',
  gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
  test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' },
  budget: 'medium',
  major: ['tech', 'business'],
  profile_complete: true,
};

/**
 * Create mock useAuth return value for authenticated user
 */
export const createAuthenticatedMock = (options: {
  profileComplete?: boolean;
  loading?: boolean;
  user?: typeof mockAuthenticatedUser;
} = {}) => {
  const {
    profileComplete = true,
    loading = false,
    user = mockAuthenticatedUser,
  } = options;

  return {
    user,
    session: mockAuthenticatedSession,
    loading,
    isAuthenticated: true,
    profileCompleted: profileComplete,
    profile: profileComplete ? mockCompletedProfile : null,
    signIn: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
  };
};

/**
 * Create mock useAuth return value for unauthenticated user
 */
export const createUnauthenticatedMock = (options: {
  loading?: boolean;
} = {}) => {
  const { loading = false } = options;

  return {
    user: null,
    session: null,
    loading,
    isAuthenticated: false,
    profileCompleted: false,
    profile: null,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
  };
};
