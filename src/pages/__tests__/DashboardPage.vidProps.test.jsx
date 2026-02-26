/**
 * DashboardPage — Vid Companion Data Prop Tests
 *
 * 1. Grade 9 + assessment data → VidExploreCompanion receives explorationContext
 * 2. No data → companions still return null (not crash)
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: true,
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

// ── Module mocks ──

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
    tier: 'free', isPremium: false,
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
  default: () => <div>PortfolioBalanceCard</div>,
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
  default: () => <div>GoalProgressCard</div>,
}));

// Prop-capturing mock companions
let capturedExploreProps = {};

vi.mock('../../components/vid/companions/VidExploreCompanion', () => ({
  default: (props) => {
    capturedExploreProps = props;
    if (!props.explorationContext && !props.matchingIntelligence) return null;
    return <div data-testid="vid-explore-companion">VidExploreCompanion</div>;
  },
}));

vi.mock('../../components/vid/companions/VidStrategicAdvisor', () => ({
  default: (props) => {
    if (!props.matchingIntelligence && !props.goalProgress && !props.scholarshipContext) return null;
    return <div data-testid="vid-strategic-advisor">VidStrategicAdvisor</div>;
  },
}));

vi.mock('../../components/vid/companions/VidExecutionCoach', () => ({
  default: (props) => {
    if (!props.applicationState) return null;
    return <div data-testid="vid-execution-coach">VidExecutionCoach</div>;
  },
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

describe('DashboardPage — Vid Companion Data Props', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedExploreProps = {};
    localStorage.removeItem('pathwise-underclassmen_assessment_results');
  });

  afterEach(() => {
    localStorage.removeItem('pathwise-underclassmen_assessment_results');
  });

  it('grade 9 + assessment → VidExploreCompanion receives explorationContext', async () => {
    profileMock.grade = '9';
    featureFlagMock.vidEnabled = true;

    localStorage.setItem('pathwise-underclassmen_assessment_results', JSON.stringify({
      grade: 9, overallScore: 72,
      strengths: ['Math'], weaknesses: ['Writing'],
      careerMajor: { interests: ['Science'], careerPathways: ['Engineering'], score: 55 },
      activities: { recommendations: ['Robotics'], activityStrategy: [], score: 65 },
      academicReadiness: { score: 70 }, testPrep: { score: 60 }, collegeReadiness: { score: 50 },
      actionPlan: [], timeline: [],
    }));

    await act(async () => { render(<DashboardPage />); });
    await screen.findByText('Dashboard');

    expect(capturedExploreProps.explorationContext).toBeDefined();
    expect(capturedExploreProps.explorationContext.assessmentCompleted).toBe(true);
    expect(capturedExploreProps.explorationContext.topInterests).toContain('Science');
    expect(screen.getByTestId('vid-explore-companion')).toBeTruthy();
  });

  it('grade 9 no assessment → VidExploreCompanion returns null (no crash)', async () => {
    profileMock.grade = '9';
    featureFlagMock.vidEnabled = true;

    await act(async () => { render(<DashboardPage />); });
    await screen.findByText('Dashboard');

    expect(capturedExploreProps.explorationContext).toBeUndefined();
    expect(screen.queryByTestId('vid-explore-companion')).toBeNull();
  });
});
