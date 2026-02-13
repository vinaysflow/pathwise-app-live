/**
 * ApplicationsPage Vid Wiring Tests
 *
 * 1. vidEnabled=false → VidExecutionCoach NOT in DOM
 * 2. vidEnabled=true → VidExecutionCoach IS in DOM
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: false,
  promptVersion: 'v1',
}));

const mockUser = vi.hoisted(() => ({ id: 'test-user', email: 'test@test.com' }));

// ── Module mocks ──

vi.mock('../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
  }),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('../../services/applications/ApplicationsService', () => ({
  ApplicationsService: {
    getAll: vi.fn(async () => []),
  },
}));

vi.mock('../../services/schools', () => ({
  SchoolService: {
    getSchoolByName: vi.fn(async () => null),
    getSchoolById: vi.fn(async () => null),
    getSchoolsBatch: vi.fn(async () => []),
  },
}));

vi.mock('../../components/loading/SkeletonCard', () => ({
  SkeletonList: () => <div>Loading...</div>,
}));

vi.mock('../../components/applications/ApplicationProgressCard', () => ({
  default: () => <div>AppCard</div>,
}));

vi.mock('../../components/ui/ConfirmDialog', () => ({
  default: () => null,
}));

vi.mock('../../hooks/useConfirmDialog', () => ({
  useConfirmDialog: () => ({
    dialogProps: { isOpen: false, message: '', onConfirm: vi.fn(), onCancel: vi.fn() },
    showConfirm: vi.fn(),
  }),
}));

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('../../components/vid/companions/VidExecutionCoach', () => ({
  default: () => <div data-testid="vid-execution-coach">VidExecutionCoach</div>,
}));

vi.mock('../../components/error/ErrorBoundary', () => ({
  default: ({ children }) => <>{children}</>,
}));

import ApplicationsPage from '../ApplicationsPage';

// ============================================
// TESTS
// ============================================

describe('ApplicationsPage — Vid wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vidEnabled=false → VidExecutionCoach NOT in DOM', async () => {
    featureFlagMock.vidEnabled = false;

    await act(async () => {
      render(<ApplicationsPage />);
    });

    // After async effects settle, check for the empty state
    await screen.findByText('No Applications Yet');

    expect(screen.queryByTestId('vid-execution-coach')).toBeNull();
  });

  it('vidEnabled=true → VidExecutionCoach IS in DOM', async () => {
    featureFlagMock.vidEnabled = true;

    await act(async () => {
      render(<ApplicationsPage />);
    });

    // After async effects settle, check for the empty state
    await screen.findByText('No Applications Yet');

    expect(screen.getByTestId('vid-execution-coach')).toBeTruthy();
  });
});
