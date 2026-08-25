/**
 * ContextAssemblerService Unit Tests
 *
 * Tests that the assembler correctly maps PathWiz Supabase rows
 * to the CounselorClientContext contract shape.
 *
 * Supabase is fully mocked — no network, no DB.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// ============================================
// SUPABASE MOCK (chainable query builder)
// ============================================

const mockSupabase = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const single = vi.fn();
  const limit = vi.fn(() => ({ maybeSingle }));
  const order = vi.fn(() => ({ limit, maybeSingle }));
  const inFn = vi.fn(() => ({ order }));
  const eq = vi.fn(() => ({ order, maybeSingle, single, limit }));
  const select = vi.fn(() => ({ eq, single, maybeSingle, order, limit, in: inFn }));
  const from = vi.fn(() => ({ select }));

  return { from, select, eq, single, maybeSingle, order, limit, inFn };
});

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: mockSupabase.from,
  },
}));

// Mock import.meta.env
vi.stubEnv('VITE_USE_MOCK_COUNSELOR_CONTEXT', 'false');

// ============================================
// IMPORT AFTER MOCKS
// ============================================

import { ContextAssemblerService } from '../ContextAssemblerService';
import type { CounselorClientContext } from '../contracts/CounselorContract';

// ============================================
// FIXTURES
// ============================================

const mockUserRow = {
  id: 'user-123',
  grade: 11,
  gpa_range: [3.5, 4.0],
  sat_score: [1350, 1450],
  act_score: null,
  test_type: 'SAT',
  state: 'California',
  residency_country: 'US',
  major_interests: ['Computer Science', 'Data Science'],
  budget: 50000,
  first_generation: false,
  international_status: false,
  education_system: 'US',
  disability_status: false,
  iep_active: false,
  accommodations: null,
  updated_at: '2026-02-08T00:00:00Z',
  last_active_at: '2026-02-08T12:00:00Z',
};

const mockListSchools = [
  { id: '1', school_name: 'Stanford', category: 'reach', status: 'draft', deadline: '2026-03-01', deadline_type: 'RD', college_lists: { user_id: 'user-123' } },
  { id: '2', school_name: 'UC Berkeley', category: 'match', status: 'submitted', deadline: '2025-11-30', deadline_type: 'RD', college_lists: { user_id: 'user-123' } },
  { id: '3', school_name: 'UC Davis', category: 'safety', status: 'draft', deadline: '2026-03-15', deadline_type: 'RD', college_lists: { user_id: 'user-123' } },
];

const mockEssays = [
  { id: 'e1', school_name: 'Common App', prompt: 'Personal Statement', content: 'Some draft text here with enough words', word_count: 320, status: 'draft', updated_at: '2026-02-07T00:00:00Z' },
];

// ============================================
// TESTS
// ============================================

describe('ContextAssemblerService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('assembleContext (mock mode)', () => {
    it('returns mock context when VITE_USE_MOCK_COUNSELOR_CONTEXT=true', async () => {
      vi.stubEnv('VITE_USE_MOCK_COUNSELOR_CONTEXT', 'true');

      const ctx = await ContextAssemblerService.assembleContext('user-123');

      expect(ctx.studentContext).toBeDefined();
      expect(ctx.studentContext.grade).toBe(11);
      expect(ctx.applicationState).toBeDefined();
      expect(ctx.applicationState.totalApplications).toBeGreaterThan(0);

      // Restore
      vi.stubEnv('VITE_USE_MOCK_COUNSELOR_CONTEXT', 'false');
    });
  });

  describe('assembleContext (real fetch)', () => {
    it('assembles full context from Supabase data', async () => {
      // Setup: profile fetch
      let fromCallCount = 0;
      mockSupabase.from.mockImplementation((table: string) => {
        fromCallCount++;
        if (table === 'users') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn().mockResolvedValue({ data: mockUserRow, error: null }),
              })),
            })),
          };
        }
        if (table === 'list_schools') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                data: mockListSchools,
                error: null,
              })),
            })),
          };
        }
        if (table === 'essays') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                in: vi.fn(() => ({
                  order: vi.fn(() => ({
                    limit: vi.fn().mockResolvedValue({ data: mockEssays, error: null }),
                  })),
                })),
              })),
            })),
          };
        }
        // Fallback
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              order: vi.fn(() => ({
                limit: vi.fn(() => ({
                  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                })),
              })),
            })),
          })),
        };
      });

      const ctx = await ContextAssemblerService.assembleContext('user-123');

      // Verify structure
      expect(ctx).toHaveProperty('studentContext');
      expect(ctx).toHaveProperty('applicationState');
    });
  });

  describe('contract shape validation', () => {
    it('mock context matches CounselorClientContext interface', async () => {
      vi.stubEnv('VITE_USE_MOCK_COUNSELOR_CONTEXT', 'true');

      const ctx: CounselorClientContext = await ContextAssemblerService.assembleContext('user-123');

      // StudentContext
      expect(ctx.studentContext.grade).toBeGreaterThanOrEqual(9);
      expect(ctx.studentContext.grade).toBeLessThanOrEqual(12);
      expect(['freshman', 'sophomore', 'junior', 'senior']).toContain(ctx.studentContext.gradeLevel);
      expect(typeof ctx.studentContext.firstGeneration).toBe('boolean');
      expect(typeof ctx.studentContext.internationalStatus).toBe('boolean');
      expect(typeof ctx.studentContext.disabilityStatus).toBe('boolean');
      expect(typeof ctx.studentContext.iepActive).toBe('boolean');
      expect(Array.isArray(ctx.studentContext.majorInterests)).toBe(true);

      // ApplicationState
      expect(typeof ctx.applicationState.totalApplications).toBe('number');
      expect(typeof ctx.applicationState.submittedCount).toBe('number');
      expect(typeof ctx.applicationState.reachCount).toBe('number');
      expect(typeof ctx.applicationState.matchCount).toBe('number');
      expect(typeof ctx.applicationState.safetyCount).toBe('number');
      expect(typeof ctx.applicationState.portfolioBalanceScore).toBe('number');
      expect(Array.isArray(ctx.applicationState.upcomingDeadlines)).toBe(true);
      expect(Array.isArray(ctx.applicationState.essaysInProgress)).toBe(true);

      // Deadline shape
      if (ctx.applicationState.upcomingDeadlines.length > 0) {
        const d = ctx.applicationState.upcomingDeadlines[0];
        expect(typeof d.school).toBe('string');
        expect(typeof d.date).toBe('string');
        expect(typeof d.type).toBe('string');
      }

      // Essay shape
      if (ctx.applicationState.essaysInProgress.length > 0) {
        const e = ctx.applicationState.essaysInProgress[0];
        expect(typeof e.school).toBe('string');
        expect(typeof e.prompt).toBe('string');
        expect(typeof e.wordCount).toBe('number');
      }

      // BehavioralSignals (optional)
      if (ctx.behavioralSignals) {
        expect(typeof ctx.behavioralSignals.lastActiveAt).toBe('string');
        expect(['high', 'medium', 'low']).toContain(ctx.behavioralSignals.engagementLevel);
      }

      vi.stubEnv('VITE_USE_MOCK_COUNSELOR_CONTEXT', 'false');
    });
  });

  // ============================================
  // V2 ENRICHED CONTEXT TESTS
  // ============================================

  describe('enriched context (V2 fetchers)', () => {
    // Helper: set up comprehensive mock routing for both V1 and V2 queries
    function setupFullMock(options: {
      userGoals?: any[] | null;
      userGoalsError?: any;
      scholarshipApps?: any[] | null;
      scholarshipError?: any;
      behavioralProfile?: any;
      behavioralProfileError?: any;
      listSchoolsV2?: any[] | null;
      listSchoolsV2Error?: any;
    } = {}) {
      // Track which select columns are requested per table
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'users') {
          return {
            select: vi.fn((cols: string) => {
              // V2: behavioral_profile fetch
              if (cols && cols.includes('behavioral_profile')) {
                return {
                  eq: vi.fn(() => ({
                    maybeSingle: vi.fn().mockResolvedValue({
                      data: options.behavioralProfileError
                        ? null
                        : options.behavioralProfile !== undefined
                          ? { behavioral_profile: options.behavioralProfile }
                          : null,
                      error: options.behavioralProfileError ?? null,
                    }),
                  })),
                };
              }
              // V1: profile fetch (select '*') or behavioral signals (select 'updated_at, last_active_at')
              return {
                eq: vi.fn(() => ({
                  maybeSingle: vi.fn().mockResolvedValue({ data: mockUserRow, error: null }),
                  order: vi.fn(() => ({
                    limit: vi.fn(() => ({
                      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                    })),
                  })),
                })),
              };
            }),
          };
        }
        if (table === 'list_schools') {
          return {
            select: vi.fn((cols: string) => {
              // Canonical portfolio fetch includes fit_score columns
              if (cols && cols.includes('fit_score')) {
                return {
                  eq: vi.fn().mockResolvedValue({
                    data: options.listSchoolsV2Error ? null : (options.listSchoolsV2 ?? mockListSchools),
                    error: options.listSchoolsV2Error ?? null,
                  }),
                };
              }
              // V1: application state fetch
              return {
                eq: vi.fn().mockResolvedValue({
                  data: mockListSchools,
                  error: null,
                }),
              };
            }),
          };
        }
        if (table === 'essays') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                in: vi.fn(() => ({
                  order: vi.fn(() => ({
                    limit: vi.fn().mockResolvedValue({ data: mockEssays, error: null }),
                  })),
                })),
                order: vi.fn(() => ({
                  limit: vi.fn(() => ({
                    maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                  })),
                })),
              })),
            })),
          };
        }
        if (table === 'user_goals') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn().mockResolvedValue({
                data: options.userGoalsError ? null : (options.userGoals ?? null),
                error: options.userGoalsError ?? null,
              }),
            })),
          };
        }
        if (table === 'scholarship_applications') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                order: vi.fn().mockResolvedValue({
                  data: options.scholarshipError ? null : (options.scholarshipApps ?? null),
                  error: options.scholarshipError ?? null,
                }),
              })),
            })),
          };
        }
        // Fallback
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
            })),
          })),
        };
      });
    }

    // ── Test 1: REGRESSION — all V2 fetchers fail, V1 still correct ──

    it('V1 fields are correct even when all V2 fetchers fail', async () => {
      setupFullMock({
        userGoalsError: { message: 'fail' },
        scholarshipError: { message: 'fail' },
        behavioralProfileError: { message: 'fail' },
      });

      const ctx = await ContextAssemblerService.assembleContext('user-123');

      // V1 fields intact
      expect(ctx.studentContext).toBeDefined();
      expect(ctx.studentContext.grade).toBe(11);
      expect(ctx.studentContext.state).toBe('California');
      expect(ctx.applicationState).toBeDefined();
      expect(ctx.applicationState.totalApplications).toBe(3);

      // Optional V2 fields fail gracefully
      expect(ctx.explorationContext).toBeUndefined();
      // Matching now derives from canonical school portfolio and should still exist
      expect(ctx.matchingIntelligence).toBeDefined();
      expect(ctx.goalProgress).toBeUndefined();
      expect(ctx.scholarshipContext).toBeUndefined();
      expect(ctx.graphSummary).toBeUndefined();
    });

    // ── Test 2: ISOLATION — one V2 fetcher fails, others succeed ─────

    it('partial V2 population when one fetcher fails', async () => {
      setupFullMock({
        userGoals: [
          { id: 'g1', user_id: 'user-123', target_school_name: 'MIT', priority: 'reach', status: 'active', progress: { completionPercentage: 40 }, action_plan: { items: [{ title: 'Finish essay' }] }, updated_at: new Date().toISOString() },
        ],
        scholarshipError: { message: 'network error' }, // This one fails
        behavioralProfile: {
          engagementScore: 72,
          topicsDiscussed: ['essays', 'testing'],
          procrastinationSignals: [],
          nudgePreference: 'gentle',
          interactionCount: 5,
        },
      });

      const ctx = await ContextAssemblerService.assembleContext('user-123');

      // goalProgress should be populated
      expect(ctx.goalProgress).toBeDefined();
      expect(ctx.goalProgress?.activeGoals).toHaveLength(1);
      expect(ctx.goalProgress?.activeGoals[0].title).toBe('MIT');

      // scholarshipContext should be undefined (failed)
      expect(ctx.scholarshipContext).toBeUndefined();

      // graphSummary should be populated
      expect(ctx.graphSummary).toBeDefined();
      expect(ctx.graphSummary?.engagementScore).toBe(72);
      expect(ctx.graphSummary?.nudgePreference).toBe('gentle');
    });

    // ── Test 3: HAPPY PATH — all V2 fetchers succeed ─────────────────

    it('all V2 fields populated when all fetchers succeed', async () => {
      setupFullMock({
        userGoals: [
          { id: 'g1', user_id: 'user-123', target_school_name: 'Stanford', priority: 'reach', status: 'active', progress: { completionPercentage: 60 }, action_plan: { items: [{ title: 'Schedule visit' }] }, updated_at: new Date().toISOString() },
          { id: 'g2', user_id: 'user-123', target_school_name: 'MIT', priority: 'reach', status: 'completed', progress: { completionPercentage: 100 }, action_plan: { items: [] }, updated_at: new Date().toISOString() },
        ],
        scholarshipApps: [
          { id: 's1', scholarship_name: 'STEM Award', amount: 10000, deadline: '2026-04-01', match_score: 90, status: 'pending' },
          { id: 's2', scholarship_name: 'Community Grant', amount: 5000, deadline: '2026-03-15', match_score: 75, status: 'pending' },
        ],
        behavioralProfile: {
          engagementScore: 85,
          lastCounselorAt: '2026-02-09T10:00:00Z',
          topicsDiscussed: ['school research', 'essay strategy'],
          procrastinationSignals: ['delayed essay start'],
          nudgePreference: 'direct',
          interactionCount: 15,
        },
        listSchoolsV2: [
          { id: '1', school_id: 'stanford-001', school_name: 'Stanford', category: 'reach', fit_score: 78, dimension_scores: { academic: 70, financial: 60 }, deal_breakers: [], smart_explanation: 'Strong STEM fit', median_earnings_10yr: 120000, college_lists: { user_id: 'user-123' } },
          { id: '2', school_id: 'mit-001', school_name: 'MIT', category: 'reach', fit_score: 82, dimension_scores: { academic: 75, financial: 55 }, deal_breakers: [], smart_explanation: 'Top CS program', median_earnings_10yr: 130000, college_lists: { user_id: 'user-123' } },
        ],
      });

      const ctx = await ContextAssemblerService.assembleContext('user-123');

      // goalProgress
      expect(ctx.goalProgress).toBeDefined();
      expect(ctx.goalProgress?.activeGoals).toHaveLength(1);
      expect(ctx.goalProgress?.completedGoalCount).toBe(1);
      expect(ctx.goalProgress?.overallProgress).toBe(50); // 1 of 2 completed

      // scholarshipContext
      expect(ctx.scholarshipContext).toBeDefined();
      expect(ctx.scholarshipContext?.matchedCount).toBe(2);
      expect(ctx.scholarshipContext?.totalPotentialAid).toBe(15000);
      expect(ctx.scholarshipContext?.topMatches).toHaveLength(2);

      // graphSummary
      expect(ctx.graphSummary).toBeDefined();
      expect(ctx.graphSummary?.engagementScore).toBe(85);
      expect(ctx.graphSummary?.nudgePreference).toBe('direct');
      expect(ctx.graphSummary?.interactionCount).toBe(15);

      // matchingIntelligence
      expect(ctx.matchingIntelligence).toBeDefined();
      expect(ctx.matchingIntelligence?.topSchools).toHaveLength(2);
      expect(ctx.matchingIntelligence?.topSchools[0].schoolName).toBe('MIT'); // sorted by fitScore desc
      expect(ctx.matchingIntelligence?.portfolioGrade).toBeDefined();

      // Workstream 3/4: reverseEngineeringSnapshot, contextFreshness
      expect(ctx.reverseEngineeringSnapshot).toBeDefined();
      expect(ctx.reverseEngineeringSnapshot?.nextActions).toBeDefined();
      expect(ctx.reverseEngineeringSnapshot?.confidence).toMatch(/^(high|medium|low)$/);
      expect(ctx.contextFreshness).toBeDefined();
      expect(ctx.contextFreshness?.lastProfileUpdateAt).toBeDefined();
      expect(typeof ctx.contextFreshness?.isStale).toBe('boolean');
    });

    // ── Test 4: SNAPSHOT REGRESSION — V1 fields unchanged ────────────

    it('original 4 fetchers produce identical output shape as before V2', async () => {
      setupFullMock(); // No V2 data — all return null/undefined

      const ctx = await ContextAssemblerService.assembleContext('user-123');

      // V1 StudentContext shape
      expect(ctx.studentContext).toMatchObject({
        grade: 11,
        gradeLevel: 'junior',
        gpaRange: [3.5, 4.0],
        testType: 'SAT',
        state: 'California',
        residencyCountry: 'US',
        majorInterests: ['Computer Science', 'Data Science'],
        budget: 50000,
        firstGeneration: false,
        internationalStatus: false,
        educationSystem: 'US',
        disabilityStatus: false,
        iepActive: false,
      });

      // V1 ApplicationState shape
      expect(ctx.applicationState.totalApplications).toBe(3);
      expect(ctx.applicationState.reachCount).toBe(1);
      expect(ctx.applicationState.matchCount).toBe(1);
      expect(ctx.applicationState.safetyCount).toBe(1);
      expect(Array.isArray(ctx.applicationState.essaysInProgress)).toBe(true);
      expect(Array.isArray(ctx.applicationState.upcomingDeadlines)).toBe(true);

      // Optional V2 fields without data
      expect(ctx.explorationContext).toBeUndefined();
      // Matching derives from canonical school portfolio
      expect(ctx.matchingIntelligence).toBeDefined();
      expect(ctx.matchingIntelligence?.topSchools).toHaveLength(3);
      expect(ctx.goalProgress).toBeUndefined();
      expect(ctx.scholarshipContext).toBeUndefined();
      expect(ctx.graphSummary).toBeUndefined();
    });
  });
});
