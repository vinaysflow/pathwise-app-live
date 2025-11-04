/**
 * Celebration Modal Tests
 *
 * Tests for Gen Alpha-optimized celebration modal that shows when users
 * complete each profile form step.
 *
 * Features:
 * - Confetti animation
 * - Encouraging message
 * - Step summary
 * - Auto-dismiss after delay
 * - Keyboard accessibility (ESC to close)
 * - Animated entrance/exit
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CelebrationModal from '../../src/components/ui/CelebrationModal';

describe('CelebrationModal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('Visibility', () => {
    it('should not render when isOpen is false', () => {
      const { container } = render(
        <CelebrationModal
          isOpen={false}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      expect(container.querySelector('[data-testid="celebration-modal"]')).not.toBeInTheDocument();
    });

    it('should render when isOpen is true', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      expect(screen.getByTestId('celebration-modal')).toBeInTheDocument();
    });

    it('should have backdrop overlay when open', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const backdrop = screen.getByTestId('modal-backdrop');
      expect(backdrop).toBeInTheDocument();
      expect(backdrop).toHaveClass('backdrop-blur-sm');
    });
  });

  describe('Content Display', () => {
    it('should display celebration emoji/icon', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const icon = screen.getByTestId('celebration-icon');
      expect(icon).toBeInTheDocument();
    });

    it('should display congratulations message', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      // Should have one of the randomized messages
      const title = screen.getByRole('heading', { level: 2 });
      expect(title.textContent).toMatch(/great job|awesome|crushing it|nice work|keep it up|you did it|all done|amazing|profile complete/i);
    });

    it('should display step name in message', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      expect(screen.getByText(/Basic Info/i)).toBeInTheDocument();
    });

    it('should display step number', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={2}
          stepName="Academic Info"
          totalSteps={3}
          onClose={() => {}}
        />
      );

      expect(screen.getByText(/step 2/i)).toBeInTheDocument();
    });

    it('should display progress message', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          totalSteps={3}
          onClose={() => {}}
        />
      );

      // Should show progress like "1 of 3 completed"
      expect(screen.getByText(/1 of 3|1\/3/i)).toBeInTheDocument();
    });
  });

  describe('User Interaction', () => {
    it('should have a continue button', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const continueButton = screen.getByRole('button', { name: /continue|next|let's go/i });
      expect(continueButton).toBeInTheDocument();
    });

    it('should call onClose when continue button is clicked', () => {
      const onClose = vi.fn();

      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={onClose}
        />
      );

      const continueButton = screen.getByRole('button', { name: /continue|next|let's go/i });
      fireEvent.click(continueButton);

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when backdrop is clicked', () => {
      const onClose = vi.fn();

      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={onClose}
        />
      );

      const backdrop = screen.getByTestId('modal-backdrop');
      fireEvent.click(backdrop);

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when ESC key is pressed', () => {
      const onClose = vi.fn();

      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={onClose}
        />
      );

      fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should not close on ESC if closeOnEscape is false', () => {
      const onClose = vi.fn();

      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={onClose}
          closeOnEscape={false}
        />
      );

      fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('Auto-dismiss', () => {
    it('should auto-dismiss after default delay (3000ms)', async () => {
      const onClose = vi.fn();

      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={onClose}
          autoDismiss={true}
        />
      );

      // Should not close immediately
      expect(onClose).not.toHaveBeenCalled();

      // Advance time by 3000ms
      vi.advanceTimersByTime(3000);

      // Should have called onClose
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should auto-dismiss after custom delay', async () => {
      const onClose = vi.fn();

      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={onClose}
          autoDismiss={true}
          autoDismissDelay={2000}
        />
      );

      // Advance time by 2000ms
      vi.advanceTimersByTime(2000);

      // Should have called onClose
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should not auto-dismiss if autoDismiss is false', async () => {
      const onClose = vi.fn();

      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={onClose}
          autoDismiss={false}
        />
      );

      // Advance time by 5000ms (more than default)
      vi.advanceTimersByTime(5000);

      // Should NOT have called onClose
      expect(onClose).not.toHaveBeenCalled();
    });

    it('should cancel auto-dismiss timer if user interacts', async () => {
      const onClose = vi.fn();

      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={onClose}
          autoDismiss={true}
          autoDismissDelay={3000}
        />
      );

      // Advance time partially
      vi.advanceTimersByTime(1000);

      // User clicks continue button (manual close)
      const continueButton = screen.getByRole('button', { name: /continue|next|let's go/i });
      fireEvent.click(continueButton);

      // onClose should be called once (from button click)
      expect(onClose).toHaveBeenCalledTimes(1);

      // Advance time to what would have been auto-dismiss
      vi.advanceTimersByTime(2000);

      // Should still be called only once (not twice)
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Animation', () => {
    it('should have confetti animation element', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const confetti = screen.getByTestId('confetti-animation');
      expect(confetti).toBeInTheDocument();
    });

    it('should have entrance animation classes', () => {
      const { container } = render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const modal = screen.getByTestId('celebration-modal');
      const classes = modal.className;

      // Should have animation classes like fade-in, scale-in, etc.
      expect(classes).toMatch(/animate|fade|scale|transition/i);
    });

    it('should disable confetti if showConfetti is false', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
          showConfetti={false}
        />
      );

      expect(screen.queryByTestId('confetti-animation')).not.toBeInTheDocument();
    });
  });

  describe('Customization', () => {
    it('should accept custom message', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
          customMessage="You're crushing it! 🎯"
        />
      );

      expect(screen.getByText(/You're crushing it/i)).toBeInTheDocument();
    });

    it('should accept custom icon/emoji', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
          customIcon="🚀"
        />
      );

      expect(screen.getByText('🚀')).toBeInTheDocument();
    });

    it('should accept custom button text', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
          buttonText="Keep Going!"
        />
      );

      expect(screen.getByRole('button', { name: /Keep Going/i })).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have role="dialog"', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
    });

    it('should have aria-modal="true"', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toHaveAttribute('aria-modal', 'true');
    });

    it('should have aria-labelledby pointing to title', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const modal = screen.getByRole('dialog');
      const labelId = modal.getAttribute('aria-labelledby');

      expect(labelId).toBeTruthy();
      expect(document.getElementById(labelId!)).toBeInTheDocument();
    });

    it('should trap focus within modal', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={1}
          stepName="Basic Info"
          onClose={() => {}}
        />
      );

      const continueButton = screen.getByRole('button', { name: /continue|next|let's go/i });

      // Focus should be on the continue button (first focusable element)
      expect(document.activeElement).toBe(continueButton);
    });
  });

  describe('Final Step Variant', () => {
    it('should show special message for final step', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={3}
          stepName="Preferences"
          totalSteps={3}
          isFinalStep={true}
          onClose={() => {}}
        />
      );

      // Should have "Profile Complete" in the progress message
      expect(screen.getByText(/🏁 Profile Complete!/i)).toBeInTheDocument();
    });

    it('should show different icon for final step', () => {
      render(
        <CelebrationModal
          isOpen={true}
          stepNumber={3}
          stepName="Preferences"
          isFinalStep={true}
          onClose={() => {}}
        />
      );

      // Should have celebration emoji like 🎉 or trophy
      const icon = screen.getByTestId('celebration-icon');
      expect(icon.textContent).toMatch(/🎉|🏆|✨|🎊/);
    });
  });
});
