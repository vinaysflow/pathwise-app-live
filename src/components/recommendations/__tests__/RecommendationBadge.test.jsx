/**
 * RecommendationBadge Component Tests
 *
 * Tests the RecommendationBadge UI component that displays
 * "Should I Apply?" guidance to students.
 *
 * Following TDD: Tests written FIRST before implementation
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import RecommendationBadge from '../RecommendationBadge';

describe('RecommendationBadge', () => {
  describe('Lottery Ticket Badge (Red)', () => {
    it('should render Lottery Ticket label', () => {
      const recommendation = {
        label: 'Lottery Ticket',
        message: 'Apply only if you love this school AND can afford the $90 fee',
        reasoning: 'With a 3% admission probability, this is a long shot.',
        color: 'red',
        priority: 1,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      expect(screen.getByText('Lottery Ticket')).toBeInTheDocument();
    });

    it('should render message text', () => {
      const recommendation = {
        label: 'Lottery Ticket',
        message: 'Apply only if you love this school AND can afford the $90 fee',
        reasoning: 'With a 3% admission probability, this is a long shot.',
        color: 'red',
        priority: 1,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      expect(
        screen.getByText(/Apply only if you love this school/i)
      ).toBeInTheDocument();
    });

    it('should apply red color styling', () => {
      const recommendation = {
        label: 'Lottery Ticket',
        message: 'Apply only if you love this school',
        reasoning: 'Long shot',
        color: 'red',
        priority: 1,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      const badge = screen.getByTestId('recommendation-badge');
      expect(badge).toHaveClass('border-red-400');
    });
  });

  describe('Strong Recommend Badge (Green)', () => {
    it('should render Strong Recommend label', () => {
      const recommendation = {
        label: 'Strong Recommend',
        message: 'Excellent fit + affordable + high probability',
        reasoning: 'This school checks all the boxes.',
        color: 'green',
        priority: 2,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      expect(screen.getByText('Strong Recommend')).toBeInTheDocument();
    });

    it('should apply green color styling', () => {
      const recommendation = {
        label: 'Strong Recommend',
        message: 'Excellent fit + affordable + high probability',
        reasoning: 'This school checks all the boxes.',
        color: 'green',
        priority: 2,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      const badge = screen.getByTestId('recommendation-badge');
      expect(badge).toHaveClass('border-green-400');
    });
  });

  describe('Good Fit Badge (Blue)', () => {
    it('should render Good Fit label', () => {
      const recommendation = {
        label: 'Good Fit',
        message: "Worth applying - you're competitive here",
        reasoning: 'Your profile aligns well.',
        color: 'blue',
        priority: 3,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      expect(screen.getByText('Good Fit')).toBeInTheDocument();
    });

    it('should apply blue color styling', () => {
      const recommendation = {
        label: 'Good Fit',
        message: "Worth applying - you're competitive here",
        reasoning: 'Your profile aligns well.',
        color: 'blue',
        priority: 3,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      const badge = screen.getByTestId('recommendation-badge');
      expect(badge).toHaveClass('border-blue-400');
    });
  });

  describe('Consider Carefully Badge (Yellow)', () => {
    it('should render Consider Carefully label', () => {
      const recommendation = {
        label: 'Consider Carefully',
        message: 'Review fit dimensions before deciding',
        reasoning: 'This school has moderate fit.',
        color: 'yellow',
        priority: 4,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      expect(screen.getByText('Consider Carefully')).toBeInTheDocument();
    });

    it('should apply yellow color styling', () => {
      const recommendation = {
        label: 'Consider Carefully',
        message: 'Review fit dimensions before deciding',
        reasoning: 'This school has moderate fit.',
        color: 'yellow',
        priority: 4,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      const badge = screen.getByTestId('recommendation-badge');
      expect(badge).toHaveClass('border-yellow-400');
    });
  });

  describe('Accessibility', () => {
    it('should have accessible label', () => {
      const recommendation = {
        label: 'Strong Recommend',
        message: 'Excellent fit',
        reasoning: 'This school checks all the boxes.',
        color: 'green',
        priority: 2,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      const badge = screen.getByTestId('recommendation-badge');
      expect(badge).toHaveAttribute('role', 'status');
      expect(badge).toHaveAttribute(
        'aria-label',
        'Application recommendation: Strong Recommend'
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing message gracefully', () => {
      const recommendation = {
        label: 'Good Fit',
        message: '',
        reasoning: 'Your profile aligns well.',
        color: 'blue',
        priority: 3,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      expect(screen.getByText('Good Fit')).toBeInTheDocument();
    });

    it('should not crash with minimal data', () => {
      const recommendation = {
        label: 'Test',
        message: 'Test message',
        reasoning: 'Test reasoning',
        color: 'blue',
        priority: 1,
      };

      expect(() => {
        render(<RecommendationBadge recommendation={recommendation} />);
      }).not.toThrow();
    });
  });

  describe('Visual Design', () => {
    it('should have rounded corners', () => {
      const recommendation = {
        label: 'Strong Recommend',
        message: 'Excellent fit',
        reasoning: 'This school checks all the boxes.',
        color: 'green',
        priority: 2,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      const badge = screen.getByTestId('recommendation-badge');
      expect(badge).toHaveClass('rounded-lg');
    });

    it('should have padding', () => {
      const recommendation = {
        label: 'Strong Recommend',
        message: 'Excellent fit',
        reasoning: 'This school checks all the boxes.',
        color: 'green',
        priority: 2,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      const badge = screen.getByTestId('recommendation-badge');
      expect(badge).toHaveClass('p-3');
    });

    it('should have border', () => {
      const recommendation = {
        label: 'Strong Recommend',
        message: 'Excellent fit',
        reasoning: 'This school checks all the boxes.',
        color: 'green',
        priority: 2,
      };

      render(<RecommendationBadge recommendation={recommendation} />);

      const badge = screen.getByTestId('recommendation-badge');
      expect(badge).toHaveClass('border-2');
    });
  });
});
