/**
 * VidActionExecutor Tests
 *
 * 1. impactDiff=null → renders null
 * 2. With mock impactDiff → renders field key, old/new values, school changes
 * 3. Click Confirm → onConfirm called
 * 4. Click Dismiss → onDismiss called
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import VidActionExecutor from '../VidActionExecutor';
import type { ImpactDiff } from '../../../hooks/useConversationalReengineering';

const mockImpactDiff: ImpactDiff = {
  fieldKey: 'testScores.sat',
  currentValue: 1350,
  suggestedValue: 1480,
  confidence: 0.95,
  schoolChanges: [
    {
      schoolName: 'MIT',
      schoolId: 'mit-1',
      oldClassification: 'reach',
      newClassification: 'match',
      oldFitScore: 45,
      newFitScore: 72,
    },
    {
      schoolName: 'Stanford',
      schoolId: 'stanford-1',
      oldClassification: 'match',
      newClassification: 'reach',
      oldFitScore: 60,
      newFitScore: 42,
    },
  ],
  summary: '1 school would improve in classification; 1 school would drop in classification.',
};

describe('VidActionExecutor', () => {
  it('renders null when impactDiff is null', () => {
    const { container } = render(
      <VidActionExecutor impactDiff={null} onConfirm={vi.fn()} onDismiss={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders field key, old/new values, and school changes with mock data', () => {
    render(
      <VidActionExecutor impactDiff={mockImpactDiff} onConfirm={vi.fn()} onDismiss={vi.fn()} />
    );

    // Profile Update card
    expect(screen.getByText('Profile Update Detected')).toBeInTheDocument();
    expect(screen.getByTestId('old-value')).toHaveTextContent('1350');
    expect(screen.getByTestId('new-value')).toHaveTextContent('1480');

    // Confidence
    expect(screen.getByText('95%')).toBeInTheDocument();

    // Impact Preview
    expect(screen.getByText('Impact Preview')).toBeInTheDocument();
    expect(screen.getByText('MIT')).toBeInTheDocument();
    expect(screen.getByText('Stanford')).toBeInTheDocument();

    // Summary
    expect(screen.getByTestId('impact-summary')).toHaveTextContent('1 school would improve');
  });

  it('calls onConfirm when Confirm button is clicked', () => {
    const onConfirm = vi.fn();
    render(
      <VidActionExecutor impactDiff={mockImpactDiff} onConfirm={onConfirm} onDismiss={vi.fn()} />
    );

    fireEvent.click(screen.getByTestId('confirm-update'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onDismiss when Dismiss button is clicked', () => {
    const onDismiss = vi.fn();
    render(
      <VidActionExecutor impactDiff={mockImpactDiff} onConfirm={vi.fn()} onDismiss={onDismiss} />
    );

    fireEvent.click(screen.getByTestId('dismiss-update'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
