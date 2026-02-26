/**
 * Outcomes Fit Scorer
 *
 * Calculates outcomes fit score based on graduation rates and ROI.
 * Maximum score: 10 points
 */

import type { StudentProfile, School } from '../types';

const devLog = (...args: unknown[]) => { if (import.meta.env.DEV) console.log(...args); };

/**
 * Scoring weights and thresholds for outcomes fit calculation
 */
const OUTCOMES_FIT_CONFIG = {
  // Maximum points per category
  GRADUATION_RATE_MAX_POINTS: 5,
  ROI_MAX_POINTS: 5,

  // Graduation rate thresholds (as decimal)
  GRADUATION_RATE_EXCELLENT_THRESHOLD: 0.8,
  GRADUATION_RATE_GOOD_THRESHOLD: 0.6,

  // Graduation rate scoring tiers
  GRADUATION_RATE_EXCELLENT_POINTS: 5,
  GRADUATION_RATE_GOOD_POINTS: 3,
  GRADUATION_RATE_ACCEPTABLE_POINTS: 1,

  // ROI thresholds (return on investment ratio)
  ROI_EXCELLENT_THRESHOLD: 2.0,
  ROI_GOOD_THRESHOLD: 1.0,

  // ROI scoring tiers
  ROI_EXCELLENT_POINTS: 5,
  ROI_GOOD_POINTS: 3,
  ROI_ACCEPTABLE_POINTS: 1,
} as const;

/**
 * Calculates outcomes fit score based on graduation and career success metrics
 *
 * Evaluates two factors:
 * 1. Graduation rate (5 points max) - Four-year graduation rate
 * 2. ROI (5 points max) - Return on investment calculation
 *    Formula: (Starting Salary - 4×Net Price) / (4×Net Price)
 *
 * @param student - Student profile (not directly used, kept for consistency)
 * @param school - School outcomes data
 * @returns Outcomes fit score (0-10 points)
 *
 * @example
 * calculateOutcomesFit(
 *   {},
 *   { fourYearGraduationRate: 85, careerOutcomes: { medianStartingSalary: 80000 }, averageNetPrice: 30000 }
 * ) // Returns ~8-10 points
 */
export function calculateOutcomesFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;

    devLog('🔍 OutcomesFit Debug for', school.name);
    devLog('  Four year graduation rate:', school.fourYearGraduationRate);
    devLog('  Career outcomes:', school.careerOutcomes);
    devLog('  Average net price:', school.averageNetPrice);
    devLog('  Tuition:', school.tuition);

    // Graduation rate (5 points) - Use existing data structure
    if (school.fourYearGraduationRate && typeof school.fourYearGraduationRate === 'number') {
      const gradRate = school.fourYearGraduationRate / 100;
      devLog('  Graduation rate (decimal):', gradRate);

      if (gradRate >= OUTCOMES_FIT_CONFIG.GRADUATION_RATE_EXCELLENT_THRESHOLD) {
        score += OUTCOMES_FIT_CONFIG.GRADUATION_RATE_EXCELLENT_POINTS;
      } else if (gradRate >= OUTCOMES_FIT_CONFIG.GRADUATION_RATE_GOOD_THRESHOLD) {
        score += OUTCOMES_FIT_CONFIG.GRADUATION_RATE_GOOD_POINTS;
      } else {
        score += OUTCOMES_FIT_CONFIG.GRADUATION_RATE_ACCEPTABLE_POINTS;
      }
    } else {
      devLog('  Graduation rate matching skipped - missing data');
    }

    // ROI calculation (5 points) - Use existing data structure
    if (
      school.careerOutcomes &&
      school.careerOutcomes.medianStartingSalary &&
      school.averageNetPrice
    ) {
      const netPrice = school.averageNetPrice || school.tuition;
      if (netPrice && netPrice > 0) {
        const roi =
          (school.careerOutcomes.medianStartingSalary - netPrice * 4) / (netPrice * 4);
        devLog(
          '  ROI calculation:',
          roi,
          'Salary:',
          school.careerOutcomes.medianStartingSalary,
          'NetPrice:',
          netPrice
        );

        if (roi >= OUTCOMES_FIT_CONFIG.ROI_EXCELLENT_THRESHOLD) {
          score += OUTCOMES_FIT_CONFIG.ROI_EXCELLENT_POINTS;
        } else if (roi >= OUTCOMES_FIT_CONFIG.ROI_GOOD_THRESHOLD) {
          score += OUTCOMES_FIT_CONFIG.ROI_GOOD_POINTS;
        } else {
          score += OUTCOMES_FIT_CONFIG.ROI_ACCEPTABLE_POINTS;
        }
      }
    } else {
      devLog('  ROI matching skipped - missing data');
    }

    devLog('  Final OutcomesFit score:', score);
    return Math.min(
      OUTCOMES_FIT_CONFIG.GRADUATION_RATE_MAX_POINTS + OUTCOMES_FIT_CONFIG.ROI_MAX_POINTS,
      score
    );
  } catch (error) {
    console.warn('Error in calculateOutcomesFit:', (error as Error).message);
    return 0;
  }
}
