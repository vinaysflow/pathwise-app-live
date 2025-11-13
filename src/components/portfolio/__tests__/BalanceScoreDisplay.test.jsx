import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import BalanceScoreDisplay from '../BalanceScoreDisplay';

describe('BalanceScoreDisplay', () => {
  describe('Score Display', () => {
    it('should render the balance score', () => {
      render(
        <BalanceScoreDisplay
          score={85}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      expect(screen.getByText(/85/)).toBeInTheDocument();
      expect(screen.getByText(/100/)).toBeInTheDocument();
    });

    it('should render score in format "Score/100"', () => {
      render(
        <BalanceScoreDisplay
          score={42}
          riskLevel="HIGH RISK"
          riskColor="red"
          total={5}
        />
      );

      expect(screen.getByText(/Balance Score: 42\/100/i)).toBeInTheDocument();
    });
  });

  describe('Risk Level Display', () => {
    it('should render LOW RISK with green styling', () => {
      render(
        <BalanceScoreDisplay
          score={85}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      expect(screen.getByText(/✅ Well Balanced/)).toBeInTheDocument();
      const riskElement = screen.getByText(/✅ Well Balanced/);
      expect(riskElement).toHaveClass('text-green-400');
    });

    it('should render MODERATE RISK with yellow styling', () => {
      render(
        <BalanceScoreDisplay
          score={60}
          riskLevel="MODERATE RISK"
          riskColor="yellow"
          total={8}
        />
      );

      expect(screen.getByText(/⚠️ Needs Adjustment/)).toBeInTheDocument();
      const riskElement = screen.getByText(/⚠️ Needs Adjustment/);
      expect(riskElement).toHaveClass('text-yellow-400');
    });

    it('should render HIGH RISK with red styling', () => {
      render(
        <BalanceScoreDisplay
          score={35}
          riskLevel="HIGH RISK"
          riskColor="red"
          total={4}
        />
      );

      expect(screen.getByText(/❌ High Risk/)).toBeInTheDocument();
      const riskElement = screen.getByText(/❌ High Risk/);
      expect(riskElement).toHaveClass('text-red-400');
    });
  });

  describe('Total Count Display', () => {
    it('should render total school count', () => {
      render(
        <BalanceScoreDisplay
          score={75}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      expect(screen.getByText(/Total: 10 schools/)).toBeInTheDocument();
    });

    it('should handle singular school', () => {
      render(
        <BalanceScoreDisplay
          score={20}
          riskLevel="HIGH RISK"
          riskColor="red"
          total={1}
        />
      );

      expect(screen.getByText(/Total: 1 school/)).toBeInTheDocument();
    });

    it('should handle zero schools', () => {
      render(
        <BalanceScoreDisplay
          score={0}
          riskLevel="HIGH RISK"
          riskColor="red"
          total={0}
        />
      );

      expect(screen.getByText(/Total: 0 schools/)).toBeInTheDocument();
    });
  });

  describe('Visual Structure', () => {
    it('should center-align content', () => {
      const { container } = render(
        <BalanceScoreDisplay
          score={85}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('text-center');
    });

    it('should have top border separator', () => {
      const { container } = render(
        <BalanceScoreDisplay
          score={85}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('border-t', 'border-white/10');
    });

    it('should have proper spacing', () => {
      const { container } = render(
        <BalanceScoreDisplay
          score={85}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('pt-4');
    });
  });

  describe('Edge Cases', () => {
    it('should handle score of 100 (perfect)', () => {
      render(
        <BalanceScoreDisplay
          score={100}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      expect(screen.getByText(/100\/100/)).toBeInTheDocument();
    });

    it('should handle score of 0 (worst)', () => {
      render(
        <BalanceScoreDisplay
          score={0}
          riskLevel="HIGH RISK"
          riskColor="red"
          total={1}
        />
      );

      expect(screen.getByText(/0\/100/)).toBeInTheDocument();
    });

    it('should handle boundary score (50)', () => {
      render(
        <BalanceScoreDisplay
          score={50}
          riskLevel="MODERATE RISK"
          riskColor="yellow"
          total={6}
        />
      );

      expect(screen.getByText(/50\/100/)).toBeInTheDocument();
    });
  });

  describe('Letter Grade Integration', () => {
    it('should display letter grade for score', () => {
      render(
        <BalanceScoreDisplay
          score={92}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      // Should show A grade for score of 92
      expect(screen.getByText(/^A$/)).toBeInTheDocument();
    });

    it('should display emoji with letter grade', () => {
      render(
        <BalanceScoreDisplay
          score={87}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      // Should show star emoji for A- grade
      expect(screen.getByText('🌟')).toBeInTheDocument();
      expect(screen.getByText('A-')).toBeInTheDocument();
    });

    it('should show both letter grade and numeric score', () => {
      render(
        <BalanceScoreDisplay
          score={85}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      // Letter grade
      expect(screen.getByText('A-')).toBeInTheDocument();
      // Numeric score
      expect(screen.getByText(/Balance Score: 85\/100/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have readable font sizes', () => {
      render(
        <BalanceScoreDisplay
          score={85}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      const scoreText = screen.getByText(/Balance Score: 85\/100/i);
      expect(scoreText).toHaveClass('text-sm');
    });

    it('should have semantic structure', () => {
      const { container } = render(
        <BalanceScoreDisplay
          score={85}
          riskLevel="LOW RISK"
          riskColor="green"
          total={10}
        />
      );

      expect(container.querySelector('div')).toBeInTheDocument();
    });
  });
});
