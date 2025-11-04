/**
 * Test Type Cards Tests
 *
 * Tests for Gen Alpha-optimized test type selection using radio-style cards.
 * Students can choose between SAT, ACT, or Both.
 *
 * Alpha Pattern Requirements:
 * - Radio-style card selection (single selection)
 * - 3 options: SAT, ACT, Both
 * - Selected state: gradient bg (purple→pink), scale-105, shadow-xl
 * - Hover state: bg-white/20, scale-105
 * - Each card: test type name + optional icon/description
 * - Responsive grid layout (3 columns on mobile, 3 columns on larger screens)
 * - Smooth animations (200ms)
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import TestTypeCards from '../../src/components/profile/TestTypeCards';

describe('TestTypeCards', () => {
  const mockOnChange = vi.fn();

  const defaultProps = {
    value: null as string | null,
    onChange: mockOnChange
  };

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  describe('Rendering', () => {
    it('should render all 3 test type options', () => {
      render(<TestTypeCards {...defaultProps} />);

      expect(screen.getByText('SAT')).toBeInTheDocument();
      expect(screen.getByText('ACT')).toBeInTheDocument();
      expect(screen.getByText('Both')).toBeInTheDocument();
    });

    it('should render cards in a grid layout', () => {
      const { container } = render(<TestTypeCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="test-type-grid"]');

      expect(grid).toBeInTheDocument();
      expect(grid!.className).toMatch(/grid/);
    });

    it('should use 3-column grid on all screen sizes', () => {
      const { container } = render(<TestTypeCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="test-type-grid"]');

      expect(grid!.className).toMatch(/grid-cols-3/);
    });

    it('should render helper text about test selection', () => {
      render(<TestTypeCards {...defaultProps} />);

      expect(screen.getByText(/which test.*take/i)).toBeInTheDocument();
    });
  });

  describe('Single Selection Behavior', () => {
    it('should select a test type when clicked', () => {
      render(<TestTypeCards {...defaultProps} />);

      const satCard = screen.getByText('SAT').closest('button');
      fireEvent.click(satCard!);

      expect(mockOnChange).toHaveBeenCalledWith('SAT');
    });

    it('should allow switching between test types', () => {
      const { rerender } = render(<TestTypeCards {...defaultProps} value="SAT" />);

      const actCard = screen.getByText('ACT').closest('button');
      fireEvent.click(actCard!);

      expect(mockOnChange).toHaveBeenCalledWith('ACT');
    });

    it('should allow selecting "Both" option', () => {
      render(<TestTypeCards {...defaultProps} />);

      const bothCard = screen.getByText('Both').closest('button');
      fireEvent.click(bothCard!);

      expect(mockOnChange).toHaveBeenCalledWith('Both');
    });

    it('should only highlight one card at a time', () => {
      render(<TestTypeCards {...defaultProps} value="SAT" />);

      const satCard = screen.getByText('SAT').closest('button');
      const actCard = screen.getByText('ACT').closest('button');
      const bothCard = screen.getByText('Both').closest('button');

      expect(satCard!.className).toMatch(/from-purple-500/);
      expect(actCard!.className).not.toMatch(/from-purple-500/);
      expect(bothCard!.className).not.toMatch(/from-purple-500/);
    });

    it('should allow deselecting by clicking selected card', () => {
      render(<TestTypeCards {...defaultProps} value="SAT" />);

      const satCard = screen.getByText('SAT').closest('button');
      fireEvent.click(satCard!);

      // Should deselect (set to null)
      expect(mockOnChange).toHaveBeenCalledWith(null);
    });
  });

  describe('Selection State Styling', () => {
    it('should apply gradient background to selected card', () => {
      render(<TestTypeCards {...defaultProps} value="SAT" />);

      const satCard = screen.getByText('SAT').closest('button');

      expect(satCard!.className).toMatch(/bg-gradient-to-br/);
      expect(satCard!.className).toMatch(/from-purple-500/);
      expect(satCard!.className).toMatch(/to-pink-500/);
    });

    it('should apply scale transform to selected card', () => {
      render(<TestTypeCards {...defaultProps} value="ACT" />);

      const actCard = screen.getByText('ACT').closest('button');

      expect(actCard!.className).toMatch(/scale-105/);
    });

    it('should apply shadow to selected card', () => {
      render(<TestTypeCards {...defaultProps} value="Both" />);

      const bothCard = screen.getByText('Both').closest('button');

      expect(bothCard!.className).toMatch(/shadow-xl/);
    });

    it('should apply default background to unselected cards', () => {
      render(<TestTypeCards {...defaultProps} value="SAT" />);

      const actCard = screen.getByText('ACT').closest('button');

      expect(actCard!.className).toMatch(/bg-white\/10/);
      expect(actCard!.className).not.toMatch(/from-purple-500/);
    });
  });

  describe('Hover States', () => {
    it('should have hover styles on unselected cards', () => {
      render(<TestTypeCards {...defaultProps} />);

      const satCard = screen.getByText('SAT').closest('button');

      expect(satCard!.className).toMatch(/hover:bg-white\/20/);
      expect(satCard!.className).toMatch(/hover:scale-105/);
    });
  });

  describe('Animation', () => {
    it('should have transition classes for smooth animations', () => {
      render(<TestTypeCards {...defaultProps} />);

      const satCard = screen.getByText('SAT').closest('button');

      expect(satCard!.className).toMatch(/transition/);
      expect(satCard!.className).toMatch(/duration-200/);
    });
  });

  describe('Accessibility', () => {
    it('should render cards as buttons', () => {
      render(<TestTypeCards {...defaultProps} />);

      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBe(3);
    });

    it('should have aria-pressed="true" on selected card', () => {
      render(<TestTypeCards {...defaultProps} value="SAT" />);

      const satCard = screen.getByText('SAT').closest('button');
      expect(satCard).toHaveAttribute('aria-pressed', 'true');
    });

    it('should have aria-pressed="false" on unselected cards', () => {
      render(<TestTypeCards {...defaultProps} value="SAT" />);

      const actCard = screen.getByText('ACT').closest('button');
      expect(actCard).toHaveAttribute('aria-pressed', 'false');
    });

    it('should have descriptive aria-label for each card', () => {
      render(<TestTypeCards {...defaultProps} />);

      expect(screen.getByLabelText(/Select SAT/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Select ACT/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Select Both/i)).toBeInTheDocument();
    });

    it('should have role="group" on container', () => {
      const { container } = render(<TestTypeCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="test-type-grid"]');

      expect(grid).toHaveAttribute('role', 'group');
    });

    it('should have aria-label describing test type selection', () => {
      const { container } = render(<TestTypeCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="test-type-grid"]');

      expect(grid).toHaveAttribute(
        'aria-label',
        expect.stringMatching(/select.*test type/i)
      );
    });
  });

  describe('Disabled State', () => {
    it('should disable all cards when disabled prop is true', () => {
      render(<TestTypeCards {...defaultProps} disabled={true} />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toBeDisabled();
      });
    });

    it('should not call onChange when disabled card is clicked', () => {
      render(<TestTypeCards {...defaultProps} disabled={true} />);

      const satCard = screen.getByText('SAT').closest('button');
      fireEvent.click(satCard!);

      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should apply disabled styling', () => {
      render(<TestTypeCards {...defaultProps} disabled={true} />);

      const satCard = screen.getByText('SAT').closest('button');

      expect(satCard!.className).toMatch(/opacity-50/);
    });
  });

  describe('Error State', () => {
    it('should show error border when error prop is provided', () => {
      render(
        <TestTypeCards {...defaultProps} error="Please select a test type" />
      );

      const grid = screen.getByTestId('test-type-grid');
      expect(grid.className).toMatch(/border-red/);
    });

    it('should display error message', () => {
      render(
        <TestTypeCards {...defaultProps} error="Please select a test type" />
      );

      expect(screen.getByText(/Please select a test type/i)).toBeInTheDocument();
    });
  });

  describe('Helper Text', () => {
    it('should show default helper text when no custom helper text provided', () => {
      render(<TestTypeCards {...defaultProps} />);

      expect(
        screen.getByText(/which test.*take/i)
      ).toBeInTheDocument();
    });

    it('should show custom helper text when provided', () => {
      render(
        <TestTypeCards
          {...defaultProps}
          helperText="Choose the standardized test you plan to submit"
        />
      );

      expect(
        screen.getByText(/standardized test.*submit/i)
      ).toBeInTheDocument();
    });
  });

  describe('Card Content', () => {
    it('should display test type names prominently', () => {
      render(<TestTypeCards {...defaultProps} />);

      const satText = screen.getByText('SAT');
      const actText = screen.getByText('ACT');
      const bothText = screen.getByText('Both');

      expect(satText.className).toMatch(/text-(base|lg)/);
      expect(actText.className).toMatch(/text-(base|lg)/);
      expect(bothText.className).toMatch(/text-(base|lg)/);
    });

    it('should show descriptive text for SAT', () => {
      render(<TestTypeCards {...defaultProps} />);

      expect(screen.getByText(/Reading.*Writing.*Math/i)).toBeInTheDocument();
    });

    it('should show descriptive text for ACT', () => {
      render(<TestTypeCards {...defaultProps} />);

      expect(screen.getByText(/English.*Math.*Reading.*Science/i)).toBeInTheDocument();
    });

    it('should show descriptive text for Both', () => {
      render(<TestTypeCards {...defaultProps} />);

      expect(screen.getByText(/submit.*both.*tests/i)).toBeInTheDocument();
    });
  });

  describe('Layout', () => {
    it('should have equal-width cards', () => {
      const { container } = render(<TestTypeCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="test-type-grid"]');

      expect(grid!.className).toMatch(/grid-cols-3/);
    });

    it('should have appropriate gap between cards', () => {
      const { container } = render(<TestTypeCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="test-type-grid"]');

      expect(grid!.className).toMatch(/gap-3/);
    });

    it('should have minimum height for touch targets', () => {
      render(<TestTypeCards {...defaultProps} />);

      const satCard = screen.getByText('SAT').closest('button');
      expect(satCard!.className).toMatch(/min-h-\[/);
    });
  });

  describe('Value Updates', () => {
    it('should update visual state when value prop changes', () => {
      const { rerender } = render(<TestTypeCards {...defaultProps} value={null} />);

      const satCard = screen.getByText('SAT').closest('button');
      expect(satCard!.className).not.toMatch(/from-purple-500/);

      rerender(<TestTypeCards {...defaultProps} value="SAT" />);

      expect(satCard!.className).toMatch(/from-purple-500/);
    });

    it('should handle switching from one selection to another', () => {
      const { rerender } = render(<TestTypeCards {...defaultProps} value="SAT" />);

      const satCard = screen.getByText('SAT').closest('button');
      const actCard = screen.getByText('ACT').closest('button');

      expect(satCard!.className).toMatch(/from-purple-500/);
      expect(actCard!.className).not.toMatch(/from-purple-500/);

      rerender(<TestTypeCards {...defaultProps} value="ACT" />);

      expect(satCard!.className).not.toMatch(/from-purple-500/);
      expect(actCard!.className).toMatch(/from-purple-500/);
    });
  });

  describe('Edge Cases', () => {
    it('should handle null value gracefully', () => {
      render(<TestTypeCards {...defaultProps} value={null} />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toHaveAttribute('aria-pressed', 'false');
      });
    });

    it('should handle undefined value gracefully', () => {
      render(<TestTypeCards {...defaultProps} value={undefined as any} />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toHaveAttribute('aria-pressed', 'false');
      });
    });

    it('should handle case-insensitive matching', () => {
      render(<TestTypeCards {...defaultProps} value="sat" />);

      const satCard = screen.getByText('SAT').closest('button');
      expect(satCard).toHaveAttribute('aria-pressed', 'true');
    });
  });
});
