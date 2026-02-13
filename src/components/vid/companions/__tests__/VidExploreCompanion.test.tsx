/**
 * VidExploreCompanion Tests (Grade 9-10)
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

import VidExploreCompanion from '../VidExploreCompanion';

const mockExplorationContext = {
  assessmentCompleted: true,
  riasecScores: { I: 8, A: 6, R: 5 },
  topInterests: ['STEM', 'Art'],
  explorationProfile: {
    strengthAreas: ['Math', 'Logic'],
    growthAreas: ['Communication'],
    suggestedActivities: ['Science Olympiad', 'Debate Club'],
  },
};

const mockMatchingIntelligence = {
  topSchools: [
    { schoolName: 'MIT', schoolId: 'mit-1', classification: 'reach' as const, fitScore: 68, dimensions: {}, dealBreakers: [], explanation: '' },
    { schoolName: 'Georgia Tech', schoolId: 'gt-1', classification: 'match' as const, fitScore: 82, dimensions: {}, dealBreakers: [], explanation: '' },
    { schoolName: 'UCF', schoolId: 'ucf-1', classification: 'safety' as const, fitScore: 95, dimensions: {}, dealBreakers: [], explanation: '' },
  ],
  portfolioBalanceScore: 75,
  portfolioGrade: 'B+',
};

describe('VidExploreCompanion', () => {
  beforeEach(() => {
    featureFlagMock.vidEnabled = true;
  });

  it('renders null when vidEnabled is false', () => {
    featureFlagMock.vidEnabled = false;
    const { container } = render(
      <VidExploreCompanion
        explorationContext={mockExplorationContext}
        matchingIntelligence={mockMatchingIntelligence}
        onAskVid={vi.fn()}
      />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders null when all data props are undefined', () => {
    const { container } = render(
      <VidExploreCompanion onAskVid={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders sections with mock data', () => {
    render(
      <VidExploreCompanion
        explorationContext={mockExplorationContext}
        matchingIntelligence={mockMatchingIntelligence}
        onAskVid={vi.fn()}
      />
    );

    // Post-Assessment Synthesis
    expect(screen.getByText('Your Exploration Profile')).toBeInTheDocument();
    expect(screen.getByText('Math')).toBeInTheDocument();
    expect(screen.getByText('Communication')).toBeInTheDocument();

    // School Match Explainer
    expect(screen.getByText('Schools to Explore')).toBeInTheDocument();
    expect(screen.getByText('MIT')).toBeInTheDocument();
    expect(screen.getByText('Georgia Tech')).toBeInTheDocument();
    expect(screen.getByText('reach')).toBeInTheDocument();
    expect(screen.getByText('safety')).toBeInTheDocument();

    // Interest Bridge Suggestions
    expect(screen.getByText('Activities to Try')).toBeInTheDocument();
    expect(screen.getByText('Science Olympiad')).toBeInTheDocument();

    // Return Visit Prompts
    expect(screen.getByText('Ask Vid: What careers match my interests?')).toBeInTheDocument();
  });

  it('fires onAskVid with correct prompt when chip is clicked', () => {
    const onAskVid = vi.fn();
    render(
      <VidExploreCompanion
        explorationContext={mockExplorationContext}
        onAskVid={onAskVid}
      />
    );

    fireEvent.click(screen.getByText('Ask Vid: Explore activities for me'));
    expect(onAskVid).toHaveBeenCalledWith('Explore activities for me');
  });
});
