/**
 * Score Calculators - Pure Scoring Logic (Level 2 Building Blocks)
 *
 * These are pure functions that take extracted data and return scores.
 * They contain the business logic for how we score different aspects.
 *
 * Philosophy: Single responsibility, composable, testable
 */

/**
 * Score program strength based on percentage of students in major
 *
 * @param percentage - Decimal percentage (0.30 = 30% of students)
 * @returns Score from 0-10
 *
 * Scoring tiers:
 * - 20%+ = 10 points (CS powerhouse like MIT, CMU)
 * - 10-20% = 7 points (strong program)
 * - 5-10% = 4 points (moderate program)
 * - <5% = 1 point (weak program)
 * - 0% = 0 points (not offered)
 *
 * @example
 * scoreProgramStrength(0.30) // 10 (30% CS students)
 * scoreProgramStrength(0.05) // 4 (5% CS students)
 * scoreProgramStrength(0) // 0 (no CS program)
 */
export function scoreProgramStrength(percentage: number): number {
  // Handle invalid inputs
  if (percentage < 0) return 0;
  if (percentage > 1.0) return 10; // Cap at max

  // Zero means program not offered
  if (percentage === 0) return 0;

  // Scoring tiers
  if (percentage >= 0.20) return 10; // 20%+ = powerhouse
  if (percentage >= 0.10) return 7;  // 10-20% = strong
  if (percentage >= 0.05) return 4;  // 5-10% = moderate
  return 1;                           // <5% = weak
}

/**
 * Score affordability based on cost vs budget
 *
 * @param cost - Actual cost in dollars (net price after aid)
 * @param budget - Student's budget in dollars
 * @returns Score from 0-20
 *
 * Scoring logic:
 * - At or under budget = 20 points (affordable)
 * - Within 15% over = 15 points (stretch)
 * - Beyond 15% = proportional scaling down
 *
 * @example
 * scoreAffordability(20000, 30000) // 20 (under budget)
 * scoreAffordability(28750, 25000) // 15 (15% over, still okay)
 * scoreAffordability(50000, 25000) // 10 (2x budget, half credit)
 */
export function scoreAffordability(cost: number, budget: number): number {
  // Handle edge cases
  if (cost === 0 && budget === 0) return 20; // Both zero = neutral/max
  if (cost === 0) return 20;  // Free school = max score
  if (budget === 0) return 0; // Can't afford anything

  // At or under budget = affordable
  if (cost <= budget) return 20;

  // Within 15% over budget = stretch but doable
  // Use small epsilon to handle floating point precision
  const overBudgetRatio = cost / budget;
  if (overBudgetRatio <= 1.15 + 0.0001) return 15;

  // Beyond 15% = proportional penalty
  const score = 20 * (budget / cost);
  return Math.max(0, Math.min(20, score)); // Clamp to 0-20
}

/**
 * Score Return on Investment (ROI)
 *
 * @param roi - ROI as decimal (2.0 = 200% return)
 * @returns Score from 0-10
 *
 * Scoring tiers:
 * - 300%+ ROI = 10 points (excellent)
 * - 200-300% = 7 points (good)
 * - 100-200% = 4 points (fair)
 * - 0-100% = 1 point (poor)
 * - Negative = 0 points (money losing)
 *
 * @example
 * scoreROI(3.5) // 10 (350% return)
 * scoreROI(1.5) // 4 (150% return)
 * scoreROI(-0.5) // 0 (losing money)
 */
export function scoreROI(roi: number): number {
  // Negative ROI = losing money
  if (roi < 0) return 0;

  // Zero ROI = poor but not negative
  if (roi === 0) return 1;

  // Scoring tiers
  if (roi >= 3.0) return 10; // 300%+ = excellent
  if (roi >= 2.0) return 7;  // 200-300% = good
  if (roi >= 1.0) return 4;  // 100-200% = fair
  return 1;                   // 0-100% = poor
}

/**
 * Score diversity fit based on student preference
 *
 * @param schoolPercentage - Percentage of demographic at school (0.25 = 25%)
 * @param studentPreference - 'high' | 'moderate' | 'neutral'
 * @returns Score from 0-10
 *
 * Preference logic:
 * - 'high': Student wants high representation (score higher for higher %)
 * - 'moderate': Student wants balanced diversity (score best for 10-30%)
 * - 'neutral': Student doesn't care (consistent score)
 *
 * @example
 * scoreDiversityFit(0.25, 'high') // 10 (25% representation, student wants high)
 * scoreDiversityFit(0.15, 'moderate') // 10 (15% = balanced)
 * scoreDiversityFit(0.05, 'neutral') // 5 (neutral = don't care)
 */
export function scoreDiversityFit(
  schoolPercentage: number,
  studentPreference: 'high' | 'moderate' | 'neutral'
): number {
  // Handle 0% representation
  if (schoolPercentage === 0) return 0;

  // Neutral preference = consistent score
  if (studentPreference === 'neutral' || !['high', 'moderate', 'neutral'].includes(studentPreference)) {
    return 5;
  }

  // High representation preference
  if (studentPreference === 'high') {
    if (schoolPercentage >= 0.20) return 10; // 20%+ = high representation
    if (schoolPercentage >= 0.10) return 7;  // 10-20% = good
    if (schoolPercentage >= 0.05) return 4;  // 5-10% = moderate
    return 1;                                 // <5% = low
  }

  // Moderate preference (wants balanced diversity, not too high or low)
  if (studentPreference === 'moderate') {
    // 0% = no representation
    if (schoolPercentage === 0) return 0;

    // Very low (<5%) = poor diversity
    if (schoolPercentage < 0.05) return 3;

    // Low but present (5-10%) = okay
    if (schoolPercentage <= 0.10) return 8;

    // Ideal range (10-30%) = balanced
    if (schoolPercentage <= 0.30) return 10;

    // High (30-50%) = still diverse
    if (schoolPercentage <= 0.50) return 7;

    // Very high (50-80%) = getting homogeneous
    if (schoolPercentage < 1.0) return 5;

    // 100% = completely homogeneous
    return 3;
  }

  return 5; // Fallback
}

/**
 * Score graduation rate quality
 *
 * @param graduationRate - Decimal (0.85 = 85% graduate)
 * @returns Score from 0-10
 *
 * Scoring tiers:
 * - 90%+ = 10 points (excellent)
 * - 80-90% = 8 points (strong)
 * - 70-80% = 6 points (good)
 * - 60-70% = 4 points (moderate)
 * - 50-60% = 2 points (low)
 * - <50% = 0 points (poor)
 *
 * @example
 * scoreGraduationQuality(0.95) // 10 (95% graduate)
 * scoreGraduationQuality(0.55) // 2 (55% graduate)
 */
export function scoreGraduationQuality(graduationRate: number): number {
  // Handle invalid inputs
  if (graduationRate < 0) return 0;
  if (graduationRate > 1.0) return 10; // Cap at max

  // Scoring tiers
  if (graduationRate >= 0.90) return 10; // 90%+ = excellent
  if (graduationRate >= 0.80) return 8;  // 80-90% = strong
  if (graduationRate >= 0.70) return 6;  // 70-80% = good
  if (graduationRate >= 0.60) return 4;  // 60-70% = moderate
  if (graduationRate >= 0.50) return 2;  // 50-60% = low
  return 0;                               // <50% = poor
}

/**
 * Score debt burden based on 3-year repayment rate
 *
 * @param repaymentRate - Decimal (0.70 = 70% repaying)
 * @returns Score from -3 to +5
 *
 * Scoring logic:
 * - 70%+ repaying = +5 bonus (low burden, manageable debt)
 * - 40-70% = 0 (neutral, average)
 * - <40% = -3 penalty (high burden, risky)
 *
 * @example
 * scoreDebtBurden(0.80) // 5 (80% repaying = good)
 * scoreDebtBurden(0.50) // 0 (50% = neutral)
 * scoreDebtBurden(0.30) // -3 (30% = risky)
 */
export function scoreDebtBurden(repaymentRate: number): number {
  // Handle invalid inputs
  if (repaymentRate < 0) return -3;
  if (repaymentRate > 1.0) return 5; // Cap at max bonus

  // Scoring tiers
  if (repaymentRate >= 0.70) return 5;  // 70%+ = good repayment
  if (repaymentRate >= 0.40) return 0;  // 40-70% = neutral
  return -3;                             // <40% = risky
}
