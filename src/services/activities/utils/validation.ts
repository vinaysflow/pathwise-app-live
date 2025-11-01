/**
 * Activity Validation Utilities
 */

import type {
  Activity,
  ActivityInput,
  ActivityValidationResult,
  ActivityCategory,
} from '../types';

/**
 * Validate activity input
 */
export function validateActivityInput(input: ActivityInput): ActivityValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required fields
  if (!input.name || input.name.trim().length === 0) {
    errors.push('Activity name is required');
  }

  if (!input.category) {
    errors.push('Activity category is required');
  }

  // Hours per week validation
  if (input.hoursPerWeek !== undefined) {
    if (input.hoursPerWeek < 0) {
      errors.push('Hours per week cannot be negative');
    } else if (input.hoursPerWeek > 168) {
      errors.push('Hours per week cannot exceed 168 (total hours in a week)');
    } else if (input.hoursPerWeek > 40) {
      warnings.push('Hours per week seems very high (over 40 hours)');
    }
  }

  // Weeks per year validation
  if (input.weeksPerYear !== undefined) {
    if (input.weeksPerYear < 0) {
      errors.push('Weeks per year cannot be negative');
    } else if (input.weeksPerYear > 52) {
      errors.push('Weeks per year cannot exceed 52');
    }
  }

  // Years of participation validation
  if (input.yearsOfParticipation !== undefined) {
    if (input.yearsOfParticipation < 0) {
      errors.push('Years of participation cannot be negative');
    } else if (input.yearsOfParticipation > 4) {
      warnings.push('Years of participation exceeds typical high school duration (4 years)');
    }
  }

  // Leadership validation
  if (input.hasLeadershipRole && !input.leadershipTitle) {
    warnings.push('Consider adding a leadership title for better impact');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate activity (full object)
 */
export function validateActivity(activity: Activity): ActivityValidationResult {
  return validateActivityInput({
    name: activity.name,
    category: activity.category,
    hoursPerWeek: activity.hoursPerWeek,
    weeksPerYear: activity.weeksPerYear,
    yearsOfParticipation: activity.yearsOfParticipation,
    hasLeadershipRole: activity.hasLeadershipRole,
    leadershipTitle: activity.leadershipTitle,
    description: activity.description,
    details: activity.details,
  });
}

/**
 * Check if activity name is duplicate
 */
export function isDuplicateActivity(
  activities: Map<string, Activity>,
  name: string,
  excludeId?: string
): boolean {
  const normalizedName = name.toLowerCase().trim();

  for (const [id, activity] of activities.entries()) {
    if (id === excludeId) continue;
    if (activity.name.toLowerCase().trim() === normalizedName) {
      return true;
    }
  }

  return false;
}

/**
 * Validate category
 */
export function isValidCategory(category: string): category is ActivityCategory {
  return Object.values(ActivityCategory).includes(category as ActivityCategory);
}
