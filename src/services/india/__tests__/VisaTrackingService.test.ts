import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VisaTrackingService } from '../VisaTrackingService';

const supabaseMocks = vi.hoisted(() => {
  const single = vi.fn();
  const limit = vi.fn(() => ({ single }));
  const order = vi.fn(() => ({ limit }));
  const eq = vi.fn(() => ({ order }));
  const select = vi.fn(() => ({ eq }));

  const updateEq = vi.fn(() => ({ select: vi.fn(() => ({ single })) }));
  const update = vi.fn(() => ({ eq: updateEq }));

  const insertSelect = vi.fn(() => ({ single }));
  const insert = vi.fn(() => ({ select: insertSelect }));

  const from = vi.fn(() => ({
    select,
    update,
    insert,
  }));

  return { single, from };
});

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: supabaseMocks.from,
  },
}));

vi.mock('../../../utils/monitoring', () => ({
  logError: vi.fn(),
}));

describe('VisaTrackingService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getVisaStatus', () => {
    it('should return null on fetch error', async () => {
      supabaseMocks.single.mockResolvedValueOnce({ data: null, error: { code: '500', message: 'fail' } });
      const result = await VisaTrackingService.getVisaStatus('user-1');
      expect(result).toBeNull();
    });
  });

  describe('upsertVisaStatus', () => {
    it('should update existing visa status', async () => {
      supabaseMocks.single
        .mockResolvedValueOnce({
          data: { id: 'visa-1', user_id: 'user-1', i20_status: 'requested' },
          error: null,
        })
        .mockResolvedValueOnce({
          data: { id: 'visa-1', user_id: 'user-1', i20_status: 'received' },
          error: null,
        });

      const result = await VisaTrackingService.upsertVisaStatus('user-1', {
        i20_status: 'received',
      });
      expect(result?.i20_status).toBe('received');
    });

    it('should create visa status when none exists', async () => {
      supabaseMocks.single
        .mockResolvedValueOnce({
          data: null,
          error: { code: 'PGRST116', message: 'No rows' },
        })
        .mockResolvedValueOnce({
          data: { id: 'visa-2', user_id: 'user-2', i20_status: 'requested' },
          error: null,
        });

      const result = await VisaTrackingService.upsertVisaStatus('user-2', {
        i20_status: 'requested',
      });
      expect(result?.id).toBe('visa-2');
    });
  });

  describe('requestI20', () => {
    it('should return true when request is successful', async () => {
      const spy = vi
        .spyOn(VisaTrackingService, 'upsertVisaStatus')
        .mockResolvedValueOnce({ id: 'visa-3' } as any);

      const result = await VisaTrackingService.requestI20('user-3', 'school-1', 'School Name');
      expect(result).toBe(true);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('getVisaTimeline', () => {
    it('should return timeline with current step', async () => {
      vi.spyOn(VisaTrackingService, 'getVisaStatus').mockResolvedValueOnce({
        id: 'visa-4',
        user_id: 'user-4',
        sevis_id: null,
        i20_status: 'requested',
        i20_request_date: new Date().toISOString(),
        i20_issue_date: null,
        i20_receive_date: null,
        visa_status: 'not_applied',
        visa_application_date: null,
        visa_interview_date: null,
        visa_decision_date: null,
        school_id: null,
        school_name: null,
        financial_docs_submitted: false,
        financial_docs_date: null,
        notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      const timeline = await VisaTrackingService.getVisaTimeline('user-4', '2026-09-01T00:00:00Z');
      expect(timeline?.currentStep).toMatch(/Waiting for I-20/i);
      expect(timeline?.nextSteps.length).toBeGreaterThan(0);
    });
  });

  describe('getSEVISInfo', () => {
    it('should return null when no SEVIS ID exists', async () => {
      vi.spyOn(VisaTrackingService, 'getVisaStatus').mockResolvedValueOnce({
        id: 'visa-5',
        user_id: 'user-5',
        sevis_id: null,
      } as any);

      const result = await VisaTrackingService.getSEVISInfo('user-5');
      expect(result).toBeNull();
    });
  });
});
