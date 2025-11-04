/**
 * Enhanced Progress Bar Tests
 *
 * Tests for Gen Alpha-optimized progress indicator with:
 * - Step counter ("Step 2 of 3")
 * - Percentage completion ("67% Complete")
 * - Animated progress bar with gradient
 * - Milestone markers (33%, 67%, 100%)
 * - Motivational messaging
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import EnhancedProgressBar from '../../src/components/ui/EnhancedProgressBar';

describe('EnhancedProgressBar', () => {
  describe('Step Counter Display', () => {
    it('should display current step and total steps', () => {
      render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      expect(screen.getByText(/Step 2 of 3/i)).toBeInTheDocument();
    });

    it('should update when currentStep changes', () => {
      const { rerender } = render(<EnhancedProgressBar currentStep={1} totalSteps={3} />);
      expect(screen.getByText(/Step 1 of 3/i)).toBeInTheDocument();

      rerender(<EnhancedProgressBar currentStep={3} totalSteps={3} />);
      expect(screen.getByText(/Step 3 of 3/i)).toBeInTheDocument();
    });
  });

  describe('Percentage Display', () => {
    it('should display correct percentage for step 1 of 3', () => {
      render(<EnhancedProgressBar currentStep={1} totalSteps={3} />);

      expect(screen.getByText(/33% Complete/i)).toBeInTheDocument();
    });

    it('should display correct percentage for step 2 of 3', () => {
      render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      expect(screen.getByText(/67% Complete/i)).toBeInTheDocument();
    });

    it('should display 100% for final step', () => {
      render(<EnhancedProgressBar currentStep={3} totalSteps={3} />);

      expect(screen.getByText(/100% Complete/i)).toBeInTheDocument();
    });
  });

  describe('Progress Bar Visual', () => {
    it('should render progress bar element', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const progressBar = container.querySelector('[data-testid="progress-bar"]');
      expect(progressBar).toBeInTheDocument();
    });

    it('should set correct width based on percentage', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const progressFill = container.querySelector('[data-testid="progress-fill"]');
      expect(progressFill).toHaveStyle({ width: '67%' });
    });

    it('should have gradient background', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const progressFill = container.querySelector('[data-testid="progress-fill"]');
      expect(progressFill).toBeInTheDocument();

      // Check for gradient classes (JSDOM doesn't compute gradients)
      const classes = progressFill!.className;
      expect(classes).toContain('from-purple-500');
      expect(classes).toContain('to-pink-500');
      expect(classes).toContain('bg-gradient-to-r');
    });
  });

  describe('Milestone Markers', () => {
    it('should render milestone markers for 3 steps', () => {
      const { container } = render(<EnhancedProgressBar currentStep={1} totalSteps={3} />);

      const markers = container.querySelectorAll('[data-testid="milestone-marker"]');
      expect(markers.length).toBe(3); // 33%, 67%, 100%
    });

    it('should highlight completed milestones', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const markers = container.querySelectorAll('[data-testid="milestone-marker"]');

      // First milestone (33%) should be completed
      expect(markers[0]).toHaveClass('completed');

      // Second milestone (67%) should be active
      expect(markers[1]).toHaveClass('active');

      // Third milestone (100%) should be upcoming
      expect(markers[2]).not.toHaveClass('completed');
      expect(markers[2]).not.toHaveClass('active');
    });
  });

  describe('Motivational Messaging', () => {
    it('should show encouragement for first step', () => {
      render(<EnhancedProgressBar currentStep={1} totalSteps={3} />);

      // Should have positive, encouraging message
      const message = screen.getByTestId('motivational-message');
      expect(message.textContent).toMatch(/great start|getting started|let's go/i);
    });

    it('should show halfway encouragement', () => {
      render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const message = screen.getByTestId('motivational-message');
      expect(message.textContent).toMatch(/halfway|almost there|keep going/i);
    });

    it('should show completion celebration', () => {
      render(<EnhancedProgressBar currentStep={3} totalSteps={3} />);

      const message = screen.getByTestId('motivational-message');
      expect(message.textContent).toMatch(/final step|last one|almost done/i);
    });
  });

  describe('Accessibility', () => {
    it('should have progress role', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const progressBar = container.querySelector('[role="progressbar"]');
      expect(progressBar).toBeInTheDocument();
    });

    it('should have aria-valuenow with current percentage', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const progressBar = container.querySelector('[role="progressbar"]');
      expect(progressBar).toHaveAttribute('aria-valuenow', '67');
    });

    it('should have aria-valuemin and aria-valuemax', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const progressBar = container.querySelector('[role="progressbar"]');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
    });

    it('should have descriptive aria-label', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const progressBar = container.querySelector('[role="progressbar"]');
      expect(progressBar).toHaveAttribute('aria-label', 'Profile completion progress: Step 2 of 3, 67% complete');
    });
  });

  describe('Animation', () => {
    it('should have transition classes', () => {
      const { container } = render(<EnhancedProgressBar currentStep={2} totalSteps={3} />);

      const progressFill = container.querySelector('[data-testid="progress-fill"]');
      expect(progressFill).toBeInTheDocument();

      // Check for transition classes (JSDOM doesn't compute CSS transitions)
      const classes = progressFill!.className;
      expect(classes).toContain('transition-all');
      expect(classes).toContain('duration-300');
    });
  });

  describe('Optional Props', () => {
    it('should accept custom motivational messages', () => {
      const customMessages = {
        1: 'Custom message for step 1',
        2: 'Custom message for step 2',
        3: 'Custom message for step 3'
      };

      render(
        <EnhancedProgressBar
          currentStep={1}
          totalSteps={3}
          customMessages={customMessages}
        />
      );

      expect(screen.getByText('Custom message for step 1')).toBeInTheDocument();
    });

    it('should accept showPercentage prop', () => {
      const { rerender } = render(
        <EnhancedProgressBar
          currentStep={2}
          totalSteps={3}
          showPercentage={false}
        />
      );

      expect(screen.queryByText(/67% Complete/i)).not.toBeInTheDocument();

      rerender(
        <EnhancedProgressBar
          currentStep={2}
          totalSteps={3}
          showPercentage={true}
        />
      );

      expect(screen.getByText(/67% Complete/i)).toBeInTheDocument();
    });

    it('should accept showMilestones prop', () => {
      const { container } = render(
        <EnhancedProgressBar
          currentStep={2}
          totalSteps={3}
          showMilestones={false}
        />
      );

      const markers = container.querySelectorAll('[data-testid="milestone-marker"]');
      expect(markers.length).toBe(0);
    });
  });
});
