/**
 * GoalSettingPage — From Assessment Bridge Tests
 *
 * 1. Navigation without state → normal choice screen
 * 2. fromAssessment with interests → skips to CurrentStateStep
 * 3. fromAssessment with empty interests → stays on InterestExplorationStep
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'test-user' } }),
}));

vi.mock('../../hooks/useProfile', () => ({
  useProfile: () => ({
    profile: {
      grade: '9th', _raw: { grade: '9th', gpa: 3.5 },
      gpa: 3.5, major: undefined,
      gpaRangeData: undefined, testScoreRangeData: undefined,
      residencyCountry: 'US',
    },
    isLoading: false, reload: vi.fn(),
  }),
}));

vi.mock('../../utils/storage', () => ({
  StorageHelper: {
    load: vi.fn(() => null),
    save: vi.fn(),
  },
}));

vi.mock('../../utils/monitoring', () => ({ logError: vi.fn() }));

vi.mock('../../services/goals/GoalService', () => ({
  GoalService: { createGoal: vi.fn(async () => ({})) },
}));
vi.mock('../../services/goals/GoalValidationOrchestrator', () => ({
  GoalValidationOrchestrator: { validateGoal: vi.fn(async () => ({ isValid: true })) },
}));
vi.mock('../../services/goals/GoalReengineeringService', () => ({
  GoalReengineeringService: { generateRoadmap: vi.fn(async () => ({})) },
}));
vi.mock('../../utils/gradeMessaging', () => ({
  getGradeMessaging: () => ({
    title: 'Test', subtitle: 'Test', ctaText: 'Go',
    choiceHeadline: 'Choose', choiceSubtext: 'Pick a path',
    goalDrivenDesc: 'Set goals',
  }),
}));

// Mock sub-components to keep test focused
vi.mock('../../components/goals/ChoicePointStep', () => ({
  default: () => <div data-testid="choice-step">Choose a path</div>,
}));
vi.mock('../../components/goals/GoalSelectionStep', () => ({
  default: () => <div data-testid="goal-selection">Goal Selection</div>,
}));
vi.mock('../../components/goals/ValidationStep', () => ({
  default: () => <div data-testid="validation-step">Validation</div>,
}));
vi.mock('../../components/goals/InterestExplorationStep', () => ({
  default: () => <div data-testid="interest-exploration">Interest Exploration</div>,
}));
vi.mock('../../components/goals/CurrentStateStep', () => ({
  default: () => <div data-testid="current-state-step">Current State</div>,
}));
vi.mock('../../components/goals/GradeAppropriateRoadmap', () => ({
  default: () => <div data-testid="grade-roadmap">Roadmap</div>,
}));
vi.mock('../../components/goals/GradeAwareRoadmap', () => ({
  default: () => <div data-testid="grade-aware-roadmap">GradeAwareRoadmap</div>,
}));

import GoalSettingPage from '../../pages/GoalSettingPage';

function renderWithState(state: any = null) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/goals/new', state }]}>
      <GoalSettingPage />
    </MemoryRouter>
  );
}

describe('GoalSettingPage — From Assessment Bridge', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no navigation state → shows choice screen', async () => {
    await act(async () => { renderWithState(null); });
    expect(screen.getByTestId('choice-step')).toBeTruthy();
  });

  it('fromAssessment with interests → skips to current-state step', async () => {
    await act(async () => {
      renderWithState({
        fromAssessment: true,
        assessmentResult: {
          grade: 9, overallScore: 72,
          strengths: ['Math'],
          weaknesses: ['Writing'],
          careerMajor: { interests: ['Science', 'Technology'], careerPathways: ['Engineering'] },
          activities: { recommendations: ['Robotics'] },
          academicReadiness: { score: 70, currentGPA: 3.5 },
          testPrep: { score: 60 },
        },
      });
    });

    // Should skip choice + interest exploration → land on current state step
    expect(screen.getByTestId('current-state-step')).toBeTruthy();
    expect(screen.queryByTestId('choice-step')).toBeNull();
    expect(screen.queryByTestId('interest-exploration')).toBeNull();
  });

  it('fromAssessment with empty interests → stays on interest exploration', async () => {
    await act(async () => {
      renderWithState({
        fromAssessment: true,
        assessmentResult: {
          grade: 9, overallScore: 40,
          strengths: [], weaknesses: [],
          careerMajor: { interests: [], careerPathways: [] },
          activities: { recommendations: [] },
          academicReadiness: { score: 30 }, testPrep: { score: 20 },
        },
      });
    });

    // No interests → don't skip interest exploration
    // flowMode is set to 'exploration' but step stays at 'interest-exploration'
    expect(screen.getByTestId('interest-exploration')).toBeTruthy();
    expect(screen.queryByTestId('choice-step')).toBeNull();
    expect(screen.queryByTestId('current-state-step')).toBeNull();
  });
});
