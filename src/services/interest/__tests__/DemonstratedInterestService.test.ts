/**
 * DemonstratedInterestService Unit Tests
 *
 * Supabase is fully mocked — no network, no DB.
 * Uses the same vi.hoisted chainable mock pattern as ContextAssemblerService.test.ts.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { DemonstratedInterestEntry } from '../DemonstratedInterestService';

// ============================================
// SUPABASE MOCK (chainable query builder)
// ============================================

const mockSupabase = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const update = vi.fn(() => ({ eq: vi.fn(() => ({ error: null })) }));
  const from = vi.fn(() => ({ select, update }));

  return { from, select, eq, maybeSingle, update };
});

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: mockSupabase.from,
  },
}));

// ============================================
// IMPORT AFTER MOCKS
// ============================================

import { DemonstratedInterestService } from '../DemonstratedInterestService';

// ============================================
// FIXTURES
// ============================================

const entry1: DemonstratedInterestEntry = {
  id: 'e1',
  schoolId: 'school-A',
  schoolName: 'MIT',
  type: 'info_session',
  date: '2026-01-15',
  notes: 'Attended virtual info session',
};

const entry2: DemonstratedInterestEntry = {
  id: 'e2',
  schoolId: 'school-A',
  schoolName: 'MIT',
  type: 'campus_visit',
  date: '2026-02-01',
};

const entry3: DemonstratedInterestEntry = {
  id: 'e3',
  schoolId: 'school-A',
  schoolName: 'MIT',
  type: 'email',
  date: '2026-02-10',
};

const entryB: DemonstratedInterestEntry = {
  id: 'e4',
  schoolId: 'school-B',
  schoolName: 'Stanford',
  type: 'college_fair',
  date: '2026-01-20',
};

// ============================================
// HELPERS
// ============================================

/** Set up mock to return a specific log for reads and capture updates */
function setupMocks(log: DemonstratedInterestEntry[], readError: { message: string } | null = null) {
  const updateEq = vi.fn().mockReturnValue({ error: null });
  const updateFn = vi.fn().mockReturnValue({ eq: updateEq });

  mockSupabase.maybeSingle.mockReturnValue({
    data: readError ? null : { demonstrated_interest_log: log },
    error: readError,
  });

  mockSupabase.from.mockReturnValue({
    select: mockSupabase.select,
    update: updateFn,
  });

  mockSupabase.select.mockReturnValue({ eq: mockSupabase.eq });
  mockSupabase.eq.mockReturnValue({ maybeSingle: mockSupabase.maybeSingle });

  return { updateFn, updateEq };
}

// ============================================
// TESTS
// ============================================

describe('DemonstratedInterestService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ── Test 1: addEntry → log grows by 1 ─────────────────────

  it('addEntry appends to existing log', async () => {
    const { updateFn } = setupMocks([entry1]);

    await DemonstratedInterestService.addEntry('user-1', {
      schoolId: 'school-A',
      schoolName: 'MIT',
      type: 'email',
      date: '2026-03-01',
    });

    // update should have been called with an array of 2 entries
    expect(updateFn).toHaveBeenCalledTimes(1);
    const updateArg = updateFn.mock.calls[0][0];
    expect(updateArg.demonstrated_interest_log).toHaveLength(2);
    expect(updateArg.demonstrated_interest_log[0]).toEqual(entry1);
    // New entry should have an auto-generated id
    expect(updateArg.demonstrated_interest_log[1].id).toBeTruthy();
    expect(updateArg.demonstrated_interest_log[1].type).toBe('email');
  });

  // ── Test 2: removeEntry → log shrinks by 1 ────────────────

  it('removeEntry filters out the specified entry', async () => {
    const { updateFn } = setupMocks([entry1, entry2]);

    await DemonstratedInterestService.removeEntry('user-1', 'e1');

    expect(updateFn).toHaveBeenCalledTimes(1);
    const updateArg = updateFn.mock.calls[0][0];
    expect(updateArg.demonstrated_interest_log).toHaveLength(1);
    expect(updateArg.demonstrated_interest_log[0].id).toBe('e2');
  });

  // ── Test 3: Empty log → interest level 'none' ─────────────

  it('getSchoolInterestLevel returns none for empty log', async () => {
    setupMocks([]);

    const level = await DemonstratedInterestService.getSchoolInterestLevel('user-1', 'school-A');
    expect(level).toBe('none');
  });

  // ── Test 4: 3+ entries → interest level 'strong' ──────────

  it('getSchoolInterestLevel returns strong for 3+ entries', async () => {
    // entry1 (info_session = 1pt) + entry2 (campus_visit = 2pt) + entry3 (email = 1pt) = 4pt → strong
    setupMocks([entry1, entry2, entry3, entryB]);

    const level = await DemonstratedInterestService.getSchoolInterestLevel('user-1', 'school-A');
    expect(level).toBe('strong');

    // school-B has only 1 entry (college_fair = 1pt) → initial
    const levelB = await DemonstratedInterestService.getSchoolInterestLevel('user-1', 'school-B');
    expect(levelB).toBe('initial');
  });

  // ── Test 5: Supabase error → throws with clear message ────

  it('throws with clear message on Supabase error', async () => {
    setupMocks([], { message: 'row not found' });

    await expect(
      DemonstratedInterestService.getLog('user-1'),
    ).rejects.toThrow('DemonstratedInterestService.getLog: row not found');
  });
});
