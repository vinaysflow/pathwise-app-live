/**
 * DashboardPage Vid Wiring Tests
 *
 * 1. vidEnabled=false → no Vid companion in DOM
 * 2. vidEnabled=true + grade 11 → VidStrategicAdvisor in DOM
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

const profileMock = vi.hoisted(() => ({
  grade: '11',
  _raw: { grade: '11th', gpa: 3.5, sat_score: 1350 },
  gpa: 3.5,
  satScore: 1350,
  homeState: 'CA',
  residencyCountry: 'US',
  testScoreRangeData: null,
}));

// ── Module mocks ──

vi.mock('../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    userRole: 'student',
  }),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children, to }) => <a href={to}>{children}</a>,
}));

vi.mock('../../hooks/useProfile', () => ({
  useProfile: () => ({
    profile: profileMock,
    isLoading: false,
    reload: vi.fn(),
  }),
}));

vi.mock('../../hooks/useFeatureGate', () => ({
  useFeatureGate: () => ({
    tier: 'free',
    isPremium: false,
    limits: { schools: 5, counselor: 5 },
    checkSchoolLimit: vi.fn(() => ({ allowed: true })),
    checkScholarshipLimit: vi.fn(() => ({ allowed: true })),
    checkCounselorLimit: vi.fn(() => ({ allowed: true })),
    canAccessFeature: vi.fn(() => ({ allowed: true })),
  }),
}));

vi.mock('../../hooks/useSubscription', () => ({
  useSubscription: () => ({
    tier: 'free',
    status: 'active',
    stripeCustomerId: null,
    subscriptionId: null,
    endsAt: null,
    isLoading: false,
    error: null,
    limits: { schools: 5, scholarships: 5, essays: 'view-only', comparison: false, aiCoaching: 'templates-only', counselor: 5 },
    isPremium: false,
    isPastDue: false,
    refresh: vi.fn(),
  }),
}));

vi.mock('../../services/applications/ApplicationsService', () => ({
  ApplicationsService: {
    getAll: vi.fn(async () => []),
    create: vi.fn(async () => ({})),
  },
}));

vi.mock('../../services/essays/EssayService', () => ({
  EssayService: {
    getAll: vi.fn(async () => []),
    getUserEssays: vi.fn(async () => []),
  },
}));

vi.mock('../../services/schools/SchoolService', () => ({
  SchoolService: {
    getAll: vi.fn(async () => []),
    getUserSchools: vi.fn(async () => []),
    getAllSchools: vi.fn(async () => []),
  },
}));

vi.mock('../../components/UpgradeModal', () => ({
  UpgradeModal: () => null,
}));

vi.mock('../../components/portfolio/PortfolioBalanceCard', () => ({
  default: () => <div>PortfolioBalanceCard</div>,
}));

vi.mock('../../services/classification/classifyPortfolio', () => ({
  calculatePortfolioBalance: () => ({ score: 75, grade: 'B' }),
}));

vi.mock('../../components/loading/SkeletonCard', () => ({
  SkeletonGrid: () => <div data-testid="loading-skeleton">Loading...</div>,
}));

vi.mock('../../config/market', () => ({
  MarketConfig: {
    detectMarket: () => 'US',
    isIndiaStudent: () => false,
    isIndia: false,
  },
}));

vi.mock('../../services/timeline/core/TimelineManager', () => ({
  TimelineManager: class {
    getUpcomingMilestones() { return []; }
  },
}));

vi.mock('../../services/india/IndiaTestTimelineService', () => ({
  IndiaTestTimelineService: {
    syncFromProfile: vi.fn(),
    getTimeline: vi.fn(() => []),
  },
}));

vi.mock('../../services/india/IndiaAlertsService', () => ({
  IndiaAlertsService: {
    getAlerts: vi.fn(() => []),
    getAlertsForStudent: vi.fn(() => []),
  },
}));

vi.mock('../../services/goals/GoalService', () => ({
  GoalService: {
    getUserGoals: vi.fn(async () => []),
    getGoals: vi.fn(async () => []),
  },
}));

vi.mock('../../components/goals/GoalProgressCard', () => ({
  default: () => <div>GoalProgressCard</div>,
}));

vi.mock('../../components/vid/companions/VidExploreCompanion', () => ({
  default: () => <div data-testid="vid-explore-companion">VidExploreCompanion</div>,
}));

vi.mock('../../components/vid/companions/VidStrategicAdvisor', () => ({
  default: () => <div data-testid="vid-strategic-advisor">VidStrategicAdvisor</div>,
}));

vi.mock('../../components/vid/companions/VidExecutionCoach', () => ({
  default: () => <div data-testid="vid-execution-coach">VidExecutionCoach</div>,
}));

vi.mock('../../components/error/ErrorBoundary', () => ({
  default: ({ children }) => <>{children}</>,
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false },
}));

vi.mock('../../services/stripeService', () => ({
  redirectToCheckout: vi.fn(),
}));

import DashboardPage from '../DashboardPage';

// ============================================
// TESTS
// ============================================

describe('DashboardPage — Vid wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vidEnabled=false → no Vid companion in DOM', async () => {
    featureFlagMock.vidEnabled = false;

    await act(async () => {
      render(<DashboardPage />);
    });

    // Wait for loading to finish — "Financial Aid" button always renders after load
    await screen.findByText('Financial Aid');

    expect(screen.queryByTestId('vid-explore-companion')).toBeNull();
    expect(screen.queryByTestId('vid-strategic-advisor')).toBeNull();
    expect(screen.queryByTestId('vid-execution-coach')).toBeNull();
  });

  it('vidEnabled=true + grade 11 → VidStrategicAdvisor in DOM', async () => {
    featureFlagMock.vidEnabled = true;
    profileMock.grade = '11';

    await act(async () => {
      render(<DashboardPage />);
    });

    // Wait for loading to finish
    await screen.findByText('Financial Aid');

    expect(screen.getByTestId('vid-strategic-advisor')).toBeTruthy();
    expect(screen.queryByTestId('vid-explore-companion')).toBeNull();
    expect(screen.queryByTestId('vid-execution-coach')).toBeNull();
  });
});
