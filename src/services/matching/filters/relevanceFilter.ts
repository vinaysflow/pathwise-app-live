/**
 * Relevance Filter Module
 *
 * **CORE BUG FIX**: Fixes 83% of schools being incorrectly filtered
 *
 * Philosophy: **INCLUDE by default, EXCLUDE only with evidence**
 *
 * Current Bug:
 * - Missing data → programFit = 0
 * - 0 < threshold → School filtered out
 * - Result: 832/998 schools filtered (83%)
 *
 * Fix:
 * - Missing data ≠ Irrelevant
 * - Include schools with low confidence
 * - Only exclude if positive evidence of irrelevance
 */

import type { StudentProfile, School } from '../types';
import type { DataQuality } from './dataQuality';

export interface RelevanceResult {
  isRelevant: boolean;
  reason: string;
  confidence: 'high' | 'medium' | 'low';
  shouldShow: boolean; // Final decision: show to user?
}

export interface ProgramFitResult {
  score: number; // 0-20
  confidence: 'high' | 'medium' | 'low';
  hasData: boolean;
}

/**
 * Determine if a school is relevant to a student
 *
 * **CRITICAL LOGIC**: INCLUDE by default
 *
 * Decision Tree:
 * 1. Check user preferences (religious, budget) → Exclude if violated
 * 2. Check special cases (community college) → Always include
 * 3. If complete data (high confidence):
 *    - programFit >= threshold → Include (high confidence)
 *    - programFit < threshold → Exclude (high confidence)
 * 4. If partial data (medium confidence):
 *    - programFit > 0 → Include (medium confidence)
 *    - programFit = 0 → Include (low confidence, "might be relevant")
 * 5. If no data (low confidence):
 *    - → Include (low confidence, "unknown relevance")
 *
 * @param student - Student profile
 * @param school - School to evaluate
 * @param programFit - Program fit result with confidence
 * @param dataQuality - Data quality assessment
 * @returns RelevanceResult with shouldShow decision
 */
export function isSchoolRelevant(
  student: StudentProfile,
  school: School,
  programFit: ProgramFitResult,
  dataQuality: DataQuality
): RelevanceResult {
  // 1. Check user preferences (explicit exclusions)
  if (student.preferences) {
    // Religious schools
    if (
      student.preferences.excludeReligious &&
      (school.type === 'religious' || school.religious === true)
    ) {
      return {
        isRelevant: false,
        shouldShow: false,
        confidence: 'high',
        reason: 'Excluded by user preference: religious school',
      };
    }

    // Budget constraints (if way over budget)
    if (student.preferences.maxBudget && school.tuition) {
      const overBudgetRatio = school.tuition / student.preferences.maxBudget;
      if (overBudgetRatio > 2.0) {
        // More than 2x budget
        return {
          isRelevant: false,
          shouldShow: false,
          confidence: 'high',
          reason: `Over budget (${school.tuition} vs ${student.preferences.maxBudget} max)`,
        };
      }
    }
  }

  // 2. Special cases: Always include community colleges (safety option)
  if (school.type === 'community_college' || school.acceptanceRate === 1.0) {
    return {
      isRelevant: true,
      shouldShow: true,
      confidence: 'medium',
      reason: 'Community college (always relevant as safety option)',
    };
  }

  // 3. HIGH CONFIDENCE DATA: Use program fit threshold
  if (dataQuality.confidence === 'high' && programFit.hasData) {
    const threshold = 2; // Minimum program fit score

    if (programFit.score >= threshold) {
      return {
        isRelevant: true,
        shouldShow: true,
        confidence: 'high',
        reason: `Strong program fit (${programFit.score}/20)`,
      };
    } else {
      // High confidence that school is NOT a fit
      return {
        isRelevant: false,
        shouldShow: false,
        confidence: 'high',
        reason: `No program fit (${programFit.score}/20 with complete data)`,
      };
    }
  }

  // 4. MEDIUM CONFIDENCE DATA: Include if any fit
  if (dataQuality.confidence === 'medium' && programFit.hasData) {
    if (programFit.score > 0) {
      // If programFit is HIGH confidence, use high confidence in result
      const resultConfidence = programFit.confidence === 'high' ? 'high' : 'medium';
      return {
        isRelevant: true,
        shouldShow: true,
        confidence: resultConfidence,
        reason: `Partial program fit (${programFit.score}/20 with partial data)`,
      };
    } else {
      // Special case: If programFit is HIGH confidence that there's NO fit, exclude
      if (programFit.confidence === 'high') {
        return {
          isRelevant: false,
          shouldShow: false,
          confidence: 'high',
          reason: `No program fit (${programFit.score}/20 - confirmed mismatch)`,
        };
      }
      // Medium confidence: Include anyway (missing data might hide fit)
      return {
        isRelevant: true,
        shouldShow: true,
        confidence: 'low',
        reason: 'No clear fit, but data incomplete - might be relevant',
      };
    }
  }

  // 5. LOW CONFIDENCE DATA or NO DATA: **INCLUDE BY DEFAULT**
  // This is the CORE BUG FIX
  if (dataQuality.confidence === 'low' || !programFit.hasData) {
    return {
      isRelevant: true,
      shouldShow: true,
      confidence: 'low',
      reason: 'Missing data - cannot determine relevance, including to be safe',
    };
  }

  // 6. FALLBACK: Include with low confidence
  return {
    isRelevant: true,
    shouldShow: true,
    confidence: 'low',
    reason: 'Unknown relevance - including by default',
  };
}

/**
 * Filter schools by relevance
 * Returns array of schools that should be shown to user
 *
 * @param student - Student profile
 * @param schools - Array of schools to filter
 * @param programFitResults - Map of school ID to program fit result
 * @param dataQualityResults - Map of school ID to data quality
 * @returns Array of relevant schools
 */
export function filterRelevantSchools(
  student: StudentProfile,
  schools: School[],
  programFitResults: Map<string, ProgramFitResult>,
  dataQualityResults: Map<string, DataQuality>
): School[] {
  return schools.filter((school) => {
    const programFit = programFitResults.get(school.id);
    const dataQuality = dataQualityResults.get(school.id);

    if (!programFit || !dataQuality) {
      // Missing assessment data - include by default
      return true;
    }

    const relevance = isSchoolRelevant(student, school, programFit, dataQuality);
    return relevance.shouldShow;
  });
}

/**
 * Get relevance statistics for a set of schools
 */
export function getRelevanceStats(
  relevanceResults: RelevanceResult[]
): {
  total: number;
  shown: number;
  filtered: number;
  coveragePercent: number;
  highConfidence: number;
  mediumConfidence: number;
  lowConfidence: number;
} {
  const total = relevanceResults.length;
  const shown = relevanceResults.filter((r) => r.shouldShow).length;
  const filtered = total - shown;
  const coveragePercent = total > 0 ? (shown / total) * 100 : 0;

  const highConfidence = relevanceResults.filter(
    (r) => r.shouldShow && r.confidence === 'high'
  ).length;
  const mediumConfidence = relevanceResults.filter(
    (r) => r.shouldShow && r.confidence === 'medium'
  ).length;
  const lowConfidence = relevanceResults.filter(
    (r) => r.shouldShow && r.confidence === 'low'
  ).length;

  return {
    total,
    shown,
    filtered,
    coveragePercent,
    highConfidence,
    mediumConfidence,
    lowConfidence,
  };
}
