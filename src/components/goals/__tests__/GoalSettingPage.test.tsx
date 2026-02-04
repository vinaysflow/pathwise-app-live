/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GoalSettingPage from '../../../pages/GoalSettingPage';
import type { ValidationResult } from '../../../types/ValidationResult.types';
import type { School } from '../../../types/School.types';

const mockNavigate = vi.fn();

const storageMocks = vi.hoisted(() => ({
  load: vi.fn(),
  save: vi.fn(),
}));

const validationMocks = vi.hoisted(() => ({
  validateMultipleGoals: vi.fn(),
}));

const reengineeringMocks = vi.hoisted(() => ({
  calculateRequirements: vi.fn(),
  analyzeGaps: vi.fn(),
  generateActionPlan: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user-123', email: 'test@example.com' },
    isAuthenticated: true,
    profileCompleted: true,
  }),
}));

vi.mock('../../../utils/storage', () => ({
  StorageHelper: {
    load: storageMocks.load,
    save: storageMocks.save,
  },
}));

vi.mock('../../../services/goals/GoalValidationOrchestrator', () => ({
  GoalValidationOrchestrator: {
    validateMultipleGoals: validationMocks.validateMultipleGoals,
  },
}));

vi.mock('../../../services/goals/GoalReengineeringService', () => ({
  GoalReengineeringService: {
    calculateRequirements: reengineeringMocks.calculateRequirements,
    analyzeGaps: reengineeringMocks.analyzeGaps,
    generateActionPlan: reengineeringMocks.generateActionPlan,
  },
}));

vi.mock('../../../services/goals/GoalService', () => ({
  GoalService: {
    createGoal: vi.fn(),
  },
}));

vi.mock('../GoalSelectionStep', () => {
  const school = { id: 'school-1', name: 'Test University', location: 'Test City' } as School;
  return {
    default: ({ onComplete }: { onComplete: (schools: School[], major: string) => void }) => (
      <button
        type="button"
        data-testid="mock-goal-selection"
        onClick={() => onComplete([school], 'Computer Science')}
      >
        Mock Goal Selection
      </button>
    ),
  };
});

vi.mock('../ValidationStep', () => ({
  default: ({ onContinue }: { onContinue: () => void }) => (
    <div data-testid="mock-validation-step">
      <button type="button" data-testid="mock-validation-continue" onClick={onContinue}>
        Continue
      </button>
    </div>
  ),
}));

vi.mock('../GradeAwareRoadmap', () => ({
  default: () => <div data-testid="mock-roadmap">Roadmap</div>,
}));

vi.mock('../InterestExplorationStep', () => ({
  default: ({ onComplete }: { onComplete: (data: any) => void }) => (
    <button
      type="button"
      data-testid="mock-exploration-complete"
      onClick={() =>
        onComplete({
          academicInterests: ['science'],
          campusEnvironment: 'urban',
          campusSize: 'large',
          activities: ['sports'],
          careerCuriosity: [],
          learningStyle: 'hands-on',
          completedAt: new Date().toISOString(),
          version: 1,
        })
      }
    >
      Complete Exploration
    </button>
  ),
}));

vi.mock('../CurrentStateStep', () => ({
  default: () => <div data-testid="mock-current-state">Current State</div>,
}));

const mockValidationResult: ValidationResult = {
  school: { id: 'school-1', name: 'Test University', location: 'Test City' } as School,
  major: 'Computer Science',
  classification: 'match',
  message: {
    headline: 'Test University is a MATCH',
    subtext: 'You are on track',
    tone: 'strategic',
    showAlternatives: false,
    emphasizeTimeline: false,
  },
  gaps: { overall: { readiness: 70, confidence: 'high' } },
  alternatives: [],
  firstAction: {
    id: 'action-1',
    title: 'Focus on academics',
    description: 'Keep up your GPA',
    category: 'academic',
    priority: 'high',
  },
};

describe('GoalSettingPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storageMocks.load.mockReturnValue({ grade: '9th', residency_country: 'US' });
    validationMocks.validateMultipleGoals.mockResolvedValue([mockValidationResult]);
    reengineeringMocks.calculateRequirements.mockResolvedValue({});
    reengineeringMocks.analyzeGaps.mockReturnValue({});
    reengineeringMocks.generateActionPlan.mockReturnValue({});
  });

  it('should progress through goal-driven flow to roadmap', async () => {
    render(<GoalSettingPage />);

    await userEvent.click(screen.getByTestId('choice-goal-driven'));
    await userEvent.click(screen.getByTestId('mock-goal-selection'));

    expect(await screen.findByTestId('mock-validation-step')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('mock-validation-continue'));
    expect(await screen.findByTestId('mock-roadmap')).toBeInTheDocument();
  });

  it('should progress through exploration flow to current state', async () => {
    render(<GoalSettingPage />);

    await userEvent.click(screen.getByTestId('choice-exploration'));
    await userEvent.click(screen.getByTestId('mock-exploration-complete'));

    expect(await screen.findByTestId('mock-current-state')).toBeInTheDocument();
  });
});
