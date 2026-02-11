/**
 * Tests for ConsentModal component (.jsx version — uses storageAdapter)
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Use vi.hoisted so the mock objects exist when the hoisted vi.mock runs
const { mockStorageAdapter, mockSessionAdapter } = vi.hoisted(() => ({
  mockStorageAdapter: {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  },
  mockSessionAdapter: {
    clear: vi.fn(),
  },
}));

// Mock useAuth so the component can render without Supabase
vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('../../../lib/storage', () => ({
  storageAdapter: mockStorageAdapter,
  sessionAdapter: mockSessionAdapter,
}));

// Import component AFTER mocks are set up
import ConsentModal from '../ConsentModal.jsx';

const renderWithRouter = (ui: React.ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

describe('ConsentModal (.jsx)', () => {
  const mockOnConsent = vi.fn();

  beforeEach(() => {
    mockOnConsent.mockClear();
    mockStorageAdapter.getItem.mockReturnValue(null);
    mockStorageAdapter.setItem.mockClear();
    mockStorageAdapter.clear.mockClear();
    mockSessionAdapter.clear.mockClear();
  });

  describe('Initial Render', () => {
    it('renders the consent modal with correct heading', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      expect(screen.getByText(/Terms & Privacy Consent/i)).toBeInTheDocument();
    });

    it('shows accept and decline buttons', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      expect(screen.getByText(/I Accept/i)).toBeInTheDocument();
      expect(screen.getByText(/I Do Not Accept/i)).toBeInTheDocument();
    });

    it('displays data collection info', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      expect(screen.getByText(/What We Collect/i)).toBeInTheDocument();
      expect(screen.getByText(/Your Rights/i)).toBeInTheDocument();
    });

    it('checks for existing consent on mount', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      expect(mockStorageAdapter.getItem).toHaveBeenCalledWith('consent_given');
    });

    it('auto-calls onConsent if already consented', () => {
      mockStorageAdapter.getItem.mockReturnValue('true');
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      expect(mockOnConsent).toHaveBeenCalledTimes(1);
    });
  });

  describe('Accepting Consent', () => {
    it('calls onConsent when user accepts', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      fireEvent.click(screen.getByText(/I Accept/i));
      expect(mockOnConsent).toHaveBeenCalledTimes(1);
    });

    it('stores consent via storageAdapter when accepted', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      fireEvent.click(screen.getByText(/I Accept/i));
      expect(mockStorageAdapter.setItem).toHaveBeenCalledWith('consent_given', 'true');
      expect(mockStorageAdapter.setItem).toHaveBeenCalledWith(
        'consent_date',
        expect.any(String)
      );
    });
  });

  describe('Declining Consent', () => {
    it('shows declined screen when user declines', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      fireEvent.click(screen.getByText(/I Do Not Accept/i));
      expect(screen.getByText(/Consent Required/i)).toBeInTheDocument();
    });

    it('does not call onConsent when user declines', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      fireEvent.click(screen.getByText(/I Do Not Accept/i));
      expect(mockOnConsent).not.toHaveBeenCalled();
    });
  });

  describe('Retry Flow', () => {
    it('returns to consent screen when review button is clicked', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      fireEvent.click(screen.getByText(/I Do Not Accept/i));
      expect(screen.getByText(/Consent Required/i)).toBeInTheDocument();

      fireEvent.click(screen.getByText(/Review Consent Again/i));
      expect(screen.getByText(/Terms & Privacy Consent/i)).toBeInTheDocument();
    });

    it('allows accepting consent after retry', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      fireEvent.click(screen.getByText(/I Do Not Accept/i));
      fireEvent.click(screen.getByText(/Review Consent Again/i));
      fireEvent.click(screen.getByText(/I Accept/i));

      expect(mockOnConsent).toHaveBeenCalledTimes(1);
      expect(mockStorageAdapter.setItem).toHaveBeenCalledWith('consent_given', 'true');
    });
  });

  describe('Exit Flow', () => {
    it('clears storage and uses sessionAdapter.clear on exit', () => {
      renderWithRouter(<ConsentModal onConsent={mockOnConsent} />);
      // Decline first to show exit button
      fireEvent.click(screen.getByText(/I Do Not Accept/i));

      // Mock window.location.reload to prevent jsdom error
      const reloadMock = vi.fn();
      Object.defineProperty(window, 'location', {
        value: { ...window.location, reload: reloadMock },
        writable: true,
      });

      fireEvent.click(screen.getByText(/Exit Application/i));
      expect(mockStorageAdapter.clear).toHaveBeenCalled();
      expect(mockSessionAdapter.clear).toHaveBeenCalled();
    });
  });
});
