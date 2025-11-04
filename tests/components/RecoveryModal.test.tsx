/**
 * Recovery Modal Tests
 *
 * Tests for modal that prompts users to recover saved profile data.
 * Shown when user returns to profile form with unsaved draft.
 *
 * Alpha Pattern Requirements:
 * - Clear messaging about saved progress
 * - Show timestamp of last save (human-readable)
 * - Two action buttons: "Continue" and "Start Fresh"
 * - Auto-focus on "Continue" button
 * - ESC key closes modal (chooses "Start Fresh")
 * - Glass morphism styling
 * - Smooth fade-in animation
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import RecoveryModal from '../../src/components/profile/RecoveryModal';

describe('RecoveryModal', () => {
  const mockOnRecover = vi.fn();
  const mockOnDiscard = vi.fn();

  const defaultProps = {
    isOpen: true,
    onRecover: mockOnRecover,
    onDiscard: mockOnDiscard,
    timestamp: Date.now() - 1000 * 60 * 30 // 30 minutes ago
  };

  beforeEach(() => {
    mockOnRecover.mockClear();
    mockOnDiscard.mockClear();
  });

  describe('Rendering', () => {
    it('should render when isOpen is true', () => {
      render(<RecoveryModal {...defaultProps} />);

      expect(screen.getByText(/continue where you left off/i)).toBeInTheDocument();
    });

    it('should not render when isOpen is false', () => {
      render(<RecoveryModal {...defaultProps} isOpen={false} />);

      expect(screen.queryByText(/continue where you left off/i)).not.toBeInTheDocument();
    });

    it('should show timestamp information', () => {
      render(<RecoveryModal {...defaultProps} />);

      // Should show some form of time information
      expect(screen.getByText(/ago/i)).toBeInTheDocument();
    });

    it('should have Continue button', () => {
      render(<RecoveryModal {...defaultProps} />);

      const continueBtn = screen.getByRole('button', { name: /continue/i });
      expect(continueBtn).toBeInTheDocument();
    });

    it('should have Start Fresh button', () => {
      render(<RecoveryModal {...defaultProps} />);

      const startFreshBtn = screen.getByRole('button', { name: /start fresh/i });
      expect(startFreshBtn).toBeInTheDocument();
    });
  });

  describe('User Actions', () => {
    it('should call onRecover when Continue button is clicked', () => {
      render(<RecoveryModal {...defaultProps} />);

      const continueBtn = screen.getByRole('button', { name: /continue/i });
      fireEvent.click(continueBtn);

      expect(mockOnRecover).toHaveBeenCalledOnce();
      expect(mockOnDiscard).not.toHaveBeenCalled();
    });

    it('should call onDiscard when Start Fresh button is clicked', () => {
      render(<RecoveryModal {...defaultProps} />);

      const startFreshBtn = screen.getByRole('button', { name: /start fresh/i });
      fireEvent.click(startFreshBtn);

      expect(mockOnDiscard).toHaveBeenCalledOnce();
      expect(mockOnRecover).not.toHaveBeenCalled();
    });
  });

  describe('Timestamp Display', () => {
    it('should show "a few moments ago" for recent saves (< 1 min)', () => {
      const recentTimestamp = Date.now() - 1000 * 30; // 30 seconds ago
      render(<RecoveryModal {...defaultProps} timestamp={recentTimestamp} />);

      expect(screen.getByText(/a few moments ago|less than a minute/i)).toBeInTheDocument();
    });

    it('should show "X minutes ago" for saves within an hour', () => {
      const timestamp = Date.now() - 1000 * 60 * 15; // 15 minutes ago
      render(<RecoveryModal {...defaultProps} timestamp={timestamp} />);

      expect(screen.getByText(/15 minutes ago/i)).toBeInTheDocument();
    });

    it('should show "X hours ago" for saves within a day', () => {
      const timestamp = Date.now() - 1000 * 60 * 60 * 3; // 3 hours ago
      render(<RecoveryModal {...defaultProps} timestamp={timestamp} />);

      expect(screen.getByText(/3 hours ago/i)).toBeInTheDocument();
    });

    it('should show "X days ago" for older saves', () => {
      const timestamp = Date.now() - 1000 * 60 * 60 * 24 * 2; // 2 days ago
      render(<RecoveryModal {...defaultProps} timestamp={timestamp} />);

      expect(screen.getByText(/2 days ago/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have role="dialog"', () => {
      render(<RecoveryModal {...defaultProps} />);

      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeInTheDocument();
    });

    it('should have aria-modal="true"', () => {
      render(<RecoveryModal {...defaultProps} />);

      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
    });

    it('should have descriptive aria-labelledby', () => {
      render(<RecoveryModal {...defaultProps} />);

      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-labelledby');
    });

    it('should auto-focus Continue button on mount', () => {
      render(<RecoveryModal {...defaultProps} />);

      const continueBtn = screen.getByRole('button', { name: /continue/i });
      expect(continueBtn).toHaveFocus();
    });
  });

  describe('Backdrop', () => {
    it('should have a backdrop overlay', () => {
      const { container } = render(<RecoveryModal {...defaultProps} />);

      const backdrop = container.querySelector('[data-testid="modal-backdrop"]');
      expect(backdrop).toBeInTheDocument();
    });

    it('should call onDiscard when backdrop is clicked', () => {
      const { container } = render(<RecoveryModal {...defaultProps} />);

      const backdrop = container.querySelector('[data-testid="modal-backdrop"]');
      fireEvent.click(backdrop!);

      expect(mockOnDiscard).toHaveBeenCalledOnce();
    });
  });

  describe('Styling', () => {
    it('should have glass morphism styling', () => {
      const { container } = render(<RecoveryModal {...defaultProps} />);

      // Check the inner content div has backdrop-blur
      const modalContent = container.querySelector('[data-testid="recovery-modal"] > div');
      expect(modalContent!.className).toMatch(/backdrop-blur/);
    });

    it('should have gradient background on Continue button', () => {
      render(<RecoveryModal {...defaultProps} />);

      const continueBtn = screen.getByRole('button', { name: /continue/i });
      expect(continueBtn.className).toMatch(/gradient/);
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing timestamp gracefully', () => {
      render(<RecoveryModal {...defaultProps} timestamp={undefined as any} />);

      // Should still render without crashing
      expect(screen.getByText(/continue where you left off/i)).toBeInTheDocument();
    });

    it('should handle invalid timestamp gracefully', () => {
      render(<RecoveryModal {...defaultProps} timestamp={-1} />);

      // Should still render without crashing
      expect(screen.getByText(/continue where you left off/i)).toBeInTheDocument();
    });
  });
});
