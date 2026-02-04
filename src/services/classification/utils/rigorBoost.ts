/**
 * Course Rigor Boost Calculator
 *
 * Calculates admission probability boost based on course rigor (AP/IB courses, honors classes).
 * Uses course rigor assessment to evaluate academic challenge level.
 */

import type { StudentProfile } from '../../../types/StudentProfile.types';
import { logError } from '../../../utils/monitoring';

/**
 * Rigor boost constants
 */
export const RIGOR_BOOSTS = {
  AP_COUNT_10_PLUS: 0.05,    // 10+ AP/IB courses
  AP_COUNT_5_TO_9: 0.03,     // 5-9 AP/IB courses
  AP_COUNT_1_TO_4: 0.01,     // 1-4 AP/IB courses
  RIGOR_HIGH: 0.03,          // Most rigorous curriculum
  RIGOR_MEDIUM: 0.01,        // Above average rigor
  RIGOR_LOW: 0,              // Standard curriculum
  IB_DIPLOMA: 0.06,          // Full IB Diploma program
} as const;

/**
 * Maximum rigor boost cap (10%)
 */
export const MAX_RIGOR_BOOST = 0.10;

/**
 * Rigor boost result
 */
export interface RigorBoostResult {
  /** Boost percentage (0-0.10) */
  boost: number;
  /** Number of AP/IB courses */
  apIBCount: number;
  /** Course rigor level */
  courseRigor: 'high' | 'medium' | 'low' | 'unknown';
  /** Whether student has IB Diploma */
  hasIBDiploma: boolean;
  /** Breakdown of boost components */
  breakdown: {
    apCountBoost: number;
    rigorBoost: number;
    ibDiplomaBoost: number;
  };
  /** Human-readable explanation */
  explanation: string;
}

/**
 * Extract AP/IB count from student profile
 * Checks multiple field formats: apIBCount, apCount, apCourses array, currentCourses with AP prefix
 */
function extractAPCount(profile: StudentProfile): number {
  // Direct field: apIBCount
  if (profile.apIBCount !== undefined && profile.apIBCount !== null) {
    return typeof profile.apIBCount === 'number' ? profile.apIBCount : parseInt(String(profile.apIBCount)) || 0;
  }

  // Alternative field: apCount
  if (profile.apCount !== undefined && profile.apCount !== null) {
    return typeof profile.apCount === 'number' ? profile.apCount : parseInt(String(profile.apCount)) || 0;
  }

  // Check apCourses array
  if (profile.apCourses && Array.isArray(profile.apCourses)) {
    return profile.apCourses.length;
  }

  // Check currentCourses array for AP/IB prefixes
  if (profile.currentCourses && Array.isArray(profile.currentCourses)) {
    const apIBCourses = profile.currentCourses.filter((course: string) => {
      const courseLower = String(course).toLowerCase();
      return courseLower.includes('ap ') || 
             courseLower.includes('ap ') ||
             courseLower.startsWith('ap') ||
             courseLower.includes('ib ') ||
             courseLower.startsWith('ib') ||
             courseLower.includes('international baccalaureate');
    });
    return apIBCourses.length;
  }

  return 0;
}

/**
 * Extract course rigor level from profile or infer from AP count
 */
function extractCourseRigor(profile: StudentProfile): 'high' | 'medium' | 'low' | 'unknown' {
  // Direct field: courseRigor
  if (profile.courseRigor) {
    const rigor = String(profile.courseRigor).toLowerCase();
    if (rigor === 'high') return 'high';
    if (rigor === 'medium') return 'medium';
    if (rigor === 'low') return 'low';
  }

  // Infer from AP count
  const apCount = extractAPCount(profile);
  if (apCount >= 3) return 'high';
  if (apCount >= 1) return 'medium';
  if (apCount === 0) return 'low';

  return 'unknown';
}

/**
 * Detect IB Diploma from profile flags or 6+ IB courses
 */
function detectIBDiploma(profile: StudentProfile): boolean {
  // Direct flag
  if (profile.hasIBDiploma === true || profile.ibDiploma === true) {
    return true;
  }

  // Check for 6+ IB courses (typical IB Diploma requirement)
  if (profile.currentCourses && Array.isArray(profile.currentCourses)) {
    const ibCourses = profile.currentCourses.filter((course: string) => {
      const courseLower = String(course).toLowerCase();
      return courseLower.includes('ib ') ||
             courseLower.startsWith('ib') ||
             courseLower.includes('international baccalaureate');
    });
    if (ibCourses.length >= 6) {
      return true;
    }
  }

  return false;
}

/**
 * Calculate course rigor boost for admission probability
 *
 * @param profile - Student profile with course rigor data
 * @returns RigorBoostResult with boost percentage and explanation
 */
export function calculateRigorBoost(profile: StudentProfile | null | undefined): RigorBoostResult {
  // Handle undefined/null/empty profile
  if (!profile) {
    return {
      boost: 0,
      apIBCount: 0,
      courseRigor: 'unknown',
      hasIBDiploma: false,
      breakdown: {
        apCountBoost: 0,
        rigorBoost: 0,
        ibDiplomaBoost: 0,
      },
      explanation: 'No profile data provided',
    };
  }

  try {
    const apIBCount = extractAPCount(profile);
    const courseRigor = extractCourseRigor(profile);
    const hasIBDiploma = detectIBDiploma(profile);

    // Calculate individual boosts
    let apCountBoost = 0;
    if (apIBCount >= 10) {
      apCountBoost = RIGOR_BOOSTS.AP_COUNT_10_PLUS;
    } else if (apIBCount >= 5) {
      apCountBoost = RIGOR_BOOSTS.AP_COUNT_5_TO_9;
    } else if (apIBCount >= 1) {
      apCountBoost = RIGOR_BOOSTS.AP_COUNT_1_TO_4;
    }

    let rigorBoost = 0;
    if (courseRigor === 'high') {
      rigorBoost = RIGOR_BOOSTS.RIGOR_HIGH;
    } else if (courseRigor === 'medium') {
      rigorBoost = RIGOR_BOOSTS.RIGOR_MEDIUM;
    }

    const ibDiplomaBoost = hasIBDiploma ? RIGOR_BOOSTS.IB_DIPLOMA : 0;

    // Calculate total boost (additive, then cap)
    let totalBoost = apCountBoost + rigorBoost + ibDiplomaBoost;
    totalBoost = Math.min(totalBoost, MAX_RIGOR_BOOST);

    // Generate explanation
    const parts: string[] = [];
    if (apIBCount > 0) {
      parts.push(`${apIBCount} AP/IB course${apIBCount > 1 ? 's' : ''} (+${(apCountBoost * 100).toFixed(1)}%)`);
    }
    if (courseRigor !== 'low' && courseRigor !== 'unknown') {
      parts.push(`${courseRigor} rigor (+${(rigorBoost * 100).toFixed(1)}%)`);
    }
    if (hasIBDiploma) {
      parts.push(`IB Diploma (+${(ibDiplomaBoost * 100).toFixed(1)}%)`);
    }

    const explanation = parts.length > 0
      ? `Rigor boost: ${(totalBoost * 100).toFixed(1)}% from ${parts.join(', ')}`
      : 'No course rigor boost (standard curriculum)';

    return {
      boost: totalBoost,
      apIBCount,
      courseRigor,
      hasIBDiploma,
      breakdown: {
        apCountBoost,
        rigorBoost,
        ibDiplomaBoost,
      },
      explanation,
    };
  } catch (error) {
    logError('Error calculating rigor boost', error as Error);
    return {
      boost: 0,
      apIBCount: 0,
      courseRigor: 'unknown',
      hasIBDiploma: false,
      breakdown: {
        apCountBoost: 0,
        rigorBoost: 0,
        ibDiplomaBoost: 0,
      },
      explanation: 'Error calculating rigor boost',
    };
  }
}
