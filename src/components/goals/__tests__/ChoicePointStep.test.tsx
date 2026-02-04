/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChoicePointStep from '../ChoicePointStep';
import { getGradeMessaging } from '../../../utils/gradeMessaging';

describe('ChoicePointStep', () => {
  const mockOnGoalDriven = vi.fn();
  const mockOnExploration = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('9th grade US student', () => {
    it('should display encouraging messaging', () => {
      const messaging = getGradeMessaging('9th', 'US');
      render(
        <ChoicePointStep
          grade="9th"
          country="US"
          messaging={messaging}
          onChooseGoalDriven={mockOnGoalDriven}
          onChooseExploration={mockOnExploration}
        />
      );

      expect(screen.getByText(/start your college journey/i)).toBeInTheDocument();
      expect(screen.getByText(/no pressure/i)).toBeInTheDocument();
    });

    it('should call onChooseGoalDriven when goal card clicked', async () => {
      const messaging = getGradeMessaging('9th', 'US');
      render(
        <ChoicePointStep
          grade="9th"
          country="US"
          messaging={messaging}
          onChooseGoalDriven={mockOnGoalDriven}
          onChooseExploration={mockOnExploration}
        />
      );

      await userEvent.click(screen.getByTestId('choice-goal-driven'));
      expect(mockOnGoalDriven).toHaveBeenCalledTimes(1);
    });

    it('should call onChooseExploration when explore card clicked', async () => {
      const messaging = getGradeMessaging('9th', 'US');
      render(
        <ChoicePointStep
          grade="9th"
          country="US"
          messaging={messaging}
          onChooseGoalDriven={mockOnGoalDriven}
          onChooseExploration={mockOnExploration}
        />
      );

      await userEvent.click(screen.getByTestId('choice-exploration'));
      expect(mockOnExploration).toHaveBeenCalledTimes(1);
    });
  });

  describe('11th grade India student', () => {
    it('should display strategic messaging', () => {
      const messaging = getGradeMessaging('11th', 'India');
      render(
        <ChoicePointStep
          grade="11th"
          country="India"
          messaging={messaging}
          onChooseGoalDriven={mockOnGoalDriven}
          onChooseExploration={mockOnExploration}
        />
      );

      expect(screen.getByText(/application strategy/i)).toBeInTheDocument();
      expect(
        within(screen.getByTestId('choice-goal-driven')).getByText(
          /get honest feedback including toefl/i
        )
      ).toBeInTheDocument();
    });
  });
});
