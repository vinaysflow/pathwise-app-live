/**
 * UnderclassmenExplorePage Vid Wiring Tests
 *
 * 1. vidEnabled=false → VidExploreCompanion NOT in DOM
 * 2. vidEnabled=true → VidExploreCompanion IS in DOM
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: false,
  promptVersion: 'v1',
}));

// ── Module mocks ──

vi.mock('../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'test-user-123' } }),
}));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          then: vi.fn((cb) => { cb({ error: null }); return { catch: vi.fn() }; }),
        })),
      })),
      upsert: vi.fn(() => ({
        then: vi.fn((cb) => { cb({ error: null }); return { catch: vi.fn() }; }),
      })),
    })),
  },
}));

vi.mock('react-router-dom', () => ({
  Navigate: ({ to }) => <div data-testid="navigate">{to}</div>,
  useNavigate: () => vi.fn(),
}));

vi.mock('../../utils/storage', () => ({
  StorageHelper: {
    load: vi.fn((key) => {
      if (key === 'profile') return { grade: '9th', residency_country: 'US' };
      return null;
    }),
    save: vi.fn(),
  },
}));

vi.mock('../../services/matching/EnhancedMatchingService', () => ({
  EnhancedMatchingService: { findSchoolsByCriteria: vi.fn(async () => []) },
}));

vi.mock('../../components/schools/SchoolCard', () => ({
  SchoolCard: () => <div data-testid="school-card">SchoolCard</div>,
}));

vi.mock('../../components/assessments/Grade9Assessment', () => ({
  default: () => <div>Grade9</div>,
}));

vi.mock('../../components/assessments/Grade10Assessment', () => ({
  default: () => <div>Grade10</div>,
}));

vi.mock('../../components/assessments/Grade11Assessment', () => ({
  default: () => <div>Grade11</div>,
}));

vi.mock('../../utils/monitoring', () => ({
  logError: vi.fn(),
}));

vi.mock('../../hooks/useSchoolEarnings', () => ({
  useBatchSchoolEarnings: () => ({ earningsMap: new Map(), isLoading: false }),
}));

vi.mock('../../hooks/useProfile', () => ({
  useProfile: () => ({
    profile: { grade: '9th', homeState: 'CA' },
    isLoading: false,
    reload: vi.fn(),
  }),
}));

vi.mock('../../utils/gradeUtils', () => ({
  isUnderclassman: () => true,
}));

vi.mock('../../components/vid/companions/VidExploreCompanion', () => ({
  default: () => <div data-testid="vid-explore-companion">VidExploreCompanion</div>,
}));

vi.mock('../../components/error/ErrorBoundary', () => ({
  default: ({ children }) => <>{children}</>,
}));

import UnderclassmenExplorePage from '../UnderclassmenExplorePage';

// ============================================
// TESTS
// ============================================

describe('UnderclassmenExplorePage — Vid wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vidEnabled=false → VidExploreCompanion NOT in DOM', () => {
    featureFlagMock.vidEnabled = false;
    render(<UnderclassmenExplorePage />);

    expect(screen.queryByTestId('vid-explore-companion')).toBeNull();
  });

  it('vidEnabled=true → VidExploreCompanion IS in DOM', () => {
    featureFlagMock.vidEnabled = true;
    render(<UnderclassmenExplorePage />);

    expect(screen.getByTestId('vid-explore-companion')).toBeTruthy();
  });
});
