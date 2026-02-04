import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IndiaApplicationService } from '../IndiaApplicationService';

const supabaseMocks = vi.hoisted(() => {
  const single = vi.fn();
  const eq = vi.fn(() => ({ single }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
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

describe('IndiaApplicationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getSchoolRequirements', () => {
    it('should return requirements when school exists', async () => {
      supabaseMocks.single.mockResolvedValue({
        data: { id: 'school-1', name: 'Test University', type: 'private', admissions_rate: 0.4 },
        error: null,
      });

      const result = await IndiaApplicationService.getSchoolRequirements('school-1');
      expect(result).not.toBeNull();
      expect(result?.schoolName).toBe('Test University');
      expect(result?.internationalSection.required).toBe(true);
    });

    it('should return null when school is not found', async () => {
      supabaseMocks.single.mockResolvedValue({
        data: null,
        error: { message: 'not found' },
      });

      const result = await IndiaApplicationService.getSchoolRequirements('missing');
      expect(result).toBeNull();
    });
  });

  describe('getCommonAppInternationalSection', () => {
    it('should include required sections and tips', () => {
      const result = IndiaApplicationService.getCommonAppInternationalSection();
      expect(result.sections.length).toBeGreaterThan(0);
      expect(result.sections[0].required).toBe(true);
      expect(result.tips.length).toBeGreaterThan(0);
    });
  });

  describe('validateApplicationCompleteness', () => {
    it('should identify missing required items', () => {
      const checklist = IndiaApplicationService.getApplicationChecklist('school-1');
      const partial = checklist.map(item =>
        item.item === 'Complete Common App profile'
          ? { ...item, status: 'completed' }
          : item
      );

      const result = IndiaApplicationService.validateApplicationCompleteness(partial);
      expect(result.isComplete).toBe(false);
      expect(result.missingItems.length).toBeGreaterThan(0);
    });

    it('should return complete when all required items are completed', () => {
      const checklist = IndiaApplicationService.getApplicationChecklist('school-1').map(item => ({
        ...item,
        status: 'completed',
      }));

      const result = IndiaApplicationService.validateApplicationCompleteness(checklist);
      expect(result.isComplete).toBe(true);
      expect(result.missingItems).toEqual([]);
      expect(result.completionPercentage).toBe(100);
    });
  });
});
