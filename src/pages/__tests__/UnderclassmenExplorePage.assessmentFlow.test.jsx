/**
 * @vitest-environment jsdom
 *
 * Assessment Flow Integration Tests
 *
 * 1. No saved results → no results banner shown
 * 2. Saved results in localStorage → banner appears with score
 * 3. handleAssessmentComplete → results view renders
 * 4. Can close results and return to explore view
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

vi.mock('../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => ({ vidEnabled: false, promptVersion: 'v1' }),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'test-user-123' } }),
}));

vi.mock('../../services/sync/SyncService', () => ({
  syncService: {
    write: vi.fn(() => Promise.resolve({})),
    invalidate: vi.fn(),
    readMany: vi.fn((table, filter, opts) => {
      if (table === 'user_assessments' && mockStorageData['underclassmen_assessment_results']) {
        return Promise.resolve([{ raw_result: mockStorageData['underclassmen_assessment_results'] }]);
      }
      return Promise.resolve([]);
    }),
    read: vi.fn(() => Promise.resolve(null)),
  },
}));

vi.mock('../../services/applications/ApplicationsService', () => ({
  ApplicationsService: { create: vi.fn(() => Promise.resolve({})) },
}));

vi.mock('react-router-dom', () => ({
  Navigate: ({ to }) => <div data-testid="navigate">{to}</div>,
  useNavigate: () => vi.fn(),
}));

const mockStorageData = {};
vi.mock('../../utils/storage', () => ({
  StorageHelper: {
    load: vi.fn((key) => {
      if (key === 'profile') return { grade: '9th', residency_country: 'US' };
      return mockStorageData[key] || null;
    }),
    save: vi.fn((key, val) => { mockStorageData[key] = val; }),
  },
}));

vi.mock('../../services/matching/EnhancedMatchingService', () => ({
  EnhancedMatchingService: { findSchoolsByCriteria: vi.fn(async () => []) },
}));

vi.mock('../../components/schools/SchoolCard', () => ({
  SchoolCard: () => <div>SchoolCard</div>,
}));
vi.mock('../../components/assessments/Grade9Assessment', () => ({
  default: ({ onComplete }) => (
    <button data-testid="complete-assessment" onClick={() => onComplete({
      grade: 9, overallScore: 72, strengths: ['Math'], weaknesses: ['Writing'],
      academicReadiness: { score: 70, recommendations: [], currentGPA: 3.5, gpaTrajectory: 'stable', courseRigor: 'moderate', apIBCount: 0, apIBPlanned: 1, subjectStrengths: [], subjectWeaknesses: [] },
      testPrep: { score: 60, testType: 'Neither', testReadiness: 'not-ready', timeline: {}, prepStrategy: [] },
      activities: { score: 65, currentActivities: [], activityCount: 2, leadershipRoles: 0, impactLevel: 'moderate', activityStrategy: [], recommendations: [] },
      careerMajor: { score: 55, interests: ['Science'], careerPathways: [], majorResearch: [], industryAlignment: 'moderate', recommendations: [] },
      collegeReadiness: { score: 50, timelineAwareness: 'fair', applicationPrepChecklist: {}, financialPlanning: 'none', supportSystem: 'moderate', recommendations: [] },
      actionPlan: [], timeline: [],
    })}>Complete</button>
  ),
}));
vi.mock('../../components/assessments/Grade10Assessment', () => ({ default: () => <div>Grade10</div> }));
vi.mock('../../components/assessments/Grade11Assessment', () => ({ default: () => <div>Grade11</div> }));
vi.mock('../../components/assessments/AssessmentResults', () => ({
  default: ({ result, onClose }) => (
    <div data-testid="assessment-results">
      Score: {result.overallScore}
      <button data-testid="close-results" onClick={onClose}>Close</button>
    </div>
  ),
}));
vi.mock('../../utils/monitoring', () => ({ logError: vi.fn() }));
vi.mock('../../hooks/useSchoolEarnings', () => ({ useBatchSchoolEarnings: () => ({}) }));
vi.mock('../../hooks/useProfile', () => ({
  useProfile: () => ({ profile: { grade: '9th' }, isLoading: false, reload: vi.fn() }),
}));
vi.mock('../../utils/gradeUtils', () => ({ isUnderclassman: () => true }));
vi.mock('../../components/error/ErrorBoundary', () => ({
  default: ({ children }) => <>{children}</>,
}));
vi.mock('../../components/vid/companions/VidExploreCompanion', () => ({
  default: () => null,
}));

import UnderclassmenExplorePage from '../../pages/UnderclassmenExplorePage';

describe('UnderclassmenExplorePage — Assessment Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockStorageData).forEach(k => delete mockStorageData[k]);
  });

  it('shows no results banner when no assessment saved', () => {
    render(<UnderclassmenExplorePage />);
    expect(screen.queryByText(/Assessment Complete/)).toBeNull();
  });

  it('shows results banner when assessment exists in Supabase', async () => {
    mockStorageData['underclassmen_assessment_results'] = {
      grade: 9, overallScore: 72, strengths: [], weaknesses: [],
      academicReadiness: { score: 70 }, testPrep: { score: 60 },
      activities: { score: 65 }, careerMajor: { score: 55, interests: [] },
      collegeReadiness: { score: 50 }, actionPlan: [], timeline: [],
    };
    await act(async () => { render(<UnderclassmenExplorePage />); });
    expect(screen.getByText(/Assessment Complete/)).toBeTruthy();
    expect(screen.getByText(/72/)).toBeTruthy();
  });

  it('shows AssessmentResults after completing assessment', async () => {
    render(<UnderclassmenExplorePage />);
    // Open assessment modal
    const assessBtn = screen.getByText(/Quick Assessment/i);
    fireEvent.click(assessBtn);
    // Complete the assessment
    const completeBtn = await screen.findByTestId('complete-assessment');
    fireEvent.click(completeBtn);
    // Results should now be visible
    expect(screen.getByTestId('assessment-results')).toBeTruthy();
    expect(screen.getByText(/Score: 72/)).toBeTruthy();
  });

  it('can close results and return to explore view', async () => {
    render(<UnderclassmenExplorePage />);
    const assessBtn = screen.getByText(/Quick Assessment/i);
    fireEvent.click(assessBtn);
    const completeBtn = await screen.findByTestId('complete-assessment');
    fireEvent.click(completeBtn);
    // Close results
    const closeBtn = screen.getByTestId('close-results');
    fireEvent.click(closeBtn);
    // Results view should be gone, banner should appear
    expect(screen.queryByTestId('assessment-results')).toBeNull();
    expect(screen.getByText(/Assessment Complete/)).toBeTruthy();
  });
});
