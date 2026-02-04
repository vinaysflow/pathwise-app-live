import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { StudentGoal } from '../../../types/GoalTypes';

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

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: supabaseMocks.insert,
      select: supabaseMocks.select,
      update: supabaseMocks.update,
      delete: supabaseMocks.deleteFn,
    })),
  },
}));

vi.mock('../../../utils/monitoring', () => ({
  logError: vi.fn(),
}));

import { GoalService } from '../GoalService';
import { GoalReengineeringService } from '../GoalReengineeringService';

describe('GoalService', () => {
  const baseGoal: Omit<StudentGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'version'> = {
    targetSchoolId: 'school-1',
    targetSchoolName: 'Test University',
    targetMajor: 'Computer Science',
    priority: 'target',
    gradeWhenSet: '11th',
    country: 'US',
    isLocked: false,
    isPrimary: true,
  };
  const testUserId = 'test-user-id';
  const mockGoalRow = {
    id: 'goal-1',
    user_id: testUserId,
    target_school_id: baseGoal.targetSchoolId,
    target_school_name: baseGoal.targetSchoolName,
    target_major: baseGoal.targetMajor,
    priority: baseGoal.priority,
    application_deadline: null,
    grade_when_set: baseGoal.gradeWhenSet,
    country: baseGoal.country,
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
    localStorage.clear();
    vi.clearAllMocks();
    supabaseMocks.single.mockResolvedValue({ data: mockGoalRow, error: null });
    supabaseMocks.order.mockResolvedValue({ data: [mockGoalRow], error: null });
  });

  describe('saveGoal (mapped to createGoal/updateGoal)', () => {
    it('should save a new goal via Supabase', async () => {
      const result = await GoalService.createGoal(testUserId, baseGoal);
      expect(result).toBeTruthy();
      const stored = await GoalService.getGoals(testUserId);
      expect(stored).toHaveLength(1);
      expect(stored[0].targetSchoolName).toBe('Test University');
    });

    it('should update an existing goal', async () => {
      supabaseMocks.single
        .mockResolvedValueOnce({ data: mockGoalRow, error: null })
        .mockResolvedValueOnce({
          data: { ...mockGoalRow, target_school_name: 'Updated University' },
          error: null,
        });

      const updated = await GoalService.updateGoal('goal-1', {
        targetSchoolName: 'Updated University',
      });
      expect(updated?.targetSchoolName).toBe('Updated University');
    });

    it('should validate required fields before saving', async () => {
      const result = await GoalService.createGoal(testUserId, {
        ...baseGoal,
        targetSchoolName: '',
      });
      expect(result).toBeNull();
    });

    it('should handle school with missing data gracefully', async () => {
      const result = await GoalService.createGoal(testUserId, {
        ...baseGoal,
        targetSchoolId: undefined,
      });
      expect(result).toBeTruthy();
    });
  });

  describe('getGoals', () => {
    it('should return all saved goals', async () => {
      supabaseMocks.order.mockResolvedValueOnce({
        data: [mockGoalRow, { ...mockGoalRow, id: 'goal-2' }],
        error: null,
      });
      const goals = await GoalService.getGoals(testUserId);
      expect(goals).toHaveLength(2);
    });

    it('should return empty array when no goals exist', async () => {
      supabaseMocks.order.mockResolvedValueOnce({ data: [], error: null });
      const goals = await GoalService.getGoals(testUserId);
      expect(goals).toEqual([]);
    });

    it('should return empty array when fetch fails', async () => {
      supabaseMocks.order.mockResolvedValueOnce({
        data: null,
        error: { message: 'Failed to load goals' },
      });
      const goals = await GoalService.getGoals(testUserId);
      expect(goals).toEqual([]);
    });
  });

  describe('deleteGoal', () => {
    it('should remove goal by ID', async () => {
      const result = await GoalService.deleteGoal('goal-123');
      expect(result).toBe(true);
    });

    it('should not throw if goal does not exist', async () => {
      const result = await GoalService.deleteGoal('missing-goal');
      expect(result).toBe(true);
    });
  });

  describe('updateGoalProgress (mapped to trackProgress + updateGoal)', () => {
    it('should update progress percentage', async () => {
      const created = {
        id: 'goal-1',
        userId: testUserId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        ...baseGoal,
        actionPlan: {
          items: [
            { id: 'item-1', category: 'academic', task: 'Task 1', description: 'Desc', priority: 'high', estimatedHours: 2, gradeLevel: '11th', completed: true },
            { id: 'item-2', category: 'test-prep', task: 'Task 2', description: 'Desc', priority: 'medium', estimatedHours: 2, gradeLevel: '11th', completed: false },
          ],
          confidence: 80,
          source: 'data-driven',
        },
        progress: {
          milestonesCompleted: [],
          lastUpdated: new Date().toISOString(),
          completionPercentage: 0,
        }
      };

      const progress = GoalReengineeringService.trackProgress(created, { grade: '11th' });
      supabaseMocks.single
        .mockResolvedValueOnce({ data: mockGoalRow, error: null })
        .mockResolvedValueOnce({
          data: { ...mockGoalRow, progress: JSON.stringify(progress) },
          error: null,
        });
      const updated = await GoalService.updateGoal(created.id, { progress });

      expect(updated?.progress?.completionPercentage).toBe(50);
    });

    it('should update milestones completion', async () => {
      const created = {
        id: 'goal-1',
        userId: testUserId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        ...baseGoal,
        actionPlan: {
          items: [
            { id: 'item-1', category: 'academic', task: 'Task 1', description: 'Desc', priority: 'high', estimatedHours: 2, gradeLevel: '11th', completed: true },
          ],
          confidence: 80,
          source: 'data-driven',
        }
      };

      const progress = GoalReengineeringService.trackProgress(created, { grade: '11th' });
      supabaseMocks.single
        .mockResolvedValueOnce({ data: mockGoalRow, error: null })
        .mockResolvedValueOnce({
          data: { ...mockGoalRow, progress: JSON.stringify(progress) },
          error: null,
        });
      const updated = await GoalService.updateGoal(created.id, { progress });

      expect(updated?.progress?.milestonesCompleted).toContain('item-1');
    });

    it('should recalculate overall progress from milestones', async () => {
      const created = {
        id: 'goal-1',
        userId: testUserId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        ...baseGoal,
        actionPlan: {
          items: [
            { id: 'item-1', category: 'academic', task: 'Task 1', description: 'Desc', priority: 'high', estimatedHours: 2, gradeLevel: '11th', completed: true },
            { id: 'item-2', category: 'test-prep', task: 'Task 2', description: 'Desc', priority: 'high', estimatedHours: 2, gradeLevel: '11th', completed: true },
            { id: 'item-3', category: 'extracurricular', task: 'Task 3', description: 'Desc', priority: 'medium', estimatedHours: 2, gradeLevel: '11th', completed: false },
          ],
          confidence: 80,
          source: 'data-driven',
        }
      };

      const progress = GoalReengineeringService.trackProgress(created, { grade: '11th' });
      supabaseMocks.single
        .mockResolvedValueOnce({ data: mockGoalRow, error: null })
        .mockResolvedValueOnce({
          data: { ...mockGoalRow, progress: JSON.stringify(progress) },
          error: null,
        });
      const updated = await GoalService.updateGoal(created.id, { progress });

      expect(updated?.progress?.completionPercentage).toBe(67);
    });
  });
});
