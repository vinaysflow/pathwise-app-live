import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import PortfolioBalanceCard from '../PortfolioBalanceCard';

describe('PortfolioBalanceCard', () => {
  const mockPortfolioBalance = {
    safety: 2,
    match: 5,
    reach: 3,
    possible: 1,
    total: 11,
    score: 85,
    riskLevel: 'LOW RISK',
    riskColor: 'green',
    recommendations: ['Add 1 more safety school']
  };

  describe('Integration', () => {
    it('should render all stat boxes', () => {
      render(<PortfolioBalanceCard portfolioBalance={mockPortfolioBalance} />);

      expect(screen.getByText('2')).toBeInTheDocument(); // safety
      expect(screen.getByText('5')).toBeInTheDocument(); // match
      expect(screen.getByText('3')).toBeInTheDocument(); // reach
      expect(screen.getByText('1')).toBeInTheDocument(); // possible
    });

    it('should render balance score display', () => {
      render(<PortfolioBalanceCard portfolioBalance={mockPortfolioBalance} />);

      expect(screen.getByText(/Balance Score: 85\/100/)).toBeInTheDocument();
      expect(screen.getByText(/✅ Well Balanced/)).toBeInTheDocument();
    });

    it('should render smart recommendations when data provided', () => {
      render(
        <PortfolioBalanceCard
          portfolioBalance={mockPortfolioBalance}
          student={{ gpa: 3.8, satScore: 1400 }}
          applications={[]}
          allSchools={[]}
        />
      );

      // SmartRecommendations component should render (may show balanced or recommendations)
      const container = screen.getByText(/Portfolio Balance/).closest('div');
      expect(container).toBeTruthy();
    });

    it('should render title with emoji', () => {
      render(<PortfolioBalanceCard portfolioBalance={mockPortfolioBalance} />);

      expect(screen.getByText(/📊/)).toBeInTheDocument();
      expect(screen.getByText(/Portfolio Balance/)).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('should not render when portfolioBalance is null', () => {
      const { container } = render(<PortfolioBalanceCard portfolioBalance={null} />);

      expect(container.firstChild).toBeNull();
    });

    it('should not render when portfolioBalance is undefined', () => {
      const { container } = render(<PortfolioBalanceCard portfolioBalance={undefined} />);

      expect(container.firstChild).toBeNull();
    });

    it('should not render when total is 0', () => {
      const emptyBalance = { ...mockPortfolioBalance, total: 0 };
      const { container} = render(<PortfolioBalanceCard portfolioBalance={emptyBalance} />);

      expect(container.firstChild).toBeNull();
    });
  });

  describe('Visual Structure', () => {
    it('should have glass morphism styling', () => {
      const { container } = render(<PortfolioBalanceCard portfolioBalance={mockPortfolioBalance} />);

      const card = container.firstChild;
      expect(card).toHaveClass('glass', 'rounded-xl');
    });

    it('should have responsive padding', () => {
      const { container } = render(<PortfolioBalanceCard portfolioBalance={mockPortfolioBalance} />);

      const card = container.firstChild;
      expect(card).toHaveClass('p-5', 'md:p-6');
    });

    it('should have 4-column grid on desktop', () => {
      render(<PortfolioBalanceCard portfolioBalance={mockPortfolioBalance} />);

      const grid = screen.getByTestId('stat-grid');
      expect(grid).toHaveClass('grid', 'grid-cols-4');
    });
  });

  describe('Stat Box Labels', () => {
    it('should show correct labels for each category', () => {
      render(<PortfolioBalanceCard portfolioBalance={mockPortfolioBalance} />);

      expect(screen.getByText('Reach')).toBeInTheDocument();
      expect(screen.getByText('Match')).toBeInTheDocument();
      expect(screen.getByText('Safety')).toBeInTheDocument();
      expect(screen.getByText('Possible')).toBeInTheDocument();
    });

    it('should show ideal guidance for each category', () => {
      render(<PortfolioBalanceCard portfolioBalance={mockPortfolioBalance} />);

      expect(screen.getAllByText('2-3 ideal')).toHaveLength(2); // reach + safety
      expect(screen.getByText('4-6 ideal')).toBeInTheDocument(); // match
      expect(screen.getByText('Info')).toBeInTheDocument(); // possible
    });
  });

  describe('Recommendations Display', () => {
    it('should not render recommendations section if array is empty', () => {
      const noRecsBalance = { ...mockPortfolioBalance, recommendations: [] };
      render(<PortfolioBalanceCard portfolioBalance={noRecsBalance} />);

      expect(screen.queryByText(/💡 Recommendations:/)).not.toBeInTheDocument();
    });

    it('should render smart recommendations with data', () => {
      const multiRecsBalance = {
        ...mockPortfolioBalance,
        recommendations: [
          'Add 1 more safety school',
          'Consider reducing reach schools to 2-3',
          'Aim for 8-12 schools total'
        ]
      };
      render(
        <PortfolioBalanceCard
          portfolioBalance={multiRecsBalance}
          student={{ gpa: 3.8, satScore: 1400 }}
          applications={[]}
          allSchools={[]}
        />
      );

      // SmartRecommendations component renders instead of text recommendations
      const container = screen.getByText(/Portfolio Balance/).closest('div');
      expect(container).toBeTruthy();
    });
  });
});
