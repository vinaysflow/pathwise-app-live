/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import GoalSettingPage from '../GoalSettingPage';
import type { ValidationResult } from '../../types/ValidationResult.types';
import type { School } from '../../types/School.types';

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

const schoolServiceMocks = vi.hoisted(() => ({
  search: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user-123', email: 'test@example.com' },
    isAuthenticated: true,
    profileCompleted: true,
  }),
}));

vi.mock('../../utils/storage', () => ({
  StorageHelper: {
    load: storageMocks.load,
    save: storageMocks.save,
  },
}));

vi.mock('../../services/schools/SchoolService', () => ({
  SchoolService: {
    search: schoolServiceMocks.search,
  },
}));

vi.mock('../../services/goals/GoalValidationOrchestrator', () => ({
  GoalValidationOrchestrator: {
    validateMultipleGoals: validationMocks.validateMultipleGoals,
  },
}));

vi.mock('../../services/goals/GoalReengineeringService', () => ({
  GoalReengineeringService: {
    calculateRequirements: reengineeringMocks.calculateRequirements,
    analyzeGaps: reengineeringMocks.analyzeGaps,
    generateActionPlan: reengineeringMocks.generateActionPlan,
  },
}));

vi.mock('../../services/goals/GoalService', () => ({
  GoalService: {
    createGoal: vi.fn(),
  },
}));

const mockSchool: School = {
  id: 'school-1',
  name: 'Stanford University',
  location: 'Stanford, CA',
};

const mockValidationResult: ValidationResult = {
  school: mockSchool,
  major: 'Computer Science',
  classification: 'match',
  message: {
    headline: 'Stanford is a MATCH',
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

const renderPage = () =>
  render(
    <BrowserRouter>
      <GoalSettingPage />
    </BrowserRouter>
  );

describe('GoalSettingPage Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storageMocks.load.mockImplementation((key: string) =>
      key === 'profile' ? { grade: '11th', residency_country: 'US' } : null
    );
    validationMocks.validateMultipleGoals.mockResolvedValue([mockValidationResult]);
    reengineeringMocks.calculateRequirements.mockResolvedValue({});
    reengineeringMocks.analyzeGaps.mockReturnValue({});
    reengineeringMocks.generateActionPlan.mockReturnValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Flow: Choice Point → Goal Input → Validation', () => {
    it('should start at choice point', () => {
      renderPage();
      const choicePoint = screen.getByTestId('choice-point');
      expect(within(choicePoint).getByText(/college strategy/i)).toBeInTheDocument();
    });

    it('should navigate to goal input when goal-driven clicked', async () => {
      const user = userEvent.setup();
      renderPage();

      await user.click(screen.getByTestId('choice-goal-driven'));
      expect(await screen.findByText(/Select Your Goal/i)).toBeInTheDocument();
    });

    it('should show validation results after school selection', async () => {
      const user = userEvent.setup();
      schoolServiceMocks.search.mockResolvedValue([mockSchool]);

      renderPage();

      await user.click(screen.getByTestId('choice-goal-driven'));
      expect(await screen.findByText(/Select Your Goal/i)).toBeInTheDocument();

      await user.type(screen.getByTestId('goal-school-search'), 'St');

      const resultButton = await screen.findByTestId('goal-school-result');
      await user.click(resultButton);

      await user.click(screen.getByRole('button', { name: /Computer Science/i }));
      await user.click(screen.getByTestId('goal-input-continue'));

      expect(await screen.findByText(/Your Goal Analysis/i)).toBeInTheDocument();
      expect(screen.getByText('MATCH')).toBeInTheDocument();
    });
  });

  describe('Flow: Choice Point → Exploration', () => {
    it('should navigate to exploration when explore clicked', async () => {
      const user = userEvent.setup();
      renderPage();

      await user.click(screen.getByTestId('choice-exploration'));
      expect(await screen.findByText(/What subjects light you up/i)).toBeInTheDocument();
    });
  });

  describe('Grade-specific behavior', () => {
    it('should show encouraging tone for 9th graders', () => {
      storageMocks.load.mockImplementation((key: string) =>
        key === 'profile' ? { grade: '9th', residency_country: 'US' } : null
      );

      renderPage();
      const choicePoint = screen.getByTestId('choice-point');
      expect(within(choicePoint).getByText(/no pressure/i)).toBeInTheDocument();
    });

    it('should show strategic tone for 11th graders', () => {
      storageMocks.load.mockImplementation((key: string) =>
        key === 'profile' ? { grade: '11th', residency_country: 'US' } : null
      );

      renderPage();
      const choicePoint = screen.getByTestId('choice-point');
      expect(within(choicePoint).getByText(/college strategy/i)).toBeInTheDocument();
    });
  });

  describe('India-specific behavior', () => {
    it('should mention TOEFL for Indian students', () => {
      storageMocks.load.mockImplementation((key: string) =>
        key === 'profile' ? { grade: '11th', residency_country: 'India' } : null
      );

      renderPage();
      const choicePoint = screen.getByTestId('choice-point');
      expect(within(choicePoint).getByText(/application strategy/i)).toBeInTheDocument();
      expect(
        within(screen.getByTestId('choice-goal-driven')).getByText(
          /Get honest feedback including TOEFL/i
        )
      ).toBeInTheDocument();
    });
  });
});
