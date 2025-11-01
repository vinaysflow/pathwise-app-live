/**
 * Application Limits
 *
 * Core limits and constraints for the application tracking system.
 */

/**
 * Maximum Applications Allowed
 * CRITICAL: Hard limit of 12 schools for alpha version
 * This is a business rule that must be strictly enforced
 */
export const MAX_APPLICATIONS = 12;

/**
 * Minimum Applications
 * No minimum, but 0 applications is valid
 */
export const MIN_APPLICATIONS = 0;

/**
 * Recommended Application Count
 * Recommended number of schools to apply to for a balanced portfolio
 */
export const RECOMMENDED_APPLICATIONS = 8;

/**
 * Recommended Portfolio Mix
 * Recommended distribution of schools by classification
 */
export const RECOMMENDED_PORTFOLIO_MIX = {
  safety: { min: 2, max: 3, ideal: 2 },
  match: { min: 4, max: 6, ideal: 5 },
  reach: { min: 2, max: 3, ideal: 2 },
  possible: { min: 0, max: 2, ideal: 1 },
} as const;

/**
 * Default Deadline Offset (months)
 * Default: 3 months from today
 */
export const DEFAULT_DEADLINE_OFFSET_MONTHS = 3;

/**
 * Maximum Essay Count Per Application
 */
export const MAX_ESSAYS_PER_APPLICATION = 10;

/**
 * Maximum Recommendations Per Application
 */
export const MAX_RECOMMENDATIONS_PER_APPLICATION = 5;

/**
 * Maximum Requirements Per Application
 */
export const MAX_REQUIREMENTS_PER_APPLICATION = 50;
