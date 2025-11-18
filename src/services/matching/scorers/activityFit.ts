/**
 * ============================================================================
 * MyPathWiz Proprietary Matching Algorithm
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * PROPRIETARY AND CONFIDENTIAL
 *
 * This code contains proprietary algorithms and intellectual property of
 * MyPathWiz. Unauthorized copying, distribution, modification, or use of
 * this code, via any medium, is strictly prohibited without explicit written
 * permission from MyPathWiz.
 */

/**
 * Activity Fit Scorer
 *
 * Evaluates student's extracurricular activities and their impact
 * Uses existing ImpactScorer infrastructure to assess leadership,
 * commitment, and achievement levels.
 *
 * Scoring Tiers (0-10 points):
 * - Exceptional (80+ impact): 10 points - National/state leadership
 * - Strong (60-80 impact): 7 points - Regional impact
 * - Moderate (40-60 impact): 4 points - School-level involvement
 * - Light (<40 impact): 2 points - Some participation
 * - None: 0 points - No penalty, just no boost
 */

import type { StudentProfile } from '../types/MatchingAlgorithm.types';
import { ImpactScorer } from '../../activities/core/ImpactScorer';

export const ACTIVITY_FIT_CONFIG = {
  MAX_POINTS: 10,
  THRESHOLDS: {
    EXCEPTIONAL: { min: 60, points: 10 }, // National/state leadership
    STRONG: { min: 35, points: 7 },       // Regional impact
    MODERATE: { min: 5, points: 4 },      // School-level involvement
    LIGHT: { min: 0, points: 2 },         // Some participation
  },
} as const;

/**
 * Calculate activity/extracurricular fit score
 *
 * @param student - Student profile with extracurriculars
 * @param school - School profile (may include culture preferences)
 * @returns Score from 0-10 points
 */
export function calculateActivityFit(
  student: StudentProfile,
  school: any
): number {
  // If no activities, return 0 (no penalty, just no boost)
  if (!student.extracurriculars || student.extracurriculars.length === 0) {
    return 0;
  }

  // Use existing ImpactScorer to evaluate all activities
  const impactScorer = new ImpactScorer();

  // Calculate impact scores for each activity
  // We use MAX score (best activity) rather than average
  // because even one exceptional activity demonstrates capability
  let maxImpact = 0;

  for (const activity of student.extracurriculars) {
    // Get individual activity scores
    const commitment = impactScorer.scoreCommitment(activity);
    const leadership = impactScorer.scoreLeadership(activity);
    const achievement = impactScorer.scoreAchievement(activity);

    // Weighted composite: commitment (30%), leadership (50%), achievement (20%)
    // Leadership weighted highest as it's most important for college admissions
    const activityScore = (commitment * 0.3) + (leadership * 0.5) + (achievement * 0.2);

    // Track the highest impact activity
    if (activityScore > maxImpact) {
      maxImpact = activityScore;
    }
  }

  // Ensure score is within bounds
  const clampedImpact = Math.max(0, Math.min(100, maxImpact));

  // Award points based on impact level
  let points = 0;

  if (clampedImpact >= ACTIVITY_FIT_CONFIG.THRESHOLDS.EXCEPTIONAL.min) {
    points = ACTIVITY_FIT_CONFIG.THRESHOLDS.EXCEPTIONAL.points;

    // Bonus for schools with collaborative/student-centered culture
    if (school.culture && Array.isArray(school.culture)) {
      const hasCollaborativeCulture = school.culture.some((c: string) =>
        c.toLowerCase().includes('collaborative') ||
        c.toLowerCase().includes('student-centered')
      );
      if (hasCollaborativeCulture) {
        points = ACTIVITY_FIT_CONFIG.MAX_POINTS; // Max points for culture fit
      }
    }
  } else if (clampedImpact >= ACTIVITY_FIT_CONFIG.THRESHOLDS.STRONG.min) {
    points = ACTIVITY_FIT_CONFIG.THRESHOLDS.STRONG.points;
  } else if (clampedImpact >= ACTIVITY_FIT_CONFIG.THRESHOLDS.MODERATE.min) {
    points = ACTIVITY_FIT_CONFIG.THRESHOLDS.MODERATE.points;
  } else {
    points = ACTIVITY_FIT_CONFIG.THRESHOLDS.LIGHT.points;
  }

  // Ensure final score doesn't exceed maximum
  return Math.min(points, ACTIVITY_FIT_CONFIG.MAX_POINTS);
}
