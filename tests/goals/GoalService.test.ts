/**
 * Unit Tests for GoalService
 * Tests CRUD operations, guest mode, and error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GoalService } from '../../src/services/goals/GoalService';
import { StorageHelper } from '../../src/utils/storage';
import type { StudentGoal } from '../../src/types/GoalTypes';

// Mock Supabase
vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn()
        }))
      })),
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({
            ascending: vi.fn()
          }))
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn()
          }))
        }))
      })),
      delete: vi.fn(() => ({
        eq: vi.fn()
      }))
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
  beforeEach(() => {
    vi.clearAllMocks();
    // Clear localStorage mock
    (StorageHelper.load as any).mockReturnValue(null);
    (StorageHelper.save as any).mockReturnValue(true);
  });

  describe('createGoal', () => {
    it('should create goal for guest user in localStorage', async () => {
      const goalData = {
        targetSchoolName: 'MIT',
        targetMajor: 'Computer Science',
        priority: 'dream' as const,
        gradeWhenSet: '11th',
        country: 'US' as const,
        isPrimary: true,
        isLocked: false
      };

      const result = await GoalService.createGoal('guest', goalData);

      expect(result).toBeTruthy();
      expect(result?.id).toContain('guest-');
      expect(result?.targetSchoolName).toBe('MIT');
      expect(StorageHelper.save).toHaveBeenCalledWith('goals', expect.any(Array));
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

      const result = await GoalService.createGoal('guest', goalData);

      expect(result).toBeNull();
    });
  });

  describe('getGoals', () => {
    it('should load goals from localStorage for guest user', async () => {
      const mockGoals = [
        {
          id: 'guest-1',
          userId: 'guest',
          targetSchoolName: 'MIT',
          priority: 'dream',
          gradeWhenSet: '11th',
          country: 'US',
          isPrimary: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          version: 1
        }
      ];

      (StorageHelper.load as any).mockReturnValue(mockGoals);

      const result = await GoalService.getGoals('guest');

      expect(result).toHaveLength(1);
      expect(result[0].targetSchoolName).toBe('MIT');
      expect(StorageHelper.load).toHaveBeenCalledWith('goals');
    });

    it('should return empty array if no goals found', async () => {
      (StorageHelper.load as any).mockReturnValue(null);

      const result = await GoalService.getGoals('guest');

      expect(result).toHaveLength(0);
    });
  });

  describe('getGoalById', () => {
    it('should load guest goal from localStorage', async () => {
      const mockGoal = {
        id: 'guest-123',
        userId: 'guest',
        targetSchoolName: 'MIT',
        priority: 'dream',
        gradeWhenSet: '11th',
        country: 'US',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1
      };

      (StorageHelper.load as any).mockReturnValue([mockGoal]);

      const result = await GoalService.getGoalById('guest-123');

      expect(result).toBeTruthy();
      expect(result?.id).toBe('guest-123');
      expect(result?.targetSchoolName).toBe('MIT');
    });

    it('should return null if goal not found', async () => {
      (StorageHelper.load as any).mockReturnValue([]);

      const result = await GoalService.getGoalById('guest-999');

      expect(result).toBeNull();
    });
  });

  describe('updateGoal', () => {
    it('should update guest goal in localStorage', async () => {
      const existingGoal = {
        id: 'guest-123',
        userId: 'guest',
        targetSchoolName: 'MIT',
        priority: 'dream',
        gradeWhenSet: '11th',
        country: 'US',
        progress: { completionPercentage: 50 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1
      };

      (StorageHelper.load as any).mockReturnValue([existingGoal]);

      const updates = {
        progress: { completionPercentage: 75 }
      };

      const result = await GoalService.updateGoal('guest-123', updates);

      expect(result).toBeTruthy();
      expect(result?.progress?.completionPercentage).toBe(75);
      expect(StorageHelper.save).toHaveBeenCalled();
    });

    it('should return null if goal is locked', async () => {
      const lockedGoal = {
        id: 'guest-123',
        userId: 'guest',
        targetSchoolName: 'MIT',
        isLocked: true,
        gradeWhenSet: '11th',
        country: 'India',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1
      };

      (StorageHelper.load as any).mockReturnValue([lockedGoal]);

      const result = await GoalService.updateGoal('guest-123', { priority: 'target' });

      expect(result).toBeNull();
    });
  });
});
