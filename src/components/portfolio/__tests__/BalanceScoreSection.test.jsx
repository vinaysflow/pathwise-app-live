import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import BalanceScoreSection from '../BalanceScoreSection';

describe('BalanceScoreSection', () => {
  const mockBalanceData = {
    score: 75,
    riskLevel: 'LOW RISK',
    riskColor: 'green',
    recommendations: [
      'Consider adding 1-2 more reach schools for better balance',
      'Your match school selection looks strong'
    ],
    reach: 3,
    match: 5,
    safety: 2,
    total: 10
  };

  describe('Rendering', () => {
    it('should render balance score section with all elements', () => {
      render(<BalanceScoreSection portfolioBalance={mockBalanceData} />);

      expect(screen.getByTestId('balance-score-section')).toBeInTheDocument();
      expect(screen.getByText('Portfolio Balance')).toBeInTheDocument();
      expect(screen.getByText('75')).toBeInTheDocument();
      expect(screen.getByText('/100')).toBeInTheDocument();
    });

    it('should display school counts', () => {
      render(<BalanceScoreSection portfolioBalance={mockBalanceData} />);

      expect(screen.getByText('3 reach • 5 match • 2 safety schools')).toBeInTheDocument();
    });

    it('should display recommendations list', () => {
      render(<BalanceScoreSection portfolioBalance={mockBalanceData} />);

      expect(screen.getByTestId('recommendations-list')).toBeInTheDocument();
      expect(screen.getByText('Consider adding 1-2 more reach schools for better balance')).toBeInTheDocument();
      expect(screen.getByText('Your match school selection looks strong')).toBeInTheDocument();
    });

    it('should return null when portfolioBalance is not provided', () => {
      const { container } = render(<BalanceScoreSection />);
      expect(container.firstChild).toBeNull();
    });

    it('should return null when portfolioBalance is null', () => {
      const { container } = render(<BalanceScoreSection portfolioBalance={null} />);
      expect(container.firstChild).toBeNull();
    });
  });

  describe('Risk Level Display', () => {
    it('should show green styling for LOW RISK', () => {
      render(<BalanceScoreSection portfolioBalance={mockBalanceData} />);

      expect(screen.getByText('Good')).toBeInTheDocument();
      expect(screen.getByText('75')).toHaveClass('text-green-400');
    });

    it('should show yellow styling for MODERATE RISK', () => {
      const moderateRisk = {
        ...mockBalanceData,
        score: 60,
        riskLevel: 'MODERATE RISK',
        riskColor: 'yellow'
      };

      render(<BalanceScoreSection portfolioBalance={moderateRisk} />);

      expect(screen.getByText('Needs Work')).toBeInTheDocument();
      expect(screen.getByText('60')).toHaveClass('text-yellow-400');
    });

    it('should show red styling for HIGH RISK', () => {
      const highRisk = {
        ...mockBalanceData,
        score: 40,
        riskLevel: 'HIGH RISK',
        riskColor: 'red'
      };

      render(<BalanceScoreSection portfolioBalance={highRisk} />);

      expect(screen.getByText('High Risk')).toBeInTheDocument();
      expect(screen.getByText('40')).toHaveClass('text-red-400');
    });
  });

  describe('Progress Bar', () => {
    it('should render progress bar with correct width', () => {
      render(<BalanceScoreSection portfolioBalance={mockBalanceData} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toBeInTheDocument();
      expect(progressBar).toHaveAttribute('aria-valuenow', '75');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
      expect(progressBar).toHaveStyle({ width: '75%' });
    });

    it('should have green progress bar for low risk', () => {
      render(<BalanceScoreSection portfolioBalance={mockBalanceData} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveClass('bg-green-500');
    });

    it('should have yellow progress bar for moderate risk', () => {
      const moderateRisk = {
        ...mockBalanceData,
        riskColor: 'yellow'
      };

      render(<BalanceScoreSection portfolioBalance={moderateRisk} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveClass('bg-yellow-500');
    });

    it('should have red progress bar for high risk', () => {
      const highRisk = {
        ...mockBalanceData,
        riskColor: 'red'
      };

      render(<BalanceScoreSection portfolioBalance={highRisk} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveClass('bg-red-500');
    });
  });

  describe('Recommendations', () => {
    it('should render all recommendations', () => {
      const dataWithManyRecs = {
        ...mockBalanceData,
        recommendations: [
          'Recommendation 1',
          'Recommendation 2',
          'Recommendation 3'
        ]
      };

      render(<BalanceScoreSection portfolioBalance={dataWithManyRecs} />);

      expect(screen.getByText('Recommendation 1')).toBeInTheDocument();
      expect(screen.getByText('Recommendation 2')).toBeInTheDocument();
      expect(screen.getByText('Recommendation 3')).toBeInTheDocument();
    });

    it('should not render recommendations section when empty', () => {
      const noRecs = {
        ...mockBalanceData,
        recommendations: []
      };

      render(<BalanceScoreSection portfolioBalance={noRecs} />);

      expect(screen.queryByText('Recommendations:')).not.toBeInTheDocument();
    });

    it('should not render recommendations section when undefined', () => {
      const noRecs = {
        ...mockBalanceData,
        recommendations: undefined
      };

      render(<BalanceScoreSection portfolioBalance={noRecs} />);

      expect(screen.queryByText('Recommendations:')).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle score of 0', () => {
      const zeroScore = {
        ...mockBalanceData,
        score: 0
      };

      render(<BalanceScoreSection portfolioBalance={zeroScore} />);

      expect(screen.getByText('0')).toBeInTheDocument();
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveStyle({ width: '0%' });
    });

    it('should handle score of 100', () => {
      const perfectScore = {
        ...mockBalanceData,
        score: 100
      };

      render(<BalanceScoreSection portfolioBalance={perfectScore} />);

      expect(screen.getByText('100')).toBeInTheDocument();
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveStyle({ width: '100%' });
    });

    it('should handle zero schools in all categories', () => {
      const noSchools = {
        ...mockBalanceData,
        reach: 0,
        match: 0,
        safety: 0,
        total: 0
      };

      render(<BalanceScoreSection portfolioBalance={noSchools} />);

      expect(screen.getByText('0 reach • 0 match • 0 safety schools')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for progress bar', () => {
      render(<BalanceScoreSection portfolioBalance={mockBalanceData} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow');
      expect(progressBar).toHaveAttribute('aria-valuemin');
      expect(progressBar).toHaveAttribute('aria-valuemax');
    });

    it('should have proper role for emoji', () => {
      render(<BalanceScoreSection portfolioBalance={mockBalanceData} />);

      const emoji = screen.getByRole('img');
      expect(emoji).toHaveAttribute('aria-label', 'LOW RISK');
    });
  });
});
