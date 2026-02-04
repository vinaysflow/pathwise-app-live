/**
 * Unit Tests for GoalService
 * Tests CRUD operations and error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GoalService } from '../../src/services/goals/GoalService';
import { StorageHelper } from '../../src/utils/storage';
import type { StudentGoal } from '../../src/types/GoalTypes';

const supabaseMocks = vi.hoisted(() => {
  const single = vi.fn();
  const order = vi.fn();
  const eq = vi.fn(() => ({ order, single }));
  const select = vi.fn(() => ({ eq, single }));
  const insert = vi.fn(() => ({ select }));
  const update = vi.fn(() => ({ eq: vi.fn(() => ({ select, single })) }));
  const deleteFn = vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null, data: null }) }));

  return {
    single,
    order,
    eq,
    select,
    insert,
    update,
    deleteFn,
  };
});

// Mock Supabase
vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: supabaseMocks.insert,
      select: supabaseMocks.select,
      update: supabaseMocks.update,
      delete: supabaseMocks.deleteFn,
    }))
  }
}));

// Mock StorageHelper
vi.mock('../../src/utils/storage', () => ({
  StorageHelper: {
    load: vi.fn(),
    save: vi.fn()
  }
}));

describe('GoalService', () => {
  const testUserId = 'test-user-id';
  const mockGoalRow = {
    id: 'goal-1',
    user_id: testUserId,
    target_school_id: 'school-1',
    target_school_name: 'MIT',
    target_major: 'Computer Science',
    priority: 'dream',
    application_deadline: null,
    grade_when_set: '11th',
    country: 'US',
    is_locked: false,
    is_primary: true,
    requirements: null,
    gaps: null,
    action_plan: null,
    progress: null,
    previous_goal_id: null,
    version: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Clear localStorage mock
    (StorageHelper.load as any).mockReturnValue(null);
    (StorageHelper.save as any).mockReturnValue(true);
    supabaseMocks.single.mockResolvedValue({ data: mockGoalRow, error: null });
    supabaseMocks.order.mockResolvedValue({ data: [mockGoalRow], error: null });
  });

  describe('createGoal', () => {
    it('should create goal for authenticated user', async () => {
      const goalData = {
        targetSchoolName: 'MIT',
        targetMajor: 'Computer Science',
        priority: 'dream' as const,
        gradeWhenSet: '11th',
        country: 'US' as const,
        isPrimary: true,
        isLocked: false
      };

      const result = await GoalService.createGoal(testUserId, goalData);

      expect(result).toBeTruthy();
      expect(result?.targetSchoolName).toBe('MIT');
    });

    it('should return null if userId is missing', async () => {
      const goalData = {
        targetSchoolName: 'MIT',
        targetMajor: 'Computer Science',
        priority: 'dream' as const,
        gradeWhenSet: '11th',
        country: 'US' as const
      };

      const result = await GoalService.createGoal('', goalData);

      expect(result).toBeNull();
    });

    it('should return null if targetSchoolName is missing', async () => {
      const goalData = {
        targetSchoolName: '',
        targetMajor: 'Computer Science',
        priority: 'dream' as const,
        gradeWhenSet: '11th',
        country: 'US' as const
      };

      const result = await GoalService.createGoal(testUserId, goalData);

      expect(result).toBeNull();
    });
  });

  describe('getGoals', () => {
    it('should load goals from Supabase', async () => {
      supabaseMocks.order.mockResolvedValueOnce({ data: [mockGoalRow], error: null });
      const result = await GoalService.getGoals(testUserId);

      expect(result).toHaveLength(1);
      expect(result[0].targetSchoolName).toBe('MIT');
    });

    it('should return empty array if no goals found', async () => {
      supabaseMocks.order.mockResolvedValueOnce({ data: [], error: null });
      const result = await GoalService.getGoals(testUserId);

      expect(result).toHaveLength(0);
    });
  });

  describe('getGoalById', () => {
    it('should load goal by ID', async () => {
      supabaseMocks.single.mockResolvedValueOnce({ data: mockGoalRow, error: null });
      const result = await GoalService.getGoalById('goal-1');

      expect(result).toBeTruthy();
      expect(result?.id).toBe('goal-1');
      expect(result?.targetSchoolName).toBe('MIT');
    });

    it('should return null if goal not found', async () => {
      supabaseMocks.single.mockResolvedValueOnce({ data: null, error: null });
      const result = await GoalService.getGoalById('goal-999');

      expect(result).toBeNull();
    });
  });

  describe('updateGoal', () => {
    it('should update goal', async () => {
      supabaseMocks.single
        .mockResolvedValueOnce({ data: mockGoalRow, error: null })
        .mockResolvedValueOnce({
          data: { ...mockGoalRow, progress: JSON.stringify({ completionPercentage: 75 }) },
          error: null,
        });

      const updates = { progress: { completionPercentage: 75 } };
      const result = await GoalService.updateGoal('goal-1', updates);

      expect(result).toBeTruthy();
      expect(result?.progress?.completionPercentage).toBe(75);
    });

    it('should return null if goal is locked', async () => {
      supabaseMocks.single.mockResolvedValueOnce({
        data: { ...mockGoalRow, is_locked: true },
        error: null,
      });
      const result = await GoalService.updateGoal('goal-1', { priority: 'target' });

      expect(result).toBeNull();
    });
  });
});
