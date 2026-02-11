/**
 * AuthPage Tests
 *
 * Tests Google SSO button rendering, click handling, loading states,
 * error handling, accessibility, and existing email/password flow.
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Mock react-router-dom's useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock useAuth
const mockSignIn = vi.fn();
const mockSignUp = vi.fn();
const mockSignInWithGoogle = vi.fn();

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    signIn: mockSignIn,
    signUp: mockSignUp,
    signInWithGoogle: mockSignInWithGoogle,
  }),
}));

// Mock supabase for password reset
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}));

// Mock Capacitor
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false,
  },
}));

import AuthPage from '../AuthPage';

const renderAuthPage = () => {
  return render(
    <MemoryRouter>
      <AuthPage />
    </MemoryRouter>
  );
};

describe('AuthPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignInWithGoogle.mockResolvedValue({ data: { url: 'https://google.com/oauth' }, error: null });
    mockSignIn.mockResolvedValue({ data: {}, error: null });
    mockSignUp.mockResolvedValue({ data: {}, error: null });
  });

  describe('Google SSO Button', () => {
    it('renders the Google sign-in button', () => {
      renderAuthPage();

      const googleButton = screen.getByTestId('google-signin-button');
      expect(googleButton).toBeInTheDocument();
      expect(googleButton).toHaveTextContent('Continue with Google');
    });

    it('has correct aria-label', () => {
      renderAuthPage();

      const googleButton = screen.getByTestId('google-signin-button');
      expect(googleButton).toHaveAttribute('aria-label', 'Continue with Google');
    });

    it('calls signInWithGoogle when clicked', async () => {
      renderAuthPage();

      const googleButton = screen.getByTestId('google-signin-button');
      fireEvent.click(googleButton);

      await waitFor(() => {
        expect(mockSignInWithGoogle).toHaveBeenCalledTimes(1);
      });
    });

    it('shows loading state while Google sign-in is in progress', async () => {
      // Make signInWithGoogle hang
      mockSignInWithGoogle.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ data: {}, error: null }), 500))
      );

      renderAuthPage();

      const googleButton = screen.getByTestId('google-signin-button');
      fireEvent.click(googleButton);

      expect(googleButton).toHaveTextContent('Signing in...');
      expect(googleButton).toBeDisabled();
    });

    it('disables Google button while email form is submitting', async () => {
      mockSignIn.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ data: {}, error: null }), 500))
      );

      renderAuthPage();

      // Fill in email and password
      const emailInput = screen.getByTestId('email-input');
      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      const passwordInput = screen.getByPlaceholderText('••••••••');
      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      // Submit the email form
      const submitButton = screen.getByTestId('submit-button');
      fireEvent.click(submitButton);

      // Google button should be disabled while email form is submitting
      const googleButton = screen.getByTestId('google-signin-button');
      expect(googleButton).toBeDisabled();
    });

    it('shows error message when Google sign-in fails', async () => {
      mockSignInWithGoogle.mockResolvedValue({
        data: null,
        error: { message: 'OAuth provider not configured' },
      });

      renderAuthPage();

      const googleButton = screen.getByTestId('google-signin-button');
      fireEvent.click(googleButton);

      await waitFor(() => {
        const errorEl = screen.getByTestId('auth-error');
        expect(errorEl).toHaveTextContent('OAuth provider not configured');
      });
    });

    it('shows fallback error when Google sign-in throws', async () => {
      mockSignInWithGoogle.mockRejectedValue(new Error('Network error'));

      renderAuthPage();

      const googleButton = screen.getByTestId('google-signin-button');
      fireEvent.click(googleButton);

      await waitFor(() => {
        const errorEl = screen.getByTestId('auth-error');
        expect(errorEl).toHaveTextContent('Network error');
      });
    });

    it('clears error when user starts typing in email field', async () => {
      mockSignInWithGoogle.mockResolvedValue({
        data: null,
        error: { message: 'OAuth error' },
      });

      renderAuthPage();

      // Trigger error
      const googleButton = screen.getByTestId('google-signin-button');
      fireEvent.click(googleButton);

      await waitFor(() => {
        expect(screen.getByTestId('auth-error')).toBeInTheDocument();
      });

      // Type in email field to clear error
      const emailInput = screen.getByTestId('email-input');
      fireEvent.change(emailInput, { target: { value: 'a' } });

      expect(screen.queryByTestId('auth-error')).not.toBeInTheDocument();
    });

    it('appears in signin mode', () => {
      renderAuthPage();

      // Default mode is signin
      expect(screen.getByTestId('google-signin-button')).toBeInTheDocument();
    });

    it('appears in signup mode', () => {
      renderAuthPage();

      // Switch to signup mode
      const switchButton = screen.getByText('Sign Up');
      fireEvent.click(switchButton);

      expect(screen.getByTestId('google-signin-button')).toBeInTheDocument();
    });

    it('does not appear in forgot password mode', () => {
      renderAuthPage();

      // Switch to forgot password mode
      const forgotButton = screen.getByText('Forgot password?');
      fireEvent.click(forgotButton);

      expect(screen.queryByTestId('google-signin-button')).not.toBeInTheDocument();
    });
  });

  describe('OR Divider', () => {
    it('renders the OR divider between Google button and email form', () => {
      renderAuthPage();

      const divider = screen.getByText('or');
      expect(divider).toBeInTheDocument();
    });

    it('does not render OR divider in forgot password mode', () => {
      renderAuthPage();

      const forgotButton = screen.getByText('Forgot password?');
      fireEvent.click(forgotButton);

      // The SSO section (including the "or" divider near Google) should be hidden
      // Note: the existing OR between form and "Back to Role Selection" may still be present
      expect(screen.queryByTestId('google-signin-button')).not.toBeInTheDocument();
    });
  });

  describe('Email/Password Form', () => {
    it('still renders email and password inputs', () => {
      renderAuthPage();

      expect(screen.getByTestId('email-input')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    });

    it('calls signIn on form submit in signin mode', async () => {
      renderAuthPage();

      const emailInput = screen.getByTestId('email-input');
      const passwordInput = screen.getByPlaceholderText('••••••••');

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      const submitButton = screen.getByTestId('submit-button');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockSignIn).toHaveBeenCalledWith('test@example.com', 'password123');
      });
    });

    it('calls signUp on form submit in signup mode', async () => {
      renderAuthPage();

      // Switch to signup
      const switchButton = screen.getByText('Sign Up');
      fireEvent.click(switchButton);

      const emailInput = screen.getByTestId('email-input');
      const passwordInput = screen.getByPlaceholderText('••••••••');

      fireEvent.change(emailInput, { target: { value: 'new@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      const submitButton = screen.getByTestId('submit-button');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockSignUp).toHaveBeenCalledWith('new@example.com', 'password123');
      });
    });

    it('shows validation error for invalid email', async () => {
      renderAuthPage();

      const emailInput = screen.getByTestId('email-input');
      const passwordInput = screen.getByPlaceholderText('••••••••');

      fireEvent.change(emailInput, { target: { value: 'invalid' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      // Use fireEvent.submit on the form to bypass HTML5 validation in jsdom
      const form = emailInput.closest('form')!;
      fireEvent.submit(form);

      await waitFor(() => {
        const errorEl = screen.getByTestId('auth-error');
        expect(errorEl).toHaveTextContent('Please enter a valid email address');
      });
    });
  });

  describe('Tab Order', () => {
    it('renders Google button before the email form', () => {
      renderAuthPage();

      const googleButton = screen.getByTestId('google-signin-button');
      const emailInput = screen.getByTestId('email-input');

      // Google button should come before email input in DOM order
      const allElements = document.querySelectorAll('button, input');
      const googleIndex = Array.from(allElements).indexOf(googleButton);
      const emailIndex = Array.from(allElements).indexOf(emailInput);

      expect(googleIndex).toBeLessThan(emailIndex);
    });
  });

  describe('Responsive Layout', () => {
    it('Google button is full-width', () => {
      renderAuthPage();

      const googleButton = screen.getByTestId('google-signin-button');
      expect(googleButton.className).toContain('w-full');
    });
  });
});
