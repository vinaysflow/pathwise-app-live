/**
 * Enhanced Program Fit Scorer - Level 3 Composite
 *
 * Composes Level 1 (data extractors) and Level 2 (score calculators)
 * to create the enhanced program matching logic.
 *
 * NOW INCLUDES: Program-level ROI from Full ROI Dataset
 *
 * Philosophy: Composition over complexity
 */

import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import { getMajorPercentage, getMajorKey } from '../utils/dataExtractors';
import { scoreProgramStrength } from './helpers/scoreCalculators';
import { getProgramROI, calculateProgramROIScore } from '../../roi/ProgramROIService';

/**
 * Calculate Enhanced Program Fit score (0-20 points)
 *
 * Uses new enriched data:
 * - programs JSONB field (% of students in each major)
 * - retention_rate (% returning for year 2)
 * - four_year_graduation_rate (% graduating in 4 years)
 * - Program-level ROI from Full ROI Dataset (NEW)
 *
 * Scoring logic:
 * 1. Extract major percentage from programs JSONB
 * 2. Score program strength (0-10 points based on %)
 * 3. Apply quality multiplier (graduation + retention rates)
 * 4. Add program-level ROI boost (0-5 points) - NEW
 * 5. Scale to 0-20 points
 *
 * @param student - Student profile with major preference
 * @param school - School with programs and quality data
 * @returns Score from 0-20
 *
 * @example
 * // MIT for CS student with program ROI data
 * calculateEnhancedProgramFit(
 *   { major: 'Computer Science' },
 *   { programs: { computer: 0.30 }, retention_rate: 0.98, four_year_graduation_rate: 0.95, id: "166027" }
 * ) // Returns ~19.3 + ROI boost (10 * 0.965 * 2 + program ROI)
 */
export async function calculateEnhancedProgramFit(
  student: StudentProfile,
  school: School
): Promise<number> {
  // Guard: student must have major
  if (!student.major) return 0;

  // Step 1: Map user-friendly major to database key
  const majorKey = getMajorKey(student.major);
  
  // Guard: must have valid major key
  if (!majorKey) return 0;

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

  // Step 6: NEW - Add program-level ROI boost (0-5 points)
  let programROIBoost = 0;
  if (school.id) {
    try {
      const majors = Array.isArray(student.major) ? student.major : [student.major];
      // Try each major to find program ROI
      for (const major of majors) {
        const programROI = await getProgramROI(String(school.id), major);
        if (programROI && programROI.lifetime_roi !== null) {
          const roiScore = calculateProgramROIScore(programROI);
          // Scale from 0-10 to 0-5 points (half weight)
          programROIBoost = Math.min(5, roiScore / 2);
          if (import.meta.env.DEV) console.log(`  ✅ Program ROI boost for ${major} at ${school.name}: ${programROI.lifetime_roi}, boost: ${programROIBoost}`);
          break; // Use first match found
        }
      }
    } catch (error) {
      console.warn(`  ⚠️  Error fetching program ROI for ${school.name}:`, error);
      // Graceful degradation - continue without program ROI
    }
  }

  // Step 7: Combine base score + ROI boost, scale to 0-20
  // Base score is 0-10, scale to 0-15, then add ROI boost (0-5)
  const baseScaled = adjustedScore * 1.5; // Scale 0-10 to 0-15
  const finalScore = Math.min(20, baseScaled + programROIBoost);

  // Clamp to valid range
  return Math.max(0, Math.min(20, finalScore));
}
