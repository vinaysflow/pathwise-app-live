/**
 * School Classification Service
 *
 * Classifies schools as Safety, Match, Reach, or Possible Match
 * based on admission probability calculations.
 */

import type { StudentProfile, School, ClassificationResult } from './types/Classification.types';
import { normalizeSchool, getAdmissionProbability } from './utils/classificationHelpers';
import {
  CLASSIFICATION_THRESHOLDS,
  DISPLAY_CONFIG,
} from './constants/classificationConstants';

/**
 * Classifies a school for a student as Safety, Match, Reach, or Possible Match
 *
 * Classification criteria:
 * - Elite schools (acceptance < 5%): Always Reach
 * - > 85% chance: Safety
 * - 55-85% chance: Match
 * - 15-55% chance: Possible Match
 * - < 15% chance: Reach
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
    // Normalize school data
    const normalized = normalizeSchool(school);
    const acceptanceRate = normalized.acceptanceRate ?? 50;

    // Elite guard: Schools below 5% acceptance are always Reach
    if (acceptanceRate < CLASSIFICATION_THRESHOLDS.eliteGuardRate) {
      const chance = getAdmissionProbability(student, normalized);
      return {
        label: DISPLAY_CONFIG.reach.label,
        category: DISPLAY_CONFIG.reach.category,
        ...(includeDisplay && {
          color: DISPLAY_CONFIG.reach.color,
          icon: DISPLAY_CONFIG.reach.icon,
        }),
        chance,
      };
    }

    // Calculate admission probability
    const chance = getAdmissionProbability(student, normalized);

    // Classify based on thresholds
    if (chance > CLASSIFICATION_THRESHOLDS.safetyMin) {
      return {
        label: DISPLAY_CONFIG.safety.label,
        category: DISPLAY_CONFIG.safety.category,
        ...(includeDisplay && {
          color: DISPLAY_CONFIG.safety.color,
          icon: DISPLAY_CONFIG.safety.icon,
        }),
        chance,
      };
    }

    if (chance > CLASSIFICATION_THRESHOLDS.matchMin) {
      return {
        label: DISPLAY_CONFIG.match.label,
        category: DISPLAY_CONFIG.match.category,
        ...(includeDisplay && {
          color: DISPLAY_CONFIG.match.color,
          icon: DISPLAY_CONFIG.match.icon,
        }),
        chance,
      };
    }

    if (chance >= CLASSIFICATION_THRESHOLDS.possibleMin) {
      return {
        label: DISPLAY_CONFIG.possible.label,
        category: DISPLAY_CONFIG.possible.category,
        ...(includeDisplay && {
          color: DISPLAY_CONFIG.possible.color,
          icon: DISPLAY_CONFIG.possible.icon,
        }),
        chance,
      };
    }

    // Default to Reach
    return {
      label: DISPLAY_CONFIG.reach.label,
      category: DISPLAY_CONFIG.reach.category,
      ...(includeDisplay && {
        color: DISPLAY_CONFIG.reach.color,
        icon: DISPLAY_CONFIG.reach.icon,
      }),
      chance,
    };
  } catch (error) {
    console.warn('Error classifying school:', (error as Error).message);
    // Return safe default
    return {
      label: 'Match',
      category: 'match',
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
