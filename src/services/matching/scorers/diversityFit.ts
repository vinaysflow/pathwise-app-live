/**
 * Diversity Fit Scorer - Level 3 NEW Component
 *
 * Matches student diversity preferences with school demographics.
 * NEW feature using enriched College Scorecard demographics data.
 *
 * Philosophy: Representation matters for student success and belonging
 */

import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import { getDiversityPercentage } from '../utils/dataExtractors';
import { scoreDiversityFit } from './helpers/scoreCalculators';

/**
 * Map student demographic labels to database keys
 *
 * @param demographic - Student's demographic label
 * @returns Database key for demographics JSONB field
 *
 * @example
 * mapDemographicKey('Hispanic') // 'hispanic'
 * mapDemographicKey('African American') // 'black'
 * mapDemographicKey('ASIAN') // 'asian' (case-insensitive)
 */
function mapDemographicKey(demographic: string): string {
  const normalized = demographic.toLowerCase().trim();

  const mapping: Record<string, string> = {
    'hispanic': 'hispanic',
    'latino': 'hispanic',
    'latina': 'hispanic',
    'latinx': 'hispanic',
    'black': 'black',
    'african american': 'black',
    'african-american': 'black',
    'asian': 'asian',
    'asian american': 'asian',
    'asian-american': 'asian',
    'white': 'white',
    'caucasian': 'white',
    'native american': 'aian',
    'american indian': 'aian',
    'alaska native': 'aian',
    'pacific islander': 'nhpi',
    'native hawaiian': 'nhpi',
    'two or more': 'two_or_more',
    'multiracial': 'two_or_more',
    'mixed': 'two_or_more'
  };

  return mapping[normalized] || normalized;
}

/**
 * Calculate Diversity Fit score (0-10 points)
 *
 * Uses new enriched data:
 * - demographics.race_ethnicity JSONB (% of each demographic)
 * - first_generation_share (% of first-gen students)
 *
 * Scoring logic:
 * 1. If student has no diversity preferences → return 5 (neutral)
 * 2. Match student's demographic to school demographics
 * 3. Score based on representation level (0-10 points)
 * 4. Add first-generation support bonus if applicable
 * 5. Clamp to 0-10 range
 *
 * @param student - Student profile with demographics and first-gen status
 * @param school - School with demographics data
 * @returns Score from 0-10
 *
 * @example
 * // Hispanic student at Hispanic-serving institution
 * calculateDiversityFit(
 *   { demographics: 'Hispanic' },
 *   { demographics: { race_ethnicity: { hispanic: 0.60 } } }
 * ) // Returns 10 (excellent representation)
 *
 * @example
 * // First-gen student at school with strong first-gen support
 * calculateDiversityFit(
 *   { firstGeneration: true },
 *   { first_generation_share: 0.35 }
 * ) // Returns ~8 (neutral 5 + first-gen bonus 3)
 *
 * @example
 * // Student with no diversity preferences
 * calculateDiversityFit({}, school)
 * // Returns 5 (neutral - diversity not a factor for this student)
 */
export function calculateDiversityFit(
  student: StudentProfile,
  school: School
): number {
  // Check if student has any diversity preferences
  const hasDemographicPreference = student.demographics && student.demographics.length > 0;
  const hasFirstGenPreference = student.firstGeneration === true;

  // If no preferences, return neutral score
  if (!hasDemographicPreference && !hasFirstGenPreference) {
    return 5;
  }

  let totalScore = 0;
  let componentCount = 0;

  // Component 1: Demographic representation (if applicable)
  if (hasDemographicPreference) {
    const demographicKey = mapDemographicKey(student.demographics);
    const schoolPercentage = getDiversityPercentage(school, demographicKey);

    // Check if we got valid data
    if (school.demographics && school.demographics.race_ethnicity) {
      // Student implicitly wants to see representation (high preference)
      const demographicScore = scoreDiversityFit(schoolPercentage, 'high');
      totalScore += demographicScore;
      componentCount++;
    } else {
      // No demographics data, use neutral
      totalScore += 5;
      componentCount++;
    }
  }

  // Component 2: First-generation support (if applicable)
  if (hasFirstGenPreference) {
    const firstGenShare = school.first_generation_share || 0;

    let firstGenScore = 5; // Default neutral

    if (firstGenShare >= 0.25) {
      // 25%+ first-gen = strong support community
      firstGenScore = 10;
    } else if (firstGenShare >= 0.15) {
      // 15-25% = good support
      firstGenScore = 8;
    } else if (firstGenShare >= 0.10) {
      // 10-15% = moderate support
      firstGenScore = 6;
    } else if (firstGenShare > 0) {
      // <10% = limited support
      firstGenScore = 4;
    }

    totalScore += firstGenScore;
    componentCount++;
  }

  // Calculate average of all components
  const finalScore = componentCount > 0 ? totalScore / componentCount : 5;

  // Clamp to valid range
  return Math.max(0, Math.min(10, finalScore));
}
