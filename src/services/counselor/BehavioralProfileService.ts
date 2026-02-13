/**
 * BehavioralProfileService
 *
 * Manages the Identity Graph V0 (behavioral_profile JSONB column on public.users).
 * Merges InteractionSignals from Vidya into the compounding profile after each session.
 *
 * Silent failure by design — Vid works without the graph.
 */

import { supabase } from '../../lib/supabase';
import type { InteractionSignals } from './contracts/CounselorContract';

// ============================================
// CONSTANTS
// ============================================

const TOPICS_CAP = 50;

const QUALITY_SCORE_MAP: Record<string, number> = {
  high: 90,
  medium: 60,
  low: 30,
};

// ============================================
// EXPORTED FUNCTION
// ============================================

/**
 * Read the current behavioral_profile, merge new interaction signals, write back.
 * Additive merge: increments counts, rolling-averages scores, appends topics.
 */
export async function updateBehavioralProfile(
  userId: string,
  signals: InteractionSignals,
): Promise<void> {
  try {
    // 1. Read current profile
    const { data, error: readError } = await supabase
      .from('users')
      .select('behavioral_profile')
      .eq('id', userId)
      .maybeSingle();

    if (readError) {
      console.warn('[BehavioralProfile] Failed to read:', readError.message);
      return;
    }

    const current = (data?.behavioral_profile as Record<string, unknown>) || {};

    // 2. Merge fields
    const oldCount = (current.interactionCount as number) || 0;
    const newCount = oldCount + 1;

    const oldScore = (current.engagementScore as number) || 50;
    const newQuality = QUALITY_SCORE_MAP[signals.engagementQuality] ?? 60;
    const newScore = oldCount === 0
      ? newQuality
      : Math.round((oldScore * oldCount + newQuality) / newCount);

    const oldTopics = Array.isArray(current.topicsDiscussed)
      ? (current.topicsDiscussed as string[])
      : [];
    const mergedTopics = [...new Set([...oldTopics, ...signals.topicsCovered])];
    const cappedTopics = mergedTopics.length > TOPICS_CAP
      ? mergedTopics.slice(mergedTopics.length - TOPICS_CAP)
      : mergedTopics;

    const now = new Date().toISOString();

    const merged = {
      ...current,
      interactionCount: newCount,
      lastCounselorAt: now,
      topicsDiscussed: cappedTopics,
      engagementScore: newScore,
      lastUpdated: now,
    };

    // 3. Write back
    const { error: writeError } = await supabase
      .from('users')
      .update({ behavioral_profile: merged })
      .eq('id', userId);

    if (writeError) {
      console.warn('[BehavioralProfile] Failed to write:', writeError.message);
    }
  } catch (err) {
    console.warn('[BehavioralProfile] Failed to update:', err);
    // Silent failure — Vid works without the graph
  }
}
