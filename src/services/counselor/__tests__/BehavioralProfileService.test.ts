/**
 * BehavioralProfileService Unit Tests
 *
 * Supabase is fully mocked — no network, no DB.
 * 3 tests:
 * 1. Merges signals correctly (increments count, updates score, appends topics)
 * 2. Caps topicsDiscussed at 50 entries
 * 3. Supabase .update() throws → no exception propagated (silent failure)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// ============================================
// SUPABASE MOCK (chainable query builder)
// ============================================

const mockSupabase = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const selectEq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq: selectEq }));

  const updateEq = vi.fn(() => ({ error: null }));
  const update = vi.fn(() => ({ eq: updateEq }));

  const from = vi.fn(() => ({ select, update }));

  return { from, select, selectEq, maybeSingle, update, updateEq };
});

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: mockSupabase.from,
  },
}));

// ============================================
// IMPORT AFTER MOCKS
// ============================================

import { updateBehavioralProfile } from '../BehavioralProfileService';
import type { InteractionSignals } from '../contracts/CounselorContract';

// ============================================
// FIXTURES
// ============================================

const baseSignals: InteractionSignals = {
  engagementQuality: 'high',
  topicsCovered: ['essay_strategy', 'school_selection'],
  behavioralObservations: ['intent:clarify', 'sentiment:positive', 'urgency:low'],
  messageCount: 5,
};

// ============================================
// TESTS
// ============================================

describe('BehavioralProfileService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merges signals correctly: increments count, updates score, appends topics', async () => {
    // Existing profile has 2 interactions, engagement 70, 3 topics
    mockSupabase.maybeSingle.mockResolvedValue({
      data: {
        behavioral_profile: {
          interactionCount: 2,
          engagementScore: 70,
          topicsDiscussed: ['deadlines', 'financial_aid', 'extracurriculars'],
          lastCounselorAt: '2026-01-01T00:00:00.000Z',
          lastUpdated: '2026-01-01T00:00:00.000Z',
        },
      },
      error: null,
    });

    mockSupabase.updateEq.mockReturnValue({ error: null });

    await updateBehavioralProfile('user-1', baseSignals);

    // Verify update was called
    expect(mockSupabase.update).toHaveBeenCalledTimes(1);
    const updateArg = mockSupabase.update.mock.calls[0][0];
    const merged = updateArg.behavioral_profile;

    // Count incremented from 2 → 3
    expect(merged.interactionCount).toBe(3);

    // Rolling average: (70 * 2 + 90) / 3 = 230 / 3 ≈ 77
    expect(merged.engagementScore).toBe(77);

    // Topics merged and deduplicated
    expect(merged.topicsDiscussed).toContain('deadlines');
    expect(merged.topicsDiscussed).toContain('financial_aid');
    expect(merged.topicsDiscussed).toContain('extracurriculars');
    expect(merged.topicsDiscussed).toContain('essay_strategy');
    expect(merged.topicsDiscussed).toContain('school_selection');
    expect(merged.topicsDiscussed.length).toBe(5);

    // Timestamps set
    expect(merged.lastCounselorAt).toBeDefined();
    expect(merged.lastUpdated).toBeDefined();
  });

  it('caps topicsDiscussed at 50 entries', async () => {
    // Create 49 existing topics
    const existingTopics = Array.from({ length: 49 }, (_, i) => `topic_${i}`);
    mockSupabase.maybeSingle.mockResolvedValue({
      data: {
        behavioral_profile: {
          interactionCount: 10,
          engagementScore: 60,
          topicsDiscussed: existingTopics,
        },
      },
      error: null,
    });

    mockSupabase.updateEq.mockReturnValue({ error: null });

    // Signals add 3 new topics → total would be 52 without cap
    const signals: InteractionSignals = {
      engagementQuality: 'medium',
      topicsCovered: ['new_topic_A', 'new_topic_B', 'new_topic_C'],
      behavioralObservations: [],
      messageCount: 3,
    };

    await updateBehavioralProfile('user-2', signals);

    const updateArg = mockSupabase.update.mock.calls[0][0];
    const merged = updateArg.behavioral_profile;

    // Should be capped at 50
    expect(merged.topicsDiscussed.length).toBeLessThanOrEqual(50);

    // Most recent topics should be preserved (cap keeps tail)
    expect(merged.topicsDiscussed).toContain('new_topic_A');
    expect(merged.topicsDiscussed).toContain('new_topic_B');
    expect(merged.topicsDiscussed).toContain('new_topic_C');
  });

  it('handles Supabase error silently (no exception propagated)', async () => {
    // Read succeeds but update fails
    mockSupabase.maybeSingle.mockResolvedValue({
      data: { behavioral_profile: {} },
      error: null,
    });

    mockSupabase.updateEq.mockReturnValue({
      error: { message: 'DB write failed' },
    });

    // Should NOT throw
    await expect(updateBehavioralProfile('user-3', baseSignals)).resolves.toBeUndefined();
  });
});
