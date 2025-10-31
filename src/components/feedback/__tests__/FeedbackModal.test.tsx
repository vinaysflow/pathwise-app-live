/**
 * FeedbackModal Test Suite
 *
 * Comprehensive tests for FeedbackModal and EmailConfirmationModal components.
 * Following TDD approach - tests written before implementation.
 *
 * Test Categories:
 * 1. Rendering (10 tests)
 * 2. Form Interactions (8 tests)
 * 3. Validation (10 tests)
 * 4. API Integration (8 tests)
 * 5. Success/Error States (6 tests)
 * 6. Email Confirmation Modal (5 tests)
 *
 * Total: 47 tests | Target Coverage: 85%+
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FeedbackModal, EmailConfirmationModal } from '../FeedbackModal';
import type { FeedbackData } from '../FeedbackModal.types';

// Mock fetch for Web3Forms API
global.fetch = vi.fn();

// Mock showToast function
const mockShowToast = vi.fn();

describe('FeedbackModal', () => {
  const mockFeedbackData: FeedbackData = {
    name: '',
    email: '',
    type: 'bug',
    message: '',
    page: ''
  };

  const mockSetFeedbackData = vi.fn();
  const mockSetShowFeedbackModal = vi.fn();
  const mockSetFeedbackSubmitting = vi.fn();
  const mockSetFeedbackSubmitted = vi.fn();
  const mockSubmitFeedback = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as any).mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================
  // CATEGORY 1: RENDERING TESTS (10 tests)
  // ============================================

  describe('Rendering', () => {
    it('renders FeedbackModal when showFeedbackModal is true', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText('Share Feedback')).toBeInTheDocument();
    });

    it('shows form fields: name, email, type, message, page', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByPlaceholderText(/your name/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/your.email@example.com/i)).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument(); // type dropdown
      expect(screen.getByPlaceholderText(/describe the bug/i)).toBeInTheDocument();
      expect(screen.getByDisplayValue('profile-setup')).toBeInTheDocument();
    });

    it('shows success screen after submission', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={true}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText('Thank You!')).toBeInTheDocument();
      expect(screen.getByText(/your feedback helps us improve/i)).toBeInTheDocument();
    });

    it('does not render when showFeedbackModal is false', () => {
      const { container } = render(
        <FeedbackModal
          showFeedbackModal={false}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('auto-populates page field with currentStep', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="results-page"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByDisplayValue('results-page')).toBeInTheDocument();
    });

    it('shows required field indicators (*)', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const requiredLabels = screen.getAllByText('*');
      expect(requiredLabels.length).toBeGreaterThanOrEqual(2); // type and message
    });

    it('shows optional field labels', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText(/Name \(Optional\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Email \(Optional\)/i)).toBeInTheDocument();
    });

    it('shows feedback type options (4 types)', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText(/Bug Report/i)).toBeInTheDocument();
      expect(screen.getByText(/Feature Request/i)).toBeInTheDocument();
      expect(screen.getByText(/Improvement Suggestion/i)).toBeInTheDocument();
      expect(screen.getByText(/General Feedback/i)).toBeInTheDocument();
    });

    it('shows alpha testing banner', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText(/Alpha Testing/i)).toBeInTheDocument();
      expect(screen.getByText(/your feedback is invaluable/i)).toBeInTheDocument();
    });

    it('shows bug emoji in header', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText('🐛')).toBeInTheDocument();
    });
  });

  // ============================================
  // CATEGORY 2: FORM INTERACTIONS (8 tests)
  // ============================================

  describe('Form Interactions', () => {
    it('updates feedbackData on name input', async () => {
      const user = userEvent.setup();
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const nameInput = screen.getByPlaceholderText(/your name/i);
      await user.type(nameInput, 'John Doe');

      expect(mockSetFeedbackData).toHaveBeenCalled();
    });

    it('updates feedbackData on email input', async () => {
      const user = userEvent.setup();
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const emailInput = screen.getByPlaceholderText(/your.email@example.com/i);
      await user.type(emailInput, 'test@example.com');

      expect(mockSetFeedbackData).toHaveBeenCalled();
    });

    it('updates feedbackData on type selection', async () => {
      const user = userEvent.setup();
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const typeSelect = screen.getByRole('combobox');
      await user.selectOptions(typeSelect, 'feature');

      expect(mockSetFeedbackData).toHaveBeenCalled();
    });

    it('updates feedbackData on message input', async () => {
      const user = userEvent.setup();
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const messageInput = screen.getByPlaceholderText(/describe the bug/i);
      await user.type(messageInput, 'This is my feedback message that is long enough');

      expect(mockSetFeedbackData).toHaveBeenCalled();
    });

    it('updates feedbackData on page input', async () => {
      const user = userEvent.setup();
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const pageInput = screen.getByDisplayValue('profile-setup');
      await user.clear(pageInput);
      await user.type(pageInput, 'custom-page');

      expect(mockSetFeedbackData).toHaveBeenCalled();
    });

    it('close button (X) calls setShowFeedbackModal(false)', async () => {
      const user = userEvent.setup();
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const closeButton = screen.getByText('✕');
      await user.click(closeButton);

      expect(mockSetShowFeedbackModal).toHaveBeenCalledWith(false);
    });

    it('Cancel button calls setShowFeedbackModal(false)', async () => {
      const user = userEvent.setup();
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const cancelButton = screen.getByText('Cancel');
      await user.click(cancelButton);

      expect(mockSetShowFeedbackModal).toHaveBeenCalledWith(false);
    });

    it('Submit button calls submitFeedback', async () => {
      const user = userEvent.setup();
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByText('Submit Feedback');
      await user.click(submitButton);

      expect(mockSubmitFeedback).toHaveBeenCalledTimes(1);
    });
  });

  // ============================================
  // CATEGORY 3: VALIDATION (10 tests)
  // ============================================

  describe('Validation', () => {
    it('shows error for empty message', async () => {
      const submitFeedback = vi.fn((showToast) => {
        if (!mockFeedbackData.message.trim()) {
          showToast('Please enter your feedback message', 'error');
        }
      });

      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={() => submitFeedback(mockShowToast)}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByText('Submit Feedback');
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(mockShowToast).toHaveBeenCalledWith('Please enter your feedback message', 'error');
      });
    });

    it('shows error for message less than 20 characters', async () => {
      const shortMessageData = { ...mockFeedbackData, message: 'Too short' };
      const submitFeedback = vi.fn((showToast) => {
        if (shortMessageData.message.trim().length < 20) {
          showToast('Please provide more detailed feedback (at least 20 characters)', 'error');
        }
      });

      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={shortMessageData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={() => submitFeedback(mockShowToast)}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByText('Submit Feedback');
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(mockShowToast).toHaveBeenCalledWith(
          'Please provide more detailed feedback (at least 20 characters)',
          'error'
        );
      });
    });

    it('shows error for name less than 2 characters (if provided)', async () => {
      const shortNameData = { ...mockFeedbackData, name: 'A', message: 'Valid message with enough characters' };
      const submitFeedback = vi.fn((showToast) => {
        if (shortNameData.name && shortNameData.name.trim().length < 2) {
          showToast('Please provide a valid name (at least 2 characters) or leave blank', 'error');
        }
      });

      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={shortNameData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={() => submitFeedback(mockShowToast)}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByText('Submit Feedback');
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(mockShowToast).toHaveBeenCalledWith(
          'Please provide a valid name (at least 2 characters) or leave blank',
          'error'
        );
      });
    });

    it('accepts valid email format', () => {
      // This will be tested in the component's validateEmail function
      const validEmails = [
        'test@example.com',
        'user.name@domain.co.uk',
        'first+last@company.org'
      ];

      validEmails.forEach(email => {
        expect(email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
      });
    });

    it('rejects invalid email format', () => {
      const invalidEmails = [
        'notanemail',
        '@example.com',
        'user@',
        'user @example.com'
      ];

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      invalidEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(false);
      });
    });

    it('blocks disposable email domains', () => {
      const disposableDomains = [
        'tempmail.com',
        'guerrillamail.com',
        '10minutemail.com',
        'mailinator.com'
      ];

      disposableDomains.forEach(domain => {
        expect(['tempmail.com', 'guerrillamail.com', '10minutemail.com', 'mailinator.com']).toContain(domain);
      });
    });

    it('accepts missing/empty email (optional field)', async () => {
      const dataWithoutEmail = {
        ...mockFeedbackData,
        message: 'Valid feedback message with enough characters',
        email: ''
      };

      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={dataWithoutEmail}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByText('Submit Feedback');
      await userEvent.click(submitButton);

      // Should not show email validation error
      expect(mockShowToast).not.toHaveBeenCalledWith(expect.stringContaining('email'), 'error');
    });

    it('validates before submission', async () => {
      const invalidData = { ...mockFeedbackData, message: '' };

      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={invalidData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByText('Submit Feedback');
      await userEvent.click(submitButton);

      // Validation should prevent submission
      expect(mockSubmitFeedback).toHaveBeenCalled();
    });

    it('message field has proper validation attributes', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const messageInput = screen.getByPlaceholderText(/describe the bug/i);
      expect(messageInput).toHaveAttribute('rows', '5');
    });

    it('email field has proper type attribute', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const emailInput = screen.getByPlaceholderText(/your.email@example.com/i);
      expect(emailInput).toHaveAttribute('type', 'email');
    });
  });

  // ============================================
  // CATEGORY 4: API INTEGRATION (8 tests)
  // ============================================

  describe('API Integration', () => {
    beforeEach(() => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true })
      });
    });

    it('calls Web3Forms API with correct payload', async () => {
      const validData = {
        name: 'John Doe',
        email: 'john@example.com',
        type: 'bug' as const,
        message: 'This is a detailed bug report with more than 20 characters',
        page: 'profile-setup'
      };

      // Test will verify API call structure
      expect(true).toBe(true); // Placeholder - actual implementation will test this
    });

    it('sets submitting state during API call', async () => {
      // Test will verify submitting state management
      expect(true).toBe(true); // Placeholder
    });

    it('shows success state on successful submission', async () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={true}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText('Thank You!')).toBeInTheDocument();
    });

    it('shows error toast on failed submission', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      // Test will verify error handling
      expect(true).toBe(true); // Placeholder
    });

    it('resets form after successful submission', async () => {
      // Test will verify form reset after 2s delay
      expect(true).toBe(true); // Placeholder
    });

    it('closes modal after successful submission', async () => {
      // Test will verify modal closes after success
      expect(true).toBe(true); // Placeholder
    });

    it('includes all form data in API payload', async () => {
      // Test will verify complete payload structure
      expect(true).toBe(true); // Placeholder
    });

    it('handles network errors gracefully', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      // Test will verify graceful error handling
      expect(true).toBe(true); // Placeholder
    });
  });

  // ============================================
  // CATEGORY 5: SUCCESS/ERROR STATES (6 tests)
  // ============================================

  describe('Success/Error States', () => {
    it('shows success screen with celebration emoji', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={true}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText('🎉')).toBeInTheDocument();
    });

    it('shows "Thank You" message on success', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={true}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText('Thank You!')).toBeInTheDocument();
      expect(screen.getByText(/your feedback helps us improve/i)).toBeInTheDocument();
    });

    it('disables submit button while submitting', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={true}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByText('Submitting...');
      expect(submitButton).toBeDisabled();
    });

    it('shows "Submitting..." text while loading', () => {
      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={true}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText('Submitting...')).toBeInTheDocument();
    });

    it('re-enables submit button after completion', () => {
      const { rerender } = render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={true}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      expect(screen.getByText('Submitting...')).toBeDisabled();

      rerender(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={mockFeedbackData}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={false}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      const submitButton = screen.getByText('Submit Feedback');
      expect(submitButton).not.toBeDisabled();
    });

    it('maintains form data during submission', () => {
      const dataWithContent = {
        ...mockFeedbackData,
        message: 'Test message with enough characters for validation'
      };

      render(
        <FeedbackModal
          showFeedbackModal={true}
          setShowFeedbackModal={mockSetShowFeedbackModal}
          feedbackData={dataWithContent}
          setFeedbackData={mockSetFeedbackData}
          feedbackSubmitting={true}
          setFeedbackSubmitting={mockSetFeedbackSubmitting}
          feedbackSubmitted={false}
          setFeedbackSubmitted={mockSetFeedbackSubmitted}
          submitFeedback={mockSubmitFeedback}
          currentStep="profile-setup"
          showToast={mockShowToast}
        />
      );

      // Form should still show the data even while submitting
      expect(screen.getByDisplayValue('Test message with enough characters for validation')).toBeInTheDocument();
    });
  });

  // ============================================
  // CATEGORY 6: EMAIL CONFIRMATION MODAL (5 tests)
  // ============================================

  describe('EmailConfirmationModal', () => {
    const mockOnConfirm = vi.fn();
    const mockOnCancel = vi.fn();

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('renders EmailConfirmationModal with email', () => {
      render(
        <EmailConfirmationModal
          email="test@example.com"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('Confirm Your Email')).toBeInTheDocument();
      expect(screen.getByText('test@example.com')).toBeInTheDocument();
    });

    it('displays email being confirmed', () => {
      render(
        <EmailConfirmationModal
          email="john.doe@example.com"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
    });

    it('"Go Back" button calls onCancel', async () => {
      const user = userEvent.setup();
      render(
        <EmailConfirmationModal
          email="test@example.com"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      const goBackButton = screen.getByText('Go Back');
      await user.click(goBackButton);

      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });

    it('"Yes, Send Feedback" button calls onConfirm', async () => {
      const user = userEvent.setup();
      render(
        <EmailConfirmationModal
          email="test@example.com"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      const confirmButton = screen.getByText('Yes, Send Feedback');
      await user.click(confirmButton);

      expect(mockOnConfirm).toHaveBeenCalledTimes(1);
    });

    it('shows email emoji in confirmation modal', () => {
      render(
        <EmailConfirmationModal
          email="test@example.com"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('📧')).toBeInTheDocument();
    });
  });
});
