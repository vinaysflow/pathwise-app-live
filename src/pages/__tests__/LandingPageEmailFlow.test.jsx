/**
 * Landing Page Email Collection Flow Tests (TDD - RED phase)
 *
 * Testing correct flow: Consent → Email → Quick Profile → Results
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import LandingPage from '../LandingPage';
import { AuthProvider } from '../../contexts/AuthContext';

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('LandingPage - Email Collection Flow Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should show consent modal first (not email)', () => {
    renderWithProviders(<LandingPage />);

    // Should show consent modal (age verification)
    expect(screen.getByText(/are you 13 years or older/i)).toBeInTheDocument();

    // Should NOT show email capture yet
    expect(screen.queryByPlaceholderText(/email/i)).not.toBeInTheDocument();
  });

  it('should show email capture AFTER consent is accepted', async () => {
    renderWithProviders(<LandingPage />);

    // Accept consent
    const yesButton = screen.getByText(/yes.*13/i);
    fireEvent.click(yesButton);

    // Accept terms
    const acceptButton = screen.getByText(/accept.*continue/i);
    fireEvent.click(acceptButton);

    // Should now show email capture
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
    });
  });

  it('should have "Skip for now" button (guest mode option)', async () => {
    renderWithProviders(<LandingPage />);

    // Complete consent flow
    fireEvent.click(screen.getByText(/yes.*13/i));
    fireEvent.click(screen.getByText(/accept.*continue/i));

    // Should show skip button
    await waitFor(() => {
      expect(screen.getByText(/skip for now/i)).toBeInTheDocument();
    });
  });

  it('should navigate to /profile-setup after email is provided', async () => {
    const mockNavigate = vi.fn();
    vi.mock('react-router-dom', async () => {
      const actual = await vi.importActual('react-router-dom');
      return {
        ...actual,
        useNavigate: () => mockNavigate
      };
    });

    renderWithProviders(<LandingPage />);

    // Complete consent
    fireEvent.click(screen.getByText(/yes.*13/i));
    fireEvent.click(screen.getByText(/accept.*continue/i));

    // Enter email
    await waitFor(() => {
      const emailInput = screen.getByPlaceholderText(/email/i);
      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    });

    // Submit
    const continueButton = screen.getByText(/continue/i);
    fireEvent.click(continueButton);

    // Should navigate to profile-setup
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/profile-setup');
    });
  });

  it('should navigate to /profile-setup when "Skip" is clicked (guest mode)', async () => {
    const mockNavigate = vi.fn();

    renderWithProviders(<LandingPage />);

    // Complete consent
    fireEvent.click(screen.getByText(/yes.*13/i));
    fireEvent.click(screen.getByText(/accept.*continue/i));

    // Click skip
    await waitFor(() => {
      const skipButton = screen.getByText(/skip for now/i);
      fireEvent.click(skipButton);
    });

    // Should navigate to profile-setup as guest
    await waitFor(() => {
      expect(window.location.pathname).toBe('/profile-setup');
    });
  });

  it('should save email to localStorage when provided', async () => {
    renderWithProviders(<LandingPage />);

    // Complete consent
    fireEvent.click(screen.getByText(/yes.*13/i));
    fireEvent.click(screen.getByText(/accept.*continue/i));

    // Enter email
    await waitFor(() => {
      const emailInput = screen.getByPlaceholderText(/email/i);
      fireEvent.change(emailInput, { target: { value: 'student@example.com' } });
    });

    // Submit
    fireEvent.click(screen.getByText(/continue/i));

    // Should save to localStorage
    await waitFor(() => {
      expect(localStorage.getItem('beta_email')).toBe('student@example.com');
    });
  });

  it('should validate email format', async () => {
    renderWithProviders(<LandingPage />);

    // Complete consent
    fireEvent.click(screen.getByText(/yes.*13/i));
    fireEvent.click(screen.getByText(/accept.*continue/i));

    // Enter invalid email
    await waitFor(() => {
      const emailInput = screen.getByPlaceholderText(/email/i);
      fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    });

    // Try to submit
    fireEvent.click(screen.getByText(/continue/i));

    // Should show validation error
    await waitFor(() => {
      expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    });
  });

  it('should have alpha design (glass morphism, gradients)', async () => {
    renderWithProviders(<LandingPage />);

    // Complete consent
    fireEvent.click(screen.getByText(/yes.*13/i));
    fireEvent.click(screen.getByText(/accept.*continue/i));

    // Email modal should have alpha design
    await waitFor(() => {
      // Should have gradient background
      const modal = screen.getByPlaceholderText(/email/i).closest('div');
      expect(modal).toHaveClass(/glass|gradient/);
    });
  });
});
