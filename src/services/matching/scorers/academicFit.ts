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
  // Research-backed 2:1 GPA:SAT ratio — 79.2% of AOs rate GPA "considerably
  // important" vs 55.7% for test scores.  GPA also better predicts graduation.
  GPA_MAX_POINTS: 18,
  SAT_MAX_POINTS: 9,
  ADMISSION_PROBABILITY_MAX_POINTS: 5,

  // SAT difference thresholds (in points from midpoint)
  SAT_EXCELLENT_THRESHOLD: 50,
  SAT_GOOD_THRESHOLD: 100,
  SAT_FAIR_THRESHOLD: 200,

  // SAT scoring tiers (scaled to 9-point max)
  SAT_EXCELLENT_POINTS: 9,
  SAT_GOOD_POINTS: 7,
  SAT_FAIR_POINTS: 5,
  SAT_POOR_POINTS: 2,

  // GPA difference thresholds
  GPA_EXCELLENT_THRESHOLD: 0.1,
  GPA_GOOD_THRESHOLD: 0.2,
  GPA_FAIR_THRESHOLD: 0.3,

  // GPA scoring tiers (scaled to 18-point max)
  GPA_EXCELLENT_POINTS: 18,
  GPA_GOOD_POINTS: 14,
  GPA_FAIR_POINTS: 9,
  GPA_POOR_POINTS: 4,

  // Admission rate thresholds (as percentage)
  ADMISSION_HIGH_THRESHOLD: 80,
  ADMISSION_MEDIUM_THRESHOLD: 60,
  ADMISSION_LOW_THRESHOLD: 40,

  // Admission rate scoring tiers
  ADMISSION_HIGH_POINTS: 5,
  ADMISSION_MEDIUM_POINTS: 3,
  ADMISSION_LOW_POINTS: 1,
} as const;

/**
 * Calculates academic fit score between student and school
 *
 * Evaluates three factors (research-backed 2:1 GPA:SAT weighting):
 * 1. GPA match (18 points max) - Compares student GPA to school's 25th-75th percentile range
 * 2. SAT score match (9 points max) - Compares student SAT to school's 25th-75th percentile range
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
    const isInternationalStudent = (student as any).residency_country && 
                                   (student as any).residency_country !== 'US' && 
                                   (student as any).residency_country !== student.homeState;

    console.log('🔍 AcademicFit Debug for', school.name);
    console.log('  Student SAT:', student.satScore, 'Student GPA:', student.gpa);
    console.log('  School SAT25:', school.sat25, 'SAT75:', school.sat75);
    console.log('  School GPA25:', school.gpa25, 'GPA75:', school.gpa75);
    console.log('  School acceptance rate:', school.ar || school.acceptanceRate);
    console.log('  International student:', isInternationalStudent);
    
    // For international students, check TOEFL/IELTS requirements
    if (isInternationalStudent) {
      const toeflRequired = (school as any).toefl_required !== false; // Default true unless explicitly false
      const toeflMinScore = (school as any).toefl_min_score || 80; // Default 80
      const ieltsRequired = (school as any).ielts_required !== false;
      const ieltsMinScore = (school as any).ielts_min_score || 6.5; // Default 6.5
      
      const studentToefl = (student as any).toefl_score;
      const studentIelts = (student as any).ielts_score;
      
      // If TOEFL/IELTS is required but student hasn't provided scores, reduce score slightly
      // (Don't penalize too heavily - they may be planning to take it)
      if (toeflRequired && !studentToefl && !studentIelts) {
        console.log('  ⚠️  TOEFL/IELTS required but not provided - minor penalty');
        score -= 2; // Small penalty (2 points out of 30)
      } else if (toeflRequired && studentToefl && studentToefl < toeflMinScore) {
        console.log(`  ⚠️  TOEFL score ${studentToefl} below required ${toeflMinScore} - penalty`);
        score -= 3; // Larger penalty for below minimum
      } else if (ieltsRequired && studentIelts && studentIelts < ieltsMinScore) {
        console.log(`  ⚠️  IELTS score ${studentIelts} below required ${ieltsMinScore} - penalty`);
        score -= 3;
      } else if ((toeflRequired && studentToefl && studentToefl >= toeflMinScore) ||
                 (ieltsRequired && studentIelts && studentIelts >= ieltsMinScore)) {
        console.log('  ✅ TOEFL/IELTS requirement met');
        // No penalty, continue with normal scoring
      }
    }

    // SAT/ACT score matching (15 points)
    if (student.satScore && school.sat25 && school.sat75) {
      hasTestScore = true;
      const satMid = (school.sat25 + school.sat75) / 2;

      // If student is above 75th percentile, treat as safety school (still good fit)
      if (student.satScore > school.sat75) {
        score += ACADEMIC_FIT_CONFIG.SAT_GOOD_POINTS; // 12 points for safety school
        console.log('  SAT matching - Above range (safety):', student.satScore, '>', school.sat75);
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

    // GPA matching (18 points normally, 27 points if test-optional)
    if (student.gpa && school.gpa25 && school.gpa75) {
      const gpaMid = (school.gpa25 + school.gpa75) / 2;

      // If test-optional, reallocate SAT points (9) to GPA weight (27 total)
      const gpaWeight = hasTestScore ? 1 : 1.5;

      // If student is above 75th percentile, treat as safety school (still good fit)
      if (student.gpa > school.gpa75) {
        score += ACADEMIC_FIT_CONFIG.GPA_GOOD_POINTS * gpaWeight; // 14 points (or 21 if test-optional)
        console.log('  GPA matching - Above range (safety):', student.gpa, '>', school.gpa75);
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
    const acceptanceRate = (school as any).ar ?? school.acceptanceRate ?? (school as any).acceptance_rate;
    const normalizedAcceptanceRate =
      typeof acceptanceRate === 'number' && Number.isFinite(acceptanceRate)
        ? (acceptanceRate <= 1 ? acceptanceRate * 100 : acceptanceRate)
        : null;
    if (typeof normalizedAcceptanceRate === 'number' && normalizedAcceptanceRate > 0) {
      const admissionRate = normalizedAcceptanceRate;
      console.log('  Admission rate (percent):', admissionRate);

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
