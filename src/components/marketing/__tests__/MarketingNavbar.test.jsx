/**
 * MarketingNavbar Component Tests
 *
 * TDD Implementation - Tests written FIRST
 * Following RED → GREEN → REFACTOR cycle
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../../../tests/testUtils';
import MarketingNavbar from '../MarketingNavbar';

describe('MarketingNavbar', () => {
  describe('Rendering', () => {
    it('should render without crashing', () => {
      renderWithProviders(<MarketingNavbar />);
      expect(screen.getByTestId('marketing-navbar')).toBeInTheDocument();
    });

    it('should render logo', () => {
      renderWithProviders(<MarketingNavbar />);
      expect(screen.getByAltText('MyPathWiz')).toBeInTheDocument();
    });

    it('should render sign in button', () => {
      renderWithProviders(<MarketingNavbar />);
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('should call onSignIn when sign in button clicked', async () => {
      const mockOnSignIn = vi.fn();
      const user = userEvent.setup();

      renderWithProviders(<MarketingNavbar onSignIn={mockOnSignIn} />);

      const signInButton = screen.getByRole('button', { name: /sign in/i });
      await user.click(signInButton);

      expect(mockOnSignIn).toHaveBeenCalledTimes(1);
    });

    it('should be keyboard navigable', async () => {
      const mockOnSignIn = vi.fn();
      const user = userEvent.setup();

      renderWithProviders(<MarketingNavbar onSignIn={mockOnSignIn} />);

      const signInButton = screen.getByRole('button', { name: /sign in/i });
      signInButton.focus();
      expect(signInButton).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(mockOnSignIn).toHaveBeenCalledTimes(1);
    });
  });

  describe('Styling', () => {
    it('should have transparent background initially', () => {
      renderWithProviders(<MarketingNavbar />);
      const navbar = screen.getByTestId('marketing-navbar');
      expect(navbar).toHaveClass('bg-transparent');
    });

    it('should be positioned fixed at top', () => {
      renderWithProviders(<MarketingNavbar />);
      const navbar = screen.getByTestId('marketing-navbar');
      expect(navbar).toHaveClass('fixed', 'top-0', 'w-full');
    });

    it('should have high z-index for layering', () => {
      renderWithProviders(<MarketingNavbar />);
      const navbar = screen.getByTestId('marketing-navbar');
      expect(navbar).toHaveClass('z-50');
    });
  });

  describe('Accessibility', () => {
    it('should have proper nav role', () => {
      renderWithProviders(<MarketingNavbar />);
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('should have accessible logo image', () => {
      renderWithProviders(<MarketingNavbar />);
      const logo = screen.getByAltText('MyPathWiz');
      expect(logo).toBeInTheDocument();
    });
  });
});
