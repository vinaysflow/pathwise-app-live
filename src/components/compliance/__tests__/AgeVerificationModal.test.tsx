/**
 * Tests for AgeVerificationModal component
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AgeVerificationModal from '../AgeVerificationModal';
import { AGE_VERIFICATION_CONSTANTS } from '../AgeVerificationModal.types';

describe('AgeVerificationModal', () => {
  const mockOnAgeVerified = vi.fn();

  beforeEach(() => {
    // Clear sessionStorage before each test
    sessionStorage.clear();
    mockOnAgeVerified.mockClear();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  describe('Initial Render', () => {
    it('renders the age verification modal', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      expect(screen.getByText(/FERPA Compliance - Age Verification/i)).toBeInTheDocument();
      expect(screen.getByText(/How would you like to verify your age/i)).toBeInTheDocument();
    });

    it('displays three verification options', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      expect(screen.getByText(/I'm 13\+ years old/i)).toBeInTheDocument();
      expect(screen.getByText(/I'm in grade 9 or above/i)).toBeInTheDocument();
      expect(screen.getByText(/I'm under 13/i)).toBeInTheDocument();
    });

    it('displays FERPA notice', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      expect(screen.getByText(/FERPA Notice:/i)).toBeInTheDocument();
    });
  });

  describe('Direct Age Verification', () => {
    it('calls onAgeVerified and stores in sessionStorage when user selects 13+', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      const button = screen.getByText(/I'm 13\+ years old/i);
      fireEvent.click(button);

      expect(mockOnAgeVerified).toHaveBeenCalledTimes(1);
      expect(sessionStorage.getItem(AGE_VERIFICATION_CONSTANTS.STORAGE_KEY)).toBe(
        AGE_VERIFICATION_CONSTANTS.VERIFIED_VALUE
      );
    });

    it('blocks user when they select under 13', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      const button = screen.getByText(/I'm under 13/i);
      fireEvent.click(button);

      expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
      expect(screen.getByText((content, element) => {
        return element?.textContent === 'This application is designed for users 13 years and older.';
      })).toBeInTheDocument();
      expect(mockOnAgeVerified).not.toHaveBeenCalled();
      expect(sessionStorage.getItem(AGE_VERIFICATION_CONSTANTS.STORAGE_KEY)).toBeNull();
    });
  });

  describe('Grade-Based Verification', () => {
    it('shows grade input when user selects grade option', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      const button = screen.getByText(/I'm in grade 9 or above/i);
      fireEvent.click(button);

      expect(screen.getByText(/What grade are you currently in/i)).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('allows user in grade 9 or above', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      // Click grade option
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      // Select grade 9
      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '9' } });

      // Click verify
      const verifyButton = screen.getByText(/Verify Grade/i);
      fireEvent.click(verifyButton);

      expect(mockOnAgeVerified).toHaveBeenCalledTimes(1);
      expect(sessionStorage.getItem(AGE_VERIFICATION_CONSTANTS.STORAGE_KEY)).toBe(
        AGE_VERIFICATION_CONSTANTS.VERIFIED_VALUE
      );
    });

    it('allows user in grade 12', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));
      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '12' } });
      fireEvent.click(screen.getByText(/Verify Grade/i));

      expect(mockOnAgeVerified).toHaveBeenCalledTimes(1);
    });

    it('blocks user in grade below 9', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      // Click grade option
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      // Select grade 8
      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '8' } });

      // Click verify
      const verifyButton = screen.getByText(/Verify Grade/i);
      fireEvent.click(verifyButton);

      expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
      expect(screen.getByText((content, element) => {
        return element?.tagName === 'P' &&
               element?.textContent?.includes('This application is designed for') &&
               element?.textContent?.includes('high school students');
      })).toBeInTheDocument();
      expect(mockOnAgeVerified).not.toHaveBeenCalled();
      expect(sessionStorage.getItem(AGE_VERIFICATION_CONSTANTS.STORAGE_KEY)).toBeNull();
    });

    it('disables Verify Grade button when no grade is selected', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      const verifyButton = screen.getByText(/Verify Grade/i);
      expect(verifyButton).toBeDisabled();
    });

    it('enables Verify Grade button when grade is selected', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '10' } });

      const verifyButton = screen.getByText(/Verify Grade/i);
      expect(verifyButton).not.toBeDisabled();
    });

    it('allows going back from grade selection', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      // Go to grade input
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));
      expect(screen.getByText(/What grade are you currently in/i)).toBeInTheDocument();

      // Click back
      fireEvent.click(screen.getByText(/Back/i));

      // Should be back to main screen
      expect(screen.getByText(/How would you like to verify your age/i)).toBeInTheDocument();
    });
  });

  describe('Blocked State', () => {
    it('shows different message for under 13 block', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      fireEvent.click(screen.getByText(/I'm under 13/i));

      expect(screen.getByText((content, element) => {
        return element?.textContent === 'This application is designed for users 13 years and older.';
      })).toBeInTheDocument();
      expect(screen.getByText(/please ask a parent or guardian to help you/i)).toBeInTheDocument();
    });

    it('shows different message for grade-based block', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));
      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '7' } });
      fireEvent.click(screen.getByText(/Verify Grade/i));

      expect(screen.getByText((content, element) => {
        return element?.tagName === 'P' &&
               element?.textContent?.includes('This application is designed for') &&
               element?.textContent?.includes('high school students');
      })).toBeInTheDocument();
    });

    it('allows retry after being blocked', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      // Get blocked
      fireEvent.click(screen.getByText(/I'm under 13/i));
      expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();

      // Click try again
      fireEvent.click(screen.getByText(/Try Again/i));

      // Should be back to verification screen
      expect(screen.getByText(/How would you like to verify your age/i)).toBeInTheDocument();
      expect(screen.queryByText(/Access Restricted/i)).not.toBeInTheDocument();
    });
  });

  describe('SessionStorage', () => {
    it('stores verification status with correct key and value', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      fireEvent.click(screen.getByText(/I'm 13\+ years old/i));

      const storedValue = sessionStorage.getItem(AGE_VERIFICATION_CONSTANTS.STORAGE_KEY);
      expect(storedValue).toBe(AGE_VERIFICATION_CONSTANTS.VERIFIED_VALUE);
    });

    it('does not store anything when blocked', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      fireEvent.click(screen.getByText(/I'm under 13/i));

      expect(sessionStorage.getItem(AGE_VERIFICATION_CONSTANTS.STORAGE_KEY)).toBeNull();
    });
  });

  describe('Accessibility', () => {
    it('has proper button labels', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      // All buttons should have descriptive text
      expect(screen.getByText(/I'm 13\+ years old/i)).toBeInTheDocument();
      expect(screen.getByText(/I'm in grade 9 or above/i)).toBeInTheDocument();
      expect(screen.getByText(/I'm under 13/i)).toBeInTheDocument();
    });

    it('uses semantic select element for grade picker', () => {
      render(<AgeVerificationModal onAgeVerified={mockOnAgeVerified} />);

      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });
  });
});
