/**
 * ScattergramChart Component Tests
 *
 * Comprehensive test suite for the ScattergramChart component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScattergramChart } from '../ScattergramChart';
import type { Outcome, School, UserProfile } from '../ScattergramChart.types';

// Mock Chart.js and react-chartjs-2
vi.mock('react-chartjs-2', () => ({
  Scatter: ({ data, options }: any) => (
    <div data-testid="scatter-chart">
      <div data-testid="chart-title">{options?.plugins?.title?.text}</div>
      <div data-testid="chart-datasets">{JSON.stringify(data.datasets)}</div>
    </div>
  )
}));

describe('ScattergramChart', () => {
  const mockSchool: School = {
    name: 'Harvard University'
  };

  const mockUserProfile: UserProfile = {
    sat: 1500,
    gpa: 3.8
  };

  // Create 15 outcomes for Harvard (enough to show chart)
  const createMockOutcomes = (schoolName: string, count: number): Outcome[] => {
    const outcomes: Outcome[] = [];
    const decisions: Array<'accepted' | 'rejected' | 'waitlisted'> = ['accepted', 'rejected', 'waitlisted'];

    for (let i = 0; i < count; i++) {
      outcomes.push({
        school: schoolName,
        decision: decisions[i % 3],
        sat: 1300 + (i * 20),
        gpa: 3.5 + (i * 0.05)
      });
    }

    return outcomes;
  };

  const mockOutcomes = createMockOutcomes('Harvard University', 15);

  const defaultProps = {
    school: mockSchool,
    userProfile: mockUserProfile,
    outcomes: mockOutcomes
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Basic Rendering', () => {
    it('renders without crashing', () => {
      render(<ScattergramChart {...defaultProps} />);
      expect(screen.getByRole('heading', { name: /📊 Admission Scattergram/i })).toBeInTheDocument();
    });

    it('displays the chart title with school name', () => {
      render(<ScattergramChart {...defaultProps} />);
      expect(screen.getByTestId('chart-title')).toHaveTextContent('Harvard University Admission Scattergram');
    });

    it('renders the canvas chart component', () => {
      render(<ScattergramChart {...defaultProps} />);
      expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
    });

    it('displays descriptive text about the chart', () => {
      render(<ScattergramChart {...defaultProps} />);
      expect(screen.getByText(/See how your stats compare to past applicants/i)).toBeInTheDocument();
      expect(screen.getByText(/Green = accepted/i)).toBeInTheDocument();
    });

    it('displays outcome count', () => {
      render(<ScattergramChart {...defaultProps} />);
      expect(screen.getByText(/Based on 15 outcomes/i)).toBeInTheDocument();
    });
  });

  describe('Data Filtering', () => {
    it('filters outcomes by school name', () => {
      const mixedOutcomes = [
        ...createMockOutcomes('Harvard University', 10),
        ...createMockOutcomes('MIT', 5),
        ...createMockOutcomes('Stanford', 5)
      ];

      render(<ScattergramChart {...defaultProps} outcomes={mixedOutcomes} />);

      // Should only count Harvard outcomes
      expect(screen.getByText(/Based on 10 outcomes/i)).toBeInTheDocument();
    });

    it('handles empty outcomes array', () => {
      render(<ScattergramChart {...defaultProps} outcomes={[]} />);
      expect(screen.getByText(/requires 10\+ data points/i)).toBeInTheDocument();
    });

    it('filters out outcomes for different schools', () => {
      const otherSchoolOutcomes = createMockOutcomes('MIT', 20);
      render(<ScattergramChart {...defaultProps} outcomes={otherSchoolOutcomes} />);

      // Should show empty state since no Harvard outcomes
      expect(screen.getByText(/requires 10\+ data points/i)).toBeInTheDocument();
    });
  });

  describe('Minimum Data Requirement', () => {
    it('shows empty state when fewer than 10 outcomes', () => {
      const fewOutcomes = createMockOutcomes('Harvard University', 5);
      render(<ScattergramChart {...defaultProps} outcomes={fewOutcomes} />);

      expect(screen.getByText(/requires 10\+ data points/i)).toBeInTheDocument();
      expect(screen.queryByTestId('scatter-chart')).not.toBeInTheDocument();
    });

    it('shows chart when exactly 10 outcomes', () => {
      const tenOutcomes = createMockOutcomes('Harvard University', 10);
      render(<ScattergramChart {...defaultProps} outcomes={tenOutcomes} />);

      expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
      expect(screen.queryByText(/requires 10\+ data points/i)).not.toBeInTheDocument();
    });

    it('shows chart when more than 10 outcomes', () => {
      const manyOutcomes = createMockOutcomes('Harvard University', 50);
      render(<ScattergramChart {...defaultProps} outcomes={manyOutcomes} />);

      expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
      expect(screen.getByText(/Based on 50 outcomes/i)).toBeInTheDocument();
    });

    it('respects custom minDataPoints prop', () => {
      const fiveOutcomes = createMockOutcomes('Harvard University', 5);
      render(<ScattergramChart {...defaultProps} outcomes={fiveOutcomes} minDataPoints={5} />);

      expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
      expect(screen.getByText(/Based on 5 outcomes/i)).toBeInTheDocument();
    });

    it('shows custom minDataPoints in empty state message', () => {
      const fewOutcomes = createMockOutcomes('Harvard University', 3);
      render(<ScattergramChart {...defaultProps} outcomes={fewOutcomes} minDataPoints={5} />);

      expect(screen.getByText(/requires 5\+ data points/i)).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('renders empty state with icon', () => {
      render(<ScattergramChart {...defaultProps} outcomes={[]} />);
      expect(screen.getByText(/📊/)).toBeInTheDocument();
    });

    it('displays informative message in empty state', () => {
      render(<ScattergramChart {...defaultProps} outcomes={[]} />);
      expect(screen.getByText(/Scattergram requires 10\+ data points for this school/i)).toBeInTheDocument();
    });

    it('applies correct styling to empty state', () => {
      const { container } = render(<ScattergramChart {...defaultProps} outcomes={[]} />);
      const emptyState = container.querySelector('.bg-white\\/5');
      expect(emptyState).toBeInTheDocument();
    });
  });

  describe('User Position Marker', () => {
    it('includes user data point in chart', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      expect(datasets.textContent).toContain('"label":"You"');
    });

    it('uses correct user SAT score', () => {
      const customProfile = { sat: 1450, gpa: 3.9 };
      render(<ScattergramChart {...defaultProps} userProfile={customProfile} />);
      const datasets = screen.getByTestId('chart-datasets');
      expect(datasets.textContent).toContain('"x":1450');
    });

    it('uses correct user GPA', () => {
      const customProfile = { sat: 1450, gpa: 3.9 };
      render(<ScattergramChart {...defaultProps} userProfile={customProfile} />);
      const datasets = screen.getByTestId('chart-datasets');
      expect(datasets.textContent).toContain('"y":3.9');
    });

    it('styles user point differently (star)', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      const datasetsObj = JSON.parse(datasets.textContent || '[]');
      const userDataset = datasetsObj.find((d: any) => d.label === 'You');
      expect(userDataset?.pointStyle).toBe('star');
    });

    it('makes user point larger than other points', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      const datasetsObj = JSON.parse(datasets.textContent || '[]');
      const userDataset = datasetsObj.find((d: any) => d.label === 'You');
      const otherDataset = datasetsObj.find((d: any) => d.label === 'Accepted');
      expect(userDataset?.pointRadius).toBeGreaterThan(otherDataset?.pointRadius || 0);
    });

    it('shows user position icon in footer', () => {
      render(<ScattergramChart {...defaultProps} />);
      expect(screen.getByText(/⭐ Your position/i)).toBeInTheDocument();
    });
  });

  describe('Dataset Colors and Labels', () => {
    it('creates dataset for accepted outcomes', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      expect(datasets.textContent).toContain('"label":"Accepted"');
    });

    it('creates dataset for rejected outcomes', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      expect(datasets.textContent).toContain('"label":"Rejected"');
    });

    it('creates dataset for waitlisted outcomes', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      expect(datasets.textContent).toContain('"label":"Waitlisted"');
    });

    it('uses green color for accepted outcomes', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      const datasetsObj = JSON.parse(datasets.textContent || '[]');
      const acceptedDataset = datasetsObj.find((d: any) => d.label === 'Accepted');
      expect(acceptedDataset?.backgroundColor).toContain('34, 197, 94'); // green
    });

    it('uses red color for rejected outcomes', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      const datasetsObj = JSON.parse(datasets.textContent || '[]');
      const rejectedDataset = datasetsObj.find((d: any) => d.label === 'Rejected');
      expect(rejectedDataset?.backgroundColor).toContain('239, 68, 68'); // red
    });

    it('uses purple color for waitlisted outcomes', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      const datasetsObj = JSON.parse(datasets.textContent || '[]');
      const waitlistedDataset = datasetsObj.find((d: any) => d.label === 'Waitlisted');
      expect(waitlistedDataset?.backgroundColor).toContain('168, 85, 247'); // purple
    });

    it('uses blue color for user position', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      const datasetsObj = JSON.parse(datasets.textContent || '[]');
      const userDataset = datasetsObj.find((d: any) => d.label === 'You');
      expect(userDataset?.backgroundColor).toContain('59, 130, 246'); // blue
    });

    it('includes exactly 4 datasets (3 decisions + user)', () => {
      render(<ScattergramChart {...defaultProps} />);
      const datasets = screen.getByTestId('chart-datasets');
      const datasetsObj = JSON.parse(datasets.textContent || '[]');
      expect(datasetsObj.length).toBe(4);
    });
  });

  describe('Outcomes Counting', () => {
    it('displays correct count with many outcomes', () => {
      const manyOutcomes = createMockOutcomes('Harvard University', 100);
      render(<ScattergramChart {...defaultProps} outcomes={manyOutcomes} />);
      expect(screen.getByText(/Based on 100 outcomes/i)).toBeInTheDocument();
    });

    it('counts only matching school outcomes', () => {
      const outcomes = [
        ...createMockOutcomes('Harvard University', 12),
        ...createMockOutcomes('Yale', 8)
      ];
      render(<ScattergramChart {...defaultProps} outcomes={outcomes} />);
      expect(screen.getByText(/Based on 12 outcomes/i)).toBeInTheDocument();
    });

    it('updates count when outcomes change', () => {
      const { rerender } = render(<ScattergramChart {...defaultProps} outcomes={mockOutcomes} />);
      expect(screen.getByText(/Based on 15 outcomes/i)).toBeInTheDocument();

      const newOutcomes = createMockOutcomes('Harvard University', 25);
      rerender(<ScattergramChart {...defaultProps} outcomes={newOutcomes} />);
      expect(screen.getByText(/Based on 25 outcomes/i)).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles outcomes with extreme SAT scores', () => {
      const extremeOutcomes = [
        ...createMockOutcomes('Harvard University', 10),
        { school: 'Harvard University', decision: 'accepted' as const, sat: 800, gpa: 4.0 },
        { school: 'Harvard University', decision: 'accepted' as const, sat: 1600, gpa: 4.0 }
      ];
      render(<ScattergramChart {...defaultProps} outcomes={extremeOutcomes} />);
      expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
    });

    it('handles outcomes with extreme GPAs', () => {
      const extremeOutcomes = [
        ...createMockOutcomes('Harvard University', 10),
        { school: 'Harvard University', decision: 'accepted' as const, sat: 1500, gpa: 2.0 },
        { school: 'Harvard University', decision: 'accepted' as const, sat: 1500, gpa: 5.0 }
      ];
      render(<ScattergramChart {...defaultProps} outcomes={extremeOutcomes} />);
      expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
    });

    it('handles school name with special characters', () => {
      const specialSchool = { name: "St. Mary's College (California)" };
      const outcomes = createMockOutcomes("St. Mary's College (California)", 15);
      render(<ScattergramChart school={specialSchool} userProfile={mockUserProfile} outcomes={outcomes} />);
      expect(screen.getByTestId('chart-title')).toHaveTextContent("St. Mary's College (California)");
    });

    it('handles zero outcomes gracefully', () => {
      render(<ScattergramChart {...defaultProps} outcomes={[]} />);
      expect(screen.getByText(/requires 10\+ data points/i)).toBeInTheDocument();
    });

    it('handles undefined outcomes gracefully', () => {
      render(<ScattergramChart {...defaultProps} outcomes={undefined as any} />);
      expect(screen.getByText(/requires 10\+ data points/i)).toBeInTheDocument();
    });

    it('renders correctly when all outcomes are accepted', () => {
      const allAccepted = Array.from({ length: 15 }, (_, i) => ({
        school: 'Harvard University',
        decision: 'accepted' as const,
        sat: 1400 + i * 10,
        gpa: 3.7 + i * 0.02
      }));
      render(<ScattergramChart {...defaultProps} outcomes={allAccepted} />);
      expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
    });

    it('renders correctly when all outcomes are rejected', () => {
      const allRejected = Array.from({ length: 15 }, (_, i) => ({
        school: 'Harvard University',
        decision: 'rejected' as const,
        sat: 1200 + i * 10,
        gpa: 3.3 + i * 0.02
      }));
      render(<ScattergramChart {...defaultProps} outcomes={allRejected} />);
      expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
    });

    it('applies correct container styling', () => {
      const { container } = render(<ScattergramChart {...defaultProps} />);
      const chartContainer = container.querySelector('.bg-white\\/5.rounded-lg.p-4');
      expect(chartContainer).toBeInTheDocument();
    });
  });
});
