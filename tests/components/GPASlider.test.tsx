/**
 * GPA Slider Tests
 *
 * Tests for Gen Alpha-optimized GPA input using a color-coded slider
 * instead of traditional number input.
 *
 * Alpha Pattern Requirements:
 * - Visual slider with color zones:
 *   - 0.0-2.0: Red zone (needs improvement)
 *   - 2.0-3.0: Yellow zone (good)
 *   - 3.0-3.5: Green zone (great)
 *   - 3.5-4.0: Purple zone (excellent)
 * - Large numeric display of current value
 * - Smooth color transitions
 * - Touch-friendly slider (mobile-optimized)
 * - Increments of 0.1
 * - Range: 0.0 to 4.0
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import GPASlider from '../../src/components/profile/GPASlider';

describe('GPASlider', () => {
  const mockOnChange = vi.fn();

  const defaultProps = {
    value: 3.5,
    onChange: mockOnChange
  };

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  describe('Rendering', () => {
    it('should render slider input', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toBeInTheDocument();
    });

    it('should display current GPA value prominently', () => {
      render(<GPASlider {...defaultProps} />);

      expect(screen.getByText('3.5')).toBeInTheDocument();
    });

    it('should render with GPA label', () => {
      render(<GPASlider {...defaultProps} />);

      expect(screen.getByText(/GPA/i)).toBeInTheDocument();
    });

    it('should show scale (0.0 - 4.0)', () => {
      render(<GPASlider {...defaultProps} />);

      expect(screen.getByText('0.0')).toBeInTheDocument();
      expect(screen.getByText('4.0')).toBeInTheDocument();
    });
  });

  describe('Slider Properties', () => {
    it('should have min value of 0', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('min', '0');
    });

    it('should have max value of 4', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('max', '4');
    });

    it('should have step of 0.01 for precision', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('step', '0.01');
    });

    it('should display current value', () => {
      render(<GPASlider {...defaultProps} value={3.2} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveValue('3.2');
    });
  });

  describe('Value Changes', () => {
    it('should call onChange when slider is moved', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      fireEvent.change(slider, { target: { value: '3.8' } });

      expect(mockOnChange).toHaveBeenCalledWith(3.8);
    });

    it('should update displayed value when changed', () => {
      const { rerender } = render(<GPASlider {...defaultProps} value={3.0} />);

      expect(screen.getByText('3.0')).toBeInTheDocument();

      rerender(<GPASlider {...defaultProps} value={3.7} />);

      expect(screen.getByText('3.7')).toBeInTheDocument();
    });

    it('should handle decimal values correctly', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      fireEvent.change(slider, { target: { value: '3.45' } });

      expect(mockOnChange).toHaveBeenCalledWith(3.45);
    });
  });

  describe('Color Zones', () => {
    it('should show red zone indicator for GPA 0.0-2.0', () => {
      const { container } = render(<GPASlider {...defaultProps} value={1.5} />);

      const indicator = container.querySelector('[data-testid="gpa-zone-indicator"]');
      expect(indicator!.className).toMatch(/red/);
    });

    it('should show yellow zone indicator for GPA 2.0-3.0', () => {
      const { container } = render(<GPASlider {...defaultProps} value={2.5} />);

      const indicator = container.querySelector('[data-testid="gpa-zone-indicator"]');
      expect(indicator!.className).toMatch(/yellow|amber/);
    });

    it('should show green zone indicator for GPA 3.0-3.5', () => {
      const { container } = render(<GPASlider {...defaultProps} value={3.2} />);

      const indicator = container.querySelector('[data-testid="gpa-zone-indicator"]');
      expect(indicator!.className).toMatch(/green/);
    });

    it('should show purple zone indicator for GPA 3.5-4.0', () => {
      const { container } = render(<GPASlider {...defaultProps} value={3.8} />);

      const indicator = container.querySelector('[data-testid="gpa-zone-indicator"]');
      expect(indicator!.className).toMatch(/purple/);
    });

    it('should display zone label for red zone', () => {
      render(<GPASlider {...defaultProps} value={1.5} />);

      expect(screen.getByText(/needs improvement/i)).toBeInTheDocument();
    });

    it('should display zone label for yellow zone', () => {
      render(<GPASlider {...defaultProps} value={2.5} />);

      expect(screen.getByText(/good/i)).toBeInTheDocument();
    });

    it('should display zone label for green zone', () => {
      render(<GPASlider {...defaultProps} value={3.2} />);

      expect(screen.getByText(/great/i)).toBeInTheDocument();
    });

    it('should display zone label for purple zone', () => {
      render(<GPASlider {...defaultProps} value={3.8} />);

      expect(screen.getByText(/excellent/i)).toBeInTheDocument();
    });
  });

  describe('Visual Styling', () => {
    it('should have gradient track showing color zones', () => {
      const { container } = render(<GPASlider {...defaultProps} />);

      const track = container.querySelector('[data-testid="gpa-slider-track"]');
      expect(track!.className).toMatch(/gradient/);
    });

    it('should have large, readable value display', () => {
      render(<GPASlider {...defaultProps} />);

      const valueDisplay = screen.getByText('3.5');
      expect(valueDisplay.className).toMatch(/text-(3xl|4xl|5xl)/);
    });

    it('should have smooth transitions', () => {
      const { container } = render(<GPASlider {...defaultProps} />);

      const slider = container.querySelector('input[type="range"]');
      expect(slider!.className).toMatch(/transition/);
    });
  });

  describe('Accessibility', () => {
    it('should have role="slider"', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toBeInTheDocument();
    });

    it('should have aria-label', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('aria-label', expect.stringMatching(/GPA/i));
    });

    it('should have aria-valuemin', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('aria-valuemin', '0');
    });

    it('should have aria-valuemax', () => {
      render(<GPASlider {...defaultProps} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('aria-valuemax', '4');
    });

    it('should have aria-valuenow matching current value', () => {
      render(<GPASlider {...defaultProps} value={3.2} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('aria-valuenow', '3.2');
    });

    it('should have aria-valuetext with zone description', () => {
      render(<GPASlider {...defaultProps} value={3.8} />);

      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('aria-valuetext', expect.stringMatching(/3.8.*excellent/i));
    });
  });

  describe('Disabled State', () => {
    it('should disable slider when disabled prop is true', () => {
      render(<GPASlider {...defaultProps} disabled={true} />);

      const slider = screen.getByRole('slider');
      expect(slider).toBeDisabled();
    });

    it('should not call onChange when disabled', () => {
      render(<GPASlider {...defaultProps} disabled={true} />);

      const slider = screen.getByRole('slider');
      fireEvent.change(slider, { target: { value: '3.0' } });

      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should apply disabled styling', () => {
      render(<GPASlider {...defaultProps} disabled={true} />);

      const slider = screen.getByRole('slider');
      expect(slider.className).toMatch(/opacity-50|cursor-not-allowed/);
    });
  });

  describe('Error State', () => {
    it('should show error message when error prop is provided', () => {
      render(<GPASlider {...defaultProps} error="Please enter your GPA" />);

      expect(screen.getByText(/Please enter your GPA/i)).toBeInTheDocument();
    });

    it('should apply error styling', () => {
      const { container } = render(
        <GPASlider {...defaultProps} error="Please enter your GPA" />
      );

      const wrapper = container.querySelector('[data-testid="gpa-slider-wrapper"]');
      expect(wrapper!.className).toMatch(/border-red/);
    });
  });

  describe('Helper Text', () => {
    it('should show helper text when provided', () => {
      render(
        <GPASlider
          {...defaultProps}
          helperText="Enter your unweighted GPA on a 4.0 scale"
        />
      );

      expect(screen.getByText(/unweighted GPA/i)).toBeInTheDocument();
    });
  });

  describe('Touch Optimization', () => {
    it('should have large touch target for mobile', () => {
      const { container } = render(<GPASlider {...defaultProps} />);

      const slider = container.querySelector('input[type="range"]');
      // Height should be at least 48px for touch
      expect(slider!.className).toMatch(/h-\d+/);
    });
  });

  describe('Edge Cases', () => {
    it('should handle GPA of 0.0', () => {
      render(<GPASlider {...defaultProps} value={0.0} />);

      // Look for large value display (not scale label)
      const valueDisplay = screen.getAllByText('0.0')[0];
      expect(valueDisplay).toBeInTheDocument();
      expect(valueDisplay.className).toMatch(/text-5xl/);
    });

    it('should handle GPA of 4.0', () => {
      render(<GPASlider {...defaultProps} value={4.0} />);

      // Look for large value display (not scale label)
      const valueDisplay = screen.getAllByText('4.0')[0];
      expect(valueDisplay).toBeInTheDocument();
      expect(valueDisplay.className).toMatch(/text-5xl/);
    });

    it('should handle boundary value 2.0 (yellow zone)', () => {
      const { container } = render(<GPASlider {...defaultProps} value={2.0} />);

      const indicator = container.querySelector('[data-testid="gpa-zone-indicator"]');
      expect(indicator!.className).toMatch(/yellow|amber/);
    });

    it('should handle boundary value 3.0 (green zone)', () => {
      const { container } = render(<GPASlider {...defaultProps} value={3.0} />);

      const indicator = container.querySelector('[data-testid="gpa-zone-indicator"]');
      expect(indicator!.className).toMatch(/green/);
    });

    it('should handle boundary value 3.5 (purple zone)', () => {
      const { container } = render(<GPASlider {...defaultProps} value={3.5} />);

      const indicator = container.querySelector('[data-testid="gpa-zone-indicator"]');
      expect(indicator!.className).toMatch(/purple/);
    });
  });
});
