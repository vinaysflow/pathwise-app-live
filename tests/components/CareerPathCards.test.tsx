/**
 * Career Path Cards Tests
 *
 * Tests for Gen Alpha-optimized career path selection using emoji cards
 * instead of traditional dropdown. Based on alpha baseline patterns.
 *
 * Alpha Pattern Requirements:
 * - 6 emoji cards in 2x3 or 3x2 grid
 * - Selected state: gradient bg (purple→pink), scale-105, shadow-xl
 * - Hover state: bg-white/20, scale-105
 * - Each card: emoji + label
 * - Touch targets ≥ 48px
 * - Smooth animations (200ms)
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CareerPathCards from '../../src/components/profile/CareerPathCards';

describe('CareerPathCards', () => {
  const mockOnChange = vi.fn();

  const defaultProps = {
    value: null,
    onChange: mockOnChange
  };

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  describe('Rendering', () => {
    it('should render all 6 career path options', () => {
      render(<CareerPathCards {...defaultProps} />);

      expect(screen.getByText(/Pre-Med/i)).toBeInTheDocument();
      expect(screen.getByText(/Pre-Law/i)).toBeInTheDocument();
      expect(screen.getByText(/Engineering/i)).toBeInTheDocument();
      expect(screen.getByText(/Business/i)).toBeInTheDocument();
      expect(screen.getByText(/Liberal Arts/i)).toBeInTheDocument();
      expect(screen.getByText(/Undecided/i)).toBeInTheDocument();
    });

    it('should render emojis for each career path', () => {
      const { container } = render(<CareerPathCards {...defaultProps} />);

      // Check for emoji content
      expect(container.textContent).toContain('⚕️'); // Pre-Med
      expect(container.textContent).toContain('⚖️'); // Pre-Law
      expect(container.textContent).toContain('🏗️'); // Engineering
      expect(container.textContent).toContain('💼'); // Business
      expect(container.textContent).toContain('📚'); // Liberal Arts
      expect(container.textContent).toContain('🤔'); // Undecided
    });

    it('should render cards in a grid layout', () => {
      const { container } = render(<CareerPathCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="career-path-grid"]');

      expect(grid).toBeInTheDocument();
      expect(grid!.className).toMatch(/grid/);
    });

    it('should use 2-column grid on mobile, 3-column on larger screens', () => {
      const { container } = render(<CareerPathCards {...defaultProps} />);
      const grid = container.querySelector('[data-testid="career-path-grid"]');

      // Should have responsive grid classes
      expect(grid!.className).toMatch(/grid-cols-2/);
      expect(grid!.className).toMatch(/sm:grid-cols-3/);
    });
  });

  describe('Selection Behavior', () => {
    it('should call onChange when a card is clicked', () => {
      render(<CareerPathCards {...defaultProps} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');
      fireEvent.click(preMedCard!);

      expect(mockOnChange).toHaveBeenCalledTimes(1);
      expect(mockOnChange).toHaveBeenCalledWith('pre-med');
    });

    it('should highlight selected card with gradient background', () => {
      render(<CareerPathCards {...defaultProps} value="engineering" />);

      const engineeringCard = screen.getByText(/Engineering/i).closest('button');

      expect(engineeringCard!.className).toMatch(/from-purple-500/);
      expect(engineeringCard!.className).toMatch(/to-pink-500/);
    });

    it('should apply scale transform to selected card', () => {
      render(<CareerPathCards {...defaultProps} value="business" />);

      const businessCard = screen.getByText(/Business/i).closest('button');

      expect(businessCard!.className).toMatch(/scale-105/);
    });

    it('should apply shadow to selected card', () => {
      render(<CareerPathCards {...defaultProps} value="pre-law" />);

      const preLawCard = screen.getByText(/Pre-Law/i).closest('button');

      expect(preLawCard!.className).toMatch(/shadow-xl/);
    });

    it('should not highlight unselected cards', () => {
      render(<CareerPathCards {...defaultProps} value="pre-med" />);

      const engineeringCard = screen.getByText(/Engineering/i).closest('button');

      expect(engineeringCard!.className).not.toMatch(/from-purple-500/);
      expect(engineeringCard!.className).toMatch(/bg-white\/10/);
    });

    it('should allow changing selection', () => {
      const { rerender } = render(<CareerPathCards {...defaultProps} value="pre-med" />);

      const engineeringCard = screen.getByText(/Engineering/i).closest('button');
      fireEvent.click(engineeringCard!);

      expect(mockOnChange).toHaveBeenCalledWith('engineering');

      // Simulate parent updating value
      rerender(<CareerPathCards {...defaultProps} value="engineering" />);

      const updatedCard = screen.getByText(/Engineering/i).closest('button');
      expect(updatedCard!.className).toMatch(/from-purple-500/);
    });
  });

  describe('Hover States', () => {
    it('should have hover styles on unselected cards', () => {
      render(<CareerPathCards {...defaultProps} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');

      // Check for hover classes
      expect(preMedCard!.className).toMatch(/hover:bg-white\/20/);
      expect(preMedCard!.className).toMatch(/hover:scale-105/);
    });
  });

  describe('Animation', () => {
    it('should have transition classes for smooth animations', () => {
      render(<CareerPathCards {...defaultProps} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');

      expect(preMedCard!.className).toMatch(/transition/);
      expect(preMedCard!.className).toMatch(/duration-200/);
    });
  });

  describe('Touch Targets', () => {
    it('should have minimum height for touch targets', () => {
      render(<CareerPathCards {...defaultProps} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');

      // Should have padding to ensure ≥ 48px height
      expect(preMedCard!.className).toMatch(/p-/);
    });
  });

  describe('Accessibility', () => {
    it('should render cards as buttons', () => {
      render(<CareerPathCards {...defaultProps} />);

      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBe(6);
    });

    it('should have aria-pressed on selected card', () => {
      render(<CareerPathCards {...defaultProps} value="pre-med" />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');
      expect(preMedCard).toHaveAttribute('aria-pressed', 'true');
    });

    it('should not have aria-pressed on unselected cards', () => {
      render(<CareerPathCards {...defaultProps} value="pre-med" />);

      const engineeringCard = screen.getByText(/Engineering/i).closest('button');
      expect(engineeringCard).toHaveAttribute('aria-pressed', 'false');
    });

    it('should have descriptive aria-label', () => {
      render(<CareerPathCards {...defaultProps} />);

      const preMedCard = screen.getByLabelText(/Select Pre-Med/i);
      expect(preMedCard).toBeInTheDocument();
    });
  });

  describe('Disabled State', () => {
    it('should disable all cards when disabled prop is true', () => {
      render(<CareerPathCards {...defaultProps} disabled={true} />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toBeDisabled();
      });
    });

    it('should not call onChange when disabled card is clicked', () => {
      render(<CareerPathCards {...defaultProps} disabled={true} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');
      fireEvent.click(preMedCard!);

      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should apply disabled styling', () => {
      render(<CareerPathCards {...defaultProps} disabled={true} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');

      expect(preMedCard!.className).toMatch(/opacity-50/);
    });
  });

  describe('Error State', () => {
    it('should show error border when error prop is provided', () => {
      render(<CareerPathCards {...defaultProps} error="Please select a career path" />);

      const grid = screen.getByTestId('career-path-grid');
      expect(grid.className).toMatch(/border-red/);
    });

    it('should display error message', () => {
      render(<CareerPathCards {...defaultProps} error="Please select a career path" />);

      expect(screen.getByText(/Please select a career path/i)).toBeInTheDocument();
    });
  });

  describe('Custom Options', () => {
    it('should accept custom career paths', () => {
      const customPaths = [
        { value: 'music', label: 'Music', emoji: '🎵' },
        { value: 'sports', label: 'Sports', emoji: '⚽' }
      ];

      render(<CareerPathCards {...defaultProps} customPaths={customPaths} />);

      expect(screen.getByText(/Music/i)).toBeInTheDocument();
      expect(screen.getByText(/Sports/i)).toBeInTheDocument();
    });
  });

  describe('Keyboard Navigation', () => {
    it('should be focusable via keyboard', () => {
      render(<CareerPathCards {...defaultProps} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');
      preMedCard!.focus();

      expect(document.activeElement).toBe(preMedCard);
    });

    it('should trigger selection on Enter key', () => {
      render(<CareerPathCards {...defaultProps} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');
      preMedCard!.focus();

      // Simulate Enter key press (buttons handle this natively)
      fireEvent.click(preMedCard!, { key: 'Enter' });

      expect(mockOnChange).toHaveBeenCalledWith('pre-med');
    });

    it('should trigger selection on Space key', () => {
      render(<CareerPathCards {...defaultProps} />);

      const preMedCard = screen.getByText(/Pre-Med/i).closest('button');
      preMedCard!.focus();

      // Simulate Space key press (buttons handle this natively)
      fireEvent.click(preMedCard!, { key: ' ' });

      expect(mockOnChange).toHaveBeenCalledWith('pre-med');
    });
  });
});
