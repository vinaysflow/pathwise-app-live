/**
 * Activity Logger - ML Data Foundation
 *
 * Logs user interactions to user_activities table for future ML training.
 * This is Phase 0 of ML Architecture Evolution.
 *
 * PRIVACY: All logging respects user consent and FERPA compliance.
 * No PII is logged in metadata beyond what's already in the database.
 */

import { supabase } from '../lib/supabase';

/**
 * Activity types we track for ML training
 */
export type ActivityType =
  // School interactions
  | 'school_added_to_applications'
  | 'school_removed_from_applications'
  | 'school_detail_viewed'
  | 'school_list_impression'

  // Search & discovery
  | 'school_search'
  | 'filter_applied'
  | 'results_sorted'

  // Essays
  | 'essay_created'
  | 'essay_started'
  | 'essay_completed'
  | 'essay_deleted'

  // Applications
  | 'application_status_updated'
  | 'application_submitted'
  | 'decision_result_updated'

  // Scholarships
  | 'scholarship_saved'
  | 'scholarship_applied'

  // Engagement
  | 'email_gate_conversion'
  | 'profile_completed'
  | 'dashboard_visited'
  | 'feature_used';

export type ActivityCategory =
  | 'schools'
  | 'applications'
  | 'essays'
  | 'scholarships'
  | 'discovery'
  | 'engagement'
  | 'profile';

/**
 * Log user activity for ML training
 *
 * @param userId - User ID (required for authenticated users)
 * @param activityType - Type of activity
 * @param category - Category for grouping
 * @param relatedId - Related entity ID (school_id, essay_id, etc.)
 * @param metadata - Additional context (flexible JSONB)
 */
export async function logActivity(
  userId: string | undefined,
  activityType: ActivityType,
  category: ActivityCategory,
  relatedId?: string,
  metadata?: Record<string, any>
): Promise<void> {
  // Don't log for guest users (respect privacy)
  if (!userId) {
    // For guest users, we could log to localStorage for session analytics
    // but NOT send to database until they sign up
    return;
  }

  try {
    const { error } = await supabase
      .from('user_activities')
      .insert({
        user_id: userId,
        activity_type: activityType,
        activity_category: category,
        related_id: relatedId || null,
        description: generateDescription(activityType, metadata),
        metadata: metadata || {}
      });

    if (error) {
      // Don't break user experience if logging fails
      console.error('[ActivityLogger] Failed to log activity:', error);
    }
  } catch (err) {
    // Silently fail - logging is non-critical
    console.error('[ActivityLogger] Unexpected error:', err);
  }
}

/**
 * Generate human-readable description from activity
 */
function generateDescription(
  activityType: ActivityType,
  metadata?: Record<string, any>
): string | null {
  if (!metadata) return null;

  switch (activityType) {
    case 'school_added_to_applications':
      return `Added ${metadata.school_name} to applications`;
    case 'school_removed_from_applications':
      return `Removed ${metadata.school_name} from applications`;
    case 'school_detail_viewed':
      return `Viewed details for ${metadata.school_name}`;
    case 'essay_created':
      return `Created essay: ${metadata.essay_title}`;
    case 'application_status_updated':
      return `Updated ${metadata.school_name} status to ${metadata.new_status}`;
    case 'decision_result_updated':
      return `Updated decision for ${metadata.school_name}: ${metadata.decision_result}`;
    default:
      return null;
  }
}

/**
 * Batch log multiple activities (for performance)
 * Useful when logging many impressions at once
 */
export async function logActivitiesBatch(
  activities: Array<{
    userId: string;
    activityType: ActivityType;
    category: ActivityCategory;
    relatedId?: string;
    metadata?: Record<string, any>;
  }>
): Promise<void> {
  if (activities.length === 0) return;

  try {
    const records = activities.map(activity => ({
      user_id: activity.userId,
      activity_type: activity.activityType,
      activity_category: activity.category,
      related_id: activity.relatedId || null,
      description: generateDescription(activity.activityType, activity.metadata),
      metadata: activity.metadata || {}
    }));

    const { error } = await supabase
      .from('user_activities')
      .insert(records);

    if (error) {
      console.error('[ActivityLogger] Batch insert failed:', error);
    }
  } catch (err) {
    console.error('[ActivityLogger] Batch error:', err);
  }
}

/**
 * Helper: Log school impression (view without interaction)
 */
export async function logSchoolImpression(
  userId: string | undefined,
  schoolId: string,
  schoolName: string,
  context: {
    matchScore?: number;
    classification?: string;
    admissionProbability?: number;
    sourcePage?: string;
    position?: number;
  }
): Promise<void> {
  await logActivity(
    userId,
    'school_list_impression',
    'schools',
    schoolId,
    {
      school_name: schoolName,
      match_score: context.matchScore,
      classification: context.classification,
      admission_probability: context.admissionProbability,
      source_page: context.sourcePage || 'unknown',
      position: context.position
    }
  );
}

/**
 * Helper: Log search event
 */
export async function logSearch(
  userId: string | undefined,
  query: string,
  filters: Record<string, any>,
  resultsCount: number
): Promise<void> {
  await logActivity(
    userId,
    'school_search',
    'discovery',
    undefined,
    {
      query,
      filters,
      results_count: resultsCount
    }
  );
}

/**
 * Helper: Log filter change
 */
export async function logFilterApplied(
  userId: string | undefined,
  filterName: string,
  filterValue: any,
  resultsCount: number
): Promise<void> {
  await logActivity(
    userId,
    'filter_applied',
    'discovery',
    undefined,
    {
      filter_name: filterName,
      filter_value: filterValue,
      results_count: resultsCount
    }
  );
}

/**
 * Analytics helper: Get user behavior summary
 * (Useful for debugging, also will be used by ML training pipeline)
 */
export async function getUserActivitySummary(
  userId: string,
  days: number = 30
): Promise<{
  schoolsViewed: number;
  schoolsAdded: number;
  searchesPerformed: number;
  essaysCreated: number;
  totalActivities: number;
}> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from('user_activities')
    .select('activity_type')
    .eq('user_id', userId)
    .gte('created_at', since.toISOString());

  if (error || !data) {
    return {
      schoolsViewed: 0,
      schoolsAdded: 0,
      searchesPerformed: 0,
      essaysCreated: 0,
      totalActivities: 0
    };
  }

  return {
    schoolsViewed: data.filter(a => a.activity_type === 'school_detail_viewed').length,
    schoolsAdded: data.filter(a => a.activity_type === 'school_added_to_applications').length,
    searchesPerformed: data.filter(a => a.activity_type === 'school_search').length,
    essaysCreated: data.filter(a => a.activity_type === 'essay_created').length,
    totalActivities: data.length
  };
}
