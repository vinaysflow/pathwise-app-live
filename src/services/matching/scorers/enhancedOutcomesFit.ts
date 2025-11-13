/**
 * Enhanced Outcomes Fit Scorer - Level 3 Composite
 *
 * Calculates Return on Investment (ROI) using real career earnings
 * and graduation rates to assess long-term value.
 *
 * Philosophy: Value = Career outcomes + Graduation success
 */

import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import { getEarningsAfterYears, getNetPriceForIncome } from '../utils/dataExtractors';
import { scoreROI, scoreGraduationQuality } from './helpers/scoreCalculators';

/**
 * Parse income value (can be string or number)
 */
function parseIncome(value: string | number | undefined): number {
  if (!value) return 0;
  if (typeof value === 'number') return value;

  const str = value.toLowerCase().trim();
  if (str.includes('-')) {
    const [low, high] = str.split('-').map(v => {
      const num = parseInt(v.replace(/[^0-9]/g, ''));
      const multiplier = v.includes('k') ? 1000 : 1;
      return num * multiplier;
    });
    return (low + high) / 2;
  }

  const num = parseInt(str.replace(/[^0-9]/g, ''));
  const multiplier = str.includes('k') ? 1000 : 1;
  return num * multiplier;
}

/**
 * Calculate Enhanced Outcomes Fit score (0-10 points)
 *
 * Uses new enriched data:
 * - median_earnings_10_yrs (or 8, or 6 years post-graduation)
 * - average_net_price_by_income (real cost for student's income bracket)
 * - four_year_graduation_rate (% completing in 4 years)
 *
 * Scoring logic:
 * 1. Calculate ROI: (Earnings × 6 working years) - (Net Price × 4 school years)
 * 2. Score ROI ratio (0-10 points, 60% weight)
 * 3. Score graduation rate (0-10 points, 40% weight)
 * 4. Return weighted average
 *
 * ROI Formula:
 * - Total Earnings = median_earnings_10yrs × 6 years of work
 * - Total Cost = net_price × 4 years of school
 * - Profit = Total Earnings - Total Cost
 * - ROI Ratio = Profit / Total Cost
 *
 * @param student - Student profile with income and budget
 * @param school - School with earnings and graduation data
 * @returns Score from 0-10
 *
 * @example
 * // MIT: $150K earnings, $20K net price, 95% grad rate
 * calculateEnhancedOutcomesFit(
 *   { familyIncome: 60000, budget: 25000 },
 *   {
 *     median_earnings_10_yrs: 150000,
 *     average_net_price_by_income: { '48001-75000': 20000 },
 *     four_year_graduation_rate: 0.95
 *   }
 * ) // Returns 10 (max score: excellent ROI + grad rate)
 *
 * @example
 * // Expensive school with poor outcomes
 * calculateEnhancedOutcomesFit(
 *   { familyIncome: 50000, budget: 25000 },
 *   {
 *     median_earnings_10_yrs: 45000,
 *     average_net_price_by_income: { '48001-75000': 35000 },
 *     four_year_graduation_rate: 0.50
 *   }
 * ) // Returns ~1.4 (poor ROI + low grad rate)
 */
export function calculateEnhancedOutcomesFit(
  student: StudentProfile,
  school: School
): number {
  // Step 1: Get median earnings (prefer 10-year, fallback to 8 or 6)
  const earnings = getEarningsAfterYears(school, 10);

  // Step 2: Get real net price for student's income
  const familyIncome = parseIncome(student.familyIncome);
  const netPrice = getNetPriceForIncome(school, familyIncome);

  // Step 3: Calculate ROI
  let roiScore = 0;

  if (earnings > 0 && netPrice >= 0) {
    // Total earnings over 6 working years (after 4 years of school)
    const totalEarnings = earnings * 6;

    // Total cost over 4 years of school
    const totalCost = netPrice * 4;

    if (totalCost === 0) {
      // Free school = infinite ROI = max score
      roiScore = 10;
    } else {
      // Calculate ROI ratio
      const profit = totalEarnings - totalCost;
      const roiRatio = profit / totalCost;

      // Score the ROI
      roiScore = scoreROI(roiRatio);
    }
  } else if (earnings === 0) {
    // No earnings data, can't calculate ROI
    // Will rely solely on graduation rate
    roiScore = 0;
  }

  // Step 4: Score graduation rate
  const gradRate = school.four_year_graduation_rate ?? 0.65; // Default to 65%
  const gradScore = scoreGraduationQuality(gradRate);

  // Step 5: Weighted average (ROI 60%, Grad Rate 40%)
  const totalScore = (roiScore * 0.6) + (gradScore * 0.4);

  // Clamp to valid range
  return Math.max(0, Math.min(10, totalScore));
}
