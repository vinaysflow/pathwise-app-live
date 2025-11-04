/**
 * Major Selection Cards Tests
 *
 * Tests for Gen Alpha-optimized major selection using multi-select cards.
 * Conditionally displays majors based on selected career path.
 *
 * Alpha Pattern Requirements:
 * - Multi-select card grid (can select multiple majors)
 * - Conditional rendering based on career path
 * - Selected state: gradient bg (blue→cyan), scale-105, shadow-xl
 * - Hover state: bg-white/20, scale-105
 * - Each card: major name
 * - Responsive grid layout
 * - Smooth animations (200ms)
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import MajorSelectionCards from '../../src/components/profile/MajorSelectionCards';

describe('MajorSelectionCards', () => {
  const mockOnChange = vi.fn();

  const defaultProps = {
    value: [],
    onChange: mockOnChange,
    careerPath: 'engineering'
  };

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  describe('Conditional Rendering', () => {
    it('should not render when no career path is selected', () => {
      const { container } = render(
        <MajorSelectionCards {...defaultProps} careerPath={null} />
      );

      const grid = container.querySelector('[data-testid="major-grid"]');
      expect(grid).not.toBeInTheDocument();
    });

    it('should render engineering majors when career path is engineering', () => {
      render(<MajorSelectionCards {...defaultProps} careerPath="engineering" />);

      expect(screen.getByText(/Computer Science/i)).toBeInTheDocument();
      expect(screen.getByText(/Mechanical Engineering/i)).toBeInTheDocument();
      expect(screen.getByText(/Electrical Engineering/i)).toBeInTheDocument();
    });

    it('should render pre-med majors when career path is pre-med', () => {
      render(<MajorSelectionCards {...defaultProps} careerPath="pre-med" />);

      expect(screen.getByText('Biology')).toBeInTheDocument();
      expect(screen.getByText('Chemistry')).toBeInTheDocument();
      expect(screen.getByText('Biochemistry')).toBeInTheDocument();
    });

    it('should render business majors when career path is business', () => {
      render(<MajorSelectionCards {...defaultProps} careerPath="business" />);

      expect(screen.getByText(/Business Administration/i)).toBeInTheDocument();
      expect(screen.getByText(/Finance/i)).toBeInTheDocument();
      expect(screen.getByText(/Marketing/i)).toBeInTheDocument();
    });

    it('should render pre-law majors when career path is pre-law', () => {
      render(<MajorSelectionCards {...defaultProps} careerPath="pre-law" />);

      expect(screen.getByText(/Political Science/i)).toBeInTheDocument();
      expect(screen.getByText(/Philosophy/i)).toBeInTheDocument();
    });

    it('should render liberal arts majors when career path is liberal-arts', () => {
      render(<MajorSelectionCards {...defaultProps} careerPath="liberal-arts" />);

      expect(screen.getByText('English')).toBeInTheDocument();
      expect(screen.getByText('History')).toBeInTheDocument();
      expect(screen.getByText(/Psychology/i)).toBeInTheDocument();
    });

    it('should show "explore all majors" message when career path is undecided', () => {
      render(<MajorSelectionCards {...defaultProps} careerPath="undecided" />);

      expect(screen.getByText(/explore.*majors/i)).toBeInTheDocument();
    });
  });

  describe('Grid Layout', () => {
    it('should render majors in a grid layout', () => {
      const { container } = render(<MajorSelectionCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="major-grid"]');

      expect(grid).toBeInTheDocument();
      expect(grid!.className).toMatch(/grid/);
    });

    it('should use 2-column grid on mobile, 3-column on larger screens', () => {
      const { container } = render(<MajorSelectionCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="major-grid"]');

      expect(grid!.className).toMatch(/grid-cols-2/);
      expect(grid!.className).toMatch(/sm:grid-cols-3/);
    });
  });

  describe('Multi-Select Behavior', () => {
    it('should allow selecting multiple majors', () => {
      render(<MajorSelectionCards {...defaultProps} />);

      const csCard = screen.getByText(/Computer Science/i).closest('button');
      const eeCard = screen.getByText(/Electrical Engineering/i).closest('button');

      fireEvent.click(csCard!);
      expect(mockOnChange).toHaveBeenCalledWith(['Computer Science']);

      fireEvent.click(eeCard!);
      expect(mockOnChange).toHaveBeenCalledWith(['Electrical Engineering']);
    });

    it('should toggle selection when clicking selected card', () => {
      render(
        <MajorSelectionCards {...defaultProps} value={['Computer Science']} />
      );

      const csCard = screen.getByText(/Computer Science/i).closest('button');
      fireEvent.click(csCard!);

      // Should remove from selection
      expect(mockOnChange).toHaveBeenCalledWith([]);
    });

    it('should add to existing selections', () => {
      render(
        <MajorSelectionCards {...defaultProps} value={['Computer Science']} />
      );

      const eeCard = screen.getByText(/Electrical Engineering/i).closest('button');
      fireEvent.click(eeCard!);

      // Should add to array
      expect(mockOnChange).toHaveBeenCalledWith([
        'Computer Science',
        'Electrical Engineering'
      ]);
    });

    it('should highlight all selected majors', () => {
      render(
        <MajorSelectionCards
          {...defaultProps}
          value={['Computer Science', 'Electrical Engineering']}
        />
      );

      const csCard = screen.getByText(/Computer Science/i).closest('button');
      const eeCard = screen.getByText(/Electrical Engineering/i).closest('button');

      expect(csCard!.className).toMatch(/from-blue-500/);
      expect(csCard!.className).toMatch(/to-cyan-500/);
      expect(eeCard!.className).toMatch(/from-blue-500/);
    });

    it('should not highlight unselected majors', () => {
      render(
        <MajorSelectionCards {...defaultProps} value={['Computer Science']} />
      );

      const meCard = screen.getByText(/Mechanical Engineering/i).closest('button');

      expect(meCard!.className).not.toMatch(/from-blue-500/);
      expect(meCard!.className).toMatch(/bg-white\/10/);
    });
  });

  describe('Selection State Styling', () => {
    it('should apply gradient background to selected cards', () => {
      render(
        <MajorSelectionCards {...defaultProps} value={['Computer Science']} />
      );

      const csCard = screen.getByText(/Computer Science/i).closest('button');

      expect(csCard!.className).toMatch(/bg-gradient-to-br/);
      expect(csCard!.className).toMatch(/from-blue-500/);
      expect(csCard!.className).toMatch(/to-cyan-500/);
    });

    it('should apply scale transform to selected cards', () => {
      render(
        <MajorSelectionCards {...defaultProps} value={['Computer Science']} />
      );

      const csCard = screen.getByText(/Computer Science/i).closest('button');

      expect(csCard!.className).toMatch(/scale-105/);
    });

    it('should apply shadow to selected cards', () => {
      render(
        <MajorSelectionCards {...defaultProps} value={['Computer Science']} />
      );

      const csCard = screen.getByText(/Computer Science/i).closest('button');

      expect(csCard!.className).toMatch(/shadow-xl/);
    });
  });

  describe('Hover States', () => {
    it('should have hover styles on unselected cards', () => {
      render(<MajorSelectionCards {...defaultProps} />);

      const csCard = screen.getByText(/Computer Science/i).closest('button');

      expect(csCard!.className).toMatch(/hover:bg-white\/20/);
      expect(csCard!.className).toMatch(/hover:scale-105/);
    });
  });

  describe('Animation', () => {
    it('should have transition classes for smooth animations', () => {
      render(<MajorSelectionCards {...defaultProps} />);

      const csCard = screen.getByText(/Computer Science/i).closest('button');

      expect(csCard!.className).toMatch(/transition/);
      expect(csCard!.className).toMatch(/duration-200/);
    });
  });

  describe('Accessibility', () => {
    it('should render cards as buttons', () => {
      render(<MajorSelectionCards {...defaultProps} />);

      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should have aria-pressed="true" on selected cards', () => {
      render(
        <MajorSelectionCards {...defaultProps} value={['Computer Science']} />
      );

      const csCard = screen.getByText(/Computer Science/i).closest('button');
      expect(csCard).toHaveAttribute('aria-pressed', 'true');
    });

    it('should have aria-pressed="false" on unselected cards', () => {
      render(
        <MajorSelectionCards {...defaultProps} value={['Computer Science']} />
      );

      const meCard = screen.getByText(/Mechanical Engineering/i).closest('button');
      expect(meCard).toHaveAttribute('aria-pressed', 'false');
    });

    it('should have descriptive aria-label', () => {
      render(<MajorSelectionCards {...defaultProps} />);

      const csCard = screen.getByLabelText(/Select Computer Science/i);
      expect(csCard).toBeInTheDocument();
    });

    it('should have role="group" on container', () => {
      const { container } = render(<MajorSelectionCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="major-grid"]');

      expect(grid).toHaveAttribute('role', 'group');
    });

    it('should have aria-label describing multi-select', () => {
      const { container } = render(<MajorSelectionCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="major-grid"]');

      expect(grid).toHaveAttribute(
        'aria-label',
        expect.stringMatching(/select.*major/i)
      );
    });
  });

  describe('Disabled State', () => {
    it('should disable all cards when disabled prop is true', () => {
      render(<MajorSelectionCards {...defaultProps} disabled={true} />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toBeDisabled();
      });
    });

    it('should not call onChange when disabled card is clicked', () => {
      render(<MajorSelectionCards {...defaultProps} disabled={true} />);

      const csCard = screen.getByText(/Computer Science/i).closest('button');
      fireEvent.click(csCard!);

      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should apply disabled styling', () => {
      render(<MajorSelectionCards {...defaultProps} disabled={true} />);

      const csCard = screen.getByText(/Computer Science/i).closest('button');

      expect(csCard!.className).toMatch(/opacity-50/);
    });
  });

  describe('Error State', () => {
    it('should show error border when error prop is provided', () => {
      render(
        <MajorSelectionCards {...defaultProps} error="Please select at least one major" />
      );

      const grid = screen.getByTestId('major-grid');
      expect(grid.className).toMatch(/border-red/);
    });

    it('should display error message', () => {
      render(
        <MajorSelectionCards {...defaultProps} error="Please select at least one major" />
      );

      expect(screen.getByText(/Please select at least one major/i)).toBeInTheDocument();
    });
  });

  describe('Helper Text', () => {
    it('should show helper text for multi-select functionality', () => {
      render(<MajorSelectionCards {...defaultProps} />);

      expect(
        screen.getByText(/select all.*apply/i)
      ).toBeInTheDocument();
    });
  });

  describe('Career Path Changes', () => {
    it('should update available majors when career path changes', () => {
      const { rerender } = render(
        <MajorSelectionCards {...defaultProps} careerPath="engineering" value={[]} />
      );

      expect(screen.getByText(/Computer Science/i)).toBeInTheDocument();

      rerender(
        <MajorSelectionCards {...defaultProps} careerPath="business" value={[]} />
      );

      expect(screen.queryByText(/Computer Science/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Business Administration/i)).toBeInTheDocument();
    });

    it('should accept empty value array after career path changes', () => {
      // This tests that parent component can clear selections
      // by passing empty array when career path changes
      const { rerender } = render(
        <MajorSelectionCards
          {...defaultProps}
          careerPath="engineering"
          value={['Computer Science']}
        />
      );

      const csCard = screen.getByText(/Computer Science/i).closest('button');
      expect(csCard).toHaveAttribute('aria-pressed', 'true');

      // Parent clears selections and changes career path
      rerender(
        <MajorSelectionCards
          {...defaultProps}
          careerPath="business"
          value={[]}
        />
      );

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toHaveAttribute('aria-pressed', 'false');
      });
    });
  });

  describe('Maximum Selection Limit', () => {
    it('should allow setting maximum number of selections', () => {
      render(
        <MajorSelectionCards
          {...defaultProps}
          value={['Computer Science', 'Electrical Engineering']}
          maxSelections={2}
        />
      );

      const meCard = screen.getByText(/Mechanical Engineering/i).closest('button');
      fireEvent.click(meCard!);

      // Should not allow third selection
      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should show warning when max selections reached', () => {
      render(
        <MajorSelectionCards
          {...defaultProps}
          value={['Computer Science', 'Electrical Engineering']}
          maxSelections={2}
        />
      );

      expect(
        screen.getByText(/maximum.*2.*selected/i)
      ).toBeInTheDocument();
    });
  });
});
