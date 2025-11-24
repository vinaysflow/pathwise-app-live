/**
 * Data Quality Assessment Module
 *
 * Assesses the completeness and quality of school data
 * Used to determine confidence level in matching algorithms
 *
 * Philosophy: Missing data != Bad data
 * We assess quality to adjust confidence, not to exclude schools
 */

import type { School } from '../types';

export interface DataQuality {
  hasStrengths: boolean;
  hasCareerData: boolean;
  hasAdmissionData: boolean;
  hasSATData: boolean;
  hasGPAData: boolean;
  confidence: 'high' | 'medium' | 'low';
  missingFields: string[];
}

/**
 * Assess the quality and completeness of school data
 *
 * @param school - School object to assess
 * @returns DataQuality assessment with confidence level
 *
 * Confidence Levels:
 * - HIGH: All critical fields present (strengths, admission data, test scores, GPA)
 * - MEDIUM: Some critical fields missing (1-2 missing)
 * - LOW: Most critical fields missing (3+ missing)
 */
export function assessDataQuality(school: School): DataQuality {
  const missingFields: string[] = [];

  // Check strengths (program offerings)
  const hasStrengths = !!(
    school.strengths &&
    Array.isArray(school.strengths) &&
    school.strengths.length > 0
  );
  if (!hasStrengths) {
    missingFields.push('strengths');
  }

  // Check career data (salary outcomes)
  const hasCareerData = !!(
    school.careerOutcomes &&
    school.careerOutcomes.medianStartingSalary &&
    school.careerOutcomes.medianStartingSalary > 0
  );
  if (!hasCareerData) {
    missingFields.push('careerData');
  }

  // Check admission data (acceptance rate)
  const hasAdmissionData = !!(
    school.acceptanceRate !== null &&
    school.acceptanceRate !== undefined &&
    school.acceptanceRate > 0 &&
    school.acceptanceRate <= 1
  );
  if (!hasAdmissionData) {
    missingFields.push('acceptanceRate');
  }

  // Check SAT data (use combined scores sat25/sat75 from SchoolService)
  const hasSATData = !!(
    school.sat25 &&
    school.sat75 &&
    school.sat25 > 0 &&
    school.sat75 > 0 &&
    school.sat25 <= school.sat75
  );
  if (!hasSATData) {
    missingFields.push('SAT');
  }

  // Check GPA data (use camelCase fields for consistency with SAT)
  const hasGPAData = !!(
    (school as any).gpa25 !== null &&
    (school as any).gpa25 !== undefined &&
    (school as any).gpa75 !== null &&
    (school as any).gpa75 !== undefined &&
    (school as any).gpa25 > 0 &&
    (school as any).gpa75 > 0 &&
    (school as any).gpa25 <= (school as any).gpa75
  );
  if (!hasGPAData) {
    missingFields.push('GPA');
  }

  // Determine confidence level based on missing fields and critical data
  let confidence: 'high' | 'medium' | 'low';

  // Critical fields: strengths OR admission data (at minimum)
  const hasCriticalData = hasStrengths || hasAdmissionData;

  if (missingFields.length === 0) {
    // All data present
    confidence = 'high';
  } else if (missingFields.length <= 3 && hasCriticalData) {
    // Some data missing but has critical fields (acceptable)
    confidence = 'medium';
  } else {
    // Most data missing (low confidence, but still include school)
    confidence = 'low';
  }

  return {
    hasStrengths,
    hasCareerData,
    hasAdmissionData,
    hasSATData,
    hasGPAData,
    confidence,
    missingFields,
  };
}

/**
 * Get human-readable quality summary
 */
export function getDataQualitySummary(quality: DataQuality): string {
  if (quality.confidence === 'high') {
    return 'Complete data available';
  } else if (quality.confidence === 'medium') {
    return `Partial data (missing: ${quality.missingFields.join(', ')})`;
  } else {
    return `Limited data (missing: ${quality.missingFields.join(', ')})`;
  }
}

/**
 * Check if school has minimum data required for matching
 * Note: Even with minimal data, we still include the school (with low confidence)
 */
export function hasMinimumDataForMatching(school: School): boolean {
  // Minimum requirement: School must have a name and acceptance rate
  return !!(
    school.name &&
    school.acceptanceRate !== null &&
    school.acceptanceRate !== undefined
  );
}
