/**
 * useFeatureGate — counselor limit tests
 *
 * 1. Free user at dailyCount=5 → allowed: false
 * 2. Premium user at dailyCount=29 → allowed: true
 */

import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

// ============================================
// SUBSCRIPTION MOCK
// ============================================

const mockUseSubscription = vi.fn();

vi.mock('../useSubscription', () => ({
  useSubscription: (...args: unknown[]) => mockUseSubscription(...args),
}));

// ============================================
// IMPORT AFTER MOCKS
// ============================================

import { useFeatureGate } from '../useFeatureGate';

// ============================================
// HELPERS
// ============================================

function makeSubscription(overrides: Record<string, unknown> = {}) {
  return {
    tier: 'free',
    status: 'active',
    stripeCustomerId: null,
    subscriptionId: null,
    endsAt: null,
    isLoading: false,
    error: null,
    limits: { schools: 5, scholarships: 5, essays: 'view-only', comparison: false, aiCoaching: 'templates-only', counselor: 5 },
    isPremium: false,
    isPastDue: false,
    refresh: vi.fn(),
    ...overrides,
  };
}

// ============================================
// TESTS
// ============================================

describe('useFeatureGate — counselor limits', () => {
  it('free user at dailyCount=5 → blocked', () => {
    mockUseSubscription.mockReturnValue(makeSubscription({
      isPremium: false,
      limits: { schools: 5, scholarships: 5, essays: 'view-only', comparison: false, aiCoaching: 'templates-only', counselor: 5 },
    }));

    const { result } = renderHook(() => useFeatureGate());
    const gate = result.current.checkCounselorLimit(5);

    expect(gate.allowed).toBe(false);
    expect(gate.limit).toBe(5);
    expect(gate.current).toBe(5);
    expect(gate.reason).toBeDefined();
  });

  it('premium user at dailyCount=29 → allowed', () => {
    mockUseSubscription.mockReturnValue(makeSubscription({
      tier: 'premium',
      isPremium: true,
      limits: { schools: Infinity, scholarships: Infinity, essays: 'ai-powered', comparison: true, aiCoaching: 'full', counselor: 30 },
    }));

    const { result } = renderHook(() => useFeatureGate());
    const gate = result.current.checkCounselorLimit(29);

    expect(gate.allowed).toBe(true);
    expect(gate.reason).toBeUndefined();
  });
});
