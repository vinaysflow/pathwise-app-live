/**
 * Enhanced Financial Fit Scorer - Level 3 Composite
 *
 * Uses income-based net pricing (REAL cost) instead of sticker price,
 * plus debt burden analysis for comprehensive affordability assessment.
 *
 * Philosophy: Real affordability, not sticker prices
 */

import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import { getNetPriceForIncome } from '../utils/dataExtractors';
import { hasCostData } from '../utils/dataQuality';
import { scoreAffordability, scoreDebtBurden } from './helpers/scoreCalculators';

/**
 * Parse income/budget value that can be string or number
 *
 * @param value - Income or budget (e.g., 75000, "75k-110k", "30k")
 * @returns Numeric value in dollars
 *
 * @example
 * parseFinancialValue(75000) // 75000
 * parseFinancialValue("75k-110k") // 92500 (midpoint)
 * parseFinancialValue("30k") // 30000
 */
function parseFinancialValue(value: string | number | undefined): number {
  if (!value) return 0;
  if (typeof value === 'number') return value;

  // Handle string values like "75k-110k" or "30k"
  const str = value.toLowerCase().trim();

  // Range format: "75k-110k" → use midpoint
  if (str.includes('-')) {
    const [low, high] = str.split('-').map(v => {
      const num = parseInt(v.replace(/[^0-9]/g, ''));
      const multiplier = v.includes('k') ? 1000 : 1;
      return num * multiplier;
    });
    return (low + high) / 2;
  }

  // Single value: "30k" or "30000"
  const num = parseInt(str.replace(/[^0-9]/g, ''));
  const multiplier = str.includes('k') ? 1000 : 1;
  return num * multiplier;
}

/**
 * Calculate Enhanced Financial Fit score (0-25 points)
 *
 * Uses new enriched data:
 * - average_net_price_by_income JSONB (real cost by income bracket)
 * - median_debt_completers (typical debt burden)
 * - three_year_repayment_rate (debt manageability)
 *
 * Scoring logic:
 * 1. Extract student's family income
 * 2. Get real net price for their income bracket
 * 3. Score affordability vs budget (0-20 points)
 * 4. Add/subtract debt burden adjustment (-3 to +5)
 * 5. Clamp to 0-25 points
 *
 * @param student - Student profile with income and budget
 * @param school - School with income-based pricing and debt data
 * @returns Score from 0-25
 *
 * @example
 * // Low-income student at affordable private school
 * calculateEnhancedFinancialFit(
 *   { familyIncome: 25000, budget: 15000 },
 *   { average_net_price_by_income: { '0-30000': 8000 }, three_year_repayment_rate: 0.75 }
 * ) // Returns ~25 (max score: affordable + low debt)
 *
 * @example
 * // Middle-income student at expensive school
 * calculateEnhancedFinancialFit(
 *   { familyIncome: 75000, budget: 30000 },
 *   { average_net_price_by_income: { '48001-75000': 45000 }, three_year_repayment_rate: 0.30 }
 * ) // Returns ~10 (over budget + debt penalty)
 */
export function calculateEnhancedFinancialFit(
  student: StudentProfile,
  school: School
): number {
  // Step 1: Parse family income and budget
  const familyIncome = parseFinancialValue(student.familyIncome);
  const budget = parseFinancialValue(student.budget);

  // Guard: budget must be positive
  if (budget === 0) return 0;

  // Step 2: Get real net price for student's income bracket
  let netPrice = getNetPriceForIncome(school, familyIncome);

  // Step 2.1: Guard against missing cost data being treated as "free school"
  // When netPrice is 0 because the school has NO cost data at all (not because
  // it is genuinely free), return a neutral score instead of max affordability.
  if (netPrice === 0 && !hasCostData(school)) {
    return 10; // Neutral: 10/25 = 40% financial fit
  }

  // Step 2.5: Add international fees for international students
  const isInternationalStudent = (student as any).residency_country && 
                                 (student as any).residency_country !== 'US' && 
                                 (student as any).residency_country !== student.homeState;
  
  if (isInternationalStudent && netPrice > 0) {
    const internationalFee = (school as any).international_fee || 
                            (school.type?.toLowerCase() === 'public' ? 10000 : 5000);
    netPrice += internationalFee;
    if (import.meta.env.DEV) console.log('  International student - added international fee:', internationalFee);
  }

  // Step 3: Score affordability (0-20 points)
  const affordabilityScore = scoreAffordability(netPrice, budget);

  // Step 4: Calculate debt burden adjustment (-3 to +5)
  let debtAdjustment = 0;
  if (school.three_year_repayment_rate !== undefined && school.three_year_repayment_rate !== null) {
    debtAdjustment = scoreDebtBurden(school.three_year_repayment_rate);
  }

  // Step 5: Combine scores
  // Affordability (0-20) + Debt adjustment (-3 to +5) = 0-25 total
  const totalScore = affordabilityScore + debtAdjustment;

  // Clamp to valid range (0-25)
  return Math.max(0, Math.min(25, totalScore));
}
