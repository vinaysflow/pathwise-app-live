/**
 * Data Extractors - Pure Functions (Level 1 Building Blocks)
 *
 * These are foundational utilities that extract specific data from
 * complex school objects. All functions are pure (no side effects).
 *
 * Philosophy: Each function does ONE thing well
 */

import type { School } from '../types/MatchingAlgorithm.types';
import { getCIPFromMajor } from '../../../utils/cipLookup';

/**
 * Extract major percentage from programs JSONB field
 *
 * @param school - School with programs data
 * @param majorKey - Key in programs JSONB (e.g., 'computer', 'engineering')
 * @returns Percentage as decimal (0.30 = 30%) or 0 if not found
 *
 * @example
 * getMajorPercentage({ programs: { computer: 0.30 } }, 'computer') // 0.30
 * getMajorPercentage({ programs: {} }, 'computer') // 0
 * getMajorPercentage({}, 'computer') // 0
 */
export function getMajorPercentage(school: School, majorKey: string): number {
  try {
    if (!school?.programs || typeof school.programs !== 'object') {
      return 0;
    }
    const value = school.programs[majorKey];
    return typeof value === 'number' ? value : 0;
  } catch {
    return 0;
  }
}

/**
 * Check if a school has meaningful program data in its `programs` JSONB field.
 *
 * Returns `true` only when `school.programs` is a non-null, non-array plain
 * object with at least one key.  The bulk-load placeholder `'[]'::jsonb` (an
 * empty JSON array), `null`, `undefined`, and `{}` all return `false`.
 *
 * @example
 * hasProgramData({ programs: { computer: 0.30 } }) // true
 * hasProgramData({ programs: null })                // false
 * hasProgramData({ programs: [] })                  // false  (bulk-load placeholder)
 * hasProgramData({ programs: {} })                  // false  (empty object)
 */
export function hasProgramData(school: School): boolean {
  const p = school?.programs;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  return Object.keys(p).length > 0;
}

/**
 * Get net price for specific family income bracket
 *
 * Uses average_net_price_by_income JSONB field, with fallback chain
 *
 * @param school - School with pricing data
 * @param income - Family income in dollars
 * @returns Net price in dollars, or 0 if no data
 *
 * @example
 * getNetPriceForIncome(school, 25000) // Returns 0-30K bracket price
 * getNetPriceForIncome(school, 50000) // Returns 48-75K bracket price
 * getNetPriceForIncome({}, 50000) // 0 (no data)
 */
export function getNetPriceForIncome(school: School, income: number): number {
  try {
    const brackets = school.average_net_price_by_income;

    if (brackets && typeof brackets === 'object') {
      let bracketPrice: number | null = null;

      if (income <= 30000) {
        bracketPrice = brackets['0-30000'] || null;
      } else if (income <= 48000) {
        bracketPrice = brackets['30001-48000'] || null;
      } else if (income <= 75000) {
        bracketPrice = brackets['48001-75000'] || null;
      } else if (income <= 110000) {
        bracketPrice = brackets['75001-110000'] || null;
      } else {
        bracketPrice = brackets['110001-plus'] || null;
      }

      if (bracketPrice !== null && bracketPrice > 0) {
        return bracketPrice;
      }
    }

    // Fallback chain: avg_net_price → tuition_out_of_state → tuition_in_state
    return (
      school.avg_net_price ||
      school.tuition_out_of_state ||
      school.tuition_in_state ||
      0
    );
  } catch {
    return school.tuition_out_of_state || school.tuition_in_state || 0;
  }
}

/**
 * Get median earnings after specified years
 *
 * Attempts to get requested year's earnings, falls back to best available
 *
 * @param school - School with earnings data
 * @param years - Years after entry (6, 8, or 10)
 * @returns Median earnings in dollars, or 0 if no data
 *
 * @example
 * getEarningsAfterYears(school, 10) // Preferred: 10-year earnings
 * getEarningsAfterYears(school, 6) // Falls back to 10 if 6 unavailable
 */
export function getEarningsAfterYears(
  school: School,
  years: 6 | 8 | 10
): number {
  try {
    // Try exact match first
    if (years === 6 && school.median_earnings_6_yrs) {
      return school.median_earnings_6_yrs;
    }
    if (years === 8 && school.median_earnings_8_yrs) {
      return school.median_earnings_8_yrs;
    }
    if (years === 10 && school.median_earnings_10_yrs) {
      return school.median_earnings_10_yrs;
    }

    // Fallback: Try any available (prefer longer timeframe)
    return (
      school.median_earnings_10_yrs ||
      school.median_earnings_8_yrs ||
      school.median_earnings_6_yrs ||
      0
    );
  } catch {
    return 0;
  }
}

/**
 * Get diversity percentage for specific ethnicity
 *
 * @param school - School with demographics data
 * @param ethnicity - Ethnicity key ('hispanic', 'black', 'asian', etc.)
 * @returns Percentage as decimal (0.25 = 25%), or 0 if not found
 *
 * @example
 * getDiversityPercentage(school, 'hispanic') // 0.25
 * getDiversityPercentage({}, 'hispanic') // 0
 */
export function getDiversityPercentage(
  school: School,
  ethnicity: string
): number {
  try {
    const demographics = school.demographics?.race_ethnicity;
    if (!demographics || typeof demographics !== 'object') {
      return 0;
    }
    const value = demographics[ethnicity];
    return typeof value === 'number' ? value : 0;
  } catch {
    return 0;
  }
}

/**
 * Map user-friendly major name to database JSONB key
 *
 * @param major - User-friendly major name (string or array)
 * @returns Database key for programs JSONB field
 *
 * @example
 * getMajorKey('Computer Science') // 'computer'
 * getMajorKey('Business') // 'business_marketing'
 * getMajorKey(['tech', 'business']) // 'tech' (uses first element)
 */
export function getMajorKey(major: string | string[]): string {
  // Handle array: use first element
  const majorStr = Array.isArray(major) ? (major[0] || '') : major;
  
  // Guard: must be a string
  if (!majorStr || typeof majorStr !== 'string') {
    return '';
  }

  const cipMatch = getCIPFromMajor(majorStr);
  if (cipMatch?.scorecardKey) {
    return cipMatch.scorecardKey;
  }

  const mapping: Record<string, string> = {
    'Computer Science': 'computer',
    'Engineering': 'engineering',
    'Business': 'business_marketing',
    'Business Administration': 'business_marketing',
    'Biology': 'biological',
    'Biological Sciences': 'biological',
    'Mathematics': 'mathematics',
    'Math': 'mathematics',
    'Physics': 'physical_science',
    'Chemistry': 'physical_science',
    'Psychology': 'psychology',
    'English': 'english',
    'History': 'history',
    'Political Science': 'social_science',
    'Sociology': 'social_science',
    'Economics': 'social_science',
    'Education': 'education',
    'Nursing': 'health',
    'Health Sciences': 'health',
    'Communications': 'communication',
    'Visual Arts': 'visual_performing',
    'Performing Arts': 'visual_performing',
    'Architecture': 'architecture',
    // Handle common lowercase/abbreviated forms
    'tech': 'computer',
    'technology': 'computer',
    'business': 'business_marketing',
    'engineering': 'engineering',
  };

  return mapping[majorStr] || majorStr.toLowerCase().replace(/\s+/g, '_');
}
