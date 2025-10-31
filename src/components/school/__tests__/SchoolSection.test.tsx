/**
 * SchoolSection Component Tests
 *
 * Tests for the SchoolSection display component
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SchoolSection } from '../SchoolSection';
import type { School, FormData, SmartInsights } from '../types/School.types';

describe('SchoolSection', () => {
  const mockSchools: School[] = [
    {
      name: 'Stanford University',
      location: 'Stanford, CA',
      acceptanceRate: 4,
      admissionProbability: 15,
      gpa25: 3.9,
      gpa75: 4.0,
      sat25: 1450,
      sat75: 1560,
      tuitionInState: 56169,
      tuitionOutState: 56169,
      stateCode: 'CA',
      type: 'Private',
      classification: {
        label: 'Reach',
        icon: '🚀',
        color: 'from-orange-500 to-red-500'
      },
      prediction: {
        isDataDriven: true,
        insight: 'Strong CS program match'
      }
    },
    {
      name: 'UC Berkeley',
      location: 'Berkeley, CA',
      acceptanceRate: 14,
      admissionProbability: 40,
      gpa25: 3.7,
      gpa75: 3.95,
      sat25: 1350,
      sat75: 1500,
      tuitionInState: 14226,
      tuitionOutState: 43980,
      stateCode: 'CA',
      type: 'Public',
      classification: {
        label: 'Match',
        icon: '🎯',
        color: 'from-green-500 to-emerald-500'
      }
    },
    {
      name: 'UCLA',
      location: 'Los Angeles, CA',
      acceptanceRate: 11,
      admissionProbability: 35,
      gpa25: 3.8,
      gpa75: 3.98,
      sat25: 1300,
      sat75: 1520,
      tuitionInState: 13401,
      tuitionOutState: 43003,
      stateCode: 'CA',
      type: 'Public'
    },
    {
      name: 'San Jose State University',
      location: 'San Jose, CA',
      acceptanceRate: 67,
      admissionProbability: 90,
      gpa25: 3.0,
      gpa75: 3.6,
      sat25: 1000,
      sat75: 1250,
      tuitionInState: 5742,
      tuitionOutState: 17622,
      stateCode: 'CA',
      type: 'Public',
      classification: {
        label: 'Safety',
        icon: '✅',
        color: 'from-blue-500 to-cyan-500'
      }
    }
  ];

  const mockFormData: FormData = {
    gpa: '3.8',
    satScore: '1400',
    homeState: 'CA',
    major: 'Computer Science'
  };

  const mockCallbacks = {
    setShowMore: vi.fn(),
    addToApplications: vi.fn(),
    setSelectedSchool: vi.fn(),
    getScholarshipsForSchool: vi.fn(() => 3),
    generateSmartInsights: vi.fn(() => ({
      explanation: 'Great fit!',
      reasons: ['Strong program', 'Good location'],
      steps: [{ type: 'text' as const, text: 'Visit campus' }]
    })),
    setSmartInsightsData: vi.fn(),
    setShowSmartInsights: vi.fn()
  };

  describe('Rendering', () => {
    it('renders section title with school count', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={mockSchools}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText(/Great Matches/)).toBeInTheDocument();
      expect(screen.getByText('(4)')).toBeInTheDocument();
    });

    it('renders null when no schools provided', () => {
      const { container } = render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('renders first 3 schools by default', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={mockSchools}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('Stanford University')).toBeInTheDocument();
      expect(screen.getByText('UC Berkeley')).toBeInTheDocument();
      expect(screen.getByText('UCLA')).toBeInTheDocument();
      expect(screen.queryByText('San Jose State University')).not.toBeInTheDocument();
    });

    it('renders all schools when showMore is true', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={mockSchools}
          showMore={true}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('Stanford University')).toBeInTheDocument();
      expect(screen.getByText('UC Berkeley')).toBeInTheDocument();
      expect(screen.getByText('UCLA')).toBeInTheDocument();
      expect(screen.getByText('San Jose State University')).toBeInTheDocument();
    });

    it('shows Load More button when more than 3 schools and showMore false', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={mockSchools}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText(/Load More \(1 more\)/)).toBeInTheDocument();
    });

    it('does not show Load More button when showMore is true', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={mockSchools}
          showMore={true}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.queryByText(/Load More/)).not.toBeInTheDocument();
    });

    it('does not show Load More button when 3 or fewer schools', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={mockSchools.slice(0, 3)}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.queryByText(/Load More/)).not.toBeInTheDocument();
    });
  });

  describe('School Card Display', () => {
    it('displays school name and location', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[0]]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('Stanford University')).toBeInTheDocument();
      expect(screen.getByText('Stanford, CA')).toBeInTheDocument();
    });

    it('displays classification badge when provided', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[0]]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('🚀')).toBeInTheDocument();
      expect(screen.getByText('Reach')).toBeInTheDocument();
    });

    it('displays admission probability', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[0]]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('15%')).toBeInTheDocument();
    });

    it('displays data-driven insight when provided', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[0]]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('Strong CS program match')).toBeInTheDocument();
    });

    it('displays scholarship badge when scholarships available', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[0]]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('🎓')).toBeInTheDocument();
      expect(screen.getByText('3 scholarships')).toBeInTheDocument();
    });

    it('does not display scholarship badge when no scholarships', () => {
      const noScholarshipsCallback = {
        ...mockCallbacks,
        getScholarshipsForSchool: vi.fn(() => 0)
      };

      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[0]]}
          showMore={false}
          formData={mockFormData}
          {...noScholarshipsCallback}
        />
      );

      const badges = screen.queryAllByText('🎓');
      expect(badges.length).toBe(0);
    });
  });

  describe('Tuition Display', () => {
    it('shows in-state tuition for in-state students', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[1]]} // UC Berkeley
          showMore={false}
          formData={{ ...mockFormData, homeState: 'CA' }}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText(/\$14,226 tuition/)).toBeInTheDocument();
    });

    it('shows out-of-state tuition for out-of-state students at public schools', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[1]]} // UC Berkeley
          showMore={false}
          formData={{ ...mockFormData, homeState: 'NY' }}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText(/\$43,980 \(out-of-state\)/)).toBeInTheDocument();
    });

    it('shows same tuition for all students at private schools', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[mockSchools[0]]} // Stanford (Private)
          showMore={false}
          formData={{ ...mockFormData, homeState: 'NY' }}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText(/\$56,169 tuition/)).toBeInTheDocument();
    });
  });

  describe('Smart Analytics', () => {
    it('displays smart explanation when provided', () => {
      const schoolWithAnalytics: School = {
        ...mockSchools[0],
        smartExplanation: 'Stanford is an excellent fit based on your profile.'
      };

      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[schoolWithAnalytics]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(
        screen.getByText('Stanford is an excellent fit based on your profile.')
      ).toBeInTheDocument();
    });

    it('displays personalized reasons when provided', () => {
      const schoolWithReasons: School = {
        ...mockSchools[0],
        smartExplanation: 'Great fit!',
        personalizedReasons: ['Top CS program', 'Strong research opportunities']
      };

      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[schoolWithReasons]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('Top CS program')).toBeInTheDocument();
      expect(screen.getByText('Strong research opportunities')).toBeInTheDocument();
    });

    it('displays next steps when provided', () => {
      const schoolWithSteps: School = {
        ...mockSchools[0],
        smartExplanation: 'Great fit!',
        nextSteps: [
          { type: 'text', text: 'Complete the Common Application' },
          {
            type: 'link',
            text: 'Visit campus website',
            url: 'https://www.stanford.edu'
          }
        ]
      };

      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={[schoolWithSteps]}
          showMore={false}
          formData={mockFormData}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('Complete the Common Application')).toBeInTheDocument();
      expect(screen.getByText('Visit campus website')).toBeInTheDocument();
    });
  });

  describe('Custom Display Count', () => {
    it('respects initialDisplayCount prop', () => {
      render(
        <SchoolSection
          title="🎯 Great Matches"
          schools={mockSchools}
          showMore={false}
          formData={mockFormData}
          initialDisplayCount={2}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText('Stanford University')).toBeInTheDocument();
      expect(screen.getByText('UC Berkeley')).toBeInTheDocument();
      expect(screen.queryByText('UCLA')).not.toBeInTheDocument();
      expect(screen.getByText(/Load More \(2 more\)/)).toBeInTheDocument();
    });
  });
});
