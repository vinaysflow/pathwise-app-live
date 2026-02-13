/**
 * ResultsPage Vid Wiring Tests
 *
 * 1. vidEnabled=false → no Vid companion in DOM
 * 2. vidEnabled=true + grade 11 → VidStrategicAdvisor in DOM
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: false,
  promptVersion: 'v1',
}));

const normalizedProfileMock = vi.hoisted(() => ({
  grade: '11',
}));

// ── Module mocks ──

vi.mock('../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('../../hooks/useResults', () => ({
  useResults: () => ({
    loading: false,
    error: null,
    userProfile: { grade: '11th', gpa: 3.8 },
    normalizedProfile: normalizedProfileMock,
    displaySchools: { reach: [], match: [], safety: [] },
    totalMatches: 0,
    displayScholarships: [],
    totalMatchedSchools: 0,
    selectedSchool: null,
    showUpgrade: false,
    showLimitedResults: false,
    isProfileEnhanced: true,
    applications: [],
    limits: { schools: 20 },
    scholarships: [],
    showMoreReach: false,
    setShowMoreReach: vi.fn(),
    showMoreMatch: false,
    setShowMoreMatch: vi.fn(),
    showMoreSafety: false,
    setShowMoreSafety: vi.fn(),
    stateFilter: '',
    setStateFilter: vi.fn(),
    handleAddToApplications: vi.fn(),
    handleViewDetails: vi.fn(),
    handleCompareSchool: vi.fn(),
    setSelectedSchool: vi.fn(),
    setShowUpgrade: vi.fn(),
    loadDataAndMatch: vi.fn(),
  }),
}));

vi.mock('../../components/results/SchoolSection', () => ({
  default: () => <div data-testid="school-section">SchoolSection</div>,
}));

vi.mock('../../components/results/SchoolDetailModal', () => ({
  default: () => <div data-testid="school-detail-modal">SchoolDetailModal</div>,
}));

vi.mock('../../components/engagement/EnhancementEngagementCard', () => ({
  default: () => <div>EngagementCard</div>,
}));

vi.mock('../../components/UpgradeModal', () => ({
  UpgradeModal: () => <div>UpgradeModal</div>,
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

import ResultsPage from '../ResultsPage';

// ============================================
// TESTS
// ============================================

describe('ResultsPage — Vid wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vidEnabled=false → no Vid companion in DOM', () => {
    featureFlagMock.vidEnabled = false;
    render(<ResultsPage />);

    expect(screen.queryByTestId('vid-strategic-advisor')).toBeNull();
    expect(screen.queryByTestId('vid-execution-coach')).toBeNull();
  });

  it('vidEnabled=true + grade 11 → VidStrategicAdvisor in DOM', () => {
    featureFlagMock.vidEnabled = true;
    normalizedProfileMock.grade = '11';
    render(<ResultsPage />);

    expect(screen.getByTestId('vid-strategic-advisor')).toBeTruthy();
    expect(screen.queryByTestId('vid-execution-coach')).toBeNull();
  });
});
