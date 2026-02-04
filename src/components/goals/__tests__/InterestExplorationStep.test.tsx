/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InterestExplorationStep from '../InterestExplorationStep';

vi.mock('../../../utils/monitoring', () => ({
  trackAction: vi.fn(),
}));

describe('InterestExplorationStep', () => {
  it('should allow progression through steps and complete exploration', async () => {
    const onComplete = vi.fn();
    const onSkip = vi.fn();

    render(
      <InterestExplorationStep
        onComplete={onComplete}
        onSkip={onSkip}
        profile={{ grade: '9th' }}
        country="India"
      />
    );

    await userEvent.click(screen.getByTestId('interest-academic-science'));
    await userEvent.click(screen.getByTestId('interest-next'));

    await userEvent.click(screen.getByTestId('interest-campus-urban-large'));
    await userEvent.click(screen.getByTestId('interest-next'));

    await userEvent.click(screen.getByTestId('interest-activity-sports'));
    await userEvent.click(screen.getByTestId('interest-next'));

    await userEvent.click(screen.getByTestId('interest-career-Doctor'));
    await userEvent.click(screen.getByTestId('interest-india-education_quality'));

    await userEvent.click(screen.getByTestId('interest-complete'));

    expect(onComplete).toHaveBeenCalledTimes(1);
    const payload = onComplete.mock.calls[0][0];
    expect(payload.academicInterests).toContain('science');
    expect(payload.campusEnvironment).toBe('urban');
    expect(payload.campusSize).toBe('large');
    expect(payload.activities).toContain('sports');
    expect(payload.careerCuriosity).toContain('Doctor');
    expect(payload.studyAbroadMotivation).toContain('education_quality');
  });

  it('should allow skipping from step 1', async () => {
    const onComplete = vi.fn();
    const onSkip = vi.fn();

    render(
      <InterestExplorationStep
        onComplete={onComplete}
        onSkip={onSkip}
        profile={{ grade: '9th' }}
        country="US"
      />
    );

    await userEvent.click(screen.getByTestId('interest-back'));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
