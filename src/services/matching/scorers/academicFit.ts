/**
 * Academic Fit Scorer
 *
 * Calculates academic fit score based on test scores, GPA, and admission rates.
 * Maximum score: 30 points
 */

import type { StudentProfile, School } from '../types';

/**
 * Scoring weights and thresholds for academic fit calculation
 */
const ACADEMIC_FIT_CONFIG = {
  // Maximum points per category
  SAT_MAX_POINTS: 15,
  GPA_MAX_POINTS: 10,
  ADMISSION_PROBABILITY_MAX_POINTS: 5,

  // SAT difference thresholds (in points from midpoint)
  SAT_EXCELLENT_THRESHOLD: 50,
  SAT_GOOD_THRESHOLD: 100,
  SAT_FAIR_THRESHOLD: 200,

  // SAT scoring tiers
  SAT_EXCELLENT_POINTS: 15,
  SAT_GOOD_POINTS: 12,
  SAT_FAIR_POINTS: 8,
  SAT_POOR_POINTS: 4,

  // GPA difference thresholds
  GPA_EXCELLENT_THRESHOLD: 0.1,
  GPA_GOOD_THRESHOLD: 0.2,
  GPA_FAIR_THRESHOLD: 0.3,

  // GPA scoring tiers
  GPA_EXCELLENT_POINTS: 10,
  GPA_GOOD_POINTS: 8,
  GPA_FAIR_POINTS: 5,
  GPA_POOR_POINTS: 2,

  // Admission rate thresholds (as decimal)
  ADMISSION_HIGH_THRESHOLD: 0.8,
  ADMISSION_MEDIUM_THRESHOLD: 0.6,
  ADMISSION_LOW_THRESHOLD: 0.4,

  // Admission rate scoring tiers
  ADMISSION_HIGH_POINTS: 5,
  ADMISSION_MEDIUM_POINTS: 3,
  ADMISSION_LOW_POINTS: 1,
} as const;

/**
 * Calculates academic fit score between student and school
 *
 * Evaluates three factors:
 * 1. SAT score match (15 points max) - Compares student SAT to school's 25th-75th percentile range
 * 2. GPA match (10 points max) - Compares student GPA to school's 25th-75th percentile range
 * 3. Admission probability (5 points max) - Based on school's acceptance rate
 *
 * @param student - Student academic profile
 * @param school - School admission statistics
 * @returns Academic fit score (0-30 points)
 *
 * @example
 * calculateAcademicFit(
 *   { satScore: 1300, gpa: 3.7 },
 *   { sat25: 1250, sat75: 1400, gpa25: 3.6, gpa75: 3.9, acceptanceRate: 60 }
 * ) // Returns ~25-28 points
 */
export function calculateAcademicFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;
    let hasTestScore = false;

    console.log('🔍 AcademicFit Debug for', school.name);
    console.log('  Student SAT:', student.satScore, 'Student GPA:', student.gpa);
    console.log('  School SAT25:', school.sat25, 'SAT75:', school.sat75);
    console.log('  School GPA25:', school.gpa25, 'GPA75:', school.gpa75);
    console.log('  School acceptance rate:', school.ar || school.acceptanceRate);

    // SAT/ACT score matching (15 points)
    if (student.satScore && school.sat25 && school.sat75) {
      hasTestScore = true;
      const satMid = (school.sat25 + school.sat75) / 2;

      // If student is at or above 75th percentile, treat as excellent fit (safety school)
      if (student.satScore >= school.sat75) {
        score += ACADEMIC_FIT_CONFIG.SAT_EXCELLENT_POINTS; // 15 points for excellent fit
        console.log('  SAT matching - At/above 75th percentile (excellent):', student.satScore, '>=', school.sat75);
      } else {
        const scoreDiff = Math.abs(student.satScore - satMid);
        console.log('  SAT matching - Mid:', satMid, 'Diff:', scoreDiff);

        if (scoreDiff <= ACADEMIC_FIT_CONFIG.SAT_EXCELLENT_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.SAT_EXCELLENT_POINTS;
        } else if (scoreDiff <= ACADEMIC_FIT_CONFIG.SAT_GOOD_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.SAT_GOOD_POINTS;
        } else if (scoreDiff <= ACADEMIC_FIT_CONFIG.SAT_FAIR_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.SAT_FAIR_POINTS;
        } else {
          score += ACADEMIC_FIT_CONFIG.SAT_POOR_POINTS;
        }
      }
    } else {
      console.log('  SAT matching skipped - missing data');
    }

    // GPA matching (10 points normally, 25 points if test-optional)
    if (student.gpa && school.gpa25 && school.gpa75) {
      const gpaMid = (school.gpa25 + school.gpa75) / 2;

      // If test-optional, reallocate SAT points (15) to GPA weight (25 total)
      const gpaWeight = hasTestScore ? 1 : 2.5;

      // If student is at or above 75th percentile, treat as excellent fit (safety school)
      if (student.gpa >= school.gpa75) {
        score += ACADEMIC_FIT_CONFIG.GPA_EXCELLENT_POINTS * gpaWeight; // 10 points (or 25 if test-optional)
        console.log('  GPA matching - At/above 75th percentile (excellent):', student.gpa, '>=', school.gpa75);
      } else {
        const gpaDiff = Math.abs(student.gpa - gpaMid);
        console.log('  GPA matching - Mid:', gpaMid, 'Diff:', gpaDiff);

        if (gpaDiff <= ACADEMIC_FIT_CONFIG.GPA_EXCELLENT_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.GPA_EXCELLENT_POINTS * gpaWeight;
        } else if (gpaDiff <= ACADEMIC_FIT_CONFIG.GPA_GOOD_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.GPA_GOOD_POINTS * gpaWeight;
        } else if (gpaDiff <= ACADEMIC_FIT_CONFIG.GPA_FAIR_THRESHOLD) {
          score += ACADEMIC_FIT_CONFIG.GPA_FAIR_POINTS * gpaWeight;
        } else {
          score += ACADEMIC_FIT_CONFIG.GPA_POOR_POINTS * gpaWeight;
        }
      }

      console.log('  GPA weight multiplier:', gpaWeight, '(test-optional:', !hasTestScore, ')');
    } else {
      console.log('  GPA matching skipped - missing data');
    }

    // Admission probability (5 points)
    const acceptanceRate = (school as any).ar || school.acceptanceRate;
    if (acceptanceRate) {
      const admissionRate = acceptanceRate / 100;
      console.log('  Admission rate (decimal):', admissionRate);

      if (admissionRate >= ACADEMIC_FIT_CONFIG.ADMISSION_HIGH_THRESHOLD) {
        score += ACADEMIC_FIT_CONFIG.ADMISSION_HIGH_POINTS;
      } else if (admissionRate >= ACADEMIC_FIT_CONFIG.ADMISSION_MEDIUM_THRESHOLD) {
        score += ACADEMIC_FIT_CONFIG.ADMISSION_MEDIUM_POINTS;
      } else if (admissionRate >= ACADEMIC_FIT_CONFIG.ADMISSION_LOW_THRESHOLD) {
        score += ACADEMIC_FIT_CONFIG.ADMISSION_LOW_POINTS;
      }
    } else {
      console.log('  Admission rate matching skipped - missing data');
    }

    console.log('  Final AcademicFit score:', score);
    return Math.min(ACADEMIC_FIT_CONFIG.SAT_MAX_POINTS + ACADEMIC_FIT_CONFIG.GPA_MAX_POINTS + ACADEMIC_FIT_CONFIG.ADMISSION_PROBABILITY_MAX_POINTS, score);
  } catch (error) {
    console.warn('Error in calculateAcademicFit:', (error as Error).message);
    return 0;
  }
}
