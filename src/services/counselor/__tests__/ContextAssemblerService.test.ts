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
});
