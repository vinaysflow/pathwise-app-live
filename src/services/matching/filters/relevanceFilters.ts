/**
 * Relevance Filters - Critical Gap Fixes
 *
 * Filters schools based on student preferences and eligibility BEFORE matching.
 * This addresses the core problem: we collect data but don't use it to filter.
 *
 * CRITICAL FIXES:
 * 1. School category filtering (seminary bug)
 * 2. Career path → School strengths correlation
 * 3. School type preference filtering
 * 4. Location/region preference filtering
 * 5. Test-optional filtering for low-score students
 */

import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import { isSchoolCategoryRelevantForMajor, shouldHideFromRecommendations, getSchoolCategory } from '../../classification/constants/nationalBenchmarks';

/**
 * Filter result with reason for filtering
 */
export interface FilterResult {
  passed: boolean;
  reason?: string;
}

/**
 * Complete relevance check result
 */
export interface RelevanceCheckResult {
  isRelevant: boolean;
  failedFilters: string[];
  warnings: string[];
}

/**
 * Filter schools by relevance to student profile
 *
 * Applies ALL critical filters to remove irrelevant schools before matching.
 *
 * @param schools - All schools from database
 * @param student - Student profile with preferences
 * @returns Filtered schools array
 *
 * @example
 * const relevant = filterSchoolsByRelevance(allSchools, student);
 * console.log(`Filtered ${allSchools.length} to ${relevant.length} relevant schools`);
 */
export function filterSchoolsByRelevance(
  schools: School[],
  student: StudentProfile
): School[] {
  console.log(`🔍 Starting relevance filtering: ${schools.length} schools`);

  const filtered = schools.filter(school => {
    const result = checkSchoolRelevance(school, student);

    if (!result.isRelevant) {
      console.log(`❌ Filtered out ${school.name}: ${result.failedFilters.join(', ')}`);
    }

    return result.isRelevant;
  });

  console.log(`✅ Relevance filtering complete: ${filtered.length} schools passed`);
  console.log(`📊 Filtered out: ${schools.length - filtered.length} schools (${Math.round((schools.length - filtered.length) / schools.length * 100)}%)`);

  return filtered;
}

/**
 * Check if a school is relevant for a student
 *
 * Runs all relevance filters and returns detailed result.
 *
 * @param school - School to check
 * @param student - Student profile
 * @returns Detailed relevance check result
 */
export function checkSchoolRelevance(
  school: School,
  student: StudentProfile
): RelevanceCheckResult {
  const failedFilters: string[] = [];
  const warnings: string[] = [];

  // 1. School category filtering (SEMINARY BUG FIX)
  const categoryFilter = filterBySchoolCategory(school, student);
  if (!categoryFilter.passed) {
    failedFilters.push(categoryFilter.reason!);
  }

  // 2. Hidden schools filter (graduate-only, highly specialized)
  const hiddenFilter = filterHiddenSchools(school, student);
  if (!hiddenFilter.passed) {
    failedFilters.push(hiddenFilter.reason!);
  }

  // 3. Career path filter
  const careerFilter = filterByCareerPath(school, student);
  if (!careerFilter.passed) {
    failedFilters.push(careerFilter.reason!);
  }

  // 4. School type preference filter
  const typeFilter = filterBySchoolType(school, student);
  if (!typeFilter.passed) {
    failedFilters.push(typeFilter.reason!);
  }

  // 5. Location/region preference filter
  const locationFilter = filterByLocation(school, student);
  if (!locationFilter.passed) {
    failedFilters.push(locationFilter.reason!);
  }

  // 6. Test-optional filter (warning only, not hard filter)
  const testOptionalCheck = checkTestOptionalRelevance(school, student);
  if (testOptionalCheck.reason) {
    warnings.push(testOptionalCheck.reason);
  }

  return {
    isRelevant: failedFilters.length === 0,
    failedFilters,
    warnings
  };
}

/**
 * Filter 1: School Category (Seminary Bug Fix)
 *
 * Filters out specialized schools that don't match student's major.
 * CRITICAL: Seminary schools should NOT show up for STEM majors.
 */
export function filterBySchoolCategory(
  school: School,
  student: StudentProfile
): FilterResult {
  const category = getSchoolCategory(school.name);
  const major = student.intendedMajor || student.major;

  const isRelevant = isSchoolCategoryRelevantForMajor(category, major);

  if (!isRelevant) {
    return {
      passed: false,
      reason: `School category "${category}" not relevant for major "${major}"`
    };
  }

  return { passed: true };
}

/**
 * Filter 2: Hidden Schools
 *
 * Filters out schools that should never show in recommendations
 * (graduate-only, extremely specialized, etc.)
 */
export function filterHiddenSchools(
  school: School,
  student: StudentProfile
): FilterResult {
  const shouldHide = shouldHideFromRecommendations(school);

  if (shouldHide) {
    return {
      passed: false,
      reason: 'School should be hidden from recommendations (graduate-only or highly specialized)'
    };
  }

  return { passed: true };
}

/**
 * Filter 3: Career Path → School Strengths
 *
 * Maps student's career path to required school strengths.
 * Filters out schools that don't have relevant programs.
 */
export function filterByCareerPath(
  school: School,
  student: StudentProfile
): FilterResult {
  // Only filter if student specified a specific career path
  const careerPath = (student as any).careerPath;
  if (!careerPath || careerPath === 'undecided') {
    return { passed: true };
  }

  const strengths = school.strengths || [];
  const strengthsLower = strengths.map(s => s.toLowerCase());

  // Career path → Required strengths mapping
  const careerRequirements: Record<string, string[]> = {
    'pre-med': ['medicine', 'biology', 'pre-med', 'health sciences', 'biomedical', 'life sciences'],
    'pre-law': ['political science', 'law', 'public policy', 'government', 'legal studies'],
    'engineering': ['engineering', 'mechanical engineering', 'electrical engineering', 'computer engineering', 'civil engineering'],
    'business': ['business', 'economics', 'entrepreneurship', 'finance', 'management', 'accounting'],
    'liberal-arts': [] // Liberal arts students can go anywhere
  };

  const requiredStrengths = careerRequirements[careerPath] || [];

  // If no requirements (liberal arts), pass
  if (requiredStrengths.length === 0) {
    return { passed: true };
  }

  // Check if school has at least one required strength
  const hasMatch = requiredStrengths.some(req =>
    strengthsLower.some(strength => strength.includes(req))
  );

  if (!hasMatch) {
    return {
      passed: false,
      reason: `Career path "${careerPath}" requires strengths not found in school (needs: ${requiredStrengths.slice(0, 3).join(', ')})`
    };
  }

  return { passed: true };
}

/**
 * Filter 4: School Type Preference
 *
 * Filters schools by student's school type preferences.
 * Maps Liberal Arts/Research University to actual school characteristics.
 */
export function filterBySchoolType(
  school: School,
  student: StudentProfile
): FilterResult {
  const preferences = (student as any).schoolType;

  // No preferences = show all
  if (!preferences || preferences.length === 0) {
    return { passed: true };
  }

  // Check if school matches any preference
  const schoolType = school.type; // 'Public' | 'Private'
  const schoolSize = school.size; // 'small' | 'medium' | 'large'

  const matches = preferences.some((pref: string) => {
    // Direct type match
    if (pref === 'Public' && schoolType === 'Public') return true;
    if (pref === 'Private' && schoolType === 'Private') return true;

    // Liberal Arts = Small + Private (typically)
    if (pref === 'Liberal Arts') {
      return schoolSize === 'small' && schoolType === 'Private';
    }

    // Research University = Large (public or private)
    if (pref === 'Research University') {
      return schoolSize === 'large' || schoolSize === 'medium';
    }

    return false;
  });

  if (!matches) {
    return {
      passed: false,
      reason: `School type does not match preferences: ${preferences.join(', ')}`
    };
  }

  return { passed: true };
}

/**
 * Filter 5: Location/Region Preference
 *
 * Filters schools by geographic region preferences.
 */
export function filterByLocation(
  school: School,
  student: StudentProfile
): FilterResult {
  const locationPreferences = (student as any).locationPreferences;

  // No preferences = show all
  if (!locationPreferences || locationPreferences.length === 0) {
    return { passed: true };
  }

  // Map state to region
  const state = school.state || school.stateCode;
  if (!state) {
    // No state data = allow through (don't filter out due to missing data)
    return { passed: true };
  }

  const region = getRegionForState(state);

  // Check if school's region matches any preference
  if (!locationPreferences.includes(region)) {
    return {
      passed: false,
      reason: `School region "${region}" not in preferred regions: ${locationPreferences.join(', ')}`
    };
  }

  return { passed: true };
}

/**
 * Filter 6: Test-Optional Relevance (Warning Only)
 *
 * Checks if test-optional schools should be highlighted for this student.
 * This is not a hard filter, just a relevance check.
 */
export function checkTestOptionalRelevance(
  school: School,
  student: StudentProfile
): FilterResult {
  const sat = student.satScore || student.sat;
  const act = student.actScore || student.act;

  // If student has no test scores or low scores, test-optional is relevant
  const hasLowScores = (sat && sat < 1200) || (act && act < 24);
  const hasNoScores = !sat && !act;

  if ((hasLowScores || hasNoScores) && school.testOptional) {
    return {
      passed: true,
      reason: 'Test-optional policy highly relevant for this student'
    };
  }

  return { passed: true };
}

/**
 * Map US state code to region
 */
function getRegionForState(state: string): string {
  const stateUpper = state.toUpperCase();

  const regions: Record<string, string[]> = {
    'Northeast': ['ME', 'NH', 'VT', 'MA', 'RI', 'CT', 'NY', 'NJ', 'PA'],
    'Southeast': ['DE', 'MD', 'DC', 'VA', 'WV', 'NC', 'SC', 'GA', 'FL', 'KY', 'TN', 'AL', 'MS', 'AR', 'LA'],
    'Midwest': ['OH', 'MI', 'IN', 'IL', 'WI', 'MN', 'IA', 'MO', 'ND', 'SD', 'NE', 'KS'],
    'Southwest': ['TX', 'OK', 'NM', 'AZ'],
    'West': ['CO', 'WY', 'MT', 'ID', 'UT', 'NV', 'CA', 'OR', 'WA', 'AK', 'HI']
  };

  for (const [region, states] of Object.entries(regions)) {
    if (states.includes(stateUpper)) {
      return region;
    }
  }

  return 'Unknown';
}
