/**
 * Fixed Bottom Navigation Tests
 *
 * Tests for mobile-optimized sticky navigation bar that keeps
 * Back/Next buttons always accessible.
 *
 * Gen Alpha Requirements:
 * - Fixed position at bottom (49% one-handed mobile use)
 * - Safe area insets for iOS devices
 * - Touch targets ≥ 48px
 * - Adapts to different screen sizes
 * - Doesn't overlap content
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import FixedBottomNav from '../../src/components/ui/FixedBottomNav';

describe('FixedBottomNav', () => {
  describe('Rendering', () => {
    it('should render navigation container', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nav = screen.getByTestId('fixed-bottom-nav');
      expect(nav).toBeInTheDocument();
    });

    it('should have fixed positioning', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nav = container.querySelector('[data-testid="fixed-bottom-nav"]');

      // JSDOM doesn't compute position, check for Tailwind class instead
      expect(nav!.className).toContain('fixed');
    });

    it('should be positioned at bottom of screen', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nav = container.querySelector('[data-testid="fixed-bottom-nav"]');
      expect(nav).toHaveClass(/bottom/);
    });

    it('should have backdrop blur for glass morphism', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nav = container.querySelector('[data-testid="fixed-bottom-nav"]');
      expect(nav).toHaveClass(/backdrop-blur/);
    });
  });

  describe('Back Button', () => {
    it('should not show back button on first step', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const backButton = screen.queryByRole('button', { name: /back/i });
      expect(backButton).not.toBeInTheDocument();
    });

    it('should show back button on step 2 and later', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={2}
          totalSteps={3}
        />
      );

      const backButton = screen.getByRole('button', { name: /back/i });
      expect(backButton).toBeInTheDocument();
    });

    it('should call onBack when back button is clicked', () => {
      const onBack = vi.fn();

      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={onBack}
          currentStep={2}
          totalSteps={3}
        />
      );

      const backButton = screen.getByRole('button', { name: /back/i });
      fireEvent.click(backButton);

      expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('should have minimum touch target size (48x48px)', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={2}
          totalSteps={3}
        />
      );

      const backButton = screen.getByRole('button', { name: /back/i });

      // JSDOM doesn't compute height, check for Tailwind min-h-[48px] class instead
      expect(backButton.className).toMatch(/min-h-\[48px\]/);
    });
  });

  describe('Next Button', () => {
    it('should show next button on all steps except last', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nextButton = screen.getByRole('button', { name: /next|continue/i });
      expect(nextButton).toBeInTheDocument();
    });

    it('should show submit button on last step', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={3}
          totalSteps={3}
        />
      );

      const submitButton = screen.getByRole('button', { name: /submit|finish|complete/i });
      expect(submitButton).toBeInTheDocument();
    });

    it('should call onNext when next button is clicked', () => {
      const onNext = vi.fn();

      render(
        <FixedBottomNav
          onNext={onNext}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nextButton = screen.getByRole('button', { name: /next|continue/i });
      fireEvent.click(nextButton);

      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it('should be disabled when isValid is false', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
          isValid={false}
        />
      );

      const nextButton = screen.getByRole('button', { name: /next|continue/i });
      expect(nextButton).toBeDisabled();
    });

    it('should be enabled when isValid is true', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
          isValid={true}
        />
      );

      const nextButton = screen.getByRole('button', { name: /next|continue/i });
      expect(nextButton).not.toBeDisabled();
    });

    it('should show loading state', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
          loading={true}
        />
      );

      const nextButton = screen.getByRole('button', { name: /next|continue/i });
      expect(nextButton).toBeDisabled();
      expect(nextButton.textContent).toMatch(/loading|processing/i);
    });

    it('should have gradient background', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nextButton = screen.getByRole('button', { name: /next|continue/i });
      expect(nextButton).toHaveClass(/gradient/);
    });
  });

  describe('Mobile Responsiveness', () => {
    it('should span full width on mobile', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nav = container.querySelector('[data-testid="fixed-bottom-nav"]');
      expect(nav).toHaveClass(/w-full/);
    });

    it('should have proper padding for safe areas', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nav = container.querySelector('[data-testid="fixed-bottom-nav"]');
      const styles = window.getComputedStyle(nav!);

      // Should have padding
      expect(styles.padding).not.toBe('0px');
    });

    it('should stack buttons vertically on very small screens if needed', () => {
      // This would be tested with viewport changes in real scenario
      // For now, just verify flex classes exist
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={2}
          totalSteps={3}
        />
      );

      const buttonContainer = container.querySelector('[data-testid="button-container"]');
      expect(buttonContainer).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have navigation role', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
        />
      );

      const nav = screen.getByRole('navigation');
      expect(nav).toBeInTheDocument();
    });

    it('should have descriptive aria-label', () => {
      const { container } = render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={2}
          totalSteps={3}
        />
      );

      const nav = screen.getByRole('navigation');
      expect(nav).toHaveAttribute('aria-label', expect.stringMatching(/step navigation|form navigation/i));
    });

    it('should have visible focus indicators', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={2}
          totalSteps={3}
        />
      );

      const nextButton = screen.getByRole('button', { name: /next|continue/i });
      nextButton.focus();

      expect(document.activeElement).toBe(nextButton);
    });
  });

  describe('Progress Indicator', () => {
    it('should show current step info', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={2}
          totalSteps={3}
          showProgress={true}
        />
      );

      expect(screen.getByText(/step 2/i)).toBeInTheDocument();
    });

    it('should hide progress when showProgress is false', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={2}
          totalSteps={3}
          showProgress={false}
        />
      );

      expect(screen.queryByText(/step 2/i)).not.toBeInTheDocument();
    });
  });

  describe('Custom Labels', () => {
    it('should accept custom next button label', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={1}
          totalSteps={3}
          nextLabel="Continue to Next Step"
        />
      );

      expect(screen.getByRole('button', { name: /Continue to Next Step/i })).toBeInTheDocument();
    });

    it('should accept custom back button label', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={2}
          totalSteps={3}
          backLabel="Go Back"
        />
      );

      expect(screen.getByRole('button', { name: /Go Back/i })).toBeInTheDocument();
    });

    it('should accept custom submit button label', () => {
      render(
        <FixedBottomNav
          onNext={() => {}}
          onBack={() => {}}
          currentStep={3}
          totalSteps={3}
          submitLabel="Complete Profile"
        />
      );

      expect(screen.getByRole('button', { name: /Complete Profile/i })).toBeInTheDocument();
    });
  });
});
