/**
 * useSchoolImpression Hook
 *
 * Tracks school impression data for ML training:
 * - When users view school details
 * - How long they spend viewing
 * - Which schools they view but don't add (negative signals)
 *
 * Part of Phase 0: Data Foundation for ML Architecture
 */

import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { sessionAdapter } from '../lib/storage';

interface SchoolImpressionContext {
  schoolId: string;
  schoolName: string;
  matchScore?: number;
  classification?: 'reach' | 'match' | 'safety';
  admissionProbability?: number;
  source?: 'results_page' | 'search_page' | 'dashboard' | 'recommendations';
  position?: number;
}

/**
 * Track school impression (view) for ML training
 *
 * Automatically logs impression when component mounts and
 * calculates dwell time when component unmounts.
 *
 * @param userId - Current user ID (undefined for guests)
 * @param context - School and match context
 * @param enabled - Whether to enable tracking (default: true)
 *
 * @example
 * // In SchoolDetailModal component:
 * useSchoolImpression(user?.id, {
 *   schoolId: school.id,
 *   schoolName: school.name,
 *   matchScore: matchScore,
 *   classification: classification,
 *   source: 'results_page'
 * });
 */
export function useSchoolImpression(
  userId: string | undefined,
  context: SchoolImpressionContext,
  enabled: boolean = true
): void {
  const startTime = useRef<number>(Date.now());
  const impressionLogged = useRef<boolean>(false);

  useEffect(() => {
    // Don't track if disabled or no user
    if (!enabled || !userId) return;

    // Reset start time on mount
    startTime.current = Date.now();
    impressionLogged.current = false;

    // Cleanup: Log impression with dwell time when unmounting
    return () => {
      // Only log if viewed for >2 seconds (avoid accidental views)
      const dwellTimeSeconds = Math.floor((Date.now() - startTime.current) / 1000);

      if (dwellTimeSeconds >= 2 && !impressionLogged.current) {
        impressionLogged.current = true;

        // Log asynchronously (don't block unmounting)
        logImpression(userId, context, dwellTimeSeconds).catch(err => {
          console.error('[useSchoolImpression] Failed to log:', err);
        });
      }
    };
  }, [userId, context.schoolId, enabled]);
}

/**
 * Internal: Log impression to database
 */
async function logImpression(
  userId: string,
  context: SchoolImpressionContext,
  dwellTimeSeconds: number
): Promise<void> {
  try {
    await supabase.from('school_impressions').insert({
      user_id: userId,
      school_id: context.schoolId,
      school_name: context.schoolName,
      match_score: context.matchScore || null,
      classification: context.classification || null,
      admission_probability: context.admissionProbability || null,
      dwell_time_seconds: dwellTimeSeconds,
      interaction_type: 'detail_view',
      source: context.source || 'results_page',
      position: context.position || null,
      session_id: getSessionId()
    });
  } catch (error) {
    // Silently fail - don't break UX
    console.error('[useSchoolImpression] Insert failed:', error);
  }
}

/**
 * Get or create session ID (for grouping interactions)
 */
function getSessionId(): string {
  let sessionId = sessionAdapter.getItem('pathwise_session_id');

  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    sessionAdapter.setItem('pathwise_session_id', sessionId);
  }

  return sessionId;
}

/**
 * Batch impression tracking for list views
 *
 * Use when displaying a list of schools (e.g., Results page)
 * to track which schools are visible vs which get clicked.
 *
 * @example
 * const { trackListImpression } = useBatchImpressionTracking(user?.id);
 *
 * // When results render
 * schools.forEach((school, index) => {
 *   trackListImpression({
 *     schoolId: school.id,
 *     schoolName: school.name,
 *     matchScore: school.matchScore,
 *     classification: school.classification,
 *     position: index + 1
 *   });
 * });
 */
export function useBatchImpressionTracking(userId: string | undefined) {
  const batchQueue = useRef<SchoolImpressionContext[]>([]);
  const flushTimer = useRef<NodeJS.Timeout | null>(null);

  const trackListImpression = (context: SchoolImpressionContext) => {
    if (!userId) return;

    // Add to batch queue
    batchQueue.current.push(context);

    // Debounce: Flush after 2 seconds of no new impressions
    if (flushTimer.current) {
      clearTimeout(flushTimer.current);
    }

    flushTimer.current = setTimeout(() => {
      flushImpressions(userId, batchQueue.current);
      batchQueue.current = [];
    }, 2000);
  };

  // Flush on unmount
  useEffect(() => {
    return () => {
      if (batchQueue.current.length > 0 && userId) {
        flushImpressions(userId, batchQueue.current);
      }
      if (flushTimer.current) {
        clearTimeout(flushTimer.current);
      }
    };
  }, [userId]);

  return { trackListImpression };
}

/**
 * Flush batch impressions to database
 */
async function flushImpressions(
  userId: string,
  impressions: SchoolImpressionContext[]
): Promise<void> {
  if (impressions.length === 0) return;

  try {
    const records = impressions.map(context => ({
      user_id: userId,
      school_id: context.schoolId,
      school_name: context.schoolName,
      match_score: context.matchScore || null,
      classification: context.classification || null,
      admission_probability: context.admissionProbability || null,
      dwell_time_seconds: 0, // List views don't have dwell time
      interaction_type: 'list_view',
      source: context.source || 'results_page',
      position: context.position || null,
      session_id: getSessionId()
    }));

    await supabase.from('school_impressions').insert(records);
  } catch (error) {
    console.error('[useBatchImpressionTracking] Batch insert failed:', error);
  }
}

/**
 * Track when school is added to applications (positive signal)
 *
 * This is different from viewing - it's an explicit action.
 * Logged to school_impressions with interaction_type='added'.
 *
 * @example
 * const trackSchoolAdded = useSchoolAddedTracking();
 *
 * const handleAddToApplications = () => {
 *   // ... add school logic ...
 *   trackSchoolAdded(user.id, school, matchScore);
 * };
 */
export function useSchoolAddedTracking() {
  return async (
    userId: string | undefined,
    school: { id: string; name: string },
    context: {
      matchScore?: number;
      classification?: 'reach' | 'match' | 'safety';
      admissionProbability?: number;
      source?: string;
    }
  ) => {
    if (!userId) return;

    try {
      await supabase.from('school_impressions').insert({
        user_id: userId,
        school_id: school.id,
        school_name: school.name,
        match_score: context.matchScore || null,
        classification: context.classification || null,
        admission_probability: context.admissionProbability || null,
        dwell_time_seconds: 0,
        interaction_type: 'added',
        source: context.source || 'results_page',
        session_id: getSessionId()
      });
    } catch (error) {
      console.error('[useSchoolAddedTracking] Failed:', error);
    }
  };
}
