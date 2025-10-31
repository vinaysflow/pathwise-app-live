/**
 * Tests for RoleSelector component
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RoleSelector from '../RoleSelector';
import { ROLE_OPTIONS, WAITLIST_CONSTANTS } from '../RoleSelector.types';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('RoleSelector', () => {
  const mockOnRoleSelect = vi.fn();
  const mockOnWaitlistSubmit = vi.fn();
  const mockShowToast = vi.fn();
  const mockTrackEvent = vi.fn();

  beforeEach(() => {
    mockOnRoleSelect.mockClear();
    mockOnWaitlistSubmit.mockClear();
    mockShowToast.mockClear();
    mockTrackEvent.mockClear();
    mockFetch.mockClear();
  });

  describe('Initial Render', () => {
    it('renders the role selector component', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(screen.getByText('Welcome to MyPathWiz')).toBeInTheDocument();
    });

    it('renders hero section with title and tagline', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(screen.getByText('Welcome to MyPathWiz')).toBeInTheDocument();
      expect(
        screen.getByText('Your personalized college planning companion')
      ).toBeInTheDocument();
    });

    it('renders all three role cards', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(screen.getByText('I am a Student')).toBeInTheDocument();
      expect(screen.getByText('I am a Parent')).toBeInTheDocument();
      expect(screen.getByText('I am a Counselor')).toBeInTheDocument();
    });

    it('renders waitlist banner initially', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(screen.getByText('Join Our Beta Waitlist')).toBeInTheDocument();
    });

    it('renders footer note', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(
        screen.getByText(/Choose the role that best describes you/i)
      ).toBeInTheDocument();
    });
  });

  describe('Role Selection', () => {
    it('calls onRoleSelect with "student" when student card is clicked', async () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const studentButton = screen.getByRole('button', {
        name: /select role: i am a student/i,
      });
      await userEvent.click(studentButton);

      expect(mockOnRoleSelect).toHaveBeenCalledWith('student');
      expect(mockOnRoleSelect).toHaveBeenCalledTimes(1);
    });

    it('calls onRoleSelect with "parent" when parent card is clicked', async () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const parentButton = screen.getByRole('button', {
        name: /select role: i am a parent/i,
      });
      await userEvent.click(parentButton);

      expect(mockOnRoleSelect).toHaveBeenCalledWith('parent');
      expect(mockOnRoleSelect).toHaveBeenCalledTimes(1);
    });

    it('calls onRoleSelect with "counselor" when counselor card is clicked', async () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const counselorButton = screen.getByRole('button', {
        name: /select role: i am a counselor/i,
      });
      await userEvent.click(counselorButton);

      expect(mockOnRoleSelect).toHaveBeenCalledWith('counselor');
      expect(mockOnRoleSelect).toHaveBeenCalledTimes(1);
    });

    it('allows multiple role selections', async () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const studentButton = screen.getByRole('button', {
        name: /select role: i am a student/i,
      });
      const parentButton = screen.getByRole('button', {
        name: /select role: i am a parent/i,
      });

      await userEvent.click(studentButton);
      await userEvent.click(parentButton);

      expect(mockOnRoleSelect).toHaveBeenCalledTimes(2);
      expect(mockOnRoleSelect).toHaveBeenNthCalledWith(1, 'student');
      expect(mockOnRoleSelect).toHaveBeenNthCalledWith(2, 'parent');
    });

    it('tracks role selection event when trackEvent is provided', async () => {
      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          trackEvent={mockTrackEvent}
        />
      );

      const studentButton = screen.getByRole('button', {
        name: /select role: i am a student/i,
      });
      await userEvent.click(studentButton);

      expect(mockTrackEvent).toHaveBeenCalledWith('role_selected', {
        event_category: 'onboarding',
        event_label: 'student',
      });
    });

    it('does not track event when trackEvent is not provided', async () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const studentButton = screen.getByRole('button', {
        name: /select role: i am a student/i,
      });
      await userEvent.click(studentButton);

      expect(mockTrackEvent).not.toHaveBeenCalled();
    });
  });

  describe('Waitlist Form', () => {
    it('renders email input field', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const emailInput = screen.getByPlaceholderText('Enter your email');
      expect(emailInput).toBeInTheDocument();
    });

    it('updates email input when typing', async () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const emailInput = screen.getByPlaceholderText(
        'Enter your email'
      ) as HTMLInputElement;
      await userEvent.type(emailInput, 'test@example.com');

      expect(emailInput.value).toBe('test@example.com');
    });

    it('shows error toast for invalid email when showToast is provided', async () => {
      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      expect(mockShowToast).toHaveBeenCalledWith(
        'Please enter a valid email address',
        'error'
      );
    });

    it('shows error toast for email without @', async () => {
      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          showToast={mockShowToast}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'invalidemail');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      expect(mockShowToast).toHaveBeenCalledWith(
        'Please enter a valid email address',
        'error'
      );
    });

    it('submits with custom onWaitlistSubmit handler when provided', async () => {
      mockOnWaitlistSubmit.mockResolvedValue(undefined);

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(mockOnWaitlistSubmit).toHaveBeenCalledWith('test@example.com');
      });
    });

    it('uses default Web3Forms submission when no custom handler provided', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      // Set environment variable
      import.meta.env.VITE_WEB3FORMS_ACCESS_KEY = 'test-key';

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          showToast={mockShowToast}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          'https://api.web3forms.com/submit',
          expect.objectContaining({
            method: 'POST',
          })
        );
      });
    });

    it('shows loading state during submission', async () => {
      mockOnWaitlistSubmit.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      expect(screen.getByText('Joining...')).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
    });

    it('shows success message after submission', async () => {
      mockOnWaitlistSubmit.mockResolvedValue(undefined);

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
          showToast={mockShowToast}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(
          screen.getByText(/Thanks for joining! We'll be in touch soon./i)
        ).toBeInTheDocument();
      });

      expect(mockShowToast).toHaveBeenCalledWith(
        'Successfully joined the waitlist!',
        'success'
      );
    });

    it('hides waitlist form after successful submission', async () => {
      mockOnWaitlistSubmit.mockResolvedValue(undefined);

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(
          screen.queryByText('Join Our Beta Waitlist')
        ).not.toBeInTheDocument();
      });
    });

    it('shows error toast on submission failure', async () => {
      mockOnWaitlistSubmit.mockRejectedValue(new Error('Network error'));

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
          showToast={mockShowToast}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(mockShowToast).toHaveBeenCalledWith(
          'Failed to join waitlist. Please try again.',
          'error'
        );
      });
    });

    it('disables input during submission', async () => {
      mockOnWaitlistSubmit.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
        />
      );

      const emailInput = screen.getByPlaceholderText(
        'Enter your email'
      ) as HTMLInputElement;
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      expect(emailInput).toBeDisabled();
    });

    it('submits form when Enter key is pressed', async () => {
      mockOnWaitlistSubmit.mockResolvedValue(undefined);

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com{Enter}');

      await waitFor(() => {
        expect(mockOnWaitlistSubmit).toHaveBeenCalledWith('test@example.com');
      });
    });

    it('tracks waitlist signup event when trackEvent is provided', async () => {
      mockOnWaitlistSubmit.mockResolvedValue(undefined);

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
          trackEvent={mockTrackEvent}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(mockTrackEvent).toHaveBeenCalledWith('waitlist_signup', {
          event_category: 'engagement',
          event_label: 'beta_waitlist',
        });
      });
    });

    it('handles very short email addresses', async () => {
      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          showToast={mockShowToast}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'a@b');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      expect(mockShowToast).toHaveBeenCalledWith(
        'Please enter a valid email address',
        'error'
      );
    });
  });

  describe('Role Options Content', () => {
    it('displays student role description', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(
        screen.getByText('Find colleges that match your profile and goals')
      ).toBeInTheDocument();
    });

    it('displays parent role description', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(
        screen.getByText('Help your child discover the right college fit')
      ).toBeInTheDocument();
    });

    it('displays counselor role description', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(
        screen.getByText('Guide multiple students through college planning')
      ).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels on email input', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const emailInput = screen.getByLabelText('Email address for waitlist');
      expect(emailInput).toBeInTheDocument();
    });

    it('has proper ARIA labels on submit button', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const submitButton = screen.getByLabelText('Submit waitlist signup');
      expect(submitButton).toBeInTheDocument();
    });

    it('has proper ARIA labels on role buttons', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      expect(
        screen.getByLabelText('Select role: I am a Student')
      ).toBeInTheDocument();
      expect(
        screen.getByLabelText('Select role: I am a Parent')
      ).toBeInTheDocument();
      expect(
        screen.getByLabelText('Select role: I am a Counselor')
      ).toBeInTheDocument();
    });

    it('has proper heading hierarchy', () => {
      render(<RoleSelector onRoleSelect={mockOnRoleSelect} />);

      const headings = screen.getAllByRole('heading');
      expect(headings.length).toBeGreaterThanOrEqual(3);
    });

    it('uses semantic HTML for success message', async () => {
      mockOnWaitlistSubmit.mockResolvedValue(undefined);

      render(
        <RoleSelector
          onRoleSelect={mockOnRoleSelect}
          onWaitlistSubmit={mockOnWaitlistSubmit}
        />
      );

      const emailInput = screen.getByPlaceholderText('Enter your email');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', {
        name: /submit waitlist signup/i,
      });
      await userEvent.click(submitButton);

      await waitFor(() => {
        const successMessage = screen.getByRole('status');
        expect(successMessage).toHaveAttribute('aria-live', 'polite');
      });
    });
  });

  describe('Constants', () => {
    it('exports ROLE_OPTIONS with correct structure', () => {
      expect(ROLE_OPTIONS).toHaveLength(3);
      expect(ROLE_OPTIONS[0]).toHaveProperty('id', 'student');
      expect(ROLE_OPTIONS[1]).toHaveProperty('id', 'parent');
      expect(ROLE_OPTIONS[2]).toHaveProperty('id', 'counselor');
    });

    it('exports WAITLIST_CONSTANTS with correct values', () => {
      expect(WAITLIST_CONSTANTS.MIN_EMAIL_LENGTH).toBe(5);
      expect(WAITLIST_CONSTANTS.EMAIL_REGEX).toBeInstanceOf(RegExp);
      expect(WAITLIST_CONSTANTS.BUTTON_TEXT.IDLE).toBe('Join Waitlist');
      expect(WAITLIST_CONSTANTS.BUTTON_TEXT.SUBMITTING).toBe('Joining...');
    });
  });
});
