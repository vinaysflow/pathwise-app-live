/**
 * Recommendation Engine
 *
 * Smart rule-based system that provides actionable "should I apply?" guidance
 * to students for each school based on admission probability, match score,
 * and financial fit.
 *
 * Architecture: Extensible rule engine pattern (neural engine concept)
 * - Easy to add new rules
 * - Priority-based evaluation
 * - A/B testable via feature flags
 * - Observable for analytics
 *
 * Based on Reddit research: Students ask "should I apply?" constantly
 */

import type { StudentProfile } from '../../types/StudentProfile.types';
import { logError } from '../../utils/monitoring';

/**
 * School recommendation result
 */
export interface RecommendationResult {
  /** Recommendation label: "Lottery Ticket" | "Strong Recommend" | "Good Fit" | "Consider Carefully" */
  label: string;
  /** Short message (1 sentence) */
  message: string;
  /** Detailed reasoning (2-3 sentences) explaining WHY */
  reasoning: string;
  /** Color indicator: red | green | blue | yellow */
  color: 'red' | 'green' | 'blue' | 'yellow';
  /** Priority (higher = shown first) */
  priority: number;
}

/**
 * Simplified school interface (works with existing School type)
 */
interface SchoolForRecommendation {
  name: string;
  admissionProbability?: number;
  matchScore?: number;
  netCost?: number;
  acceptanceRate?: number;
}

/**
 * Budget threshold constants (in USD)
 */
const BUDGET_THRESHOLDS = {
  low: 20000,
  medium: 40000,
  high: 60000,
};

/**
 * Recommendation thresholds (configurable for future tuning)
 */
const THRESHOLDS = {
  LOTTERY_TICKET_CHANCE: 10, // <10% admission chance
  SAFETY_THRESHOLD: 85, // >=85% admission chance
  HIGH_MATCH_SCORE: 75, // >=75 match score
  AFFORDABLE_MULTIPLIER: 1.5, // Within 1.5x budget
};

/**
 * Get budget maximum based on student profile
 */
function getBudgetMax(profile: StudentProfile): number {
  const budget = (profile as any).budget;
  if (!budget) return BUDGET_THRESHOLDS.high; // Default to high if not specified

  const budgetMap: Record<string, number> = {
    low: BUDGET_THRESHOLDS.low,
    medium: BUDGET_THRESHOLDS.medium,
    high: BUDGET_THRESHOLDS.high,
  };

  return budgetMap[budget] || BUDGET_THRESHOLDS.medium;
}

/**
 * Check if school is affordable for student
 */
function isAffordable(school: SchoolForRecommendation, profile: StudentProfile): boolean {
  if (!school.netCost) return true; // No cost data = assume affordable
  const budgetMax = getBudgetMax(profile);
  return school.netCost <= budgetMax * THRESHOLDS.AFFORDABLE_MULTIPLIER;
}

/**
 * Rule 1: Lottery Ticket - Very low admission chance (<10%)
 *
 * Priority: HIGHEST (1) - Override all other recommendations
 * When: admissionProbability < 10%
 * Message: Apply only if you genuinely love this school
 */
function evaluateLotteryTicket(
  school: SchoolForRecommendation,
  profile: StudentProfile
): RecommendationResult | null {
  const chance = school.admissionProbability || 0;

  if (chance < THRESHOLDS.LOTTERY_TICKET_CHANCE) {
    return {
      label: 'Lottery Ticket',
      message: 'Apply only if you love this school AND can afford the $90 fee',
      reasoning: `With a ${chance}% admission probability, this is a long shot for even the strongest applicants. Make sure you have 6-8 realistic schools before spending time here.`,
      color: 'red',
      priority: 1,
    };
  }

  return null;
}

/**
 * Rule 2: Strong Recommend - High fit + affordable + high chance
 *
 * Priority: HIGH (2)
 * When: admissionProbability >= 85% AND matchScore >= 75 AND affordable
 * Message: Excellent fit + affordable + high probability
 */
function evaluateStrongRecommend(
  school: SchoolForRecommendation,
  profile: StudentProfile
): RecommendationResult | null {
  const chance = school.admissionProbability || 0;
  const matchScore = school.matchScore || 0;

  if (
    chance >= THRESHOLDS.SAFETY_THRESHOLD &&
    matchScore >= THRESHOLDS.HIGH_MATCH_SCORE &&
    isAffordable(school, profile)
  ) {
    return {
      label: 'Strong Recommend',
      message: 'Excellent fit + affordable + high probability',
      reasoning: `This school checks all the boxes: strong academic match (${matchScore}% fit), high admission probability (${chance}%), and within your budget. This is a great choice for your list.`,
      color: 'green',
      priority: 2,
    };
  }

  return null;
}

/**
 * Rule 3: Good Fit - High match score (>75)
 *
 * Priority: MEDIUM (3)
 * When: matchScore >= 75
 * Message: Worth applying - you're competitive here
 */
function evaluateGoodFit(
  school: SchoolForRecommendation,
  profile: StudentProfile
): RecommendationResult | null {
  const matchScore = school.matchScore || 0;

  if (matchScore >= THRESHOLDS.HIGH_MATCH_SCORE) {
    return {
      label: 'Good Fit',
      message: `Worth applying - you're competitive here (${matchScore}% fit)`,
      reasoning: `Your profile aligns well with what this school looks for. With a ${matchScore}% match score, you have a solid chance if you submit a strong application.`,
      color: 'blue',
      priority: 3,
    };
  }

  return null;
}

/**
 * Rule 4: Consider Carefully - Default fallback
 *
 * Priority: LOW (4) - Last resort
 * When: None of the above rules match
 * Message: Review fit dimensions before deciding
 */
function evaluateConsiderCarefully(
  school: SchoolForRecommendation,
  profile: StudentProfile
): RecommendationResult {
  const matchScore = school.matchScore || 0;
  const chance = school.admissionProbability || 0;

  return {
    label: 'Consider Carefully',
    message: 'Review fit dimensions before deciding',
    reasoning: `This school has moderate fit (${matchScore}% match, ${chance}% admission probability). Review the program offerings, campus culture, and costs before applying.`,
    color: 'yellow',
    priority: 4,
  };
}

/**
 * Main recommendation function
 *
 * Evaluates rules in priority order (highest first) and returns the first match
 * This is the "neural engine" - easy to extend with new rules
 *
 * @param school - School data with admissionProbability, matchScore, netCost
 * @param profile - Student profile with budget preference
 * @returns Recommendation result with label, message, reasoning, color
 *
 * @example
 * const recommendation = getSchoolRecommendation(
 *   { name: 'MIT', admissionProbability: 8, matchScore: 65, netCost: 20000 },
 *   { gpa: 3.9, satScore: 1500, budget: 'medium' }
 * );
 * // Returns: { label: 'Lottery Ticket', message: '...', reasoning: '...', color: 'red' }
 */
export function getSchoolRecommendation(
  school: SchoolForRecommendation,
  profile: StudentProfile
): RecommendationResult {
  try {
    // Input validation
    if (!school) {
      logError(new Error('School data is required'), {
        component: 'recommendationEngine',
        action: 'getSchoolRecommendation'
      });
      return {
        label: 'Consider Carefully',
        message: 'Unable to generate recommendation',
        reasoning: 'School data is missing',
        color: 'yellow',
        priority: 0
      };
    }

    if (!profile) {
      logError(new Error('Student profile is required'), {
        component: 'recommendationEngine',
        action: 'getSchoolRecommendation'
      });
      return {
        label: 'Consider Carefully',
        message: 'Unable to generate recommendation',
        reasoning: 'Student profile is missing',
        color: 'yellow',
        priority: 0
      };
    }

    // Evaluate rules in priority order (highest priority first)
    const rules = [
      evaluateLotteryTicket,
      evaluateStrongRecommend,
      evaluateGoodFit,
    ];

    for (const rule of rules) {
      try {
        const result = rule(school, profile);
        if (result) return result;
      } catch (ruleError) {
        logError(ruleError as Error, {
          component: 'recommendationEngine',
          action: 'ruleEvaluation',
          metadata: { ruleName: rule.name }
        });
        // Continue to next rule
      }
    }

    // Fallback to default recommendation
    return evaluateConsiderCarefully(school, profile);
  } catch (error) {
    logError(error as Error, {
      component: 'recommendationEngine',
      action: 'getSchoolRecommendation',
      metadata: {
        hasSchool: !!school,
        hasProfile: !!profile,
        schoolName: school?.name
      }
    });
    // Return safe default
    return {
      label: 'Consider Carefully',
      message: 'Unable to generate recommendation',
      reasoning: 'An error occurred while analyzing this school',
      color: 'yellow',
      priority: 0
    };
  }
}

/**
 * Batch recommendation function for multiple schools
 *
 * @param schools - Array of schools to evaluate
 * @param profile - Student profile
 * @returns Array of schools with recommendations attached
 */
export function getSchoolRecommendations<T extends SchoolForRecommendation>(
  schools: T[],
  profile: StudentProfile
): Array<T & { recommendation: RecommendationResult }> {
  try {
    // Input validation
    if (!Array.isArray(schools)) {
      logError(new Error('Schools must be an array'), {
        component: 'recommendationEngine',
        action: 'getSchoolRecommendations'
      });
      return [];
    }

    if (!profile) {
      logError(new Error('Student profile is required'), {
        component: 'recommendationEngine',
        action: 'getSchoolRecommendations'
      });
      return [];
    }

    return schools.map((school) => ({
      ...school,
      recommendation: getSchoolRecommendation(school, profile),
    }));
  } catch (error) {
    logError(error as Error, {
      component: 'recommendationEngine',
      action: 'getSchoolRecommendations',
      metadata: {
        schoolsCount: schools?.length || 0,
        hasProfile: !!profile
      }
    });
    return []; // Graceful degradation
  }
}
