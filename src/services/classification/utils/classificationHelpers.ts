/**
 * Classification Helper Functions
 *
 * Utility functions for school normalization, percentile calculations,
 * and admission probability estimation.
 */

import type { School, StudentProfile, Percentiles } from '../types/Classification.types';
import {
  DEFAULT_RANGES,
  DEFAULT_ACCEPTANCE_RATE,
  PERCENTILE_MULTIPLIERS,
  CHANCE_GUARDRAILS,
  PERCENTILE_BANDS,
} from '../constants/classificationConstants';
import { calculateActivityBoost } from './activityBoost';
import { calculateRigorBoost } from './rigorBoost';
import { calculateEssayBoost, type EssayAnalysisData } from './essayBoost';
import { calculateDemographicBoost } from './demographicBoost';

const devLog = (...args: unknown[]) => { if (import.meta.env.DEV) console.log(...args); };

/**
 * Normalizes school data to use consistent property names
 *
 * Handles both full property names and shorthand versions:
 * - ar → acceptanceRate
 * - g25 → gpa25
 * - g75 → gpa75
 *
 * @param school - Raw school data that may use shorthand keys
 * @returns Normalized school object with consistent property names
 */
export function normalizeSchool(school: School): School {
  if (!school || typeof school !== 'object') {
    return school;
  }

  // Get acceptance rate from either format
  const acceptanceRate = school.ar ?? school.acceptanceRate ?? (school as any).acceptance_rate;
  const normalizedAcceptanceRate =
    typeof acceptanceRate === 'number' && Number.isFinite(acceptanceRate)
      ? (acceptanceRate <= 1 ? acceptanceRate * 100 : acceptanceRate)
      : null;

  return {
    ...school,
    // Ensure consistent, human-readable keys while preserving originals
    acceptanceRate:
      typeof normalizedAcceptanceRate === 'number' && normalizedAcceptanceRate > 0
        ? normalizedAcceptanceRate
        : DEFAULT_ACCEPTANCE_RATE,
    gpa25: school.g25 ?? school.gpa25,
    gpa75: school.g75 ?? school.gpa75,
    sat25: school.sat25,
    sat75: school.sat75,
  };
}

/**
 * Converts ACT score to SAT equivalent using official CollegeBoard concordance table
 *
 * Based on 2024 ACT-SAT Concordance Table
 * @see https://www.act.org/content/act/en/products-and-services/the-act/scores/act-sat-concordance.html
 *
 * @param actScore - ACT composite score (1-36)
 * @returns Equivalent SAT score (400-1600)
 *
 * @example
 * convertActToSat(30) // Returns 1390
 * convertActToSat(36) // Returns 1600
 */
export function convertActToSat(actScore: number): number {
  // Validate input
  if (!actScore || actScore < 1) {
    return 800; // Minimum SAT score
  }

  // Round to nearest integer
  const roundedAct = Math.round(actScore);

  // Official CollegeBoard ACT-SAT Concordance Table
  const concordanceTable: Record<number, number> = {
    36: 1600,
    35: 1560,
    34: 1520,
    33: 1490,
    32: 1450,
    31: 1420,
    30: 1390,
    29: 1350,
    28: 1310,
    27: 1280,
    26: 1240,
    25: 1210,
    24: 1180,
    23: 1140,
    22: 1110,
    21: 1080,
    20: 1040,
    19: 1010,
    18: 980,
    17: 950,
    16: 920,
    15: 890,
    14: 860,
    13: 830,
    12: 800,
  };

  // Return concordance value or max/min if out of range
  if (roundedAct >= 36) return 1600; // Cap at max
  if (roundedAct <= 12) return 800;  // Floor at min

  return concordanceTable[roundedAct] || 1000; // Default fallback
}

/**
 * Calculates a student's percentile rank relative to a school's range
 *
 * Percentile interpretation:
 * - 90-100: Well above 75th percentile
 * - 75-90: At or above 75th percentile
 * - 50-75: Between median and 75th percentile
 * - 25-50: Between 25th percentile and median
 * - 0-25: Below 25th percentile
 *
 * @param value - Student's value (GPA or SAT)
 * @param p25 - School's 25th percentile
 * @param p75 - School's 75th percentile
 * @returns Percentile rank (0-100)
 *
 * @example
 * calculatePercentile(1300, 1200, 1400) // Student at midpoint → ~70th percentile
 * calculatePercentile(1450, 1200, 1400) // Above 75th → ~95th percentile
 * calculatePercentile(1150, 1200, 1400) // Below 25th → ~25th percentile
 */
function calculatePercentile(value: number, p25: number, p75: number): number {
  // Invalid range - return 0
  if (!value || !p25 || !p75 || p75 <= p25) {
    return 0;
  }

  const range = p75 - p25;

  // Above 75th percentile
  if (value >= p75) {
    const excess = value - p75;
    // Scale from 90 to 100 based on how far above
    return Math.min(100, PERCENTILE_BANDS.ABOVE_75TH.base + (excess / range) * 10);
  }

  // Between 25th and 75th percentile
  if (value >= p25) {
    // Scale from 50 to 90
    return (
      PERCENTILE_BANDS.BETWEEN_25_75.base +
      ((value - p25) / (p75 - p25)) * 40
    );
  }

  // Below 25th percentile
  const deficit = p25 - value;
  // Scale from 0 to 50
  return Math.max(0, PERCENTILE_BANDS.BELOW_25TH.base - (deficit / range) * 50);
}

/**
 * Computes a student's percentile ranks across academic metrics
 *
 * @param student - Student profile with GPA, SAT, or ACT
 * @param school - School with 25th/75th percentile data
 * @returns Object with GPA, SAT, and overall percentiles
 *
 * @example
 * computePercentiles(
 *   { gpa: 3.7, satScore: 1300 },
 *   { gpa25: 3.5, gpa75: 3.9, sat25: 1200, sat75: 1400 }
 * )
 * // Returns: { gpaPercentile: 70, satPercentile: 70, overallPercentile: 70 }
 */
export function computePercentiles(student: StudentProfile, school: School): Percentiles {
  // Extract student scores — preserve null so "no data" is neutral, not worst-case.
  const rawGpa = student?.gpa != null ? parseFloat(String(student.gpa)) : null;
  const gpa = (rawGpa != null && !isNaN(rawGpa)) ? rawGpa : null;

  let sat: number | null = null;

  // Get SAT score (direct or converted from ACT)
  if (student?.satScore) {
    const parsed = parseInt(String(student.satScore));
    if (!isNaN(parsed) && parsed > 0) sat = parsed;
  } else if (student?.actScore) {
    const parsed = convertActToSat(parseInt(String(student.actScore)));
    if (!isNaN(parsed) && parsed > 0) sat = parsed;
  }

  // ✅ TIER-BASED ESTIMATION: Estimate ranges from acceptance rate when data is missing
  // This creates better differentiation between student profiles
  const acceptanceRate = school?.acceptanceRate || school?.ar || DEFAULT_ACCEPTANCE_RATE;

  // Extract school ranges - check multiple field name formats
  // NOTE: 0% of schools have GPA data (ALL NULL), so we always use tier-based estimation for GPA
  // SAT: Check sat25 (combined from SchoolService), sat_25th, sat_lower
  let schoolGpa25 = school?.gpa25 ?? school?.gpa_25th ?? school?.gpa_25 ?? null;
  let schoolGpa75 = school?.gpa75 ?? school?.gpa_75th ?? school?.gpa_75 ?? null;
  let schoolSat25 = school?.sat25 ?? school?.sat_25th ?? school?.sat_lower ?? null;
  let schoolSat75 = school?.sat75 ?? school?.sat_75th ?? school?.sat_upper ?? null;

  // Estimate SAT ranges from acceptance rate using tier-based system
  if (!schoolSat25 || !schoolSat75) {
    let estimatedSat25: number;
    let estimatedSat75: number;
    let tier: string;

    if (acceptanceRate < 10) {
      // Elite: Harvard, MIT
      estimatedSat25 = 1480;
      estimatedSat75 = 1570;
      tier = 'Elite (<10%)';
    } else if (acceptanceRate < 20) {
      // Highly selective: Vanderbilt
      estimatedSat25 = 1400;
      estimatedSat75 = 1530;
      tier = 'Highly Selective (10-20%)';
    } else if (acceptanceRate < 35) {
      // Selective: UC campuses
      estimatedSat25 = 1300;
      estimatedSat75 = 1480;
      tier = 'Selective (20-35%)';
    } else if (acceptanceRate < 50) {
      // Moderately selective
      estimatedSat25 = 1150;
      estimatedSat75 = 1350;
      tier = 'Moderately Selective (35-50%)';
    } else if (acceptanceRate < 70) {
      // Less selective
      estimatedSat25 = 1000;
      estimatedSat75 = 1200;
      tier = 'Less Selective (50-70%)';
    } else {
      // Open admission
      estimatedSat25 = 850;
      estimatedSat75 = 1050;
      tier = 'Open Admission (>70%)';
    }

    schoolSat25 = estimatedSat25;
    schoolSat75 = estimatedSat75;

    // Always log when using estimated SAT for debugging
    devLog(`📊 [SAT Estimation] ${school?.name || 'Unknown School'}: ${tier} → SAT ${estimatedSat25}-${estimatedSat75} (acceptance: ${acceptanceRate.toFixed(1)}%)`);
  }

  // CRITICAL FIX: Always use tier-based GPA estimation since 0% of schools have GPA data
  // This ensures proper differentiation: 3.2 GPA student gets different results than 4.0 GPA student
  // ALL schools need this since gpa_25/gpa_75 are always NULL
  if (!schoolGpa25 || !schoolGpa75) {
    const ar = acceptanceRate;
    if (ar < 10) {
      schoolGpa25 = 3.9;
      schoolGpa75 = 4.0;
    } else if (ar < 20) {
      schoolGpa25 = 3.7;
      schoolGpa75 = 4.0;
    } else if (ar < 35) {
      schoolGpa25 = 3.5;
      schoolGpa75 = 3.9;
    } else if (ar < 50) {
      schoolGpa25 = 3.2;
      schoolGpa75 = 3.7;
    } else if (ar < 70) {
      schoolGpa25 = 2.8;
      schoolGpa75 = 3.4;
    } else {
      schoolGpa25 = 2.3;
      schoolGpa75 = 3.0;
    }

    // Debug logging when using estimated GPA (sample 5% of schools in DEV mode)
    if (import.meta.env.DEV && Math.random() < 0.05) {
      devLog(`📊 Using estimated GPA for ${school?.name}: ${schoolGpa25}-${schoolGpa75} (${acceptanceRate}% acceptance)`);
    }
  }

  // Calculate percentiles — null means "no data" → neutral 50th percentile
  const gpaPercentile = gpa != null ? calculatePercentile(gpa, schoolGpa25, schoolGpa75) : null;
  const satPercentile = sat != null ? calculatePercentile(sat, schoolSat25, schoolSat75) : null;

  // Overall: WEIGHTED average of available dimensions, or neutral 50 if neither is present.
  // Research-backed 65/35 GPA:SAT split — GPA is a stronger predictor of college
  // graduation and AOs weight it more heavily than test scores.
  let overallPercentile: number;
  if (gpaPercentile != null && satPercentile != null) {
    overallPercentile = (gpaPercentile * 0.65) + (satPercentile * 0.35);
  } else if (gpaPercentile != null) {
    overallPercentile = gpaPercentile;
  } else if (satPercentile != null) {
    overallPercentile = satPercentile;
  } else {
    overallPercentile = 50; // Neutral — no academic data available
  }

  // Debug logging (development only)
  if (import.meta.env.DEV && Math.random() < 0.05) {
    devLog('📊 Percentile Debug:', {
      student: { gpa, sat },
      school: {
        gpa25: schoolGpa25?.toFixed(2),
        gpa75: schoolGpa75?.toFixed(2),
        sat25: schoolSat25,
        sat75: schoolSat75
      },
      percentiles: {
        gpa: gpaPercentile != null ? Math.round(gpaPercentile) : 'N/A',
        sat: satPercentile != null ? Math.round(satPercentile) : 'N/A',
        overall: Math.round(overallPercentile)
      }
    });
  }

  return {
    gpaPercentile: gpaPercentile ?? 50,
    satPercentile: satPercentile ?? 50,
    overallPercentile,
  };
}

/**
 * Calculates admission probability percentage based on student stats and school selectivity
 *
 * Algorithm:
 * 1. Start with school's base acceptance rate
 * 2. Calculate student's overall percentile vs school ranges
 * 3. Apply multiplier based on percentile band:
 *    - 90th+: 1.8× (capped at 85%)
 *    - 75-90th: 1.4× (capped at 75%)
 *    - 60-75th: 1.2× (capped at 65%)
 *    - 40-60th: 1.0× (neutral)
 *    - 25-40th: 0.8×
 *    - <25th: 0.6×
 * 4. Apply guardrails: minimum 1%, maximum 90%
 *
 * @param student - Student academic profile
 * @param school - School admission data
 * @returns Admission probability as percentage (1-90)
 *
 * @example
 * getAdmissionProbability(
 *   { gpa: 3.9, satScore: 1450 },
 *   { acceptanceRate: 20, gpa25: 3.6, gpa75: 4.0, sat25: 1350, sat75: 1550 }
 * )
 * // Returns: ~28 (20% × 1.4 multiplier for 75th+ percentile)
 *
 * @example
 * getAdmissionProbability(
 *   { gpa: 3.5, satScore: 1200 },
 *   { acceptanceRate: 20, gpa25: 3.7, gpa75: 4.0, sat25: 1400, sat75: 1550 }
 * )
 * // Returns: ~12 (20% × 0.6 multiplier for below 25th percentile)
 */
export function getAdmissionProbability(student: StudentProfile, school: School): number {
  try {
    // Normalize school data
    const normalized = normalizeSchool(school);

    // Get base acceptance rate as decimal (0-1)
    const baseRate = (normalized.acceptanceRate || DEFAULT_ACCEPTANCE_RATE) / 100;

    // Calculate student's percentile ranking
    const { overallPercentile } = computePercentiles(student, normalized);

    // Apply multiplier based on percentile band
    let adjusted = baseRate;

    if (overallPercentile >= PERCENTILE_MULTIPLIERS.excellent.min) {
      adjusted = Math.min(
        baseRate * PERCENTILE_MULTIPLIERS.excellent.multiplier,
        PERCENTILE_MULTIPLIERS.excellent.cap
      );
    } else if (overallPercentile >= PERCENTILE_MULTIPLIERS.veryGood.min) {
      adjusted = Math.min(
        baseRate * PERCENTILE_MULTIPLIERS.veryGood.multiplier,
        PERCENTILE_MULTIPLIERS.veryGood.cap
      );
    } else if (overallPercentile >= PERCENTILE_MULTIPLIERS.good.min) {
      adjusted = Math.min(
        baseRate * PERCENTILE_MULTIPLIERS.good.multiplier,
        PERCENTILE_MULTIPLIERS.good.cap
      );
    } else if (overallPercentile >= PERCENTILE_MULTIPLIERS.average.min) {
      // Neutral zone - no multiplier
      adjusted = baseRate;
    } else if (overallPercentile >= PERCENTILE_MULTIPLIERS.belowAvg.min) {
      adjusted = baseRate * PERCENTILE_MULTIPLIERS.belowAvg.multiplier;
    } else {
      adjusted = baseRate * PERCENTILE_MULTIPLIERS.low.multiplier;
    }

    // Extract activities from student profile
    const activities = student?.extracurriculars || student?.ecDepth || [];
    const activityResult = calculateActivityBoost(activities);
    const activityBoost = activityResult.boost;

    // Debug logging (development only)
    if (import.meta.env.DEV && Math.random() < 0.1) {
      devLog('🎯 Activity Boost:', {
        school: normalized.name || 'Unknown',
        tier: activityResult.tier,
        averageScore: activityResult.averageImpactScore.toFixed(1),
        activitiesAnalyzed: activityResult.activitiesAnalyzed,
        boost: (activityBoost * 100).toFixed(1) + '%',
        explanation: activityResult.explanation,
      });
    }

    // Apply activity boost (additive)
    adjusted = adjusted + activityBoost;

    // Calculate rigor boost (AP/IB courses, course rigor)
    const rigorResult = calculateRigorBoost(student);
    const rigorBoost = rigorResult.boost;

    // Debug logging (development only)
    if (import.meta.env.DEV && Math.random() < 0.1) {
      devLog('📚 Rigor Boost:', {
        school: normalized.name || 'Unknown',
        apIBCount: rigorResult.apIBCount,
        courseRigor: rigorResult.courseRigor,
        hasIBDiploma: rigorResult.hasIBDiploma,
        boost: (rigorBoost * 100).toFixed(1) + '%',
        explanation: rigorResult.explanation,
      });
    }

    // Apply rigor boost (additive)
    adjusted = adjusted + rigorBoost;

    // Calculate essay boost (only for holistic schools, optional if essay analysis available)
    // Check if essay analysis data is available in profile
    const essayAnalysis: EssayAnalysisData | undefined = (student as any)?.essayAnalysis || 
      (student as any)?.bestEssayAnalysis || 
      (student as any)?.averageEssayAnalysis;
    
    const essayResult = calculateEssayBoost(essayAnalysis, normalized);
    const essayBoost = essayResult.boost;

    // Debug logging (development only)
    if (import.meta.env.DEV && Math.random() < 0.1 && essayResult.applies) {
      devLog('✍️ Essay Boost:', {
        school: normalized.name || 'Unknown',
        tier: essayResult.tier,
        compositeScore: essayResult.compositeScore.toFixed(1),
        boost: (essayBoost * 100).toFixed(1) + '%',
        explanation: essayResult.explanation,
      });
    }

    // Apply essay boost (additive, can be negative)
    adjusted = adjusted + essayBoost;

    // Calculate demographic boost (first-gen, geographic, in-state)
    const demographicResult = calculateDemographicBoost(student, normalized);
    const demographicBoost = demographicResult.boost;

    // Debug logging (development only)
    if (import.meta.env.DEV && Math.random() < 0.1) {
      devLog('👥 Demographic Boost:', {
        school: normalized.name || 'Unknown',
        firstGen: demographicResult.breakdown.firstGen > 0,
        geographic: demographicResult.breakdown.geographic,
        inState: demographicResult.breakdown.inState > 0,
        boost: (demographicBoost * 100).toFixed(1) + '%',
        explanation: demographicResult.explanation,
      });
    }

    // Apply demographic boost (additive)
    adjusted = adjusted + demographicBoost;

    // Apply guardrails
    adjusted = Math.max(
      CHANCE_GUARDRAILS.minimum / 100,
      Math.min(CHANCE_GUARDRAILS.maximum / 100, adjusted)
    );

    // Debug logging (development only)
    const finalChance = Math.round(adjusted * 100);
    if (import.meta.env.DEV && Math.random() < 0.05) {
      devLog('🎯 Admission Probability Debug:', {
        school: normalized.name || 'Unknown',
        baseRate: (baseRate * 100).toFixed(1) + '%',
        percentile: Math.round(overallPercentile),
        adjusted: (adjusted * 100).toFixed(1) + '%',
        finalChance: finalChance + '%'
      });
    }

    // Return as percentage (1-90)
    return finalChance;
  } catch (error) {
    console.warn('Error calculating admission probability:', (error as Error).message);
    // Return base acceptance rate as fallback
    return Math.round(((school.acceptanceRate || school.ar) ?? DEFAULT_ACCEPTANCE_RATE));
  }
}
