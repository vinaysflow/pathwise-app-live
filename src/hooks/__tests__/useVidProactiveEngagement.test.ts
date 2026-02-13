/**
 * useVidProactiveEngagement Tests
 *
 * 1. New school added → returns school_added trigger with school name
 * 2. Empty/no-trigger context → returns null
 */

import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useVidProactiveEngagement } from '../useVidProactiveEngagement';
import type { ProactiveContext } from '../useVidProactiveEngagement';

describe('useVidProactiveEngagement', () => {
  it('returns school_added trigger when a school was recently added', () => {
    const now = new Date().toISOString();
    const context: ProactiveContext = {
      schoolsAdded: [{ name: 'MIT', addedAt: now }],
    };

    const { result } = renderHook(() => useVidProactiveEngagement(context));

    expect(result.current).not.toBeNull();
    expect(result.current!.trigger).toBe('school_added');
    expect(result.current!.message).toContain('MIT');
    expect(result.current!.priority).toBe(6);
  });

  it('returns null when no trigger conditions are met', () => {
    const context: ProactiveContext = {};

    const { result } = renderHook(() => useVidProactiveEngagement(context));

    expect(result.current).toBeNull();
  });
});
