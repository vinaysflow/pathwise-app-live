/**
 * Tests for AgeVerificationModal component (.jsx version — uses storageAdapter)
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Use vi.hoisted so the mock objects exist when the hoisted vi.mock runs
const { mockStorageAdapter } = vi.hoisted(() => ({
  mockStorageAdapter: {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  },
}));

vi.mock('../../../lib/storage', () => ({
  storageAdapter: mockStorageAdapter,
}));

// Import AFTER mocks
import AgeVerificationModal from '../AgeVerificationModal.jsx';

describe('AgeVerificationModal (.jsx)', () => {
  const mockOnVerified = vi.fn();

  beforeEach(() => {
    mockOnVerified.mockClear();
    mockStorageAdapter.getItem.mockReturnValue(null);
    mockStorageAdapter.setItem.mockClear();
  });

  describe('Initial Render', () => {
    it('renders the age verification modal', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/Age Verification/i);
    });

    it('displays three verification options', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      expect(screen.getByText(/I'm 13\+ years old/i)).toBeInTheDocument();
      expect(screen.getByText(/I'm in grade 9 or above/i)).toBeInTheDocument();
      expect(screen.getByText(/I'm under 13/i)).toBeInTheDocument();
    });

    it('displays FERPA notice', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      expect(screen.getByText(/FERPA Notice:/i)).toBeInTheDocument();
    });

    it('checks for existing verification on mount', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      expect(mockStorageAdapter.getItem).toHaveBeenCalledWith('age_verified');
    });

    it('auto-calls onVerified if already verified', () => {
      mockStorageAdapter.getItem.mockReturnValue('true');
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      expect(mockOnVerified).toHaveBeenCalledTimes(1);
    });
  });

  describe('Direct Age Verification', () => {
    it('calls onVerified and stores via storageAdapter when user selects 13+', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm 13\+ years old/i));

      expect(mockOnVerified).toHaveBeenCalledTimes(1);
      expect(mockStorageAdapter.setItem).toHaveBeenCalledWith('age_verified', 'true');
    });

    it('blocks user when they select under 13', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm under 13/i));

      expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
      expect(mockOnVerified).not.toHaveBeenCalled();
      expect(mockStorageAdapter.setItem).not.toHaveBeenCalled();
    });
  });

  describe('Grade-Based Verification', () => {
    it('shows grade input when user selects grade option', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));
      expect(screen.getByText(/What grade are you currently in/i)).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('allows user in grade 9 or above', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '9' } });
      fireEvent.click(screen.getByText(/Verify Grade/i));

      expect(mockOnVerified).toHaveBeenCalledTimes(1);
      expect(mockStorageAdapter.setItem).toHaveBeenCalledWith('age_verified', 'true');
    });

    it('allows user in grade 12', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '12' } });
      fireEvent.click(screen.getByText(/Verify Grade/i));

      expect(mockOnVerified).toHaveBeenCalledTimes(1);
    });

    it('blocks user in grade below 9', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '8' } });
      fireEvent.click(screen.getByText(/Verify Grade/i));

      expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
      expect(mockOnVerified).not.toHaveBeenCalled();
    });

    it('disables Verify Grade button when no grade is selected', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      const verifyButton = screen.getByText(/Verify Grade/i);
      expect(verifyButton).toBeDisabled();
    });

    it('enables Verify Grade button when grade is selected', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '10' } });

      const verifyButton = screen.getByText(/Verify Grade/i);
      expect(verifyButton).not.toBeDisabled();
    });

    it('allows going back from grade selection', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));
      expect(screen.getByText(/What grade are you currently in/i)).toBeInTheDocument();

      fireEvent.click(screen.getByText(/Back/i));
      expect(screen.getByText(/How would you like to verify your age/i)).toBeInTheDocument();
    });
  });

  describe('Blocked State', () => {
    it('shows message for under 13 block', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm under 13/i));

      expect(screen.getByText(/13 years and older/i)).toBeInTheDocument();
      expect(screen.getByText(/parent or guardian/i)).toBeInTheDocument();
    });

    it('shows message for grade-based block', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm in grade 9 or above/i));
      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '7' } });
      fireEvent.click(screen.getByText(/Verify Grade/i));

      expect(screen.getByText(/high school students/i)).toBeInTheDocument();
    });

    it('allows retry after being blocked', () => {
      render(<AgeVerificationModal onVerified={mockOnVerified} />);
      fireEvent.click(screen.getByText(/I'm under 13/i));
      expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();

      fireEvent.click(screen.getByText(/Try Again/i));
      expect(screen.getByText(/How would you like to verify your age/i)).toBeInTheDocument();
    });
  });
});
