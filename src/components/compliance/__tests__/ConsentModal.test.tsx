/**
 * Tests for ConsentModal component
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ConsentModal from '../ConsentModal';
import { CONSENT_CONSTANTS, DATA_COLLECTION_ITEMS } from '../ConsentModal.types';

describe('ConsentModal', () => {
  const mockOnConsent = vi.fn();
  const mockOnExit = vi.fn();

  beforeEach(() => {
    sessionStorage.clear();
    mockOnConsent.mockClear();
    mockOnExit.mockClear();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  describe('Initial Render', () => {
    it('renders the consent modal', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      expect(screen.getByText(/Data Collection Consent/i)).toBeInTheDocument();
      expect(screen.getByText(/This is an alpha test version/i)).toBeInTheDocument();
    });

    it('displays data collection items', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      DATA_COLLECTION_ITEMS.forEach((item) => {
        expect(screen.getByText(new RegExp(item.category, 'i'))).toBeInTheDocument();
        expect(screen.getByText(new RegExp(item.purpose, 'i'))).toBeInTheDocument();
      });
    });

    it('shows consent and decline buttons', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      expect(screen.getByText(/I Consent to Alpha Testing/i)).toBeInTheDocument();
      expect(screen.getByText(/Decline/i)).toBeInTheDocument();
    });

    it('displays alpha testing acknowledgment', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      expect(screen.getByText(/By using this alpha version/i)).toBeInTheDocument();
      expect(screen.getByText(/test software/i)).toBeInTheDocument();
    });

    it('mentions data storage information', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      expect(screen.getByText(/Data is stored locally/i)).toBeInTheDocument();
    });
  });

  describe('Accepting Consent', () => {
    it('calls onConsent when user accepts', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const consentButton = screen.getByText(/I Consent to Alpha Testing/i);
      fireEvent.click(consentButton);

      expect(mockOnConsent).toHaveBeenCalledTimes(1);
    });

    it('stores consent in sessionStorage when accepted', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const consentButton = screen.getByText(/I Consent to Alpha Testing/i);
      fireEvent.click(consentButton);

      expect(sessionStorage.getItem(CONSENT_CONSTANTS.STORAGE_KEY)).toBe(
        CONSENT_CONSTANTS.VERIFIED_VALUE
      );
    });

    it('stores consent before calling callback', () => {
      const callOrder: string[] = [];

      const trackingOnConsentGiven = () => {
        callOrder.push('callback');
        const stored = sessionStorage.getItem(CONSENT_CONSTANTS.STORAGE_KEY);
        if (stored === CONSENT_CONSTANTS.VERIFIED_VALUE) {
          callOrder.push('storage-verified');
        }
      };

      render(<ConsentModal onConsent={trackingOnConsentGiven} />);

      const consentButton = screen.getByText(/I Consent to Alpha Testing/i);
      fireEvent.click(consentButton);

      expect(callOrder).toEqual(['callback', 'storage-verified']);
    });
  });

  describe('Declining Consent', () => {
    it('shows declined screen when user declines', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);

      expect(screen.getByText(/Consent Required/i)).toBeInTheDocument();
      expect(screen.getByText(/You must provide consent to use this application/i)).toBeInTheDocument();
    });

    it('does not call onConsent when user declines', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);

      expect(mockOnConsent).not.toHaveBeenCalled();
    });

    it('does not store consent when declined', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);

      expect(sessionStorage.getItem(CONSENT_CONSTANTS.STORAGE_KEY)).toBeNull();
    });

    it('shows review and exit options on declined screen', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);

      expect(screen.getByText(/Review Consent Again/i)).toBeInTheDocument();
      expect(screen.getByText(/Exit Application/i)).toBeInTheDocument();
    });

    it('mentions data deletion option on declined screen', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);

      expect(screen.getByText(/Clear All Data/i)).toBeInTheDocument();
    });
  });

  describe('Retry Flow', () => {
    it('returns to consent screen when review button is clicked', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      // Decline first
      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);
      expect(screen.getByText(/Consent Required/i)).toBeInTheDocument();

      // Then retry
      const reviewButton = screen.getByText(/Review Consent Again/i);
      fireEvent.click(reviewButton);

      // Should be back to consent screen
      expect(screen.getByText(/Data Collection Consent/i)).toBeInTheDocument();
      expect(screen.getByText(/I Consent to Alpha Testing/i)).toBeInTheDocument();
    });

    it('allows accepting consent after retry', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      // Decline, then retry
      fireEvent.click(screen.getByText(/Decline/i));
      fireEvent.click(screen.getByText(/Review Consent Again/i));

      // Now accept
      const consentButton = screen.getByText(/I Consent to Alpha Testing/i);
      fireEvent.click(consentButton);

      expect(mockOnConsent).toHaveBeenCalledTimes(1);
      expect(sessionStorage.getItem(CONSENT_CONSTANTS.STORAGE_KEY)).toBe(
        CONSENT_CONSTANTS.VERIFIED_VALUE
      );
    });
  });

  describe('Exit Flow', () => {
    it('calls onExit when exit button is clicked', () => {
      render(<ConsentModal onConsent={mockOnConsent} onExit={mockOnExit} />);

      // Decline first to show exit button
      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);

      // Then click exit
      const exitButton = screen.getByText(/Exit Application/i);
      fireEvent.click(exitButton);

      expect(mockOnExit).toHaveBeenCalledTimes(1);
    });

    it('does not crash when onExit is not provided', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      // Decline first
      fireEvent.click(screen.getByText(/Decline/i));

      // Click exit (should not crash)
      const exitButton = screen.getByText(/Exit Application/i);
      expect(() => fireEvent.click(exitButton)).not.toThrow();
    });
  });

  describe('SessionStorage', () => {
    it('uses correct storage key and value', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const consentButton = screen.getByText(/I Consent to Alpha Testing/i);
      fireEvent.click(consentButton);

      const storedValue = sessionStorage.getItem(CONSENT_CONSTANTS.STORAGE_KEY);
      expect(storedValue).toBe(CONSENT_CONSTANTS.VERIFIED_VALUE);
      expect(CONSENT_CONSTANTS.STORAGE_KEY).toBe('consent_given');
      expect(CONSENT_CONSTANTS.VERIFIED_VALUE).toBe('true');
    });

    it('does not modify sessionStorage on decline', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);

      // Should not add anything to storage
      expect(sessionStorage.length).toBe(0);
    });

    it('does not remove other sessionStorage items on decline', () => {
      // Add some other data
      sessionStorage.setItem('other_key', 'other_value');

      render(<ConsentModal onConsent={mockOnConsent} />);

      const declineButton = screen.getByText(/Decline/i);
      fireEvent.click(declineButton);

      // Other data should still be there
      expect(sessionStorage.getItem('other_key')).toBe('other_value');
    });
  });

  describe('Accessibility', () => {
    it('has descriptive button labels', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      expect(screen.getByText(/I Consent to Alpha Testing/i)).toBeInTheDocument();
      expect(screen.getByText(/Decline/i)).toBeInTheDocument();
    });

    it('has clear headings', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      expect(screen.getByText(/Data Collection Consent/i)).toBeInTheDocument();
    });

    it('uses semantic list for data items', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      const list = screen.getByRole('list', { hidden: true });
      expect(list).toBeInTheDocument();
    });
  });

  describe('Data Collection Disclosure', () => {
    it('lists all required data collection categories', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      expect(screen.getByText(/Name/i)).toBeInTheDocument();
      expect(screen.getByText(/Academic data/i)).toBeInTheDocument();
      expect(screen.getByText(/Preferences/i)).toBeInTheDocument();
    });

    it('explains purpose for each data category', () => {
      render(<ConsentModal onConsent={mockOnConsent} />);

      expect(screen.getByText(/For personalization/i)).toBeInTheDocument();
      expect(screen.getByText(/GPA, test scores for matching/i)).toBeInTheDocument();
      expect(screen.getByText(/Interests, budget for recommendations/i)).toBeInTheDocument();
    });
  });
});
