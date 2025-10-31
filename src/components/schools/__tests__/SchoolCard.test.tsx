/**
 * SchoolCard Component Tests
 *
 * Comprehensive test suite for SchoolCard component
 * Tests rendering, financial display, metrics, smart analytics, and interactions
 *
 * Coverage Target: 85%+
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SchoolCard } from '../SchoolCard';
import type { School, StudentData } from '../SchoolCard.types';

describe('SchoolCard', () => {
  const mockSchool: School = {
    name: 'Test University',
    location: 'Boston, MA',
    stateCode: 'MA',
    type: 'Public',
    admissionProbability: 75,
    acceptanceRate: 50,
    gpa25: 3.5,
    gpa75: 4.0,
    sat25: 1200,
    sat75: 1400,
    tuitionInState: 15000,
    tuitionOutState: 45000
  };

  const mockStudentData: StudentData = {
    homeState: 'MA',
    gpa: '3.8',
    satScore: '1300',
    major: 'Computer Science'
  };

  const defaultProps = {
    school: mockSchool,
    studentData: mockStudentData
  };

  describe('Basic Rendering', () => {
    it('renders school name', () => {
      render(<SchoolCard {...defaultProps} />);
      expect(screen.getByText('Test University')).toBeInTheDocument();
    });

    it('renders school location', () => {
      render(<SchoolCard {...defaultProps} />);
      expect(screen.getByText('Boston, MA')).toBeInTheDocument();
    });

    it('renders admission probability', () => {
      render(<SchoolCard {...defaultProps} />);
      expect(screen.getByText('75%')).toBeInTheDocument();
    });

    it('does not render admission probability when missing', () => {
      const school = { ...mockSchool, admissionProbability: undefined };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.queryByText('%')).not.toBeInTheDocument();
    });

    it('applies school-card class when isFirst is true', () => {
      const { container } = render(<SchoolCard {...defaultProps} isFirst={true} />);
      expect(container.querySelector('.school-card')).toBeInTheDocument();
    });

    it('does not apply school-card class when isFirst is false', () => {
      const { container } = render(<SchoolCard {...defaultProps} isFirst={false} />);
      expect(container.querySelector('.school-card')).not.toBeInTheDocument();
    });
  });

  describe('Classification Badge', () => {
    it('renders classification badge when present', () => {
      const school = {
        ...mockSchool,
        classification: {
          label: 'Safety',
          icon: '🛡️',
          color: 'from-green-500 to-emerald-600'
        }
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('🛡️')).toBeInTheDocument();
      expect(screen.getByText('Safety')).toBeInTheDocument();
    });

    it('does not render classification badge when absent', () => {
      render(<SchoolCard {...defaultProps} />);
      expect(screen.queryByText('Safety')).not.toBeInTheDocument();
      expect(screen.queryByText('Match')).not.toBeInTheDocument();
    });

    it('renders reach classification correctly', () => {
      const school = {
        ...mockSchool,
        classification: {
          label: 'Reach',
          icon: '🚀',
          color: 'from-purple-500 to-pink-600'
        }
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('🚀')).toBeInTheDocument();
      expect(screen.getByText('Reach')).toBeInTheDocument();
    });
  });

  describe('Scholarship Badge', () => {
    it('renders scholarship badge when count > 0', () => {
      const getScholarshipsCount = vi.fn().mockReturnValue(5);
      render(<SchoolCard {...defaultProps} getScholarshipsCount={getScholarshipsCount} />);
      expect(screen.getByText('🎓')).toBeInTheDocument();
      expect(screen.getByText('5 scholarships')).toBeInTheDocument();
    });

    it('renders singular "scholarship" for count = 1', () => {
      const getScholarshipsCount = vi.fn().mockReturnValue(1);
      render(<SchoolCard {...defaultProps} getScholarshipsCount={getScholarshipsCount} />);
      expect(screen.getByText('1 scholarship')).toBeInTheDocument();
    });

    it('does not render scholarship badge when count = 0', () => {
      const getScholarshipsCount = vi.fn().mockReturnValue(0);
      render(<SchoolCard {...defaultProps} getScholarshipsCount={getScholarshipsCount} />);
      expect(screen.queryByText('🎓')).not.toBeInTheDocument();
    });

    it('does not render scholarship badge when function not provided', () => {
      render(<SchoolCard {...defaultProps} />);
      expect(screen.queryByText('🎓')).not.toBeInTheDocument();
    });
  });

  describe('Data-Driven Prediction Badge', () => {
    it('renders data-driven badge when prediction.isDataDriven is true', () => {
      const school = {
        ...mockSchool,
        prediction: { isDataDriven: true, insight: 'Based on real data' }
      };
      const { container } = render(<SchoolCard {...defaultProps} school={school} />);
      const percentageElement = screen.getByText('75%');
      expect(percentageElement).toHaveClass('from-green-500/40');
    });

    it('does not render data-driven badge when isDataDriven is false', () => {
      const school = {
        ...mockSchool,
        prediction: { isDataDriven: false }
      };
      const { container } = render(<SchoolCard {...defaultProps} school={school} />);
      const percentageElement = screen.getByText('75%');
      expect(percentageElement).not.toHaveClass('from-green-500/40');
    });

    it('renders insight text when present and data-driven', () => {
      const school = {
        ...mockSchool,
        prediction: { isDataDriven: true, insight: 'Strong match based on similar students' }
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('Strong match based on similar students')).toBeInTheDocument();
    });
  });

  describe('Tuition Display', () => {
    it('shows green in-state tuition when student is in-state', () => {
      const studentData = { ...mockStudentData, homeState: 'MA' };
      render(<SchoolCard {...defaultProps} studentData={studentData} />);
      expect(screen.getByText(/\$15,000 tuition/i)).toBeInTheDocument();
      expect(screen.getByText(/\$15,000 tuition/i)).toHaveClass('text-green-400');
    });

    it('shows out-of-state tuition with crossed-out in-state for public schools', () => {
      const studentData = { ...mockStudentData, homeState: 'NY' };
      render(<SchoolCard {...defaultProps} studentData={studentData} />);
      expect(screen.getByText('$15,000')).toHaveClass('line-through');
      expect(screen.getByText(/\$45,000 \(out-of-state\)/i)).toBeInTheDocument();
    });

    it('shows same tuition for private schools regardless of state', () => {
      const school = { ...mockSchool, type: 'Private' as const };
      const studentData = { ...mockStudentData, homeState: 'NY' };
      render(<SchoolCard {...defaultProps} school={school} studentData={studentData} />);
      expect(screen.getByText(/\$15,000 tuition/i)).toBeInTheDocument();
      expect(screen.queryByText('line-through')).not.toBeInTheDocument();
    });

    it('does not render tuition when data is missing', () => {
      const school = { ...mockSchool, tuitionInState: undefined, tuitionOutState: undefined };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.queryByText(/tuition/i)).not.toBeInTheDocument();
    });

    it('formats tuition with commas', () => {
      const school = { ...mockSchool, tuitionInState: 50000 };
      const studentData = { ...mockStudentData, homeState: 'MA' };
      render(<SchoolCard {...defaultProps} school={school} studentData={studentData} />);
      expect(screen.getByText(/\$50,000/i)).toBeInTheDocument();
    });
  });

  describe('Compact Metrics', () => {
    it('displays acceptance rate', () => {
      const computePercentiles = vi.fn().mockReturnValue({
        gpaPercentile: 60,
        satPercentile: 55,
        overallPercentile: 57
      });
      render(<SchoolCard {...defaultProps} computePercentiles={computePercentiles} />);
      expect(screen.getByText(/AR 50%/i)).toBeInTheDocument();
    });

    it('uses ar field as fallback for acceptance rate', () => {
      const school = { ...mockSchool, acceptanceRate: undefined, ar: 35 };
      const computePercentiles = vi.fn().mockReturnValue({});
      render(<SchoolCard {...defaultProps} school={school} computePercentiles={computePercentiles} />);
      expect(screen.getByText(/AR 35%/i)).toBeInTheDocument();
    });

    it('displays GPA percentile when computed', () => {
      const computePercentiles = vi.fn().mockReturnValue({
        gpaPercentile: 65,
        satPercentile: 70
      });
      render(<SchoolCard {...defaultProps} computePercentiles={computePercentiles} />);
      expect(screen.getByText(/GPA pct 65/i)).toBeInTheDocument();
    });

    it('displays SAT percentile when computed', () => {
      const computePercentiles = vi.fn().mockReturnValue({
        satPercentile: 72
      });
      render(<SchoolCard {...defaultProps} computePercentiles={computePercentiles} />);
      expect(screen.getByText(/SAT pct 72/i)).toBeInTheDocument();
    });

    it('shows "?" for missing percentile data', () => {
      const computePercentiles = vi.fn().mockReturnValue({});
      render(<SchoolCard {...defaultProps} computePercentiles={computePercentiles} />);
      expect(screen.getByText(/GPA pct \?/i)).toBeInTheDocument();
    });

    it('converts ACT to SAT when SAT not provided', () => {
      const studentData = { ...mockStudentData, satScore: undefined, actScore: '30' };
      const computePercentiles = vi.fn((student) => {
        expect(student.satScore).toBeGreaterThan(0);
        return { satPercentile: 60 };
      });
      render(<SchoolCard {...defaultProps} studentData={studentData} computePercentiles={computePercentiles} />);
    });

    it('handles computation errors gracefully', () => {
      const computePercentiles = vi.fn().mockImplementation(() => {
        throw new Error('Computation failed');
      });
      render(<SchoolCard {...defaultProps} computePercentiles={computePercentiles} />);
      // Should not crash, metrics section should not render
      expect(screen.queryByText(/GPA pct/i)).not.toBeInTheDocument();
    });
  });

  describe('Smart Analytics', () => {
    it('renders smart explanation when present', () => {
      const school = {
        ...mockSchool,
        smartExplanation: 'This is a great match based on your profile'
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('This is a great match based on your profile')).toBeInTheDocument();
      expect(screen.getByText('📊')).toBeInTheDocument();
    });

    it('does not render smart explanation section when absent', () => {
      render(<SchoolCard {...defaultProps} />);
      expect(screen.queryByText('📊')).not.toBeInTheDocument();
      expect(screen.queryByText('Smart Analysis')).not.toBeInTheDocument();
    });

    it('renders personalized reasons list', () => {
      const school = {
        ...mockSchool,
        smartExplanation: 'Match',
        personalizedReasons: ['Strong CS program', 'Good location', 'Affordable']
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('💡 Why This School')).toBeInTheDocument();
      expect(screen.getByText('Strong CS program')).toBeInTheDocument();
      expect(screen.getByText('Good location')).toBeInTheDocument();
      expect(screen.getByText('Affordable')).toBeInTheDocument();
    });

    it('does not render personalized reasons when array is empty', () => {
      const school = {
        ...mockSchool,
        smartExplanation: 'Match',
        personalizedReasons: []
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.queryByText('💡 Why This School')).not.toBeInTheDocument();
    });

    it('renders next steps with plain text', () => {
      const school = {
        ...mockSchool,
        smartExplanation: 'Match',
        nextSteps: [
          { text: 'Visit campus' },
          { text: 'Submit application' }
        ]
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('📋 Next Steps')).toBeInTheDocument();
      expect(screen.getByText('Visit campus')).toBeInTheDocument();
      expect(screen.getByText('Submit application')).toBeInTheDocument();
    });

    it('renders next steps with clickable links', () => {
      const school = {
        ...mockSchool,
        smartExplanation: 'Match',
        nextSteps: [
          { type: 'link' as const, text: 'Apply now', url: 'https://example.com/apply' }
        ]
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      const link = screen.getByText('Apply now');
      expect(link).toHaveAttribute('href', 'https://example.com/apply');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });
  });

  describe('Interactions', () => {
    it('calls onCardClick when card is clicked', () => {
      const onCardClick = vi.fn();
      render(<SchoolCard {...defaultProps} onCardClick={onCardClick} />);
      const card = screen.getByText('Test University').closest('div');
      fireEvent.click(card!);
      expect(onCardClick).toHaveBeenCalledWith(mockSchool);
    });

    it('does not call onCardClick when not provided', () => {
      render(<SchoolCard {...defaultProps} />);
      const card = screen.getByText('Test University').closest('div');
      // Should not crash
      fireEvent.click(card!);
    });

    it('renders Add to Applications button', () => {
      render(<SchoolCard {...defaultProps} />);
      expect(screen.getByText(/Add to Applications/i)).toBeInTheDocument();
    });

    it('calls onAddToApplications when button is clicked', () => {
      const onAddToApplications = vi.fn();
      const generateInsights = vi.fn().mockReturnValue({ test: 'insights' });
      render(<SchoolCard {...defaultProps} onAddToApplications={onAddToApplications} generateInsights={generateInsights} />);

      const button = screen.getByText(/Add to Applications/i);
      fireEvent.click(button);

      expect(generateInsights).toHaveBeenCalledWith(mockSchool, 'Computer Science');
      expect(onAddToApplications).toHaveBeenCalledWith(mockSchool, { test: 'insights' });
    });

    it('stops propagation on button click', () => {
      const onCardClick = vi.fn();
      const onAddToApplications = vi.fn();
      render(<SchoolCard {...defaultProps} onCardClick={onCardClick} onAddToApplications={onAddToApplications} />);

      const button = screen.getByText(/Add to Applications/i);
      fireEvent.click(button);

      // Card click should not be triggered
      expect(onCardClick).not.toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('handles school with no academic data', () => {
      const school = {
        name: 'Test School',
        location: 'Unknown',
        gpa25: undefined,
        gpa75: undefined,
        sat25: undefined,
        sat75: undefined
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('Test School')).toBeInTheDocument();
    });

    it('handles 0% admission probability', () => {
      const school = { ...mockSchool, admissionProbability: 0 };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('0%')).toBeInTheDocument();
    });

    it('handles 100% admission probability', () => {
      const school = { ...mockSchool, admissionProbability: 100 };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('100%')).toBeInTheDocument();
    });

    it('handles missing studentData.major for generateInsights', () => {
      const studentData = { ...mockStudentData, major: undefined };
      const generateInsights = vi.fn().mockReturnValue({});
      const onAddToApplications = vi.fn();
      render(<SchoolCard {...defaultProps} studentData={studentData} generateInsights={generateInsights} onAddToApplications={onAddToApplications} />);

      const button = screen.getByText(/Add to Applications/i);
      fireEvent.click(button);

      expect(generateInsights).toHaveBeenCalledWith(mockSchool, 'Undecided');
    });

    it('handles missing classification icon', () => {
      const school = {
        ...mockSchool,
        classification: {
          label: 'Safety',
          icon: '',
          color: 'from-green-500 to-emerald-600'
        }
      };
      render(<SchoolCard {...defaultProps} school={school} />);
      expect(screen.getByText('Safety')).toBeInTheDocument();
    });
  });
});
