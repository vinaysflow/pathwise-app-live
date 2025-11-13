/**
 * ScoreBreakdown Component Tests - Phase 2.1
 *
 * Tests for enhanced score breakdown visualization component.
 * Shows 4 score dimensions with progress bars and letter grade.
 *
 * Test-First Approach: Write tests before implementation
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ScoreBreakdown } from '../ScoreBreakdown';

describe('ScoreBreakdown Component', () => {
  // Test fixture - typical enhanced scores
  const mockEnhancedScores = {
    programFit: 18,
    financialFit: 17,
    outcomesFit: 8,
    diversityFit: 9,
    totalScore: 52,
    percentageScore: 87,
    letterGrade: 'A',
    emoji: '💎',
    breakdown: {
      programFit: { score: 18, maxScore: 20, percentage: 90 },
      financialFit: { score: 17, maxScore: 20, percentage: 85 },
      outcomesFit: { score: 8, maxScore: 10, percentage: 80 },
      diversityFit: { score: 9, maxScore: 10, percentage: 90 },
    },
  };

  describe('Rendering', () => {
    it('should render without crashing', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);
      expect(screen.getByTestId('score-breakdown')).toBeInTheDocument();
    });

    it('should display letter grade with emoji', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      expect(screen.getByText(/A/)).toBeInTheDocument();
      expect(screen.getByText(/💎/)).toBeInTheDocument();
    });

    it('should display percentage score', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      expect(screen.getByText(/87%/)).toBeInTheDocument();
    });

    it('should display all 4 score dimensions', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      expect(screen.getByText(/Program Fit/i)).toBeInTheDocument();
      expect(screen.getByText(/Financial Fit/i)).toBeInTheDocument();
      expect(screen.getByText(/Outcomes Fit/i)).toBeInTheDocument();
      expect(screen.getByText(/Diversity Fit/i)).toBeInTheDocument();
    });

    it('should display score values with max scores', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      // Check for combined score displays (e.g., "18/20")
      expect(screen.getByText(/18\/20/)).toBeInTheDocument();
      expect(screen.getByText(/17\/20/)).toBeInTheDocument();
      expect(screen.getByText(/8\/10/)).toBeInTheDocument();
      expect(screen.getByText(/9\/10/)).toBeInTheDocument();
    });

    it('should display icons for each dimension', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      // Check for emojis in the document
      const component = screen.getByTestId('score-breakdown');
      expect(component.textContent).toMatch(/📚/); // Program
      expect(component.textContent).toMatch(/💰/); // Financial
      expect(component.textContent).toMatch(/🎯/); // Outcomes
      expect(component.textContent).toMatch(/🌍/); // Diversity
    });
  });

  describe('Progress Bars', () => {
    it('should render progress bars for each dimension', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      const progressBars = screen.getAllByRole('progressbar');
      expect(progressBars).toHaveLength(4);
    });

    it('should set correct aria-valuenow for progress bars', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      const progressBars = screen.getAllByRole('progressbar');

      // Program Fit: 90%
      expect(progressBars[0]).toHaveAttribute('aria-valuenow', '90');
      // Financial Fit: 85%
      expect(progressBars[1]).toHaveAttribute('aria-valuenow', '85');
      // Outcomes Fit: 80%
      expect(progressBars[2]).toHaveAttribute('aria-valuenow', '80');
      // Diversity Fit: 90%
      expect(progressBars[3]).toHaveAttribute('aria-valuenow', '90');
    });

    it('should have aria-valuemin and aria-valuemax', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      const progressBars = screen.getAllByRole('progressbar');
      progressBars.forEach(bar => {
        expect(bar).toHaveAttribute('aria-valuemin', '0');
        expect(bar).toHaveAttribute('aria-valuemax', '100');
      });
    });

    it('should apply color based on score percentage', () => {
      const lowScore = {
        ...mockEnhancedScores,
        breakdown: {
          programFit: { score: 10, maxScore: 20, percentage: 50 },
          financialFit: { score: 8, maxScore: 20, percentage: 40 },
          outcomesFit: { score: 3, maxScore: 10, percentage: 30 },
          diversityFit: { score: 9, maxScore: 10, percentage: 90 },
        },
      };

      render(<ScoreBreakdown enhancedScores={lowScore} />);

      const progressBars = screen.getAllByRole('progressbar');

      // High score (90%) should have green/success color classes
      const highScoreBar = progressBars[3];
      const className = highScoreBar.className;
      expect(className).toMatch(/green|emerald/i);
    });
  });

  describe('Letter Grade Display', () => {
    it('should display A+ grade correctly', () => {
      const aplusScores = {
        ...mockEnhancedScores,
        letterGrade: 'A+',
        emoji: '🏆',
        percentageScore: 95,
      };

      render(<ScoreBreakdown enhancedScores={aplusScores} />);

      expect(screen.getByText(/A\+/)).toBeInTheDocument();
      expect(screen.getByText(/🏆/)).toBeInTheDocument();
    });

    it('should display F grade with warning styling', () => {
      const fScores = {
        ...mockEnhancedScores,
        letterGrade: 'F',
        emoji: '🚨',
        percentageScore: 25,
        totalScore: 15,
      };

      render(<ScoreBreakdown enhancedScores={fScores} />);

      expect(screen.getByText(/🚨/)).toBeInTheDocument();

      // Should have warning/danger styling
      const gradeElement = screen.getByTestId('letter-grade');
      expect(gradeElement.textContent).toContain('F');
      const className = gradeElement.className;
      expect(className).toMatch(/red/i);
    });
  });

  describe('Compact Mode', () => {
    it('should render in compact mode when prop is true', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} compact={true} />);

      const container = screen.getByTestId('score-breakdown');
      expect(container).toHaveClass(/compact/i);
    });

    it('should hide dimension details in compact mode', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} compact={true} />);

      // Should only show letter grade and total, not individual breakdowns
      expect(screen.queryByText(/Program Fit/i)).not.toBeInTheDocument();
    });

    it('should show full breakdown in expanded mode', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} compact={false} />);

      expect(screen.getByText(/Program Fit/i)).toBeInTheDocument();
      expect(screen.getByText(/Financial Fit/i)).toBeInTheDocument();
    });
  });

  describe('Tooltips / Info Buttons', () => {
    it('should render info buttons for each dimension', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      const infoButtons = screen.getAllByRole('button', { name: /info|more/i });
      expect(infoButtons.length).toBeGreaterThanOrEqual(4);
    });

    it('should call onDimensionClick when info button clicked', async () => {
      const user = userEvent.setup();
      const onDimensionClick = vi.fn();

      render(
        <ScoreBreakdown
          enhancedScores={mockEnhancedScores}
          onDimensionClick={onDimensionClick}
        />
      );

      const infoButtons = screen.getAllByRole('button', { name: /info|more/i });
      await user.click(infoButtons[0]);

      expect(onDimensionClick).toHaveBeenCalledWith('programFit');
    });
  });

  describe('Accessibility', () => {
    it('should have semantic HTML structure', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      // Should have headings
      const headings = screen.getAllByRole('heading');
      expect(headings.length).toBeGreaterThan(0);
    });

    it('should have proper aria labels on progress bars', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      const progressBars = screen.getAllByRole('progressbar');
      progressBars.forEach(bar => {
        expect(bar).toHaveAttribute('aria-label');
      });
    });

    it('should be keyboard navigable', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).not.toHaveAttribute('tabindex', '-1');
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero scores gracefully', () => {
      const zeroScores = {
        ...mockEnhancedScores,
        programFit: 0,
        financialFit: 0,
        outcomesFit: 0,
        diversityFit: 0,
        totalScore: 0,
        percentageScore: 0,
        letterGrade: 'F',
        emoji: '🚨',
        breakdown: {
          programFit: { score: 0, maxScore: 20, percentage: 0 },
          financialFit: { score: 0, maxScore: 20, percentage: 0 },
          outcomesFit: { score: 0, maxScore: 10, percentage: 0 },
          diversityFit: { score: 0, maxScore: 10, percentage: 0 },
        },
      };

      render(<ScoreBreakdown enhancedScores={zeroScores} />);

      const gradeElement = screen.getByTestId('letter-grade');
      expect(gradeElement.textContent).toContain('F');
      expect(screen.getByText(/0%/)).toBeInTheDocument();
    });

    it('should handle perfect scores gracefully', () => {
      const perfectScores = {
        programFit: 20,
        financialFit: 20,
        outcomesFit: 10,
        diversityFit: 10,
        totalScore: 60,
        percentageScore: 100,
        letterGrade: 'A+',
        emoji: '🏆',
        breakdown: {
          programFit: { score: 20, maxScore: 20, percentage: 100 },
          financialFit: { score: 20, maxScore: 20, percentage: 100 },
          outcomesFit: { score: 10, maxScore: 10, percentage: 100 },
          diversityFit: { score: 10, maxScore: 10, percentage: 100 },
        },
      };

      render(<ScoreBreakdown enhancedScores={perfectScores} />);

      expect(screen.getByText(/A\+/)).toBeInTheDocument();
      expect(screen.getByText(/100%/)).toBeInTheDocument();
    });

    it('should handle missing enhancedScores prop', () => {
      render(<ScoreBreakdown enhancedScores={null} />);

      // Should show placeholder or empty state
      expect(screen.getByText(/no score/i)).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('should have responsive padding classes', () => {
      render(<ScoreBreakdown enhancedScores={mockEnhancedScores} />);

      const container = screen.getByTestId('score-breakdown');
      const className = container.className;

      // Should have responsive padding (p-4 md:p-6)
      expect(className).toMatch(/p-4/);
      expect(className).toMatch(/md:p-6/);
    });
  });
});
