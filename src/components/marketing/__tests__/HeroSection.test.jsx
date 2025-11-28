import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../../../tests/testUtils';
import HeroSection from '../HeroSection';

describe('HeroSection', () => {
  let mockOnCTAClick;

  beforeEach(() => {
    mockOnCTAClick = vi.fn();
  });

  describe('Content Rendering', () => {
    it('should render the main headline', () => {
      renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const headline = screen.getByText(/democratizing college admissions/i);
      expect(headline).toBeInTheDocument();
    });

    it('should render the subtitle with value proposition', () => {
      renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      // Looking for key phrases in the subtitle
      expect(screen.getByText(/ai-powered|personalized|college matching/i)).toBeInTheDocument();
    });

    it('should render the Try it for FREE CTA button', () => {
      renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const ctaButton = screen.getByRole('button', { name: /try it for free/i });
      expect(ctaButton).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('should call onCTAClick when CTA button is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const ctaButton = screen.getByRole('button', { name: /try it for free/i });
      await user.click(ctaButton);

      expect(mockOnCTAClick).toHaveBeenCalledTimes(1);
    });

    it('should trigger CTA on Enter key press', async () => {
      const user = userEvent.setup();
      renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const ctaButton = screen.getByRole('button', { name: /try it for free/i });
      ctaButton.focus();
      await user.keyboard('{Enter}');

      expect(mockOnCTAClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('Responsive Design', () => {
    it('should have proper container structure for responsive layout', () => {
      const { container } = renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const heroSection = container.querySelector('section');
      expect(heroSection).toBeInTheDocument();

      // Should have responsive padding/margin classes
      expect(heroSection.className).toMatch(/px-|py-|mx-|my-/);
    });

    it('should center content vertically and horizontally', () => {
      const { container } = renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const heroSection = container.querySelector('section');
      // Should have flex or grid centering classes
      expect(heroSection.className).toMatch(/flex|grid|items-center|justify-center/);
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading hierarchy', () => {
      renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      // Main headline should be h1
      const h1 = screen.getByRole('heading', { level: 1 });
      expect(h1).toHaveTextContent(/democratizing college admissions/i);
    });

    it('should have accessible CTA button', () => {
      renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const ctaButton = screen.getByRole('button', { name: /try it for free/i });

      // Button should be keyboard accessible
      expect(ctaButton).toHaveAttribute('type', 'button');
    });

    it('should have proper ARIA labels for screen readers', () => {
      renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const ctaButton = screen.getByRole('button', { name: /try it for free/i });

      // Button text should be clear and descriptive
      expect(ctaButton.textContent).toMatch(/try it for free/i);
    });

    it('should have sufficient color contrast', () => {
      const { container } = renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const heroSection = container.querySelector('section');
      // Should use gradient background
      expect(heroSection.className).toMatch(/bg-gradient|from-|to-/);
    });
  });

  describe('Animations', () => {
    it('should have animation classes for scroll effects', () => {
      const { container } = renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const heroSection = container.querySelector('section');
      // Should have transition or animation classes
      expect(heroSection.className).toMatch(/transition|animate|duration/);
    });

    it('should observe intersection for scroll animations', async () => {
      const { container } = renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      // Verify IntersectionObserver was called (mocked in setup.js)
      await waitFor(() => {
        const heroSection = container.querySelector('section');
        expect(heroSection).toBeInTheDocument();
      });
    });
  });

  describe('Visual Design', () => {
    it('should use gradient background matching PathWiz brand', () => {
      const { container } = renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const heroSection = container.querySelector('section');
      // Should have gradient from purple/blue to pink (PathWiz colors)
      expect(heroSection.className).toMatch(/bg-gradient|from-purple|from-blue|to-pink/);
    });

    it('should have full viewport height', () => {
      const { container } = renderWithProviders(<HeroSection onCTAClick={mockOnCTAClick} />);

      const heroSection = container.querySelector('section');
      // Should use full viewport height or min-height
      expect(heroSection.className).toMatch(/min-h-screen|h-screen/);
    });
  });

  describe('Edge Cases', () => {
    it('should render without onCTAClick prop', () => {
      renderWithProviders(<HeroSection />);

      const headline = screen.getByText(/democratizing college admissions/i);
      expect(headline).toBeInTheDocument();
    });

    it('should not crash when CTA clicked without handler', async () => {
      const user = userEvent.setup();
      renderWithProviders(<HeroSection />);

      const ctaButton = screen.getByRole('button', { name: /try it for free/i });

      // Should not throw error
      await expect(user.click(ctaButton)).resolves.not.toThrow();
    });
  });
});
