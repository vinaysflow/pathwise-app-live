/**
 * Activity Logger Utility
 * Phase 1, Task 1.3: ML Foundation - Activity Logging
 * 
 * Logs user activities to user_activities table for ML training data collection.
 * This is the foundation for building ML models that learn from user behavior.
 */

import { supabase } from '../lib/supabase';
import { StorageHelper } from './storage';

/**
 * Log a user activity to the database
 * 
 * For authenticated users: Logs to Supabase user_activities table
 * For guest users: Logs to localStorage for later sync (if they sign up)
 * 
 * @param userId - User ID (null for guest users)
 * @param activityType - Type of activity (e.g., 'school_added_to_applications', 'school_detail_viewed')
 * @param category - Category of activity ('applications', 'schools', 'essays', 'deadlines', 'discovery')
 * @param relatedId - Related entity ID (school ID, application ID, etc.)
 * @param metadata - Additional metadata about the activity
 * 
 * @example
 * ```typescript
 * await logActivity(
 *   userId,
 *   'school_added_to_applications',
 *   'applications',
 *   schoolId,
 *   {
 *     school_name: schoolName,
 *     match_score: matchScore,
 *     classification: category,
 *     admission_probability: admissionProbability,
 *     source_page: 'results'
 *   }
 * );
 * ```
 */
export async function logActivity(
  userId: string | null | undefined,
  activityType: string,
  category: string,
  relatedId?: string | null,
  metadata?: Record<string, any>
): Promise<void> {
  // Don't break user experience if logging fails
  try {
    // For authenticated users: log to database
    if (userId) {
      const { error } = await supabase
        .from('user_activities')
        .insert({
          user_id: userId,
          activity_type: activityType,
          activity_category: category,
          related_id: relatedId || null,
          metadata: metadata || {},
          created_at: new Date().toISOString()
        });

      if (error) {
        // Log error but don't throw (non-critical)
        console.warn('Activity logging failed:', error.message);
      }
    } else {
      // For guest users: log to localStorage for potential future sync
      const guestActivities = StorageHelper.load('guest_activities') || [];
      guestActivities.push({
        activity_type: activityType,
        activity_category: category,
        related_id: relatedId || null,
        metadata: metadata || {},
        timestamp: new Date().toISOString()
      });

      // Keep only last 100 activities (prevent localStorage bloat)
      const trimmed = guestActivities.slice(-100);
      StorageHelper.save('guest_activities', trimmed);
    }
  } catch (error) {
    // Silently fail - logging should never break user experience
    console.warn('Activity logging error:', error);
  }
}

/**
 * Log when a school is added to applications
 */
export async function logSchoolAdded(
  userId: string | null | undefined,
  schoolId: string,
  schoolName: string,
  matchScore: number,
  classification: string,
  admissionProbability?: number,
  sourcePage: string = 'results'
): Promise<void> {
  await logActivity(
    userId,
    'school_added_to_applications',
    'applications',
    schoolId,
    {
      school_name: schoolName,
      match_score: matchScore,
      classification: classification,
      admission_probability: admissionProbability,
      source_page: sourcePage
    }
  );
}

/**
 * Log when a school detail is viewed
 */
export async function logSchoolDetailViewed(
  userId: string | null | undefined,
  schoolId: string,
  schoolName: string,
  matchScore: number,
  classification: string,
  dwellTimeSeconds?: number
): Promise<void> {
  await logActivity(
    userId,
    'school_detail_viewed',
    'schools',
    schoolId,
    {
      school_name: schoolName,
      match_score: matchScore,
      classification: classification,
      dwell_time_seconds: dwellTimeSeconds,
      source: 'results_page'
    }
  );
}

/**
 * Log when a search is performed
 */
export async function logSchoolSearch(
  userId: string | null | undefined,
  query: string,
  filters: Record<string, any>,
  resultsCount: number
): Promise<void> {
  await logActivity(
    userId,
    'school_search',
    'discovery',
    null,
    {
      query: query,
      filters: filters,
      results_count: resultsCount
    }
  );
}

/**
 * Log when an essay action occurs
 */
export async function logEssayAction(
  userId: string | null | undefined,
  action: 'started' | 'completed' | 'saved' | 'deleted',
  essayId?: string,
  schoolId?: string,
  wordCount?: number
): Promise<void> {
  await logActivity(
    userId,
    `essay_${action}`,
    'essays',
    essayId || schoolId || null,
    {
      word_count: wordCount,
      action: action
    }
  );
}

/**
 * Log when a deadline-related action occurs
 */
export async function logDeadlineAction(
  userId: string | null | undefined,
  action: 'viewed' | 'reminder_set' | 'missed' | 'completed',
  milestoneId?: string,
  deadlineDate?: string
): Promise<void> {
  await logActivity(
    userId,
    `deadline_${action}`,
    'deadlines',
    milestoneId || null,
    {
      deadline_date: deadlineDate,
      action: action
    }
  );
}

/**
 * Sync guest activities to database when user signs up
 * Call this after user authentication
 */
export async function syncGuestActivities(userId: string): Promise<void> {
  try {
    const guestActivities = StorageHelper.load('guest_activities') || [];
    
    if (guestActivities.length === 0) {
      return;
    }

    // Convert guest activities to database format
    const activities = guestActivities.map((activity: any) => ({
      user_id: userId,
      activity_type: activity.activity_type,
      activity_category: activity.activity_category,
      related_id: activity.related_id,
      metadata: activity.metadata,
      created_at: activity.timestamp
    }));

    // Insert in batches (Supabase has limits)
    const batchSize = 50;
    for (let i = 0; i < activities.length; i += batchSize) {
      const batch = activities.slice(i, i + batchSize);
      const { error } = await supabase
        .from('user_activities')
        .insert(batch);

      if (error) {
        console.warn('Failed to sync guest activities batch:', error.message);
      }
    }

    // Clear guest activities after sync
    StorageHelper.remove('guest_activities');
  } catch (error) {
    console.warn('Failed to sync guest activities:', error);
  }
}
