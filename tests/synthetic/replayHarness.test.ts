/**
 * Synthetic Flow Replay Harness
 *
 * Runs synthetic scenarios through PathWiz services.
 * CI-friendly: mocks Supabase and Vidya; no live auth required.
 *
 * Plan: 94+ scenarios, pass/fail by flow family, coverage report.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ALL_SCENARIOS, SCENARIO_COUNT, getScenariosByFlowFamily } from './scenarios';
import type { SyntheticScenario, CounselorScenario } from './types';

const mockFrom = vi.fn();
vi.mock('../../src/lib/supabase', () => ({
  supabase: { from: (...args: unknown[]) => mockFrom(...args) },
}));
vi.stubEnv('VITE_USE_MOCK_COUNSELOR_CONTEXT', 'false');

import { ContextAssemblerService } from '../../src/services/counselor/ContextAssemblerService';

function setupCounselorReplayMock(scenario: CounselorScenario, userId: string) {
  const listSchools =
    scenario.expectSchoolPortfolio && scenario.grade >= 11
      ? [
          {
            id: '1',
            school_id: 's1',
            school_name: 'Test University',
            category: 'match',
            status: 'draft',
            deadline: '2026-03-15',
            deadline_type: 'RD',
            fit_score: 75,
            college_lists: { user_id: userId },
          },
        ]
      : [];

  const profileRow = {
    id: userId,
    grade: scenario.grade,
    gpa_range: [3.2, 3.8],
    residency_country: 'US',
    major_interests: ['Computer Science'],
    budget: 40000,
    first_generation: false,
    international_status: false,
    education_system: 'US',
    disability_status: false,
    iep_active: false,
    accommodations: null,
    updated_at: '2026-03-01T00:00:00Z',
    last_active_at: '2026-03-01T00:00:00Z',
  };

  mockFrom.mockImplementation((table: string) => {
    if (table === 'users') {
      return {
        select: vi.fn((cols?: string) => {
          if (cols?.includes('behavioral_profile')) {
            return { eq: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) })) };
          }
          if (cols?.includes('subscription_tier')) {
            return { eq: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: { subscription_tier: 'free' }, error: null }) })) };
          }
          if (cols?.includes('updated_at')) {
            return { eq: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: { updated_at: '2026-03-01', last_active_at: '2026-03-01' }, error: null }) })) };
          }
          return {
            eq: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: profileRow, error: null }),
              order: vi.fn(() => ({
                limit: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) })),
              })),
            })),
          };
        }),
      };
    }
    if (table === 'list_schools') {
      return {
        select: vi.fn(() => ({
          eq: vi.fn().mockResolvedValue({ data: listSchools, error: null }),
        })),
      };
    }
    if (table === 'essays') {
      return {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            in: vi.fn(() => ({ order: vi.fn(() => ({ limit: vi.fn().mockResolvedValue({ data: [], error: null }) })) })),
            order: vi.fn(() => ({ limit: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) })) })),
          })),
        })),
      };
    }
    if (table === 'user_goals') {
      return { select: vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ data: [], error: null }) })) };
    }
    if (table === 'scholarship_applications') {
      return { select: vi.fn(() => ({ eq: vi.fn(() => ({ order: vi.fn().mockResolvedValue({ data: [], error: null }) })) })) };
    }
    return {
      select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) })) })),
    };
  });
}

describe('Synthetic Replay Harness', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('scenario pack integrity', () => {
    it('meets minimum scenario count (94+)', () => {
      expect(SCENARIO_COUNT).toBeGreaterThanOrEqual(94);
    });

    it('every scenario has synthetic: true', () => {
      for (const s of ALL_SCENARIOS) {
        expect(s.synthetic).toBe(true);
      }
    });

    it('every scenario has unique id', () => {
      const ids = ALL_SCENARIOS.map((s) => s.id);
      const unique = new Set(ids);
      expect(unique.size).toBe(ids.length);
    });

    it('counselor flow family has 48 scenarios', () => {
      const counselor = getScenariosByFlowFamily('counselor');
      expect(counselor).toHaveLength(48);
    });

    it('essay flow family has 20 scenarios', () => {
      const essay = getScenariosByFlowFamily('essay');
      expect(essay).toHaveLength(20);
    });

    it('schoolList flow family has 8 scenarios', () => {
      const sl = getScenariosByFlowFamily('schoolList');
      expect(sl).toHaveLength(8);
    });

    it('deadlines flow family has 10 scenarios', () => {
      const dl = getScenariosByFlowFamily('deadlines');
      expect(dl).toHaveLength(10);
    });

    it('onboarding flow family has 8 scenarios', () => {
      const ob = getScenariosByFlowFamily('onboarding');
      expect(ob).toHaveLength(8);
    });
  });

  describe('counselor scenario replay', () => {
    it.each(getScenariosByFlowFamily('counselor').slice(0, 12))(
      'assembles valid context for $id',
      async (scenario: SyntheticScenario) => {
        const sc = scenario as CounselorScenario;
        const userId = `syn-${sc.id}`;
        setupCounselorReplayMock(sc, userId);
        const ctx = await ContextAssemblerService.assembleContext(userId);
        expect(ctx.studentContext).toBeDefined();
        expect(ctx.studentContext.grade).toBe(sc.grade);
        if (sc.expectSchoolPortfolio && sc.grade >= 11) {
          expect(ctx.schoolPortfolio).toBeDefined();
        }
      }
    );
  });

  describe('coverage report', () => {
    it('produces coverage summary by flow family', () => {
      const summary: Record<string, number> = {};
      for (const s of ALL_SCENARIOS) {
        summary[s.flowFamily] = (summary[s.flowFamily] || 0) + 1;
      }
      expect(summary.counselor).toBe(48);
      expect(summary.essay).toBe(20);
      expect(summary.schoolList).toBe(8);
      expect(summary.deadlines).toBe(10);
      expect(summary.onboarding).toBe(8);
    });
  });
});
