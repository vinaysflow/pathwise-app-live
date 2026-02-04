import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IndiaScholarshipService } from '../IndiaScholarshipService';

const supabaseMocks = vi.hoisted(() => {
  const order = vi.fn();
  const or = vi.fn(() => ({ order }));
  const eq = vi.fn(() => ({ or }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { order, from };
});

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: supabaseMocks.from,
  },
}));

vi.mock('../../../utils/monitoring', () => ({
  logError: vi.fn(),
}));

describe('IndiaScholarshipService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return default scholarships on fetch error', async () => {
    supabaseMocks.order.mockResolvedValue({ data: null, error: { message: 'fail' } });
    const result = await IndiaScholarshipService.getIndiaScholarships();
    expect(result.length).toBeGreaterThan(0);
    expect(result.some(item => item.specifically_for_india)).toBe(true);
  });

  it('should return scholarships from database when available', async () => {
    supabaseMocks.order.mockResolvedValue({
      data: [
        {
          id: 'sch-1',
          name: 'Test Scholarship',
          organization: 'Test Org',
          amount_min: 1000,
          amount_max: 5000,
          deadline: null,
          application_opens: null,
          eligibility_criteria: { citizenship: ['India'], academic_requirements: [], other: [] },
          requirements: [],
          essay_required: false,
          estimated_hours: 2,
          effort_level: 'low',
          categories: [],
          scholarship_type: 'foundation',
          description: 'Test',
          website_url: 'https://example.com',
          for_international_students: true,
          specifically_for_india: true,
        },
      ],
      error: null,
    });

    const result = await IndiaScholarshipService.getIndiaScholarships();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Test Scholarship');
  });
});
