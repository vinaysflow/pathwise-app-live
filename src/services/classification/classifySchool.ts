/**
 * School Classification Service
 *
 * Classifies schools as Safety, Match, Reach, or Possible Match
 * based on admission probability calculations.
 */

import type { StudentProfile } from '../../../types/StudentProfile.types';
import type { School } from '../../../types/School.types';
import type { ClassificationResult } from './types/Classification.types';
import { normalizeSchool, getAdmissionProbability, computePercentiles } from './utils/classificationHelpers';
import {
  CLASSIFICATION_THRESHOLDS,
  DISPLAY_CONFIG,
} from './constants/classificationConstants';
import { logError } from '../../utils/monitoring';

/**
 * Generate a human-readable explanation for WHY a school is classified
 * as reach/match/safety. This tells the student what factors drove the result.
 */
function generateClassificationReason(
  category: string,
  chance: number,
  student: StudentProfile,
  school: School
): string {
  try {
    const normalized = normalizeSchool(school);
    const { gpaPercentile, satPercentile } = computePercentiles(student, normalized);
    const parts: string[] = [];

    if (category === 'safety') {
      if (gpaPercentile >= 75) parts.push('Your GPA is above the 75th percentile for admitted students');
      if (satPercentile >= 75) parts.push('Your test scores are above the 75th percentile');
      if (chance >= 85) parts.push(`High admission probability (${chance}%)`);
      if (parts.length === 0) parts.push('Strong overall academic profile for this school');
    } else if (category === 'reach') {
      const acceptanceRate = normalized.acceptanceRate ?? 50;
      if (acceptanceRate < 15) parts.push(`Highly selective school (${Math.round(acceptanceRate)}% acceptance rate)`);
      if (gpaPercentile < 40) parts.push('Your GPA is below the typical range for admitted students');
      if (satPercentile < 40) parts.push('Your test scores are below the typical range');
      if (chance < 30) parts.push(`Lower admission probability (${chance}%)`);
      if (parts.length === 0) parts.push('Competitive admission — challenging but possible');
    } else {
      // Match
      if (gpaPercentile >= 50 && gpaPercentile < 75) parts.push('Your GPA is in the competitive range');
      if (satPercentile >= 50 && satPercentile < 75) parts.push('Your test scores are in the competitive range');
      parts.push(`Moderate admission probability (${chance}%)`);
    }

    return parts.join('. ') + '.';
  } catch {
    return category === 'safety'
      ? 'Strong candidate for this school.'
      : category === 'reach'
        ? 'Competitive admission — challenging but possible.'
        : 'Competitive applicant for this school.';
  }
}

/**
 * Classifies a school for a student as Safety, Match, or Reach
 *
 * Classification criteria:
 * - Elite schools (acceptance < 15%): Always Reach
 * - >= 85% chance: Safety
 * - >= 50% and < 85% chance: Match
 * - < 50% chance: Reach
 *
 * @param student - Student academic profile
 * @param school - School data with admission statistics
 * @param includeDisplay - Whether to include color and icon (default: false)
 * @returns Classification result with label and category
 *
 * @example
 * classifySchool(
 *   { gpa: 3.7, satScore: 1300 },
 *   { name: 'State University', acceptanceRate: 40, gpa25: 3.5, gpa75: 3.9, sat25: 1200, sat75: 1400 }
 * )
 * // Returns: { label: 'Match', category: 'match', chance: 60 }
 *
 * @example
 * // Elite school (always Reach)
 * classifySchool(
 *   { gpa: 4.0, satScore: 1600 },
 *   { name: 'Harvard', acceptanceRate: 3, gpa25: 3.9, gpa75: 4.0, sat25: 1480, sat75: 1600 }
 * )
 * // Returns: { label: 'Reach', category: 'reach', chance: calculated }
 */
export function classifySchool(
  student: StudentProfile,
  school: School,
  includeDisplay: boolean = false
): ClassificationResult {
  try {
    // Input validation
    if (!student) {
      logError(new Error('Student profile is required'), {
        component: 'classifySchool',
        action: 'classifySchool'
      });
      return {
        label: 'Unknown',
        category: 'match',
        chance: 50
      };
    }

    if (!school) {
      logError(new Error('School data is required'), {
        component: 'classifySchool',
        action: 'classifySchool'
      });
      return {
        label: 'Unknown',
        category: 'match',
        chance: 50
      };
    }

    // Normalize school data
    const normalized = normalizeSchool(school);
    const acceptanceRate = normalized.acceptanceRate ?? 50;

    // Elite guard: Schools below 5% acceptance are always Reach
    if (acceptanceRate < CLASSIFICATION_THRESHOLDS.eliteGuardRate) {
      const chance = getAdmissionProbability(student, normalized);
      const reason = generateClassificationReason('reach', chance, student, school);
      return {
        label: DISPLAY_CONFIG.reach.label,
        category: DISPLAY_CONFIG.reach.category,
        ...(includeDisplay && {
          color: DISPLAY_CONFIG.reach.color,
          icon: DISPLAY_CONFIG.reach.icon,
        }),
        chance,
        reason,
      };
    }

    // CRITICAL FIX: Auto-admit schools (95%+ acceptance) are always Safety
    if (acceptanceRate >= 95) {
      const safetyChance = Math.min(95, acceptanceRate);
      return {
        label: DISPLAY_CONFIG.safety.label,
        category: DISPLAY_CONFIG.safety.category,
        ...(includeDisplay && {
          color: DISPLAY_CONFIG.safety.color,
          icon: DISPLAY_CONFIG.safety.icon,
        }),
        chance: safetyChance,
        reason: `Open admissions school (${Math.round(acceptanceRate)}% acceptance rate).`,
      };
    }

    // Calculate admission probability
    const chance = getAdmissionProbability(student, normalized);

    // Classify based on thresholds (3 categories: Safety/Match/Reach)
    // Safety: >= 85%
    if (chance >= CLASSIFICATION_THRESHOLDS.safetyMin) {
      return {
        label: DISPLAY_CONFIG.safety.label,
        category: DISPLAY_CONFIG.safety.category,
        ...(includeDisplay && {
          color: DISPLAY_CONFIG.safety.color,
          icon: DISPLAY_CONFIG.safety.icon,
        }),
        chance,
        reason: generateClassificationReason('safety', chance, student, school),
      };
    }

    // Match: >= 50% and < 85%
    if (chance >= CLASSIFICATION_THRESHOLDS.matchMin) {
      return {
        label: DISPLAY_CONFIG.match.label,
        category: DISPLAY_CONFIG.match.category,
        ...(includeDisplay && {
          color: DISPLAY_CONFIG.match.color,
          icon: DISPLAY_CONFIG.match.icon,
        }),
        chance,
        reason: generateClassificationReason('match', chance, student, school),
      };
    }

    // Reach: < 50%
    return {
      label: DISPLAY_CONFIG.reach.label,
      category: DISPLAY_CONFIG.reach.category,
      ...(includeDisplay && {
        color: DISPLAY_CONFIG.reach.color,
        icon: DISPLAY_CONFIG.reach.icon,
      }),
      chance,
      reason: generateClassificationReason('reach', chance, student, school),
    };
  } catch (error) {
    logError(error as Error, {
      component: 'classifySchool',
      action: 'classifySchool',
      metadata: {
        hasStudent: !!student,
        hasSchool: !!school,
        schoolName: school?.name
      }
    });
    // Return safe default
    return {
      label: 'Match',
      category: 'match',
      chance: 50,
      ...(includeDisplay && {
        color: DISPLAY_CONFIG.match.color,
        icon: DISPLAY_CONFIG.match.icon,
      }),
    };
  }
}

/**
 * Batch classifies multiple schools for a student
 *
 * @param student - Student academic profile
 * @param schools - Array of schools to classify
 * @param includeDisplay - Whether to include color and icon (default: false)
 * @returns Array of schools with their classifications
 *
 * @example
 * classifySchools(
 *   { gpa: 3.7, satScore: 1300 },
 *   [stateU, eliteU, safetyU]
 * )
 * // Returns: [
 * //   { school: stateU, classification: { label: 'Match', category: 'match', ... } },
 * //   { school: eliteU, classification: { label: 'Reach', category: 'reach', ... } },
 * //   { school: safetyU, classification: { label: 'Safety', category: 'safety', ... } }
 * // ]
 */
export function classifySchools(
  student: StudentProfile,
  schools: School[],
  includeDisplay: boolean = false
): Array<{ school: School; classification: ClassificationResult }> {
  return schools.map((school) => ({
    school,
    classification: classifySchool(student, school, includeDisplay),
  }));
}
