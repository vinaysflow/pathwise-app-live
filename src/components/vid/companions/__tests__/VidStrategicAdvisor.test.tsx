/**
 * VidStrategicAdvisor Tests (Grade 11)
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: true,
  promptVersion: 'v1' as 'v1' | 'v2',
}));

vi.mock('../../../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

import VidStrategicAdvisor from '../VidStrategicAdvisor';

const mockMatchingIntelligence = {
  topSchools: [
    { schoolName: 'MIT', schoolId: 'mit-1', classification: 'reach' as const, fitScore: 68, dimensions: {}, dealBreakers: ['Need-blind only for US citizens'], explanation: '' },
    { schoolName: 'Georgia Tech', schoolId: 'gt-1', classification: 'match' as const, fitScore: 82, dimensions: {}, dealBreakers: [], explanation: '' },
  ],
  portfolioBalanceScore: 45,
  portfolioGrade: 'C',
};

const mockGoalProgress = {
  activeGoals: [{ id: '1', title: 'SAT Prep', category: 'academic', progress: 30, nextAction: 'Take practice test' }],
  completedGoalCount: 2,
  stalledGoals: ['Finish SAT prep', 'Write activity list'],
  overallProgress: 40,
};

const mockScholarshipContext = {
  matchedCount: 8,
  totalPotentialAid: 25000,
  nearestDeadline: '2026-04-15',
  topMatches: [{ name: 'STEM Scholars', amount: 5000, deadline: '2026-04-15', matchScore: 90 }],
};

describe('VidStrategicAdvisor', () => {
  beforeEach(() => {
    featureFlagMock.vidEnabled = true;
  });

  it('renders null when vidEnabled is false', () => {
    featureFlagMock.vidEnabled = false;
    const { container } = render(
      <VidStrategicAdvisor
        matchingIntelligence={mockMatchingIntelligence}
        goalProgress={mockGoalProgress}
        scholarshipContext={mockScholarshipContext}
        onAskVid={vi.fn()}
      />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders null when all data props are undefined', () => {
    const { container } = render(
      <VidStrategicAdvisor onAskVid={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders all sections with mock data', () => {
    render(
      <VidStrategicAdvisor
        matchingIntelligence={mockMatchingIntelligence}
        goalProgress={mockGoalProgress}
        scholarshipContext={mockScholarshipContext}
        onAskVid={vi.fn()}
      />
    );

    // Portfolio Balance Warning (score 45 < 60)
    expect(screen.getByText('Portfolio Imbalance')).toBeInTheDocument();
    expect(screen.getByText(/45\/100/)).toBeInTheDocument();

    // School Fit Deep Dive
    expect(screen.getByText('School Fit Analysis')).toBeInTheDocument();
    expect(screen.getByText('MIT')).toBeInTheDocument();
    expect(screen.getByText('Georgia Tech')).toBeInTheDocument();

    // Goal Stall Nudge
    expect(screen.getByText('Stalled Goals')).toBeInTheDocument();
    expect(screen.getByText('• Finish SAT prep')).toBeInTheDocument();

    // Scholarship Snapshot
    expect(screen.getByText('Scholarship Matches')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('$25,000')).toBeInTheDocument();
    expect(screen.getByText(/2026-04-15/)).toBeInTheDocument();

    // Summer Planning chip
    expect(screen.getByText(/Plan my summer activities/)).toBeInTheDocument();
  });

  it('fires onAskVid with correct prompt when chip is clicked', () => {
    const onAskVid = vi.fn();
    render(
      <VidStrategicAdvisor
        goalProgress={mockGoalProgress}
        onAskVid={onAskVid}
      />
    );

    fireEvent.click(screen.getByText(/Help me get back on track/));
    expect(onAskVid).toHaveBeenCalledWith('Help me get back on track');
  });
});
