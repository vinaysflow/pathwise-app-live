/**
 * Enhanced Program Fit Scorer - Level 3 Composite
 *
 * Composes Level 1 (data extractors) and Level 2 (score calculators)
 * to create the enhanced program matching logic.
 *
 * Philosophy: Composition over complexity
 */

import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import { getMajorPercentage, getMajorKey } from '../utils/dataExtractors';
import { scoreProgramStrength } from './helpers/scoreCalculators';

/**
 * Calculate Enhanced Program Fit score (0-20 points)
 *
 * Uses new enriched data:
 * - programs JSONB field (% of students in each major)
 * - retention_rate (% returning for year 2)
 * - four_year_graduation_rate (% graduating in 4 years)
 *
 * Scoring logic:
 * 1. Extract major percentage from programs JSONB
 * 2. Score program strength (0-10 points based on %)
 * 3. Apply quality multiplier (graduation + retention rates)
 * 4. Scale to 0-20 points
 *
 * @param student - Student profile with major preference
 * @param school - School with programs and quality data
 * @returns Score from 0-20
 *
 * @example
 * // MIT for CS student
 * calculateEnhancedProgramFit(
 *   { major: 'Computer Science' },
 *   { programs: { computer: 0.30 }, retention_rate: 0.98, four_year_graduation_rate: 0.95 }
 * ) // Returns ~19.3 (10 * 0.965 * 2)
 *
 * @example
 * // Liberal arts school for CS student (no program)
 * calculateEnhancedProgramFit(
 *   { major: 'Computer Science' },
 *   { programs: { english: 0.15, history: 0.12 } }
 * ) // Returns 0 (CS not offered)
 */
export function calculateEnhancedProgramFit(
  student: StudentProfile,
  school: School
): number {
  // Guard: student must have major
  if (!student.major) return 0;

  // Step 1: Map user-friendly major to database key
  const majorKey = getMajorKey(student.major);

  // Step 2: Extract major percentage from programs JSONB
  const majorPercentage = getMajorPercentage(school, majorKey);

  // Step 3: Score program strength (0-10 points)
  const programScore = scoreProgramStrength(majorPercentage);

  // If program not offered, return 0 immediately
  if (programScore === 0) return 0;

  // Step 4: Calculate quality multiplier
  // Use retention and graduation rates to adjust score
  // Default to reasonable values if missing (85% retention, 65% grad)
  const retentionRate = school.retention_rate ?? 0.85;
  const gradRate = school.four_year_graduation_rate ?? 0.65;
  const qualityMultiplier = (retentionRate + gradRate) / 2;

  // Step 5: Apply quality multiplier
  const adjustedScore = programScore * qualityMultiplier;

  // Step 6: Scale from 0-10 to 0-20 (double the points)
  const finalScore = adjustedScore * 2;

  // Clamp to valid range
  return Math.max(0, Math.min(20, finalScore));
}
