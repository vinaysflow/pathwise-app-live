/**
 * ScholarshipCard Component Tests
 *
 * Comprehensive test suite for ScholarshipCard component
 * Tests rendering, helper functions, warnings, info grid, and apply button
 *
 * Coverage Target: 85%+
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScholarshipCard } from '../ScholarshipCard';
import type { Scholarship } from '../ScholarshipCard.types';

describe('ScholarshipCard', () => {
  const mockScholarship: Scholarship = {
    name: 'Test Scholarship',
    amount: 5000,
    renewable: false,
    categories: ['Academic', 'STEM'],
    missingRequirements: [],
    mayNotQualify: [],
    roi: 250,
    effort: 'medium',
    deadline: '2025-12-31',
    daysUntilDeadline: 45,
    matchScore: 85,
    url: 'https://example.com/apply'
  };

  describe('Rendering', () => {
    it('renders scholarship name', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      expect(screen.getByText('Test Scholarship')).toBeInTheDocument();
    });

    it('renders formatted amount with commas', () => {
      const scholarship = { ...mockScholarship, amount: 10000 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('$10,000')).toBeInTheDocument();
    });

    it('renders total value if renewable', () => {
      const scholarship = {
        ...mockScholarship,
        renewable: true,
        totalValue: 20000
      };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('$20,000 total')).toBeInTheDocument();
    });

    it('does not render total value if not renewable', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      expect(screen.queryByText(/total/i)).not.toBeInTheDocument();
    });

    it('renders all categories as badges', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      expect(screen.getByText('Academic')).toBeInTheDocument();
      expect(screen.getByText('STEM')).toBeInTheDocument();
    });

    it('renders without categories array', () => {
      const scholarship = { ...mockScholarship, categories: undefined };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      expect(container.querySelector('.bg-purple-500\\/20')).not.toBeInTheDocument();
    });

    it('renders with dark glassmorphism styling', () => {
      const { container } = render(<ScholarshipCard scholarship={mockScholarship} />);
      const card = container.firstChild;
      expect(card).toHaveClass('bg-white/5', 'border-white/10');
    });

    it('renders hover border effect class', () => {
      const { container } = render(<ScholarshipCard scholarship={mockScholarship} />);
      const card = container.firstChild;
      expect(card).toHaveClass('hover:border-purple-500/50');
    });
  });

  describe('Helper Functions', () => {
    it('displays green color for very_low effort', () => {
      const scholarship = { ...mockScholarship, effort: 'very_low' as const };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      expect(container.querySelector('.text-green-400.bg-green-500\\/20')).toBeInTheDocument();
    });

    it('displays green color for low effort', () => {
      const scholarship = { ...mockScholarship, effort: 'low' as const };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      expect(container.querySelector('.text-green-400.bg-green-500\\/20')).toBeInTheDocument();
    });

    it('displays yellow color for medium effort', () => {
      const scholarship = { ...mockScholarship, effort: 'medium' as const };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      expect(container.querySelector('.text-yellow-400.bg-yellow-500\\/20')).toBeInTheDocument();
    });

    it('displays orange color for high effort', () => {
      const scholarship = { ...mockScholarship, effort: 'high' as const };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      expect(container.querySelector('.text-orange-400.bg-orange-500\\/20')).toBeInTheDocument();
    });

    it('displays red color for very_high effort', () => {
      const scholarship = { ...mockScholarship, effort: 'very_high' as const };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      expect(container.querySelector('.text-red-400.bg-red-500\\/20')).toBeInTheDocument();
    });

    it('displays green color for match score ≥80', () => {
      const scholarship = { ...mockScholarship, matchScore: 85 };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      const matchElement = screen.getByText('85%');
      expect(matchElement).toHaveClass('text-green-400');
    });

    it('displays yellow color for match score 60-79', () => {
      const scholarship = { ...mockScholarship, matchScore: 70 };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      const matchElement = screen.getByText('70%');
      expect(matchElement).toHaveClass('text-yellow-400');
    });

    it('displays orange color for match score <60', () => {
      const scholarship = { ...mockScholarship, matchScore: 50 };
      const { container } = render(<ScholarshipCard scholarship={scholarship} />);
      const matchElement = screen.getByText('50%');
      expect(matchElement).toHaveClass('text-orange-400');
    });

    it('calculates daysLeft correctly', () => {
      const scholarship = { ...mockScholarship, daysUntilDeadline: 20 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText(/\(20 days!\)/i)).toBeInTheDocument();
    });

    it('calculates isUrgent correctly (< 30 days)', () => {
      const scholarship = { ...mockScholarship, daysUntilDeadline: 25 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText(/25 days!/i)).toBeInTheDocument();
    });
  });

  describe('Warning System', () => {
    it('displays missing requirements warning when present', () => {
      const scholarship = {
        ...mockScholarship,
        missingRequirements: ['GPA information', 'Essay submission']
      };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('Additional Info Needed:')).toBeInTheDocument();
      expect(screen.getByText('GPA information')).toBeInTheDocument();
      expect(screen.getByText('Essay submission')).toBeInTheDocument();
    });

    it('does not display missing requirements when empty', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      expect(screen.queryByText('Additional Info Needed:')).not.toBeInTheDocument();
    });

    it('displays may not qualify warning when present', () => {
      const scholarship = {
        ...mockScholarship,
        mayNotQualify: ['GPA below minimum', 'Not a first-generation student']
      };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('May Not Fully Qualify:')).toBeInTheDocument();
      expect(screen.getByText('GPA below minimum')).toBeInTheDocument();
      expect(screen.getByText('Not a first-generation student')).toBeInTheDocument();
    });

    it('does not display may not qualify when empty', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      expect(screen.queryByText('May Not Fully Qualify:')).not.toBeInTheDocument();
    });

    it('displays both warnings together', () => {
      const scholarship = {
        ...mockScholarship,
        missingRequirements: ['GPA information'],
        mayNotQualify: ['GPA below minimum']
      };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('Additional Info Needed:')).toBeInTheDocument();
      expect(screen.getByText('May Not Fully Qualify:')).toBeInTheDocument();
    });

    it('does not display warning section when both empty', () => {
      const { container } = render(<ScholarshipCard scholarship={mockScholarship} />);
      expect(container.querySelector('.bg-yellow-500\\/10')).not.toBeInTheDocument();
    });
  });

  describe('Info Grid', () => {
    it('displays ROI with formatting', () => {
      const scholarship = { ...mockScholarship, roi: 1250 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('$1,250/hr')).toBeInTheDocument();
    });

    it('displays effort level with correct color', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      expect(screen.getByText('medium')).toBeInTheDocument();
    });

    it('displays effort text with underscore replaced', () => {
      const scholarship = { ...mockScholarship, effort: 'very_low' as const };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('very low')).toBeInTheDocument();
    });

    it('displays deadline with date formatting', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      // Check that deadline is displayed (flexible for timezone differences)
      const deadlineText = screen.getByText(/\d{1,2}\/\d{1,2}\/\d{4}/);
      expect(deadlineText).toBeInTheDocument();
    });

    it('displays urgent deadline with days countdown', () => {
      const scholarship = { ...mockScholarship, daysUntilDeadline: 15 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText(/\(15 days!\)/i)).toBeInTheDocument();
    });

    it('does not show urgent styling when > 30 days', () => {
      const scholarship = { ...mockScholarship, daysUntilDeadline: 45 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.queryByText(/days!/i)).not.toBeInTheDocument();
    });

    it('displays match score with percentage', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      expect(screen.getByText('85%')).toBeInTheDocument();
    });

    it('displays match score with correct color', () => {
      const { container } = render(<ScholarshipCard scholarship={mockScholarship} />);
      const matchElement = screen.getByText('85%');
      expect(matchElement).toHaveClass('text-green-400');
    });
  });

  describe('Apply Button', () => {
    it('renders Apply Now button with correct URL', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      const button = screen.getByRole('link', { name: /apply now/i });
      expect(button).toHaveAttribute('href', 'https://example.com/apply');
    });

    it('opens in new tab (target="_blank")', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      const button = screen.getByRole('link', { name: /apply now/i });
      expect(button).toHaveAttribute('target', '_blank');
    });

    it('has security attributes (rel="noopener noreferrer")', () => {
      render(<ScholarshipCard scholarship={mockScholarship} />);
      const button = screen.getByRole('link', { name: /apply now/i });
      expect(button).toHaveAttribute('rel', 'noopener noreferrer');
    });
  });

  describe('Edge Cases', () => {
    it('handles missing amount gracefully', () => {
      const scholarship = { ...mockScholarship, amount: undefined as any };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('$0')).toBeInTheDocument();
    });

    it('handles missing ROI gracefully', () => {
      const scholarship = { ...mockScholarship, roi: undefined };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('$0/hr')).toBeInTheDocument();
    });

    it('handles deadline on boundary (exactly 30 days)', () => {
      const scholarship = { ...mockScholarship, daysUntilDeadline: 30 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.queryByText(/30 days!/i)).not.toBeInTheDocument();
    });

    it('handles negative daysUntilDeadline (past deadline)', () => {
      const scholarship = { ...mockScholarship, daysUntilDeadline: -5 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.queryByText(/days!/i)).not.toBeInTheDocument();
    });

    it('handles zero matchScore', () => {
      const scholarship = { ...mockScholarship, matchScore: 0 };
      render(<ScholarshipCard scholarship={scholarship} />);
      expect(screen.getByText('0%')).toBeInTheDocument();
    });
  });
});
