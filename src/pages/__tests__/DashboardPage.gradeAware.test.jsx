/**
 * DashboardPage Grade-Aware Tests
 *
 * 1. Grade 9 → shows assessment CTA, does NOT show stats grid or portfolio
 * 2. Grade 9 + assessment results → shows score card with category scores
 * 3. Grade 12 → shows senior dashboard with stats grid and portfolio
 * 4. Goals section visible for ALL grades
 * 5. Default (no grade) → senior dashboard
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: false,
  promptVersion: 'v1',
}));

const mockUser = vi.hoisted(() => ({ id: 'test-user', email: 'test@test.com' }));

const profileMock = vi.hoisted(() => ({
  grade: '9',
  _raw: { grade: '9th', gpa: 3.5 },
  gpa: 3.5,
  satScore: null,
  homeState: 'CA',
  residencyCountry: 'US',
  testScoreRangeData: null,
  gpaRangeData: null,
  actScore: null,
}));

// ── Module mocks (same pattern as existing DashboardPage.test.jsx) ──

vi.mock('../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, userRole: 'student' }),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children, to }) => <a href={to}>{children}</a>,
}));

vi.mock('../../hooks/useProfile', () => ({
  useProfile: () => ({ profile: profileMock, isLoading: false, reload: vi.fn() }),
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
    tier: 'free', status: 'active', stripeCustomerId: null, subscriptionId: null,
    endsAt: null, isLoading: false, error: null,
    limits: { schools: 5, scholarships: 5, essays: 'view-only', comparison: false, aiCoaching: 'templates-only', counselor: 5 },
    isPremium: false, isPastDue: false, refresh: vi.fn(),
  }),
}));

vi.mock('../../services/applications/ApplicationsService', () => ({
  ApplicationsService: { getAll: vi.fn(async () => []), create: vi.fn(async () => ({})) },
}));

vi.mock('../../services/essays/EssayService', () => ({
  EssayService: { getAll: vi.fn(async () => []), getUserEssays: vi.fn(async () => []) },
}));

vi.mock('../../services/schools/SchoolService', () => ({
  SchoolService: { getAll: vi.fn(async () => []), getUserSchools: vi.fn(async () => []), getAllSchools: vi.fn(async () => []) },
}));

vi.mock('../../components/UpgradeModal', () => ({ UpgradeModal: () => null }));
vi.mock('../../components/portfolio/PortfolioBalanceCard', () => ({
  default: () => <div data-testid="portfolio-balance-card">PortfolioBalanceCard</div>,
}));
vi.mock('../../services/classification/classifyPortfolio', () => ({
  calculatePortfolioBalance: () => ({ score: 75, grade: 'B' }),
}));
vi.mock('../../components/loading/SkeletonCard', () => ({
  SkeletonGrid: () => <div data-testid="loading-skeleton">Loading...</div>,
}));
vi.mock('../../config/market', () => ({
  MarketConfig: { detectMarket: () => 'US', isIndiaStudent: () => false, isIndia: false },
}));
vi.mock('../../services/timeline/core/TimelineManager', () => ({
  TimelineManager: class { getUpcomingMilestones() { return []; } },
}));
vi.mock('../../services/india/IndiaTestTimelineService', () => ({
  IndiaTestTimelineService: { syncFromProfile: vi.fn(), getTimeline: vi.fn(() => []) },
}));
vi.mock('../../services/india/IndiaAlertsService', () => ({
  IndiaAlertsService: { getAlerts: vi.fn(() => []), getAlertsForStudent: vi.fn(() => []) },
}));
vi.mock('../../services/goals/GoalService', () => ({
  GoalService: { getUserGoals: vi.fn(async () => []), getGoals: vi.fn(async () => []) },
}));
vi.mock('../../components/goals/GoalProgressCard', () => ({
  default: () => <div data-testid="goal-progress-card">GoalProgressCard</div>,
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

describe('DashboardPage — Grade-Aware Content', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('pathwise-underclassmen_assessment_results');
    localStorage.removeItem('underclassmen_assessment_results');
  });

  afterEach(() => {
    localStorage.removeItem('pathwise-underclassmen_assessment_results');
    localStorage.removeItem('underclassmen_assessment_results');
  });

  it('grade 9 without assessment → shows "Take Your Assessment" CTA', async () => {
    profileMock.grade = '9';

    await act(async () => {
      render(<DashboardPage />);
    });

    await screen.findByText('Dashboard');

    // Should show assessment CTA
    expect(screen.getByText('Take Your Assessment')).toBeTruthy();
    expect(screen.getByText('Start Assessment')).toBeTruthy();

    // Should NOT show senior stats grid items
    expect(screen.queryByText('Applications')).toBeNull();
    expect(screen.queryByText('Essays')).toBeNull();

    // Should NOT show portfolio balance
    expect(screen.queryByTestId('portfolio-balance-card')).toBeNull();

    // Should show underclassman quick actions
    expect(screen.getByText('Explore Colleges')).toBeTruthy();
    expect(screen.getByText('Set Goals')).toBeTruthy();
  });

  it('grade 9 with assessment → shows score card with category scores', async () => {
    profileMock.grade = '9';

    const mockAssessment = {
      grade: 9,
      overallScore: 72,
      strengths: ['Strong math foundation'],
      weaknesses: ['Limited extracurriculars'],
      academicReadiness: { score: 70 },
      testPrep: { score: 60 },
      activities: { score: 65 },
      careerMajor: { score: 55 },
      collegeReadiness: { score: 50 },
      actionPlan: [],
      timeline: [],
    };
    localStorage.setItem(
      'pathwise-underclassmen_assessment_results',
      JSON.stringify(mockAssessment)
    );

    await act(async () => {
      render(<DashboardPage />);
    });

    await screen.findByText('Dashboard');

    // Should show assessment card with score
    expect(screen.getByText('Your Assessment')).toBeTruthy();
    expect(screen.getByText('72/100')).toBeTruthy();

    // Should show category labels
    expect(screen.getByText('Academic')).toBeTruthy();
    expect(screen.getByText('Test Prep')).toBeTruthy();

    // Should show strengths
    expect(screen.getByText('Strong math foundation')).toBeTruthy();

    // Should NOT show senior content
    expect(screen.queryByTestId('portfolio-balance-card')).toBeNull();
  });

  it('grade 12 → shows senior dashboard with stats grid and portfolio', async () => {
    profileMock.grade = '12';

    await act(async () => {
      render(<DashboardPage />);
    });

    await screen.findByText('Dashboard');

    // Should show senior content
    expect(screen.getByTestId('portfolio-balance-card')).toBeTruthy();

    // Should show senior quick actions
    expect(screen.getByText('Search Schools')).toBeTruthy();
    expect(screen.getByText('Manage Applications')).toBeTruthy();
    expect(screen.getByText('Financial Aid')).toBeTruthy();

    // Should NOT show underclassman content
    expect(screen.queryByText('Take Your Assessment')).toBeNull();
    expect(screen.queryByText('Explore Colleges')).toBeNull();
  });

  it('goals section visible for underclassmen', async () => {
    profileMock.grade = '9th';

    await act(async () => {
      render(<DashboardPage />);
    });

    await screen.findByText('Dashboard');

    expect(screen.getByText('My Goals')).toBeTruthy();
  });

  it('goals section visible for seniors', async () => {
    profileMock.grade = '12';

    await act(async () => {
      render(<DashboardPage />);
    });

    await screen.findByText('Dashboard');

    expect(screen.getByText('My Goals')).toBeTruthy();
  });

  it('no grade defaults to senior dashboard', async () => {
    profileMock.grade = undefined;

    await act(async () => {
      render(<DashboardPage />);
    });

    await screen.findByText('Dashboard');

    // Should show senior content (default behavior)
    expect(screen.getByTestId('portfolio-balance-card')).toBeTruthy();
    expect(screen.queryByText('Take Your Assessment')).toBeNull();
  });
});
