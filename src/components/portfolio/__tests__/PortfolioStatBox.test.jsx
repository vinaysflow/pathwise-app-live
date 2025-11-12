import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import PortfolioStatBox from '../PortfolioStatBox';

describe('PortfolioStatBox', () => {
  describe('Visual Display', () => {
    it('should render the count prominently', () => {
      render(
        <PortfolioStatBox
          count={3}
          label="Reach Schools"
          ideal="2-3 ideal"
          color="red"
        />
      );

      expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('should render the label', () => {
      render(
        <PortfolioStatBox
          count={5}
          label="Match Schools"
          ideal="4-6 ideal"
          color="yellow"
        />
      );

      expect(screen.getByText('Match Schools')).toBeInTheDocument();
    });

    it('should render the ideal guidance text', () => {
      render(
        <PortfolioStatBox
          count={2}
          label="Safety Schools"
          ideal="2-3 ideal"
          color="green"
        />
      );

      expect(screen.getByText('2-3 ideal')).toBeInTheDocument();
    });
  });

  describe('Color Variants', () => {
    it('should apply red color scheme for reach schools', () => {
      const { container } = render(
        <PortfolioStatBox
          count={3}
          label="Reach Schools"
          ideal="2-3 ideal"
          color="red"
        />
      );

      const box = container.firstChild;
      expect(box).toHaveClass('bg-red-500/10');
      expect(box).toHaveClass('border-red-500/20');
    });

    it('should apply yellow color scheme for match schools', () => {
      const { container } = render(
        <PortfolioStatBox
          count={5}
          label="Match Schools"
          ideal="4-6 ideal"
          color="yellow"
        />
      );

      const box = container.firstChild;
      expect(box).toHaveClass('bg-yellow-500/10');
      expect(box).toHaveClass('border-yellow-500/20');
    });

    it('should apply green color scheme for safety schools', () => {
      const { container } = render(
        <PortfolioStatBox
          count={2}
          label="Safety Schools"
          ideal="2-3 ideal"
          color="green"
        />
      );

      const box = container.firstChild;
      expect(box).toHaveClass('bg-green-500/10');
      expect(box).toHaveClass('border-green-500/20');
    });

    it('should apply amber color scheme for possible match', () => {
      const { container } = render(
        <PortfolioStatBox
          count={1}
          label="Possible Match"
          ideal="Informational"
          color="amber"
        />
      );

      const box = container.firstChild;
      expect(box).toHaveClass('bg-amber-500/10');
      expect(box).toHaveClass('border-amber-500/20');
    });
  });

  describe('Responsive Design', () => {
    it('should have responsive text sizes', () => {
      render(
        <PortfolioStatBox
          count={3}
          label="Reach Schools"
          ideal="2-3 ideal"
          color="red"
        />
      );

      const count = screen.getByText('3');
      expect(count).toHaveClass('text-2xl', 'md:text-3xl');
    });

    it('should have responsive padding', () => {
      const { container } = render(
        <PortfolioStatBox
          count={3}
          label="Reach Schools"
          ideal="2-3 ideal"
          color="red"
        />
      );

      const box = container.firstChild;
      expect(box).toHaveClass('p-3', 'md:p-4');
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero count', () => {
      render(
        <PortfolioStatBox
          count={0}
          label="Safety Schools"
          ideal="2-3 ideal"
          color="green"
        />
      );

      expect(screen.getByText('0')).toBeInTheDocument();
    });

    it('should handle double-digit counts', () => {
      render(
        <PortfolioStatBox
          count={15}
          label="Match Schools"
          ideal="4-6 ideal"
          color="yellow"
        />
      );

      expect(screen.getByText('15')).toBeInTheDocument();
    });

    it('should handle missing ideal text', () => {
      render(
        <PortfolioStatBox
          count={3}
          label="Reach Schools"
          color="red"
        />
      );

      // Should still render without crashing
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('Reach Schools')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have semantic structure', () => {
      const { container } = render(
        <PortfolioStatBox
          count={3}
          label="Reach Schools"
          ideal="2-3 ideal"
          color="red"
        />
      );

      // Should be a div with proper nesting
      expect(container.querySelector('div')).toBeInTheDocument();
    });

    it('should have readable text contrast', () => {
      render(
        <PortfolioStatBox
          count={3}
          label="Reach Schools"
          ideal="2-3 ideal"
          color="red"
        />
      );

      const count = screen.getByText('3');
      // Bold colors for count (text-red-300, text-yellow-300, etc.)
      expect(count).toHaveClass('text-red-300');
    });
  });
});
