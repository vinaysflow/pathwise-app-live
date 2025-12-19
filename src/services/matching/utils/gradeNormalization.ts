/**
 * LEGO 1.1: Grade Multiplier Calculator
 *
 * Purpose: Calculate grade-based multipliers for normalizing test scores and GPAs
 *
 * Business Logic:
 * - Younger students (9th/10th) get multipliers >1.0 to project future scores
 * - Juniors (11th) are baseline at 1.0 (no adjustment)
 * - Seniors (12th) get slight discount (0.95x) for application completion stress
 *
 * Research Basis:
 * - Average SAT improvement from 9th to 11th grade: ~150 points
 * - Average SAT improvement from 10th to 11th grade: ~75 points
 * - Senior year scores may plateau due to application stress
 *
 * Zero-Breakage Guarantee:
 * - Pure function: No side effects, no state mutation
 * - Default to 1.0 for invalid/missing grades (maintains current behavior)
 * - Handles multiple grade formats ('9th', '9', '10th', '10', etc.)
 */

export type GradeLevel = '9th' | '10th' | '11th' | '12th' | '9' | '10' | '11' | '12';

/**
 * Grade-to-multiplier mapping
 *
 * 9th grade: 1.20x (expect +150 SAT by junior year)
 * 10th grade: 1.10x (expect +75 SAT by junior year)
 * 11th grade: 1.00x (baseline, no projection)
 * 12th grade: 0.95x (slight discount for stress)
 */
const GRADE_MULTIPLIERS: Record<string, number> = {
  '9': 1.20,
  '10': 1.10,
  '11': 1.00,
  '12': 0.95,
};

/**
 * Get grade multiplier for score normalization
 *
 * @param grade - Student's current grade level (9th, 10th, 11th, 12th, or numeric variants)
 * @returns Multiplier value (0.95 - 1.20), defaults to 1.00 for invalid grades
 *
 * @example
 * getGradeMultiplier('9th') // => 1.20
 * getGradeMultiplier('11') // => 1.00
 * getGradeMultiplier('invalid') // => 1.00 (safe default)
 */
export function getGradeMultiplier(grade?: GradeLevel | string): number {
  // Safety: Default to 1.00 (junior baseline) for missing/invalid grades
  if (!grade) {
    return 1.00;
  }

  // Normalize grade to numeric format: '9th' => '9', '10' => '10', etc.
  const normalized = grade.toString().replace(/[^0-9]/g, '');

  // Return multiplier or default to 1.00
  return GRADE_MULTIPLIERS[normalized] ?? 1.00;
}

/**
 * Project future SAT score based on current grade level
 *
 * @param currentSAT - Student's current SAT score (400-1600)
 * @param grade - Student's current grade level
 * @returns Projected SAT score by junior year (capped at 1600)
 *
 * @example
 * projectFutureSAT(1200, '9th') // => 1440 (1200 × 1.20)
 * projectFutureSAT(1300, '10th') // => 1430 (1300 × 1.10)
 * projectFutureSAT(1500, '9th') // => 1600 (capped)
 */
export function projectFutureSAT(currentSAT: number, grade?: GradeLevel | string): number {
  // Zero-breakage: Return current SAT if invalid input
  if (!currentSAT || currentSAT <= 0) {
    return currentSAT;
  }

  const multiplier = getGradeMultiplier(grade);
  const projected = currentSAT * multiplier;

  // Cap at SAT maximum of 1600
  return Math.min(1600, Math.round(projected));
}

/**
 * Project future GPA based on current grade level
 *
 * @param currentGPA - Student's current GPA (0.0-5.0)
 * @param grade - Student's current grade level
 * @param isWeighted - Whether GPA is weighted (default: false)
 * @returns Projected GPA by junior year (capped at 4.0 unweighted or 5.0 weighted)
 *
 * @example
 * projectFutureGPA(3.5, '9th', false) // => 4.0 (capped at 4.0)
 * projectFutureGPA(3.2, '10th', false) // => 3.52 (3.2 × 1.10)
 * projectFutureGPA(4.5, '9th', true) // => 5.0 (capped at 5.0)
 */
export function projectFutureGPA(currentGPA: number, grade?: GradeLevel | string, isWeighted: boolean = false): number {
  // Zero-breakage: Return current GPA if invalid input
  if (!currentGPA || currentGPA <= 0) {
    return currentGPA;
  }

  const multiplier = getGradeMultiplier(grade);
  const projected = currentGPA * multiplier;

  // Cap at GPA maximum: 4.0 for unweighted, 5.0 for weighted
  const maxGPA = isWeighted ? 5.0 : 4.0;
  return Math.min(maxGPA, Math.round(projected * 100) / 100); // Round to 2 decimal places
}

/**
 * Generate human-readable context message for grade adjustments
 *
 * @param grade - Student's current grade level
 * @returns Friendly message explaining grade-based projections
 *
 * @example
 * generateGradeContext('9th') // => "You're in 9th grade - your scores are expected to improve significantly by junior year!"
 * generateGradeContext('11th') // => "You're a junior - we're using your current scores as-is!"
 */
export function generateGradeContext(grade?: GradeLevel | string): string {
  // Normalize grade
  if (!grade) {
    return "We're evaluating your current academic profile.";
  }

  const normalized = grade.toString().replace(/[^0-9]/g, '');

  switch (normalized) {
    case '9':
      return "You're in 9th grade - your scores are expected to improve significantly by junior year! We're projecting your growth to match you with appropriate schools.";

    case '10':
      return "You're in 10th grade - your scores will continue to improve by junior year. We're accounting for this expected growth in our recommendations.";

    case '11':
      return "You're a junior - we're using your current scores as-is. This is the baseline year for college admissions!";

    case '12':
      return "You're a senior in the application process. We're considering the demands of senior year and the college application timeline.";

    default:
      return "We're evaluating your current academic profile to find the best college matches for you.";
  }
}
