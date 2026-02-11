/**
 * Tests for AuthModal component
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AuthModal from '../AuthModal';
import {
  AUTH_CONSTANTS,
  ACCOUNT_BENEFITS,
  type AuthResult,
} from '../AuthModal.types';

describe('AuthModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSignUp = vi.fn<[string, string], Promise<AuthResult>>();
  const mockOnSignIn = vi.fn<[string, string], Promise<AuthResult>>();
  const mockOnAuthSuccess = vi.fn();

  // Helper to submit form and wait for async operations
  const submitForm = async () => {
    const form = screen.getByRole('button', { name: /create account|sign in/i }).closest('form');
    if (form) {
      fireEvent.submit(form);
    }
    // Allow promises to resolve
    await new Promise(resolve => setTimeout(resolve, 0));
  };

  beforeEach(() => {
    mockOnClose.mockClear();
    mockOnSignUp.mockClear();
    mockOnSignIn.mockClear();
    mockOnAuthSuccess.mockClear();
    sessionStorage.clear();
  });

  describe('Visibility', () => {
    it('does not render when show is false', () => {
      render(
        <AuthModal
          show={false}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.queryByText('Save Your Progress (Optional)')).not.toBeInTheDocument();
    });

    it('renders when show is true', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.getByText('Save Your Progress (Optional)')).toBeInTheDocument();
    });
  });

  describe('Initial Render', () => {
    it('renders in signup mode by default', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
    });

    it('renders in specified initial mode', () => {
      render(
        <AuthModal
          show={true}
          mode="login"
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });

    it('renders cloud emoji', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.getByText('☁️')).toBeInTheDocument();
    });

    it('renders email and password inputs', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.getByLabelText('Email address')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });
  });

  describe('Account Benefits', () => {
    it('displays all account benefits', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      ACCOUNT_BENEFITS.forEach((benefit) => {
        expect(screen.getByText(benefit.icon)).toBeInTheDocument();
        expect(screen.getByText(benefit.label)).toBeInTheDocument();
      });
    });

  });

  describe('Form Inputs', () => {
    it('updates email input value', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address') as HTMLInputElement;
      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });

      expect(emailInput.value).toBe('test@example.com');
    });

    it('updates password input value', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      expect(passwordInput.value).toBe('password123');
    });

    it('has minimum password length requirement', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
      expect(passwordInput).toHaveAttribute('minLength', String(AUTH_CONSTANTS.MIN_PASSWORD_LENGTH));
    });
  });

  describe('Sign Up Flow', () => {
    it('calls onSignUp with correct credentials', async () => {
      mockOnSignUp.mockResolvedValue({ success: true, user: { id: '1', email: 'test@example.com' } });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockOnSignUp).toHaveBeenCalledWith('test@example.com', 'password123');
      });
    });

    it('shows success screen after successful signup', async () => {
      mockOnSignUp.mockResolvedValue({ success: true, user: { id: '1', email: 'test@example.com' } });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('Account Created!')).toBeInTheDocument();
      });
    });

    it('calls onAuthSuccess after successful signup', async () => {
      const user = { id: '1', email: 'test@example.com' };
      mockOnSignUp.mockResolvedValue({ success: true, user });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
          onAuthSuccess={mockOnAuthSuccess}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      // Wait for success screen to appear
      await waitFor(() => {
        expect(screen.getByText('Account Created!')).toBeInTheDocument();
      });

      // Wait for the timeout to complete
      await new Promise(resolve => setTimeout(resolve, AUTH_CONSTANTS.SUCCESS_SCREEN_DURATION + 100));

      await waitFor(() => {
        expect(mockOnAuthSuccess).toHaveBeenCalledWith(user);
      });
    });

    it('closes modal after success screen timeout', async () => {
      mockOnSignUp.mockResolvedValue({ success: true, user: { id: '1', email: 'test@example.com' } });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('Account Created!')).toBeInTheDocument();
      });

      // Wait for the timeout to complete
      await new Promise(resolve => setTimeout(resolve, AUTH_CONSTANTS.SUCCESS_SCREEN_DURATION + 100));

      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });
    });

    it('displays error message on signup failure', async () => {
      mockOnSignUp.mockResolvedValue({ success: false, error: 'Email already exists' });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('Email already exists')).toBeInTheDocument();
      });
    });
  });

  describe('Sign In Flow', () => {
    it('calls onSignIn when in login mode', async () => {
      mockOnSignIn.mockResolvedValue({ success: true, user: { id: '1', email: 'test@example.com' } });

      render(
        <AuthModal
          show={true}
          mode="login"
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockOnSignIn).toHaveBeenCalledWith('test@example.com', 'password123');
      });
    });

    it('shows success screen after successful login', async () => {
      mockOnSignIn.mockResolvedValue({ success: true, user: { id: '1', email: 'test@example.com' } });

      render(
        <AuthModal
          show={true}
          mode="login"
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('Welcome Back!')).toBeInTheDocument();
      });
    });

    it('displays error message on login failure', async () => {
      mockOnSignIn.mockResolvedValue({ success: false, error: 'Invalid credentials' });

      render(
        <AuthModal
          show={true}
          mode="login"
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
      });
    });
  });

  describe('Mode Switching', () => {
    it('switches from signup to login mode', async () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();

      const switchButton = screen.getByRole('button', { name: /have an account\? sign in/i });
      fireEvent.click(switchButton);

      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });

    it('switches from login to signup mode', async () => {
      render(
        <AuthModal
          show={true}
          mode="login"
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();

      const switchButton = screen.getByRole('button', { name: /need an account\? sign up/i });
      fireEvent.click(switchButton);

      expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
    });

    it('clears error message when switching modes', async () => {
      mockOnSignUp.mockResolvedValue({ success: false, error: 'Test error' });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      // Trigger an error
      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('Test error')).toBeInTheDocument();
      });

      // Switch modes
      const switchButton = screen.getByRole('button', { name: /have an account\? sign in/i });
      fireEvent.click(switchButton);

      expect(screen.queryByText('Test error')).not.toBeInTheDocument();
    });
  });


  describe('Loading States', () => {
    it('shows loading text during submission', async () => {
      mockOnSignUp.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ success: true, user: { id: '1', email: 'test@example.com' } }), 100))
      );

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'test@example.com' } });
      fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
      fireEvent.click(screen.getByRole('button', { name: /create account/i }));

      expect(screen.getByText(AUTH_CONSTANTS.BUTTON_TEXT.LOADING)).toBeInTheDocument();
    });

    it('disables form inputs during loading', async () => {
      mockOnSignUp.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ success: true, user: { id: '1', email: 'test@example.com' } }), 100))
      );

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'test@example.com' } });
      fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
      fireEvent.click(screen.getByRole('button', { name: /create account/i }));

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');

      expect(emailInput).toBeDisabled();
      expect(passwordInput).toBeDisabled();
    });

    it('disables submit button during loading', async () => {
      mockOnSignUp.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ success: true, user: { id: '1', email: 'test@example.com' } }), 100))
      );

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'test@example.com' } });
      fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });

      const submitButton = screen.getByRole('button', { name: /create account/i });
      fireEvent.click(submitButton);

      expect(submitButton).toBeDisabled();
    });
  });

  describe('Error Handling', () => {
    it('handles rejected promises', async () => {
      mockOnSignUp.mockRejectedValue(new Error('Network error'));

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeInTheDocument();
      });
    });

    it('handles non-Error exceptions', async () => {
      mockOnSignUp.mockRejectedValue('String error');

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('An unexpected error occurred')).toBeInTheDocument();
      });
    });

    it('handles auth result without error message', async () => {
      mockOnSignUp.mockResolvedValue({ success: false });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText('Authentication failed')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('has proper form labels', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.getByLabelText('Email address')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });

    it('has aria-live region for success message', async () => {
      mockOnSignUp.mockResolvedValue({ success: true, user: { id: '1', email: 'test@example.com' } });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        const successRegion = screen.getByRole('status');
        expect(successRegion).toHaveAttribute('aria-live', 'polite');
      });
    });

    it('has aria-live region for error messages', async () => {
      mockOnSignUp.mockResolvedValue({ success: false, error: 'Test error' });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');
      const form = emailInput.closest('form')!;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.submit(form);

      await waitFor(() => {
        const errorRegion = screen.getByRole('alert');
        expect(errorRegion).toHaveAttribute('aria-live', 'assertive');
      });
    });
  });

  describe('Google SSO Button', () => {
    const mockOnSignInWithGoogle = vi.fn<[], Promise<{ data?: unknown; error?: { message: string } | null }>>();

    beforeEach(() => {
      mockOnSignInWithGoogle.mockResolvedValue({ data: { url: 'https://google.com' }, error: null });
    });

    it('renders Google button when onSignInWithGoogle is provided', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
          onSignInWithGoogle={mockOnSignInWithGoogle}
        />
      );

      const googleButton = screen.getByTestId('google-signin-button');
      expect(googleButton).toBeInTheDocument();
      expect(googleButton).toHaveTextContent('Google');
    });

    it('does not render Google button when onSignInWithGoogle is not provided', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
        />
      );

      expect(screen.queryByTestId('google-signin-button')).not.toBeInTheDocument();
    });

    it('calls onSignInWithGoogle when Google button is clicked', async () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
          onSignInWithGoogle={mockOnSignInWithGoogle}
        />
      );

      const googleButton = screen.getByTestId('google-signin-button');
      fireEvent.click(googleButton);

      await waitFor(() => {
        expect(mockOnSignInWithGoogle).toHaveBeenCalledTimes(1);
      });
    });

    it('shows loading state on Google button', async () => {
      mockOnSignInWithGoogle.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ data: {}, error: null }), 500))
      );

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
          onSignInWithGoogle={mockOnSignInWithGoogle}
        />
      );

      const googleButton = screen.getByTestId('google-signin-button');
      fireEvent.click(googleButton);

      expect(googleButton).toHaveTextContent('Signing in...');
      expect(googleButton).toBeDisabled();
    });

    it('displays error when Google sign-in fails', async () => {
      mockOnSignInWithGoogle.mockResolvedValue({
        data: null,
        error: { message: 'Google OAuth failed' },
      });

      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
          onSignInWithGoogle={mockOnSignInWithGoogle}
        />
      );

      const googleButton = screen.getByTestId('google-signin-button');
      fireEvent.click(googleButton);

      await waitFor(() => {
        expect(screen.getByText('Google OAuth failed')).toBeInTheDocument();
      });
    });

    it('renders OR divider when Google button is present', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
          onSignInWithGoogle={mockOnSignInWithGoogle}
        />
      );

      expect(screen.getByText('or')).toBeInTheDocument();
    });

    it('Google button has correct aria-label', () => {
      render(
        <AuthModal
          show={true}
          onClose={mockOnClose}
          onSignUp={mockOnSignUp}
          onSignIn={mockOnSignIn}
          onSignInWithGoogle={mockOnSignInWithGoogle}
        />
      );

      const googleButton = screen.getByTestId('google-signin-button');
      expect(googleButton).toHaveAttribute('aria-label', 'Continue with Google');
    });
  });

  describe('Constants', () => {
    it('exports AUTH_CONSTANTS with correct values', () => {
      expect(AUTH_CONSTANTS.MIN_PASSWORD_LENGTH).toBe(6);
      expect(AUTH_CONSTANTS.SUCCESS_SCREEN_DURATION).toBe(1500);
      expect(AUTH_CONSTANTS.AUTH_PROMPT_KEY).toBe('auth_prompt_shown');
    });

    it('exports ACCOUNT_BENEFITS with correct structure', () => {
      expect(ACCOUNT_BENEFITS).toHaveLength(4);
      expect(ACCOUNT_BENEFITS[0]).toHaveProperty('icon');
      expect(ACCOUNT_BENEFITS[0]).toHaveProperty('label');
      expect(ACCOUNT_BENEFITS[0]).toHaveProperty('description');
    });
  });
});
