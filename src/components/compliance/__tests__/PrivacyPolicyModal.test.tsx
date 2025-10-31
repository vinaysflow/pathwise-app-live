/**
 * Tests for PrivacyPolicyModal component
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PrivacyPolicyModal from '../PrivacyPolicyModal';
import { PRIVACY_SECTIONS } from '../PrivacyPolicyModal.types';

describe('PrivacyPolicyModal', () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  describe('Initial Render', () => {
    it('renders the privacy policy modal', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText('Privacy Policy')).toBeInTheDocument();
    });

    it('renders the close button', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      const closeButton = screen.getByRole('button', { name: /close privacy policy/i });
      expect(closeButton).toBeInTheDocument();
    });

    it('has scrollable content area', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      const contentArea = screen.getByText('Privacy Policy').closest('div');
      expect(contentArea?.parentElement).toHaveClass('overflow-y-auto');
    });
  });

  describe('Privacy Sections', () => {
    it('renders all privacy sections', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      PRIVACY_SECTIONS.forEach((section) => {
        expect(screen.getByText(section.title)).toBeInTheDocument();
      });
    });

    it('renders Data Collection section with content', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText('Data Collection')).toBeInTheDocument();
      expect(screen.getByText(/We collect minimal data for college matching/i)).toBeInTheDocument();
    });

    it('renders Data Storage section', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText('Data Storage')).toBeInTheDocument();
      expect(screen.getByText(/All data is stored locally in your browser/i)).toBeInTheDocument();
    });

    it('renders Data Sharing section', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText('Data Sharing')).toBeInTheDocument();
      expect(screen.getByText(/We do not share your data with any third parties/i)).toBeInTheDocument();
    });

    it('renders Your Rights section', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText('Your Rights')).toBeInTheDocument();
      expect(screen.getByText(/You can delete all your data/i)).toBeInTheDocument();
    });

    it('renders Contact section', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText('Contact')).toBeInTheDocument();
      expect(screen.getByText(/support@aurviaglobal.com/i)).toBeInTheDocument();
    });
  });

  describe('Data Collection Items', () => {
    it('lists name collection', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText(/Name \(for personalization\)/i)).toBeInTheDocument();
    });

    it('lists academic data collection', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText(/Academic data/i)).toBeInTheDocument();
      expect(screen.getByText(/GPA, test scores for matching/i)).toBeInTheDocument();
    });

    it('lists preferences collection', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText(/Preferences/i)).toBeInTheDocument();
      expect(screen.getByText(/interests, budget for recommendations/i)).toBeInTheDocument();
    });

    it('lists feedback information as optional', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText(/Feedback Information \(Optional\)/i)).toBeInTheDocument();
    });
  });

  describe('Close Functionality', () => {
    it('calls onClose when close button is clicked', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      const closeButton = screen.getByRole('button', { name: /close privacy policy/i });
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('calls onClose only once per click', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      const closeButton = screen.getByRole('button', { name: /close privacy policy/i });
      fireEvent.click(closeButton);
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(2);
    });
  });

  describe('Accessibility', () => {
    it('has a proper heading', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      const heading = screen.getByRole('heading', { name: /privacy policy/i });
      expect(heading).toBeInTheDocument();
    });

    it('has aria-label on close button', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      const closeButton = screen.getByRole('button', { name: /close privacy policy/i });
      expect(closeButton).toHaveAttribute('aria-label', 'Close privacy policy');
    });

    it('uses semantic headings for sections', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      const headings = screen.getAllByRole('heading');
      expect(headings.length).toBeGreaterThan(1); // Main heading + section headings
    });

    it('uses semantic list for data collection items', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      const list = screen.getByRole('list');
      expect(list).toBeInTheDocument();
    });
  });

  describe('Content Accuracy', () => {
    it('mentions local storage explicitly', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText(/stored locally in your browser/i)).toBeInTheDocument();
    });

    it('mentions no server storage', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText(/do not store data on our servers/i)).toBeInTheDocument();
    });

    it('mentions Clear All Data option', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText(/Clear All Data/i)).toBeInTheDocument();
    });

    it('provides support email', () => {
      render(<PrivacyPolicyModal onClose={mockOnClose} />);

      expect(screen.getByText(/support@aurviaglobal\.com/i)).toBeInTheDocument();
    });
  });

  describe('Constants', () => {
    it('uses PRIVACY_SECTIONS constant', () => {
      expect(PRIVACY_SECTIONS).toHaveLength(5);
      expect(PRIVACY_SECTIONS[0].title).toBe('Data Collection');
      expect(PRIVACY_SECTIONS[1].title).toBe('Data Storage');
      expect(PRIVACY_SECTIONS[2].title).toBe('Data Sharing');
      expect(PRIVACY_SECTIONS[3].title).toBe('Your Rights');
      expect(PRIVACY_SECTIONS[4].title).toBe('Contact');
    });

    it('has items array for Data Collection section', () => {
      const dataCollectionSection = PRIVACY_SECTIONS.find(s => s.title === 'Data Collection');
      expect(dataCollectionSection?.items).toBeDefined();
      expect(dataCollectionSection?.items?.length).toBe(4);
    });
  });
});
