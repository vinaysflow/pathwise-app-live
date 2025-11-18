/**
 * ============================================================================
 * MyPathWiz Proprietary Matching Algorithm
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * PROPRIETARY AND CONFIDENTIAL
 *
 * This code contains proprietary algorithms and intellectual property of
 * MyPathWiz. Unauthorized copying, distribution, modification, or use of
 * this code, via any medium, is strictly prohibited without explicit written
 * permission from MyPathWiz.
 */

/**
 * Campus Fit Scorer
 *
 * Calculates campus fit score based on size, class size, and support services.
 * Maximum score: 15 points
 */

import type { StudentProfile, School } from '../types';

/**
 * Scoring weights and thresholds for campus fit calculation
 */
const CAMPUS_FIT_CONFIG = {
  // Maximum points per category
  SIZE_MAX_POINTS: 5,
  FACULTY_RATIO_MAX_POINTS: 5,
  FIRST_GEN_MAX_POINTS: 5,

  // Student-faculty ratio thresholds
  SMALL_CLASS_RATIO_THRESHOLD: 10,
  LARGE_CLASS_RATIO_THRESHOLD: 20,

  // First-generation support threshold (percentage)
  FIRST_GEN_THRESHOLD: 20,
} as const;

/**
 * Calculates campus fit score between student preferences and school environment
 *
 * Evaluates three factors:
 * 1. Campus size match (5 points max) - Exact match for preferred size
 * 2. Student-faculty ratio (5 points max) - Matches class size preference
 * 3. First-generation support (5 points max) - For first-gen students at supportive schools
 *
 * @param student - Student campus preferences
 * @param school - School campus characteristics
 * @returns Campus fit score (0-15 points)
 *
 * @example
 * calculateCampusFit(
 *   { preferredSize: "medium", preferredClassSize: "small", firstGeneration: true },
 *   { size: "medium", studentFacultyRatio: 8, demographics: { percentFirstGeneration: 25 } }
 * ) // Returns 15 points (all criteria match)
 */
export function calculateCampusFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;

    console.log('🔍 CampusFit Debug for', school.name);
    console.log('  Student preferred size:', student.preferredSize, 'School size:', school.size);
    console.log('  Student preferred class size:', student.preferredClassSize);
    console.log('  School student faculty ratio:', school.studentFacultyRatio);
    console.log('  Student first generation:', student.firstGeneration);
    console.log('  School demographics:', school.demographics);

    // Campus size preference (5 points)
    if (student.preferredSize === school.size) {
      console.log('  Size match! +5 points');
      score += CAMPUS_FIT_CONFIG.SIZE_MAX_POINTS;
    } else {
      console.log('  No size match');
    }

    // Student-faculty ratio (5 points) - Use existing data structure
    if (school.studentFacultyRatio && typeof school.studentFacultyRatio === 'number') {
      const ratio = school.studentFacultyRatio;
      console.log(
        '  Faculty ratio check:',
        ratio,
        'vs class size preference:',
        student.preferredClassSize
      );

      if (
        student.preferredClassSize === 'small' &&
        ratio < CAMPUS_FIT_CONFIG.SMALL_CLASS_RATIO_THRESHOLD
      ) {
        score += CAMPUS_FIT_CONFIG.FACULTY_RATIO_MAX_POINTS;
      } else if (
        student.preferredClassSize === 'medium' &&
        ratio >= CAMPUS_FIT_CONFIG.SMALL_CLASS_RATIO_THRESHOLD &&
        ratio < CAMPUS_FIT_CONFIG.LARGE_CLASS_RATIO_THRESHOLD
      ) {
        score += CAMPUS_FIT_CONFIG.FACULTY_RATIO_MAX_POINTS;
      } else if (
        student.preferredClassSize === 'large' &&
        ratio >= CAMPUS_FIT_CONFIG.LARGE_CLASS_RATIO_THRESHOLD
      ) {
        score += CAMPUS_FIT_CONFIG.FACULTY_RATIO_MAX_POINTS;
      }
    } else {
      console.log('  Faculty ratio matching skipped - missing data');
    }

    // First-generation support (5 points) - Use existing data structure
    if (
      student.firstGeneration &&
      school.demographics &&
      school.demographics.firstGeneration &&
      school.demographics.firstGeneration > CAMPUS_FIT_CONFIG.FIRST_GEN_THRESHOLD
    ) {
      console.log('  First generation support match! +5 points');
      score += CAMPUS_FIT_CONFIG.FIRST_GEN_MAX_POINTS;
    } else {
      console.log('  No first generation support match');
    }

    console.log('  Final CampusFit score:', score);
    return Math.min(
      CAMPUS_FIT_CONFIG.SIZE_MAX_POINTS +
        CAMPUS_FIT_CONFIG.FACULTY_RATIO_MAX_POINTS +
        CAMPUS_FIT_CONFIG.FIRST_GEN_MAX_POINTS,
      score
    );
  } catch (error) {
    console.warn('Error in calculateCampusFit:', (error as Error).message);
    return 0;
  }
}
