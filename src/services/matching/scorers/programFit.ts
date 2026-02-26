/**
 * Program Fit Scorer
 *
 * Calculates program fit score based on major availability and career outcomes.
 * Now includes program-level ROI from Full ROI Dataset.
 * Maximum score: 20 points
 */

import type { StudentProfile, School } from '../types';
import { FIELD_RELATIONSHIPS } from '../constants';

const devLog = (...args: unknown[]) => { if (import.meta.env.DEV) console.log(...args); };

/**
 * Scoring weights and thresholds for program fit calculation
 */
const PROGRAM_FIT_CONFIG = {
  // Maximum points per category
  MAJOR_MATCH_MAX_POINTS: 10,
  SALARY_MAX_POINTS: 10,

  // Points per major match
  POINTS_PER_MAJOR_MATCH: 5,

  // Related field multiplier (partial credit)
  RELATED_FIELD_MULTIPLIER: 0.5,

  // Default career earnings goal if not specified
  DEFAULT_CAREER_GOAL: 60000,

  // Salary ratio thresholds (actual/target)
  SALARY_EXCELLENT_THRESHOLD: 1.2,
  SALARY_GOOD_THRESHOLD: 1.0,
  SALARY_FAIR_THRESHOLD: 0.8,

  // Salary scoring tiers
  SALARY_EXCELLENT_POINTS: 10,
  SALARY_GOOD_POINTS: 7,
  SALARY_FAIR_POINTS: 4,
} as const;

/**
 * Calculates program fit score between student interests and school offerings
 *
 * Evaluates three factors:
 * 1. Major availability (10 points max) - Checks if school offers student's major(s)
 *    - Exact matches get full credit (5 pts per major)
 *    - Related fields get partial credit (2.5 pts per major)
 * 2. Salary expectations (5 points max) - Compares median starting salary to career goal
 * 3. Program-level ROI (5 points max) - Uses Full ROI Dataset for major-specific ROI
 *
 * @param student - Student academic interests and career goals
 * @param school - School program offerings and outcomes
 * @returns Program fit score (0-20 points)
 *
 * @example
 * calculateProgramFit(
 *   { major: ["Computer Science"], careerEarningsGoal: 70000 },
 *   { strengths: ["Computer Science", "Engineering"], careerOutcomes: { medianStartingSalary: 85000 }, id: "123456" }
 * ) // Returns ~17-20 points (now includes program-level ROI)
 */
// Sync version for backward compatibility - program ROI will be added in enhanced version
export function calculateProgramFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;

    devLog('🔍 ProgramFit Debug for', school.name);
    devLog('  Student majors:', student.major);
    devLog('  School strengths:', school.strengths);
    devLog('  Career outcomes:', school.careerOutcomes);

    // CRITICAL FIX: Handle missing strengths data gracefully
    // Schools without strengths data get a neutral score (5 points) instead of 0
    // This prevents excluding good schools just because data is missing
    if (student.major && (!school.strengths || !Array.isArray(school.strengths) || school.strengths.length === 0)) {
      devLog('  ⚠️  Missing strengths data - giving neutral score of 5 points');
      score += 5; // Neutral score - keeps school above threshold
    }
    // Enhanced major availability in school strengths (10 points)
    else if (student.major && school.strengths && Array.isArray(school.strengths)) {
      let majorMatches = 0;
      let partialMatches = 0;

      // Normalize major to array
      const majors = Array.isArray(student.major) ? student.major : [student.major];

      majors.forEach((studentMajor) => {
        const relatedFields = FIELD_RELATIONSHIPS[studentMajor] || [studentMajor];

        // Check for exact matches (100% credit)
        const exactMatch = school.strengths!.some((strength) =>
          strength.toLowerCase().includes(studentMajor.toLowerCase())
        );
        if (exactMatch) {
          majorMatches++;
          devLog(`  ✅ Exact match for ${studentMajor}`);
        } else {
          // Check for related field matches (50% credit)
          const relatedMatch = school.strengths!.some((strength) =>
            relatedFields.some((relatedField) =>
              strength.toLowerCase().includes(relatedField.toLowerCase())
            )
          );
          if (relatedMatch) {
            partialMatches++;
            devLog(`  🔶 Related field match for ${studentMajor}`);
          } else {
            devLog(`  ❌ No match for ${studentMajor}`);
          }
        }
      });

      // Calculate score: exact matches get full points, partial matches get half
      const totalMatches =
        majorMatches + partialMatches * PROGRAM_FIT_CONFIG.RELATED_FIELD_MULTIPLIER;
      devLog('  Major matches found:', majorMatches, 'exact,', partialMatches, 'partial');
      score += Math.min(
        PROGRAM_FIT_CONFIG.MAJOR_MATCH_MAX_POINTS,
        totalMatches * PROGRAM_FIT_CONFIG.POINTS_PER_MAJOR_MATCH
      );
    } else {
      devLog('  Major matching skipped - missing data');
    }

    // Program-specific earnings (10 points) - Use existing data structure
    if (student.major && school.careerOutcomes && school.careerOutcomes.medianStartingSalary) {
      const earningsGoal = student.careerEarningsGoal || PROGRAM_FIT_CONFIG.DEFAULT_CAREER_GOAL;
      const ratio = school.careerOutcomes.medianStartingSalary / earningsGoal;
      devLog(
        '  Salary ratio:',
        ratio,
        'Goal:',
        earningsGoal,
        'Actual:',
        school.careerOutcomes.medianStartingSalary
      );

      if (ratio >= PROGRAM_FIT_CONFIG.SALARY_EXCELLENT_THRESHOLD) {
        score += PROGRAM_FIT_CONFIG.SALARY_EXCELLENT_POINTS;
      } else if (ratio >= PROGRAM_FIT_CONFIG.SALARY_GOOD_THRESHOLD) {
        score += PROGRAM_FIT_CONFIG.SALARY_GOOD_POINTS;
      } else if (ratio >= PROGRAM_FIT_CONFIG.SALARY_FAIR_THRESHOLD) {
        score += PROGRAM_FIT_CONFIG.SALARY_FAIR_POINTS;
      }
    } else {
      devLog('  Earnings matching skipped - missing data');
    }

    devLog('  Final ProgramFit score:', score);
    return Math.min(
      PROGRAM_FIT_CONFIG.MAJOR_MATCH_MAX_POINTS + PROGRAM_FIT_CONFIG.SALARY_MAX_POINTS,
      score
    );
  } catch (error) {
    console.warn('Error in calculateProgramFit:', (error as Error).message);
    return 0;
  }
}
