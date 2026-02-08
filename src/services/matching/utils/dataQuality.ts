/**
 * Data Quality Assessment - Level 1 Utility
 *
 * Computes a data quality score for each school and determines
 * whether it has enough data to produce meaningful matching results.
 *
 * Philosophy: Schools with essentially zero data should not
 * receive inflated scores from optimistic defaults.
 *
 * @module dataQuality
 */

import type { School } from '../types/MatchingAlgorithm.types';
import { hasProgramData } from './dataExtractors';

/**
 * Result of a data quality assessment for a school
 */
export interface DataQualityResult {
  /** Overall data quality score (0-100) */
  score: number;
  /** Whether the school meets the minimum data threshold for matching */
  hasMinimumData: boolean;
  /** Human-readable flags for missing data categories */
  flags: string[];
}

/**
 * Check if a school has any real admissions data
 *
 * Returns true if the school has at least one of:
 * - acceptance_rate (as a positive number)
 *
 * @example
 * hasAdmissionsData({ acceptance_rate: 20 }) // true
 * hasAdmissionsData({ acceptance_rate: null }) // false
 * hasAdmissionsData({}) // false
 */
export function hasAdmissionsData(school: School): boolean {
  const ar = (school as any).acceptance_rate ?? (school as any).acceptanceRate ?? (school as any).ar;
  return typeof ar === 'number' && isFinite(ar) && ar > 0;
}

/**
 * Check if a school has any cost/financial data
 *
 * Returns true if any of these fields is populated with a positive number:
 * - average_net_price_by_income (non-empty object)
 * - avg_net_price / average_net_price
 * - tuition_in_state / tuition_in_state
 * - tuition_out_of_state / tuition_out_state
 *
 * @example
 * hasCostData({ tuition_in_state: 15000 }) // true
 * hasCostData({ avg_net_price: 0 }) // false
 * hasCostData({}) // false
 */
export function hasCostData(school: School): boolean {
  const s = school as any;

  // Check income-bracket pricing object
  const brackets = s.average_net_price_by_income ?? s.averageNetPriceByIncome;
  if (brackets && typeof brackets === 'object' && !Array.isArray(brackets)) {
    const vals = Object.values(brackets) as number[];
    if (vals.some(v => typeof v === 'number' && v > 0)) return true;
  }

  // Check flat price fields
  const fields = [
    s.avg_net_price, s.average_net_price, s.averageNetPrice,
    s.tuition_in_state, s.tuitionInState,
    s.tuition_out_of_state, s.tuition_out_state, s.tuitionOutOfState,
    s.tuition,
  ];

  return fields.some(v => typeof v === 'number' && isFinite(v) && v > 0);
}

/**
 * Check if a school has strengths data
 */
function hasStrengthsData(school: School): boolean {
  const s = school as any;
  return Array.isArray(s.strengths) && s.strengths.length > 0;
}

/**
 * Check if a school has graduation/retention data
 */
function hasOutcomesData(school: School): boolean {
  const s = school as any;
  const grad = s.four_year_graduation_rate ?? s.fourYearGraduationRate ?? s.six_year_graduation_rate;
  const ret = s.retention_rate ?? s.retentionRate;
  return (typeof grad === 'number' && grad > 0) || (typeof ret === 'number' && ret > 0);
}

/**
 * Compute a data quality assessment for a school.
 *
 * Scoring breakdown (0-100):
 * - Admissions data (acceptance rate): 30 pts
 * - Cost data (tuition / net price):   30 pts
 * - Programs data (programs JSONB):    20 pts
 * - Strengths data:                    10 pts
 * - Outcomes data (grad/retention):    10 pts
 *
 * `hasMinimumData` is true when the school has **at least one** of
 * admissions data OR cost data. Schools with neither are considered
 * unknowable and should not appear in matching results.
 *
 * @example
 * computeDataQuality({ acceptance_rate: 20, tuition_in_state: 15000 })
 * // { score: 60, hasMinimumData: true, flags: ['No programs data', ...] }
 *
 * computeDataQuality({})
 * // { score: 0, hasMinimumData: false, flags: ['No admissions data', ...] }
 */
export function computeDataQuality(school: School): DataQualityResult {
  let score = 0;
  const flags: string[] = [];

  const hasAdmissions = hasAdmissionsData(school);
  const hasCost = hasCostData(school);
  const hasPrograms = hasProgramData(school);
  const hasStrengths = hasStrengthsData(school);
  const hasOutcomes = hasOutcomesData(school);

  if (hasAdmissions) {
    score += 30;
  } else {
    flags.push('No admissions data');
  }

  if (hasCost) {
    score += 30;
  } else {
    flags.push('No cost data');
  }

  if (hasPrograms) {
    score += 20;
  } else {
    flags.push('No programs data');
  }

  if (hasStrengths) {
    score += 10;
  } else {
    flags.push('No strengths data');
  }

  if (hasOutcomes) {
    score += 10;
  } else {
    flags.push('No outcomes data');
  }

  return {
    score,
    hasMinimumData: hasAdmissions || hasCost,
    flags,
  };
}
