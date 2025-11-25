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
import {
  NATIONAL_BENCHMARKS,
  getSchoolCategory,
  isLikelyTestOptional,
  shouldHideFromRecommendations,
} from '../constants/nationalBenchmarks';
import {
  getAcceptanceRateBaseline,
  shouldUseAcceptanceRateBaseline,
} from '../constants/acceptanceRateBaselines';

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
  const acceptanceRate = school.ar ?? school.acceptanceRate;

  return {
    ...school,
    // Ensure consistent, human-readable keys while preserving originals
    acceptanceRate:
      typeof acceptanceRate === 'number' ? acceptanceRate : DEFAULT_ACCEPTANCE_RATE,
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
 * Returns null if school lacks admission data (GPA/SAT ranges), indicating
 * that percentile-based classification should not be used.
 *
 * @param student - Student profile with GPA, SAT, or ACT
 * @param school - School with 25th/75th percentile data
 * @returns Object with GPA, SAT, and overall percentiles, or null if missing data
 *
 * @example
 * computePercentiles(
 *   { gpa: 3.7, satScore: 1300 },
 *   { gpa25: 3.5, gpa75: 3.9, sat25: 1200, sat75: 1400 }
 * )
 * // Returns: { gpaPercentile: 70, satPercentile: 70, overallPercentile: 70 }
 *
 * @example
 * computePercentiles(
 *   { gpa: 3.7, satScore: 1300 },
 *   { acceptanceRate: 50 } // No GPA/SAT data
 * )
 * // Returns: null (cannot calculate percentiles without real admission data)
 */
export function computePercentiles(student: StudentProfile, school: School): Percentiles | null {
  // Extract student scores
  const gpa = parseFloat(String(student?.gpa)) || 0;
  let sat = 0;

  // Get SAT score (direct or converted from ACT)
  if (student?.satScore) {
    sat = parseInt(String(student.satScore));
  } else if (student?.actScore) {
    sat = convertActToSat(parseInt(String(student.actScore)));
  }

  // Extract school ranges - use real data if available, fallback to inferred
  const schoolGpa25 = school?.gpa25 || school?.gpa_25_inferred;
  const schoolGpa75 = school?.gpa75 || school?.gpa_75_inferred;
  const schoolSat25 = school?.sat25 || school?.sat_25th_inferred;
  const schoolSat75 = school?.sat75 || school?.sat_75th_inferred;

  // ✅ ENHANCED FIX: 5-tier fallback system for schools without real/inferred data
  // Priority 1: Real data (checked above)
  // Priority 2: Inferred data (checked above)
  // Priority 3: Acceptance rate baseline (NEW)
  // Priority 4: National benchmarks
  // Priority 5: Raw acceptance rate
  const hasGpaData = schoolGpa25 && schoolGpa75;
  const hasSatData = schoolSat25 && schoolSat75;

  if (!hasGpaData && !hasSatData) {
    // Priority 3: Try acceptance rate baseline inference
    if (shouldUseAcceptanceRateBaseline(school)) {
      const acceptanceRate = school.acceptanceRate ?? school.acceptance_rate ?? school.ar;
      if (acceptanceRate) {
        const baseline = getAcceptanceRateBaseline(acceptanceRate);

        const baselineGpaPercentile = calculatePercentile(gpa, baseline.gpa25, baseline.gpa75);
        const baselineSatPercentile = sat > 0 ? calculatePercentile(sat, baseline.sat25, baseline.sat75) : 0;
        const baselineOverall = sat > 0
          ? (baselineGpaPercentile + baselineSatPercentile) / 2
          : baselineGpaPercentile;

        if (import.meta.env.DEV && Math.random() < 0.05) {
          console.log('📊 Using acceptance rate baseline:', {
            school: school.name || 'Unknown',
            acceptanceRate: acceptanceRate.toFixed(1) + '%',
            tier: baseline.description,
            percentile: Math.round(baselineOverall)
          });
        }

        return {
          gpaPercentile: baselineGpaPercentile,
          satPercentile: baselineSatPercentile,
          overallPercentile: baselineOverall,
          isBaseline: true,
          baselineConfidence: baseline.confidence,
          baselineNote: baseline.description
        } as Percentiles;
      }
    }

    // Priority 4: Try national benchmarks as fallback
    const category = getSchoolCategory(school);
    const benchmark = NATIONAL_BENCHMARKS[category];

    if (benchmark) {
      // Use national benchmarks to calculate percentiles
      const benchmarkGpaPercentile = calculatePercentile(gpa, benchmark.gpa25, benchmark.gpa75);
      const benchmarkSatPercentile = sat > 0 ? calculatePercentile(sat, benchmark.sat25, benchmark.sat75) : 0;
      const benchmarkOverall = sat > 0
        ? (benchmarkGpaPercentile + benchmarkSatPercentile) / 2
        : benchmarkGpaPercentile;

      if (import.meta.env.DEV && Math.random() < 0.05) {
        console.log('📊 Using national benchmark:', {
          school: school.name || 'Unknown',
          category,
          benchmark: benchmark.note,
          percentile: Math.round(benchmarkOverall)
        });
      }

      return {
        gpaPercentile: benchmarkGpaPercentile,
        satPercentile: benchmarkSatPercentile,
        overallPercentile: benchmarkOverall,
        isBenchmark: true,
        benchmarkConfidence: benchmark.confidence,
        benchmarkNote: benchmark.note
      } as Percentiles;
    }

    // No benchmark available - check if test-optional
    if (isLikelyTestOptional(school)) {
      if (import.meta.env.DEV && Math.random() < 0.05) {
        console.log('📊 Test-optional school - using acceptance rate:', {
          school: school.name || 'Unknown',
          acceptanceRate: school.acceptanceRate ?? school.ar
        });
      }
    }

    // Last resort: return null (will use raw acceptance rate)
    if (import.meta.env.DEV && Math.random() < 0.05) {
      console.log('📊 Missing admission data - using raw acceptance rate:', {
        school: school.name || 'Unknown',
        hasGpaData: false,
        hasSatData: false,
        noBenchmark: true
      });
    }
    return null;
  }

  // Calculate percentiles only for available data
  const gpaPercentile = hasGpaData ? calculatePercentile(gpa, schoolGpa25, schoolGpa75) : 0;
  const satPercentile = hasSatData && sat > 0 ? calculatePercentile(sat, schoolSat25, schoolSat75) : 0;

  // Overall percentile calculation
  let overallPercentile = 0;
  if (hasGpaData && hasSatData && sat > 0) {
    // Have both - average them
    overallPercentile = (gpaPercentile + satPercentile) / 2;
  } else if (hasGpaData) {
    // Only GPA data
    overallPercentile = gpaPercentile;
  } else if (hasSatData && sat > 0) {
    // Only SAT data
    overallPercentile = satPercentile;
  }

  // Debug logging (development only)
  if (import.meta.env.DEV && Math.random() < 0.05) {
    console.log('📊 Percentile Debug:', {
      student: { gpa, sat },
      school: {
        name: school.name || 'Unknown',
        gpa25: schoolGpa25?.toFixed(2),
        gpa75: schoolGpa75?.toFixed(2),
        sat25: schoolSat25,
        sat75: schoolSat75,
        hasGpaData,
        hasSatData
      },
      percentiles: {
        gpa: Math.round(gpaPercentile),
        sat: Math.round(satPercentile),
        overall: Math.round(overallPercentile)
      }
    });
  }

  return {
    gpaPercentile,
    satPercentile,
    overallPercentile,
  };
}

/**
 * Calculates admission probability percentage based on student stats and school selectivity
 *
 * Algorithm:
 * 1. Start with school's base acceptance rate
 * 2. If school has admission data (GPA/SAT ranges):
 *    - Calculate student's overall percentile vs school ranges
 *    - Apply multiplier based on percentile band:
 *      - 90th+: 1.8× (capped at 85%)
 *      - 75-90th: 1.4× (capped at 75%)
 *      - 60-75th: 1.2× (capped at 65%)
 *      - 40-60th: 1.0× (neutral)
 *      - 25-40th: 0.8×
 *      - <25th: 0.6×
 * 3. If school lacks admission data:
 *    - Use raw acceptance rate only (no percentile adjustment)
 *    - This prevents nonsensical classifications for schools without data
 * 4. Apply guardrails: minimum 1%, maximum 90%
 *
 * @param student - Student academic profile
 * @param school - School admission data
 * @returns Admission probability as percentage (1-90)
 *
 * @example
 * // School WITH admission data
 * getAdmissionProbability(
 *   { gpa: 3.9, satScore: 1450 },
 *   { acceptanceRate: 20, gpa25: 3.6, gpa75: 4.0, sat25: 1350, sat75: 1550 }
 * )
 * // Returns: ~28 (20% × 1.4 multiplier for 75th+ percentile)
 *
 * @example
 * // School WITHOUT admission data
 * getAdmissionProbability(
 *   { gpa: 3.7, satScore: 1390 },
 *   { acceptanceRate: 50 } // No GPA/SAT data
 * )
 * // Returns: 50 (raw acceptance rate, no percentile adjustment)
 */
export function getAdmissionProbability(student: StudentProfile, school: School): number {
  try {
    // Normalize school data
    const normalized = normalizeSchool(school);

    // Get base acceptance rate as decimal (0-1)
    const baseRate = (normalized.acceptanceRate || DEFAULT_ACCEPTANCE_RATE) / 100;

    // Calculate student's percentile ranking (returns null if no admission data)
    const percentiles = computePercentiles(student, normalized);

    // ✅ CRITICAL FIX: If no admission data, use raw acceptance rate
    // Don't try to estimate - just use what we know
    if (!percentiles) {
      const rawChance = Math.round(baseRate * 100);
      if (import.meta.env.DEV && Math.random() < 0.05) {
        console.log('🎯 Using raw acceptance rate (no admission data):', {
          school: normalized.name || 'Unknown',
          rawChance: rawChance + '%',
          reason: 'Missing GPA/SAT ranges'
        });
      }
      return Math.max(CHANCE_GUARDRAILS.minimum, Math.min(CHANCE_GUARDRAILS.maximum, rawChance));
    }

    // Have percentile data - apply multipliers
    const { overallPercentile } = percentiles;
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

    // Apply guardrails
    adjusted = Math.max(
      CHANCE_GUARDRAILS.minimum / 100,
      Math.min(CHANCE_GUARDRAILS.maximum / 100, adjusted)
    );

    // Debug logging (development only)
    const finalChance = Math.round(adjusted * 100);
    if (import.meta.env.DEV && Math.random() < 0.05) {
      console.log('🎯 Admission Probability Debug:', {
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
