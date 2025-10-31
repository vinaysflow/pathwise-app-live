/**
 * Admission Probability and Percentile Calculations
 *
 * Utility functions for calculating student percentiles and admission probabilities
 */

import type { School, StudentData, StudentPercentiles } from '../types/School.types';

/**
 * Calculate student's percentile relative to school's admitted student body
 *
 * @param student - Student data (GPA and SAT score)
 * @param school - School data with 25th and 75th percentiles
 * @returns Percentiles for GPA, SAT, and overall
 */
export const computePercentiles = (student: StudentData, school: School): StudentPercentiles => {
  try {
    // GPA Percentile
    let gpaPercentile: number | null = null;
    if (school.gpa25 && school.gpa75 && student.gpa > 0) {
      const gpaRange = school.gpa75 - school.gpa25;
      if (gpaRange > 0) {
        if (student.gpa < school.gpa25) {
          // Below 25th percentile
          gpaPercentile = Math.max(0, Math.round((student.gpa / school.gpa25) * 25));
        } else if (student.gpa > school.gpa75) {
          // Above 75th percentile
          gpaPercentile = Math.min(100, Math.round(75 + ((student.gpa - school.gpa75) / (4.0 - school.gpa75)) * 25));
        } else {
          // Between 25th and 75th percentile
          gpaPercentile = Math.round(25 + ((student.gpa - school.gpa25) / gpaRange) * 50);
        }
      }
    }

    // SAT Percentile
    let satPercentile: number | null = null;
    if (school.sat25 && school.sat75 && student.satScore > 0) {
      const satRange = school.sat75 - school.sat25;
      if (satRange > 0) {
        if (student.satScore < school.sat25) {
          // Below 25th percentile
          satPercentile = Math.max(0, Math.round((student.satScore / school.sat25) * 25));
        } else if (student.satScore > school.sat75) {
          // Above 75th percentile
          satPercentile = Math.min(100, Math.round(75 + ((student.satScore - school.sat75) / (1600 - school.sat75)) * 25));
        } else {
          // Between 25th and 75th percentile
          satPercentile = Math.round(25 + ((student.satScore - school.sat25) / satRange) * 50);
        }
      }
    }

    // Overall Percentile (average of GPA and SAT)
    let overallPercentile: number | null = null;
    if (gpaPercentile !== null && satPercentile !== null) {
      overallPercentile = Math.round((gpaPercentile + satPercentile) / 2);
    } else if (gpaPercentile !== null) {
      overallPercentile = gpaPercentile;
    } else if (satPercentile !== null) {
      overallPercentile = satPercentile;
    }

    return {
      gpaPercentile,
      satPercentile,
      overallPercentile
    };
  } catch (error) {
    console.error('Error computing percentiles:', error);
    return {
      gpaPercentile: null,
      satPercentile: null,
      overallPercentile: null
    };
  }
};

/**
 * Calculate admission probability for a student at a school
 *
 * Simple heuristic based on student's percentile ranking and school's acceptance rate
 *
 * @param student - Student data (GPA and SAT score)
 * @param school - School data
 * @returns Admission probability (0-100)
 */
export const getAdmissionProbability = (student: StudentData, school: School): number => {
  try {
    const percentiles = computePercentiles(student, school);
    const acceptanceRate = school.acceptanceRate || 50;

    // If we don't have percentile data, return acceptance rate as baseline
    if (percentiles.overallPercentile === null) {
      return acceptanceRate;
    }

    // Calculate probability based on percentile
    // Students in the 75th+ percentile have higher than average chances
    // Students below 25th percentile have lower than average chances
    let probability: number;

    if (percentiles.overallPercentile >= 75) {
      // High achiever - boost chances
      const boost = (percentiles.overallPercentile - 75) / 25; // 0 to 1
      probability = acceptanceRate + (100 - acceptanceRate) * boost * 0.5;
    } else if (percentiles.overallPercentile >= 50) {
      // Above average - slight boost
      const boost = (percentiles.overallPercentile - 50) / 25; // 0 to 1
      probability = acceptanceRate + (100 - acceptanceRate) * boost * 0.2;
    } else if (percentiles.overallPercentile >= 25) {
      // Below average - slight penalty
      const penalty = (50 - percentiles.overallPercentile) / 25; // 0 to 1
      probability = acceptanceRate - acceptanceRate * penalty * 0.3;
    } else {
      // Well below average - significant penalty
      const penalty = (25 - percentiles.overallPercentile) / 25; // 0 to 1
      probability = acceptanceRate - acceptanceRate * penalty * 0.6;
    }

    // Ensure probability is between 0 and 100
    return Math.max(0, Math.min(100, Math.round(probability)));
  } catch (error) {
    console.error('Error calculating admission probability:', error);
    return school.acceptanceRate || 50;
  }
};

/**
 * Convert ACT score to SAT equivalent (approximate)
 *
 * Uses College Board concordance tables for accurate conversion
 *
 * @param actScore - ACT composite score
 * @returns Approximate SAT equivalent
 */
export const convertActToSat = (actScore: number): number => {
  // Based on College Board ACT-SAT concordance tables
  const concordanceTable: Record<number, number> = {
    36: 1590,
    35: 1540,
    34: 1500,
    33: 1460,
    32: 1430,
    31: 1400,
    30: 1370,
    29: 1340,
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
    18: 970,
    17: 930,
    16: 890,
    15: 850,
    14: 800,
    13: 760,
    12: 710,
    11: 670,
    10: 630,
    9: 590
  };

  // Return exact match if available
  if (concordanceTable[actScore]) {
    return concordanceTable[actScore];
  }

  // For scores below 9 or above 36, use endpoints
  if (actScore <= 9) return 590;
  if (actScore >= 36) return 1590;

  // For fractional scores, interpolate between nearest values
  const lowerScore = Math.floor(actScore);
  const upperScore = Math.ceil(actScore);
  const lowerSat = concordanceTable[lowerScore] || 590;
  const upperSat = concordanceTable[upperScore] || 1590;

  const fraction = actScore - lowerScore;
  return Math.round(lowerSat + (upperSat - lowerSat) * fraction);
};
