/**
 * ImpactScorer
 *
 * Calculates impact scores for activities based on commitment, leadership,
 * achievements, and category-specific factors.
 */

import type {
  Activity,
  ImpactScoreBreakdown,
  DepthBreadthAnalysis,
} from '../types';
import { ActivityCategory } from '../types';
import { calculateTotalHours, clamp } from '../utils';

/**
 * ImpactScorer Class
 *
 * Provides detailed impact scoring for activities.
 */
export class ImpactScorer {
  /**
   * Calculate commitment score (0-100)
   * Based on hours per week × weeks per year × years of participation
   */
  scoreCommitment(activity: Activity): number {
    const totalHours = calculateTotalHours(
      activity.hoursPerWeek,
      activity.weeksPerYear,
      activity.yearsOfParticipation
    );

    // Normalize to 0-100 scale
    // Assume max commitment is 20 hrs/week × 40 weeks/year × 4 years = 3200 hours
    const MAX_HOURS = 3200;
    return clamp((totalHours / MAX_HOURS) * 100, 0, 100);
  }

  /**
   * Calculate leadership score (0-100)
   * Higher score for leadership roles
   */
  scoreLeadership(activity: Activity): number {
    if (!activity.hasLeadershipRole) {
      return 0;
    }

    // Base leadership score
    let score = 50;

    // Boost for specific titles
    const title = activity.leadershipTitle?.toLowerCase() || '';
    if (title.includes('president') || title.includes('founder')) {
      score = 100;
    } else if (title.includes('captain') || title.includes('director')) {
      score = 90;
    } else if (title.includes('vp') || title.includes('vice')) {
      score = 80;
    } else if (title.includes('officer') || title.includes('secretary')) {
      score = 70;
    } else if (title.includes('lead') || title.includes('chair')) {
      score = 75;
    }

    return score;
  }

  /**
   * Calculate achievement score (0-100)
   * Based on awards and recognition
   */
  scoreAchievement(activity: Activity): number {
    const awards = activity.awardsReceived || [];

    if (awards.length === 0) {
      return 0;
    }

    let score = 0;

    awards.forEach((award) => {
      const lowerAward = award.toLowerCase();

      // National/International
      if (
        lowerAward.includes('national') ||
        lowerAward.includes('international') ||
        lowerAward.includes('world')
      ) {
        score += 40;
      }
      // State/Regional
      else if (lowerAward.includes('state') || lowerAward.includes('regional')) {
        score += 25;
      }
      // Local/School
      else {
        score += 10;
      }
    });

    return clamp(score, 0, 100);
  }

  /**
   * Calculate impact score (0-100)
   * Based on people impacted or organization founded
   */
  scoreImpact(activity: Activity): number {
    if (!activity.peopleImpacted && !activity.impactNarrative) {
      return 0;
    }

    let score = 0;

    // People impacted
    if (activity.peopleImpacted) {
      const people = activity.peopleImpacted;
      if (people >= 1000) {
        score = 100;
      } else if (people >= 500) {
        score = 80;
      } else if (people >= 100) {
        score = 60;
      } else if (people >= 50) {
        score = 40;
      } else {
        score = 20;
      }
    }

    // Has impact narrative
    if (activity.impactNarrative && activity.impactNarrative.length > 50) {
      score = Math.max(score, 30); // Minimum 30 for having a narrative
    }

    return score;
  }

  /**
   * Get category-specific multiplier
   */
  getCategoryMultiplier(category: ActivityCategory): number {
    // Categories with higher impact potential get higher multipliers
    const multipliers: Partial<Record<ActivityCategory, number>> = {
      [ActivityCategory.RESEARCH]: 1.5,
      [ActivityCategory.ENTREPRENEURSHIP]: 1.5,
      [ActivityCategory.COMMUNITY_SERVICE]: 1.3,
      [ActivityCategory.STUDENT_GOVERNMENT]: 1.3,
      [ActivityCategory.DEBATE]: 1.2,
      [ActivityCategory.STEM_COMPETITIONS]: 1.2,
      [ActivityCategory.ROBOTICS]: 1.2,
      [ActivityCategory.HEALTHCARE_ACTIVITIES]: 1.3,
      [ActivityCategory.INTERNATIONAL_EXPERIENCE]: 1.4,
    };

    return multipliers[category] || 1.0;
  }

  /**
   * Calculate detailed impact breakdown for an activity
   */
  calculateImpactBreakdown(activity: Activity): ImpactScoreBreakdown {
    const commitmentScore = this.scoreCommitment(activity);
    const leadershipScore = this.scoreLeadership(activity);
    const achievementScore = this.scoreAchievement(activity);
    const impactScore = this.scoreImpact(activity);
    const categoryMultiplier = this.getCategoryMultiplier(activity.category);

    // Weighted average of components
    const baseScore =
      commitmentScore * 0.3 +
      leadershipScore * 0.25 +
      achievementScore * 0.25 +
      impactScore * 0.2;

    const totalScore = clamp(baseScore * categoryMultiplier, 0, 100);

    // Generate explanation
    const parts: string[] = [];
    if (commitmentScore > 0) {
      parts.push(`commitment (${commitmentScore.toFixed(0)})`);
    }
    if (leadershipScore > 0) {
      parts.push(`leadership (${leadershipScore.toFixed(0)})`);
    }
    if (achievementScore > 0) {
      parts.push(`achievements (${achievementScore.toFixed(0)})`);
    }
    if (impactScore > 0) {
      parts.push(`impact (${impactScore.toFixed(0)})`);
    }

    const explanation =
      parts.length > 0
        ? `Score from ${parts.join(', ')}. Category multiplier: ${categoryMultiplier}x`
        : 'No scoring data available';

    return {
      activityId: activity.id,
      activityName: activity.name,
      commitmentScore,
      leadershipScore,
      achievementScore,
      impactScore,
      categoryMultiplier,
      totalScore,
      explanation,
    };
  }

  /**
   * Calculate impact for all activities
   */
  calculateAllImpacts(activities: Activity[]): ImpactScoreBreakdown[] {
    return activities.map((activity) => this.calculateImpactBreakdown(activity));
  }

  /**
   * Analyze depth vs breadth
   */
  analyzeDepthBreadth(activities: Activity[]): DepthBreadthAnalysis {
    if (activities.length === 0) {
      return {
        depthScore: 0,
        breadthScore: 0,
        depthActivities: [],
        breadthCategories: [],
        recommendation: 'Add activities to see depth vs breadth analysis',
        balance: 'balanced',
      };
    }

    // Calculate depth score: high commitment in specific activities
    const commitmentScores = activities.map((a) => this.scoreCommitment(a));
    const maxCommitment = Math.max(...commitmentScores);
    const avgCommitment = commitmentScores.reduce((sum, s) => sum + s, 0) / commitmentScores.length;
    const depthScore = clamp((maxCommitment * 0.6 + avgCommitment * 0.4), 0, 100);

    // Find activities showing deep commitment (commitment score > 60)
    const depthActivities = activities.filter((a) => this.scoreCommitment(a) > 60);

    // Calculate breadth score: variety of categories
    const categorySet = new Set(activities.map((a) => a.category));
    const breadthCategories = Array.from(categorySet);
    const numCategories = breadthCategories.length;
    // Assume 8 categories is excellent breadth
    const breadthScore = clamp((numCategories / 8) * 100, 0, 100);

    // Determine balance
    let balance: 'depth-heavy' | 'breadth-heavy' | 'balanced';
    const diff = Math.abs(depthScore - breadthScore);
    if (diff < 20) {
      balance = 'balanced';
    } else if (depthScore > breadthScore) {
      balance = 'depth-heavy';
    } else {
      balance = 'breadth-heavy';
    }

    // Generate recommendation
    let recommendation: string;
    if (balance === 'balanced') {
      recommendation =
        'Great balance! You show both deep commitment and variety in your activities.';
    } else if (balance === 'depth-heavy') {
      recommendation =
        'You show deep commitment to specific activities. Consider adding activities in different categories for more variety.';
    } else {
      recommendation =
        'You have good variety in activities. Consider deepening your involvement in 1-2 key activities.';
    }

    return {
      depthScore,
      breadthScore,
      depthActivities,
      breadthCategories,
      recommendation,
      balance,
    };
  }
}
