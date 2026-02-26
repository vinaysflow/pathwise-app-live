/**
 * UnderclassmenExplorePage — Supabase Persistence Tests
 *
 * 1. Assessment completion → syncService.write called with assessment data
 * 2. SyncService failure → no UI error (non-blocking)
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

// ── Hoisted mocks ──

const mockSyncWrite = vi.hoisted(() => vi.fn(() => Promise.resolve({})));
const mockSyncInvalidate = vi.hoisted(() => vi.fn());
const mockSyncReadMany = vi.hoisted(() => vi.fn(() => Promise.resolve([])));
const mockSyncRead = vi.hoisted(() => vi.fn(() => Promise.resolve(null)));

// ── Module mocks ──

vi.mock('../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => ({ vidEnabled: false, promptVersion: 'v1' }),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'test-user-123' } }),
}));

vi.mock('../../services/sync/SyncService', () => ({
  syncService: {
    write: mockSyncWrite,
    invalidate: mockSyncInvalidate,
    readMany: mockSyncReadMany,
    read: mockSyncRead,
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

describe('UnderclassmenExplorePage — Supabase Persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockStorageData).forEach(k => delete mockStorageData[k]);
  });

  it('assessment completion → syncService.write called with assessment data', async () => {
    await act(async () => { render(<UnderclassmenExplorePage />); });

    // Open assessment
    const assessBtn = screen.getByText(/Quick Assessment/i);
    fireEvent.click(assessBtn);

    // Complete it
    const completeBtn = await screen.findByTestId('complete-assessment');
    await act(async () => { fireEvent.click(completeBtn); });

    // syncService.write should have been called with user_assessments table
    expect(mockSyncWrite).toHaveBeenCalledWith(
      'user_assessments',
      expect.objectContaining({
        user_id: 'test-user-123',
        overall_score: 72,
        academic_score: 70,
        career_score: 55,
        activity_score: 65,
        raw_result: expect.objectContaining({ overallScore: 72 }),
      }),
      expect.objectContaining({
        cacheKey: 'sync_assessments_test-user-123',
      })
    );

    // Cache should have been invalidated
    expect(mockSyncInvalidate).toHaveBeenCalledWith('sync_assessments_test-user-123');
  });

  it('SyncService failure does not break UI (non-blocking)', async () => {
    // Make syncService.write fail
    mockSyncWrite.mockRejectedValueOnce(new Error('DB error'));

    await act(async () => { render(<UnderclassmenExplorePage />); });

    const assessBtn = screen.getByText(/Quick Assessment/i);
    fireEvent.click(assessBtn);

    const completeBtn = await screen.findByTestId('complete-assessment');
    await act(async () => { fireEvent.click(completeBtn); });

    // Assessment results should still render despite SyncService failure
    expect(screen.getByTestId('assessment-results')).toBeTruthy();
  });
});
