/**
 * Activity Boost Calculator
 *
 * Calculates admission probability boost based on extracurricular activity impact scores.
 * Uses the existing ImpactScorer to evaluate activity quality.
 */

import { ImpactScorer } from '../../activities/core/ImpactScorer';
import type { Activity } from '../../activities/types/Activity.types';
import { ActivityCategory } from '../../activities/types/Activity.types';
import type { StudentProfile } from '../../../types/StudentProfile.types';
import { logError } from '../../../utils/monitoring';

/**
 * Activity boost tier constants
 */
export const ACTIVITY_BOOST_TIERS = {
  TIER_1: { minScore: 80, boost: 0.15 }, // +15%
  TIER_2: { minScore: 60, boost: 0.08 }, // +8%
  TIER_3: { minScore: 40, boost: 0.03 }, // +3%
  TIER_4: { minScore: 0, boost: 0.0 },   // 0%
} as const;

/**
 * Maximum activity boost cap (18%)
 */
export const MAX_ACTIVITY_BOOST = 0.18;

/**
 * Activity boost result
 */
export interface ActivityBoostResult {
  /** Boost percentage (0-0.18) */
  boost: number;
  /** Tier level (1-4) */
  tier: 1 | 2 | 3 | 4;
  /** Average impact score across all activities */
  averageImpactScore: number;
  /** Number of activities analyzed */
  activitiesAnalyzed: number;
  /** Human-readable explanation */
  explanation: string;
}

/**
 * Normalize activity from StudentProfile format to Activity format
 */
function normalizeActivityToActivityType(
  activity: any,
  index: number
): Activity | null {
  try {
    // If already in Activity format, ensure it has all required fields
    if (activity.id && activity.category && activity.name) {
      // Ensure required fields are present with defaults
      return {
        ...activity,
        hasLeadershipRole: activity.hasLeadershipRole ?? false,
        createdDate: activity.createdDate || new Date().toISOString(),
        lastUpdatedDate: activity.lastUpdatedDate || new Date().toISOString(),
      } as Activity;
    }

    // Normalize from ecDepth format
    if (activity.name && !activity.id) {
      // Map common category strings to ActivityCategory enum values
      const categoryMap: Record<string, ActivityCategory> = {
        'Sports': ActivityCategory.SPORTS,
        'Student Government': ActivityCategory.STUDENT_GOVERNMENT,
        'Academic Clubs': ActivityCategory.ACADEMIC_CLUBS,
        'Research': ActivityCategory.RESEARCH,
        'Work Experience': ActivityCategory.WORK_EXPERIENCE,
        'Community Service': ActivityCategory.COMMUNITY_SERVICE,
        'Music/Arts': ActivityCategory.MUSIC_ARTS,
        'Entrepreneurship': ActivityCategory.ENTREPRENEURSHIP,
        'Debate': ActivityCategory.DEBATE,
        'Writing': ActivityCategory.WRITING,
        'STEM Competitions': ActivityCategory.STEM_COMPETITIONS,
        'Robotics': ActivityCategory.ROBOTICS,
        'Film/Media': ActivityCategory.FILM_MEDIA,
        'Business': ActivityCategory.BUSINESS,
        'Faith-Based Activities': ActivityCategory.FAITH_BASED,
        'Outdoor Activities': ActivityCategory.OUTDOOR_ACTIVITIES,
        'International Experience': ActivityCategory.INTERNATIONAL_EXPERIENCE,
        'Healthcare Activities': ActivityCategory.HEALTHCARE_ACTIVITIES,
        'Other': ActivityCategory.OTHER,
      };
      const categoryStr = String(activity.category || '');
      const category = categoryMap[categoryStr] || ActivityCategory.OTHER;
      return {
        id: `activity-${index}-${Date.now()}`,
        name: activity.name,
        category: category,
        hoursPerWeek: activity.hours ? parseFloat(String(activity.hours)) : undefined,
        weeksPerYear: 40, // Default assumption
        yearsOfParticipation: activity.years || 1,
        hasLeadershipRole: !!activity.level || !!activity.leadershipTitle,
        leadershipTitle: activity.level || activity.leadershipTitle,
        awardsReceived: activity.achievement ? [activity.achievement] : undefined,
        description: activity.description,
        createdDate: new Date().toISOString(),
        lastUpdatedDate: new Date().toISOString(),
      };
    }

    // Normalize from extracurriculars format
    if (activity.name) {
      // Map common category strings to ActivityCategory enum values
      const categoryMap: Record<string, ActivityCategory> = {
        'Sports': ActivityCategory.SPORTS,
        'Student Government': ActivityCategory.STUDENT_GOVERNMENT,
        'Academic Clubs': ActivityCategory.ACADEMIC_CLUBS,
        'Research': ActivityCategory.RESEARCH,
        'Work Experience': ActivityCategory.WORK_EXPERIENCE,
        'Community Service': ActivityCategory.COMMUNITY_SERVICE,
        'Music/Arts': ActivityCategory.MUSIC_ARTS,
        'Entrepreneurship': ActivityCategory.ENTREPRENEURSHIP,
        'Debate': ActivityCategory.DEBATE,
        'Writing': ActivityCategory.WRITING,
        'STEM Competitions': ActivityCategory.STEM_COMPETITIONS,
        'Robotics': ActivityCategory.ROBOTICS,
        'Film/Media': ActivityCategory.FILM_MEDIA,
        'Business': ActivityCategory.BUSINESS,
        'Faith-Based Activities': ActivityCategory.FAITH_BASED,
        'Outdoor Activities': ActivityCategory.OUTDOOR_ACTIVITIES,
        'International Experience': ActivityCategory.INTERNATIONAL_EXPERIENCE,
        'Healthcare Activities': ActivityCategory.HEALTHCARE_ACTIVITIES,
        'Other': ActivityCategory.OTHER,
      };
      // Handle both string and enum values
      const categoryStr = typeof activity.category === 'string' 
        ? activity.category 
        : String(activity.category);
      const category = categoryMap[categoryStr] || ActivityCategory.OTHER;
      return {
        id: `activity-${index}-${Date.now()}`,
        name: activity.name,
        category: category,
        hoursPerWeek: activity.hoursPerWeek,
        weeksPerYear: activity.weeksPerYear || 40,
        yearsOfParticipation: activity.yearsOfParticipation || 1,
        hasLeadershipRole: activity.hasLeadershipRole || false,
        leadershipTitle: activity.leadershipTitle,
        awardsReceived: activity.awardsReceived,
        description: activity.description,
        createdDate: new Date().toISOString(),
        lastUpdatedDate: new Date().toISOString(),
      };
    }

    return null;
  } catch (error) {
    logError('Error normalizing activity', error as Error, { activity });
    return null;
  }
}

/**
 * Calculate activity boost for admission probability
 *
 * @param extracurriculars - Array of activities from StudentProfile (can be ecDepth or extracurriculars format)
 * @returns ActivityBoostResult with boost percentage and explanation
 */
export function calculateActivityBoost(
  extracurriculars?: any[] | null
): ActivityBoostResult {
  // Handle undefined/null/empty arrays
  if (!extracurriculars || extracurriculars.length === 0) {
    return {
      boost: 0,
      tier: 4,
      averageImpactScore: 0,
      activitiesAnalyzed: 0,
      explanation: 'No activities provided',
    };
  }

  try {
    const scorer = new ImpactScorer();
    const validActivities: Activity[] = [];
    const impactScores: number[] = [];

    // Normalize and score each activity
    extracurriculars.forEach((activity, index) => {
      const normalized = normalizeActivityToActivityType(activity, index);
      if (normalized) {
        try {
          // Ensure all required fields are present
          if (!normalized.name || !normalized.category) {
            if (import.meta.env.MODE === 'test') {
              console.warn('Skipping activity - missing name or category:', normalized);
            }
            return; // Skip invalid activities
          }
          
          // Calculate breakdown
          const breakdown = scorer.calculateImpactBreakdown(normalized);
          
          // Validate breakdown result
          if (breakdown && typeof breakdown.totalScore === 'number' && !isNaN(breakdown.totalScore) && breakdown.totalScore >= 0) {
            validActivities.push(normalized);
            impactScores.push(breakdown.totalScore);
            
            if (import.meta.env.MODE === 'test') {
              if (import.meta.env.DEV) {
                console.log('Successfully scored activity:', {
                  name: normalized.name,
                  category: normalized.category,
                  totalScore: breakdown.totalScore,
                });
              }
            }
          } else {
            // Log if breakdown is invalid
            if (import.meta.env.MODE === 'test') {
              console.warn('Invalid breakdown for activity:', {
                name: normalized.name,
                category: normalized.category,
                breakdown,
                totalScore: breakdown?.totalScore,
              });
            }
          }
        } catch (error) {
          // Skip activities that can't be scored
          if (import.meta.env.MODE === 'test' || import.meta.env.DEV) {
            console.warn('Error scoring activity:', {
              name: normalized.name,
              category: normalized.category,
              error: (error as Error).message,
              stack: (error as Error).stack,
            });
          }
          logError('Error scoring activity', error as Error, {
            activityName: normalized.name,
            category: normalized.category,
          });
        }
      } else {
        if (import.meta.env.MODE === 'test') {
          console.warn('Failed to normalize activity:', activity);
        }
      }
    });

    // If no valid activities, return zero boost
    if (impactScores.length === 0) {
      return {
        boost: 0,
        tier: 4,
        averageImpactScore: 0,
        activitiesAnalyzed: 0,
        explanation: 'No valid activities could be scored',
      };
    }

    // Calculate average impact score
    const averageImpactScore =
      impactScores.reduce((sum, score) => sum + score, 0) / impactScores.length;

    // Determine tier and boost
    let tier: 1 | 2 | 3 | 4;
    let boost: number;

    if (averageImpactScore >= ACTIVITY_BOOST_TIERS.TIER_1.minScore) {
      tier = 1;
      boost = ACTIVITY_BOOST_TIERS.TIER_1.boost;
    } else if (averageImpactScore >= ACTIVITY_BOOST_TIERS.TIER_2.minScore) {
      tier = 2;
      boost = ACTIVITY_BOOST_TIERS.TIER_2.boost;
    } else if (averageImpactScore >= ACTIVITY_BOOST_TIERS.TIER_3.minScore) {
      tier = 3;
      boost = ACTIVITY_BOOST_TIERS.TIER_3.boost;
    } else {
      tier = 4;
      boost = ACTIVITY_BOOST_TIERS.TIER_4.boost;
    }

    // Apply maximum boost cap
    boost = Math.min(boost, MAX_ACTIVITY_BOOST);

    // Generate explanation
    const explanation = `Tier ${tier} activity boost: ${(boost * 100).toFixed(1)}% based on ${validActivities.length} activity/activities with average impact score of ${averageImpactScore.toFixed(1)}`;

    return {
      boost,
      tier,
      averageImpactScore,
      activitiesAnalyzed: validActivities.length,
      explanation,
    };
  } catch (error) {
    logError('Error calculating activity boost', error as Error);
    return {
      boost: 0,
      tier: 4,
      averageImpactScore: 0,
      activitiesAnalyzed: 0,
      explanation: 'Error calculating activity boost',
    };
  }
}
