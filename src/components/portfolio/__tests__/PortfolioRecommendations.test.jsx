import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import PortfolioRecommendations from '../PortfolioRecommendations';

describe('PortfolioRecommendations', () => {
  describe('Display', () => {
    it('should render all recommendations', () => {
      const recommendations = [
        'Add 1 more safety school',
        'Add 2 more match schools',
        'Aim for 8-12 schools total'
      ];

      render(<PortfolioRecommendations recommendations={recommendations} />);

      expect(screen.getByText(/Add 1 more safety school/)).toBeInTheDocument();
      expect(screen.getByText(/Add 2 more match schools/)).toBeInTheDocument();
      expect(screen.getByText(/Aim for 8-12 schools total/)).toBeInTheDocument();
    });

    it('should render heading with emoji', () => {
      const recommendations = ['Add 1 more safety school'];

      render(<PortfolioRecommendations recommendations={recommendations} />);

      expect(screen.getByText(/💡 Recommendations:/)).toBeInTheDocument();
    });

    it('should prefix each recommendation with bullet', () => {
      const recommendations = ['Test recommendation'];
      const { container } = render(<PortfolioRecommendations recommendations={recommendations} />);

      const text = container.textContent;
      expect(text).toContain('• Test recommendation');
    });
  });

  describe('Empty State', () => {
    it('should not render when recommendations array is empty', () => {
      const { container } = render(<PortfolioRecommendations recommendations={[]} />);

      expect(container.firstChild).toBeNull();
    });

    it('should not render when recommendations is undefined', () => {
      const { container } = render(<PortfolioRecommendations recommendations={undefined} />);

      expect(container.firstChild).toBeNull();
    });
  });

  describe('Visual Structure', () => {
    it('should have top border separator', () => {
      const recommendations = ['Test'];
      const { container } = render(<PortfolioRecommendations recommendations={recommendations} />);

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('border-t', 'border-white/10');
    });

    it('should have proper spacing', () => {
      const recommendations = ['Test'];
      const { container } = render(<PortfolioRecommendations recommendations={recommendations} />);

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('mt-4', 'pt-4');
    });
  });
});
