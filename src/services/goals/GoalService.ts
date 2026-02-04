/**
 * Goal Service
 * 
 * CRUD operations for user goals with validation and error handling.
 * Handles goal locking for India 11th graders.
 */

import { supabase } from '../../lib/supabase';
import { logError } from '../../utils/monitoring';
import { StorageHelper } from '../../utils/storage';
import type { StudentGoal } from '../../types/GoalTypes';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type { School } from '../../types/School.types';

/**
 * Goal Service
 */
export class GoalService {
  /**
   * Create a new goal
   */
  static async createGoal(
    userId: string,
    goalData: Omit<StudentGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'version'>
  ): Promise<StudentGoal | null> {
    try {
      // Input validation
      if (!userId) {
        // #region agent log
        fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalService.ts:createGoal',message:'Missing userId',data:{userId},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H6'})}).catch(()=>{});
        // #endregion
        logError(new Error('User ID is required'), {
          component: 'GoalService',
          action: 'createGoal'
        });
        return null;
      }

      if (!goalData.targetSchoolName) {
        // #region agent log
        fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalService.ts:createGoal',message:'Missing targetSchoolName',data:{hasTargetSchoolId:!!goalData.targetSchoolId,major:goalData.targetMajor},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H7'})}).catch(()=>{});
        // #endregion
        logError(new Error('Target school name is required'), {
          component: 'GoalService',
          action: 'createGoal'
        });
        return null;
      }

      // Check if user is guest (save to localStorage)
      const isGuest = userId === 'guest' || !userId || userId.includes('guest');
      
      if (isGuest) {
        // #region agent log
        fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalService.ts:createGoal',message:'Guest goal save',data:{userId,schoolName:goalData.targetSchoolName},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H8'})}).catch(()=>{});
        // #endregion
        return this.saveGoalLocally(userId, goalData);
      }

      // Authenticated user: Save to Supabase
      const { data, error } = await supabase
        .from('user_goals')
        .insert({
          user_id: userId,
          target_school_id: goalData.targetSchoolId,
          target_school_name: goalData.targetSchoolName,
          target_major: Array.isArray(goalData.targetMajor) 
            ? JSON.stringify(goalData.targetMajor) 
            : goalData.targetMajor,
          priority: goalData.priority,
          application_deadline: goalData.applicationDeadline,
          grade_when_set: goalData.gradeWhenSet,
          country: goalData.country,
          is_locked: goalData.isLocked || false,
          is_primary: goalData.isPrimary || false,
          requirements: goalData.requirements ? JSON.stringify(goalData.requirements) : null,
          gaps: goalData.gaps ? JSON.stringify(goalData.gaps) : null,
          action_plan: goalData.actionPlan ? JSON.stringify(goalData.actionPlan) : null,
          progress: goalData.progress ? JSON.stringify(goalData.progress) : null,
          previous_goal_id: goalData.previousGoalId,
        })
        .select()
        .single();

      if (error) {
        // #region agent log
        fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalService.ts:createGoal',message:'Supabase insert error',data:{userId,schoolName:goalData.targetSchoolName,errorMessage:error.message},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H9'})}).catch(()=>{});
        // #endregion
        logError(error, {
          component: 'GoalService',
          action: 'createGoal',
          metadata: { userId, schoolName: goalData.targetSchoolName }
        });
        if (error.message && error.message.includes('user_goals')) {
          // #region agent log
          fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'GoalService.ts:createGoal',message:'Fallback to local storage after Supabase error',data:{userId,schoolName:goalData.targetSchoolName},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H10'})}).catch(()=>{});
          // #endregion
          return this.saveGoalLocally(userId, goalData);
        }
        return null;
      }

      return this.mapDbToGoal(data);

    } catch (error) {
      logError(error as Error, {
        component: 'GoalService',
        action: 'createGoal',
        metadata: { userId }
      });
      return null;
    }
  }

  private static saveGoalLocally(
    userId: string,
    goalData: Omit<StudentGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'version'>
  ): StudentGoal {
    const localGoal: StudentGoal = {
      id: `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId: userId,
      targetSchoolId: goalData.targetSchoolId,
      targetSchoolName: goalData.targetSchoolName,
      targetMajor: goalData.targetMajor,
      priority: goalData.priority,
      applicationDeadline: goalData.applicationDeadline,
      gradeWhenSet: goalData.gradeWhenSet,
      country: goalData.country,
      isLocked: goalData.isLocked || false,
      isPrimary: goalData.isPrimary || false,
      requirements: goalData.requirements,
      gaps: goalData.gaps,
      actionPlan: goalData.actionPlan,
      progress: goalData.progress,
      version: 1,
      previousGoalId: goalData.previousGoalId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const existingGoals = StorageHelper.load('goals') || [];
    existingGoals.push(localGoal);
    StorageHelper.save('goals', existingGoals);
    return localGoal;
  }

  /**
   * Create multiple goals in batch
   * Returns array of successfully created goals (filters out failures)
   */
  static async createMultipleGoals(
    userId: string,
    goalsData: Array<Omit<StudentGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'version'>>
  ): Promise<StudentGoal[]> {
    try {
      if (!userId || !goalsData || goalsData.length === 0) {
        logError(new Error('User ID and goals data are required'), {
          component: 'GoalService',
          action: 'createMultipleGoals'
        });
        return [];
      }

      // Create all goals in parallel
      const results = await Promise.all(
        goalsData.map(data => this.createGoal(userId, data))
      );

      // Filter out nulls (failed creations)
      return results.filter((goal): goal is StudentGoal => goal !== null);

    } catch (error) {
      logError(error as Error, {
        component: 'GoalService',
        action: 'createMultipleGoals',
        metadata: { userId, goalCount: goalsData?.length || 0 }
      });
      return [];
    }
  }

  /**
   * Get all goals for a user
   */
  static async getGoals(userId: string): Promise<StudentGoal[]> {
    try {
      if (!userId) {
        logError(new Error('User ID is required'), {
          component: 'GoalService',
          action: 'getGoals'
        });
        return [];
      }

      // Check if user is guest (load from localStorage)
      const isGuest = userId === 'guest' || !userId || userId.includes('guest');
      
      if (isGuest) {
        const guestGoals = StorageHelper.load('goals') || [];
        // Filter goals for this guest user (if we track by userId in localStorage)
        return guestGoals.filter((goal: StudentGoal) => goal.userId === userId || !goal.userId);
      }

      // Authenticated user: Load from Supabase
      const { data, error } = await supabase
        .from('user_goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        logError(error, {
          component: 'GoalService',
          action: 'getGoals',
          metadata: { userId }
        });
        return [];
      }

      return (data || []).map(row => this.mapDbToGoal(row));

    } catch (error) {
      logError(error as Error, {
        component: 'GoalService',
        action: 'getGoals',
        metadata: { userId }
      });
      return [];
    }
  }

  /**
   * Get primary goal for a user
   */
  static async getPrimaryGoal(userId: string): Promise<StudentGoal | null> {
    try {
      if (!userId) {
        return null;
      }

      const { data, error } = await supabase
        .from('user_goals')
        .select('*')
        .eq('user_id', userId)
        .eq('is_primary', true)
        .limit(1)
        .single();

      if (error || !data) {
        return null;
      }

      return this.mapDbToGoal(data);

    } catch (error) {
      logError(error as Error, {
        component: 'GoalService',
        action: 'getPrimaryGoal',
        metadata: { userId }
      });
      return null;
    }
  }

  /**
   * Update a goal
   * Checks for locking (India 11th graders)
   */
  static async updateGoal(
    goalId: string,
    updates: Partial<Omit<StudentGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>,
    profile?: StudentProfile
  ): Promise<StudentGoal | null> {
    try {
      if (!goalId) {
        logError(new Error('Goal ID is required'), {
          component: 'GoalService',
          action: 'updateGoal'
        });
        return null;
      }

      // Check if goal is locked (India 11th graders)
      const existingGoal = await this.getGoalById(goalId);
      if (existingGoal?.isLocked) {
        logError(new Error('Goal is locked and cannot be updated'), {
          component: 'GoalService',
          action: 'updateGoal',
          metadata: { goalId }
        });
        return null;
      }

      // Check if this is a guest goal (starts with 'guest-')
      const isGuestGoal = goalId.startsWith('guest-');
      
      if (isGuestGoal) {
        // Guest mode: Update in localStorage
        const guestGoals = StorageHelper.load('goals') || [];
        const goalIndex = guestGoals.findIndex((g: StudentGoal) => g.id === goalId);
        
        if (goalIndex === -1) {
          logError(new Error('Goal not found'), {
            component: 'GoalService',
            action: 'updateGoal',
            metadata: { goalId }
          });
          return null;
        }

        // Update goal
        const updatedGoal: StudentGoal = {
          ...guestGoals[goalIndex],
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        guestGoals[goalIndex] = updatedGoal;
        StorageHelper.save('goals', guestGoals);

        return updatedGoal;
      }

      // Build update object
      const updateData: any = {};
      
      if (updates.targetSchoolId !== undefined) updateData.target_school_id = updates.targetSchoolId;
      if (updates.targetSchoolName !== undefined) updateData.target_school_name = updates.targetSchoolName;
      if (updates.targetMajor !== undefined) {
        updateData.target_major = Array.isArray(updates.targetMajor)
          ? JSON.stringify(updates.targetMajor)
          : updates.targetMajor;
      }
      if (updates.priority !== undefined) updateData.priority = updates.priority;
      if (updates.applicationDeadline !== undefined) updateData.application_deadline = updates.applicationDeadline;
      if (updates.isPrimary !== undefined) updateData.is_primary = updates.isPrimary;
      if (updates.isLocked !== undefined) updateData.is_locked = updates.isLocked;
      if (updates.requirements !== undefined) updateData.requirements = JSON.stringify(updates.requirements);
      if (updates.gaps !== undefined) updateData.gaps = JSON.stringify(updates.gaps);
      if (updates.actionPlan !== undefined) updateData.action_plan = JSON.stringify(updates.actionPlan);
      if (updates.progress !== undefined) updateData.progress = JSON.stringify(updates.progress);
      if (updates.previousGoalId !== undefined) updateData.previous_goal_id = updates.previousGoalId;
      if (updates.version !== undefined) updateData.version = updates.version;

      const { data, error } = await supabase
        .from('user_goals')
        .update(updateData)
        .eq('id', goalId)
        .select()
        .single();

      if (error) {
        logError(error, {
          component: 'GoalService',
          action: 'updateGoal',
          metadata: { goalId }
        });
        return null;
      }

      return this.mapDbToGoal(data);

    } catch (error) {
      logError(error as Error, {
        component: 'GoalService',
        action: 'updateGoal',
        metadata: { goalId }
      });
      return null;
    }
  }

  /**
   * Delete a goal
   */
  static async deleteGoal(goalId: string): Promise<boolean> {
    try {
      if (!goalId) {
        logError(new Error('Goal ID is required'), {
          component: 'GoalService',
          action: 'deleteGoal'
        });
        return false;
      }

      const { error } = await supabase
        .from('user_goals')
        .delete()
        .eq('id', goalId);

      if (error) {
        logError(error, {
          component: 'GoalService',
          action: 'deleteGoal',
          metadata: { goalId }
        });
        return false;
      }

      return true;

    } catch (error) {
      logError(error as Error, {
        component: 'GoalService',
        action: 'deleteGoal',
        metadata: { goalId }
      });
      return false;
    }
  }

  /**
   * Set primary goal (un-sets other primary goals)
   */
  static async setPrimaryGoal(userId: string, goalId: string): Promise<boolean> {
    try {
      if (!userId || !goalId) {
        logError(new Error('User ID and Goal ID are required'), {
          component: 'GoalService',
          action: 'setPrimaryGoal'
        });
        return false;
      }

      // Un-set all primary goals
      await supabase
        .from('user_goals')
        .update({ is_primary: false })
        .eq('user_id', userId)
        .eq('is_primary', true);

      // Set new primary goal
      const { error } = await supabase
        .from('user_goals')
        .update({ is_primary: true })
        .eq('id', goalId)
        .eq('user_id', userId);

      if (error) {
        logError(error, {
          component: 'GoalService',
          action: 'setPrimaryGoal',
          metadata: { userId, goalId }
        });
        return false;
      }

      return true;

    } catch (error) {
      logError(error as Error, {
        component: 'GoalService',
        action: 'setPrimaryGoal',
        metadata: { userId, goalId }
      });
      return false;
    }
  }

  /**
   * Get goal by ID
   */
  static async getGoalById(goalId: string): Promise<StudentGoal | null> {
    try {
      if (!goalId) {
        return null;
      }

      // Check if this is a guest goal (starts with 'guest-')
      const isGuestGoal = goalId.startsWith('guest-');
      
      if (isGuestGoal) {
        // Guest mode: Load from localStorage
        const guestGoals = StorageHelper.load('goals') || [];
        const goal = guestGoals.find((g: StudentGoal) => g.id === goalId);
        return goal || null;
      }

      // Authenticated user: Load from Supabase
      const { data, error } = await supabase
        .from('user_goals')
        .select('*')
        .eq('id', goalId)
        .single();

      if (error || !data) {
        return null;
      }

      return this.mapDbToGoal(data);

    } catch (error) {
      logError(error as Error, {
        component: 'GoalService',
        action: 'getGoalById',
        metadata: { goalId }
      });
      return null;
    }
  }

  /**
   * Map database row to StudentGoal
   */
  private static mapDbToGoal(row: any): StudentGoal {
    // Parse JSONB fields
    let targetMajor: string | string[] | undefined;
    if (row.target_major) {
      try {
        const parsed = JSON.parse(row.target_major);
        targetMajor = Array.isArray(parsed) ? parsed : row.target_major;
      } catch {
        targetMajor = row.target_major;
      }
    }

    let requirements: any;
    if (row.requirements) {
      try {
        requirements = typeof row.requirements === 'string' 
          ? JSON.parse(row.requirements) 
          : row.requirements;
      } catch {
        requirements = null;
      }
    }

    let gaps: any;
    if (row.gaps) {
      try {
        gaps = typeof row.gaps === 'string' ? JSON.parse(row.gaps) : row.gaps;
      } catch {
        gaps = null;
      }
    }

    let actionPlan: any;
    if (row.action_plan) {
      try {
        actionPlan = typeof row.action_plan === 'string' 
          ? JSON.parse(row.action_plan) 
          : row.action_plan;
      } catch {
        actionPlan = null;
      }
    }

    let progress: any;
    if (row.progress) {
      try {
        progress = typeof row.progress === 'string' 
          ? JSON.parse(row.progress) 
          : row.progress;
      } catch {
        progress = null;
      }
    }

    return {
      id: row.id,
      userId: row.user_id,
      targetSchoolId: row.target_school_id,
      targetSchoolName: row.target_school_name,
      targetMajor,
      priority: row.priority,
      applicationDeadline: row.application_deadline,
      gradeWhenSet: row.grade_when_set,
      country: row.country,
      isLocked: row.is_locked || false,
      isPrimary: row.is_primary || false,
      requirements,
      gaps,
      actionPlan,
      progress,
      version: row.version || 1,
      previousGoalId: row.previous_goal_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
