/**
 * VidExecutionCoach Tests (Grade 12 pre-submit)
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

import VidExecutionCoach from '../VidExecutionCoach';

// Dates relative to "now" for urgency testing
const inFiveDays = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const inTwentyDays = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const mockApplicationState = {
  totalApplications: 10,
  submittedCount: 3,
  upcomingDeadlines: [
    { school: 'Stanford', date: inFiveDays, type: 'RD' },
    { school: 'UCLA', date: inTwentyDays, type: 'RD' },
  ],
  essaysInProgress: [
    { school: 'Stanford', prompt: 'Why us?', wordCount: 42 },
    { school: 'MIT', prompt: 'Tell us about yourself', wordCount: 350 },
  ],
};

const mockGoalProgress = {
  activeGoals: [],
  completedGoalCount: 1,
  stalledGoals: ['Finalize school list'],
  overallProgress: 30,
};

describe('VidExecutionCoach', () => {
  beforeEach(() => {
    featureFlagMock.vidEnabled = true;
  });

  it('renders null when vidEnabled is false', () => {
    featureFlagMock.vidEnabled = false;
    const { container } = render(
      <VidExecutionCoach
        applicationState={mockApplicationState}
        onAskVid={vi.fn()}
      />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders null when applicationState is undefined', () => {
    const { container } = render(
      <VidExecutionCoach onAskVid={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders sections with mock data', () => {
    render(
      <VidExecutionCoach
        applicationState={mockApplicationState}
        goalProgress={mockGoalProgress}
        onAskVid={vi.fn()}
      />
    );

    // Deadline Prioritizer
    expect(screen.getByText('Upcoming Deadlines')).toBeInTheDocument();
    expect(screen.getByText('Stanford')).toBeInTheDocument();
    expect(screen.getByText('UCLA')).toBeInTheDocument();

    // Application Completeness
    expect(screen.getByText('Application Progress')).toBeInTheDocument();
    expect(screen.getByText('3 of 10 submitted')).toBeInTheDocument();
    expect(screen.getByText('30%')).toBeInTheDocument();

    // Stalled Essay Alert (Stanford essay has wordCount 42 < 100)
    expect(screen.getByText('Essays Need Attention')).toBeInTheDocument();
    expect(screen.getByText(/Stanford: Why us\?/)).toBeInTheDocument();

    // Goal Stall
    expect(screen.getByText('Stalled Goals')).toBeInTheDocument();
    expect(screen.getByText('• Finalize school list')).toBeInTheDocument();

    // Score Update chip
    expect(screen.getByText(/What if my test scores change/)).toBeInTheDocument();
  });

  it('fires onAskVid with correct prompt when chip is clicked', () => {
    const onAskVid = vi.fn();
    render(
      <VidExecutionCoach
        applicationState={mockApplicationState}
        onAskVid={onAskVid}
      />
    );

    fireEvent.click(screen.getByText(/Help me prioritize/));
    expect(onAskVid).toHaveBeenCalledWith('Help me prioritize');
  });
});
