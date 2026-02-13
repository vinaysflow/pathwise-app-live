/**
 * VidDecisionAdvisor Tests (Grade 12 post-submit)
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

import VidDecisionAdvisor from '../VidDecisionAdvisor';

const mockApplicationState = {
  totalApplications: 10,
  submittedCount: 8,
};

const mockScholarshipContext = {
  matchedCount: 5,
  totalPotentialAid: 15000,
  nearestDeadline: '2026-05-01',
  topMatches: [{ name: 'Merit Award', amount: 3000, deadline: '2026-05-01', matchScore: 85 }],
};

describe('VidDecisionAdvisor', () => {
  beforeEach(() => {
    featureFlagMock.vidEnabled = true;
  });

  it('renders null when vidEnabled is false', () => {
    featureFlagMock.vidEnabled = false;
    const { container } = render(
      <VidDecisionAdvisor
        applicationState={mockApplicationState}
        scholarshipContext={mockScholarshipContext}
        onAskVid={vi.fn()}
      />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders null when applicationState is undefined', () => {
    const { container } = render(
      <VidDecisionAdvisor onAskVid={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders null when submittedCount is 0', () => {
    const { container } = render(
      <VidDecisionAdvisor
        applicationState={{ totalApplications: 10, submittedCount: 0 }}
        onAskVid={vi.fn()}
      />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders all sections with mock data', () => {
    render(
      <VidDecisionAdvisor
        applicationState={mockApplicationState}
        scholarshipContext={mockScholarshipContext}
        onAskVid={vi.fn()}
      />
    );

    // Celebration
    expect(screen.getByText('Congratulations!')).toBeInTheDocument();
    expect(screen.getByText(/submitted 8 applications/)).toBeInTheDocument();

    // Offer Comparison
    expect(screen.getByText('Compare my offers')).toBeInTheDocument();

    // Financial Aid Appeal (present because scholarshipContext is provided)
    expect(screen.getByText('Appeal for more financial aid')).toBeInTheDocument();
    expect(screen.getByText(/5 scholarship matches/)).toBeInTheDocument();

    // Waitlist Strategy
    expect(screen.getByText('Waitlist strategy')).toBeInTheDocument();
  });

  it('hides financial aid section when scholarshipContext is absent', () => {
    render(
      <VidDecisionAdvisor
        applicationState={mockApplicationState}
        onAskVid={vi.fn()}
      />
    );

    // Other sections still render
    expect(screen.getByText('Congratulations!')).toBeInTheDocument();
    expect(screen.getByText('Compare my offers')).toBeInTheDocument();

    // Financial aid section absent
    expect(screen.queryByText('Appeal for more financial aid')).not.toBeInTheDocument();
  });

  it('fires onAskVid with correct prompt when chip is clicked', () => {
    const onAskVid = vi.fn();
    render(
      <VidDecisionAdvisor
        applicationState={mockApplicationState}
        onAskVid={onAskVid}
      />
    );

    fireEvent.click(screen.getByText('Compare my offers'));
    expect(onAskVid).toHaveBeenCalledWith('Compare my offers');
  });
});
