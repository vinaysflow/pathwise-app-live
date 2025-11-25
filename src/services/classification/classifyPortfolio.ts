/**
 * Portfolio Balance Analysis
 *
 * Analyzes a student's application portfolio to determine if it's
 * properly balanced across Safety, Match, and Reach schools.
 */

import type {
  StudentProfile,
  School,
  PortfolioBalance,
  ClassifiedApplication,
} from './types/Classification.types';
import { classifySchool } from './classifySchool';
import {
  PORTFOLIO_IDEAL,
  PORTFOLIO_SCORING,
  RISK_LEVELS,
} from './constants/classificationConstants';
import {
  getDynamicPortfolioIdeal,
  getDynamicPortfolioScoring,
  getDynamicPortfolioRecommendations,
} from './utils/dynamicPortfolio';

/**
 * Calculates a portfolio balance score and provides recommendations
 *
 * Scoring algorithm (0-100 points):
 * - Safety schools (0-35 pts): 2-3 ideal, 1 single, 4 acceptable, 0 risky
 * - Match schools (0-45 pts): 4-6 ideal, 2-3 few, 1 single, 7+ many, 0 very risky
 * - Reach schools (0-20 pts): 2-3 ideal, 1/4 moderate, 5+ too many, 0 conservative
 *
 * Risk levels:
 * - 70+: LOW RISK (green)
 * - 50-69: MODERATE RISK (yellow)
 * - 0-49: HIGH RISK (red)
 *
 * @param applications - Array of school applications or schools
 * @param student - Student profile for reclassification
 * @param reclassify - Whether to reclassify schools (default: true)
 * @returns Portfolio balance analysis with score and recommendations
 *
 * @example
 * calculatePortfolioBalance(
 *   [school1, school2, school3, ...],
 *   { gpa: 3.7, satScore: 1300 }
 * )
 * // Returns: {
 * //   safety: 2,
 * //   match: 5,
 * //   reach: 3,
 * //   possible: 0,
 * //   total: 10,
 * //   score: 100,
 * //   riskLevel: 'LOW RISK',
 * //   riskColor: 'green',
 * //   recommendations: []
 * // }
 */
export function calculatePortfolioBalance(
  applications: Array<School | ClassifiedApplication>,
  student: StudentProfile,
  reclassify: boolean = true
): PortfolioBalance | null {
  // Validate inputs
  if (!applications || applications.length === 0) {
    console.log('📊 Portfolio Balance: No applications to analyze');
    return null;
  }

  if (!student) {
    console.error('❌ Portfolio Balance: student profile is required');
    return null;
  }

  console.log(`📊 Calculating Portfolio Balance for ${applications.length} applications`);
  console.log('📊 Current student profile:', {
    gpa: student.gpa,
    sat: student.satScore,
    act: student.actScore,
  });

  // Classify or reclassify each application
  const classifiedApps: ClassifiedApplication[] = applications.map((app) => {
    try {
      // Check if already classified
      const hasClassification = 'classification' in app && app.classification;

      // Extract school data
      const schoolData: School =
        'schoolData' in app && app.schoolData
          ? app.schoolData
          : (app as School);

      if (!schoolData.name) {
        console.warn('⚠️ Application missing name:', app);
        return {
          name: 'Unknown',
          classification: { label: 'Unknown', category: 'match' },
        } as ClassifiedApplication;
      }

      // Reclassify if requested or no existing classification
      let classification = hasClassification ? app.classification : undefined;

      if (reclassify || !classification) {
        classification = classifySchool(student, schoolData);
        console.log(`  📍 ${schoolData.name}: ${classification.label} (${classification.chance}%)`);
      }

      return {
        name: schoolData.name,
        classification: classification!,
        chance: classification!.chance,
        schoolData,
      };
    } catch (error) {
      console.error(`Error classifying application:`, error);
      const name = (app as any).name || 'Unknown';
      return {
        name,
        classification: { label: 'Match', category: 'match' },
      } as ClassifiedApplication;
    }
  });

  // Count by category
  const safety = classifiedApps.filter((app) => app.classification?.category === 'safety').length;
  const match = classifiedApps.filter((app) => app.classification?.category === 'match').length;
  const reach = classifiedApps.filter((app) => app.classification?.category === 'reach').length;
  const possible = classifiedApps.filter(
    (app) => app.classification?.category === 'possible'
  ).length;
  const total = applications.length;

  console.log(
    `📊 Portfolio counts: ${reach} reach, ${match} match, ${possible} possible, ${safety} safety (${total} total)`
  );

  // CRITICAL FIX: Use dynamic ideals and scoring based on student's competitiveness
  const dynamicIdeal = getDynamicPortfolioIdeal(student);
  const dynamicScoring = getDynamicPortfolioScoring(student);

  console.log(`📊 Using ${(student as any).competitiveness || 'balanced'} strategy ideals:`, dynamicIdeal);

  // Calculate balance score (0-100) with dynamic scoring
  let score = 0;

  // Safety schools scoring (0-40 points depending on strategy)
  if (safety >= dynamicIdeal.safety.min && safety <= dynamicIdeal.safety.max) {
    score += dynamicScoring.safety.ideal;
  } else if (safety === 1) {
    score += dynamicScoring.safety.single;
  } else if (safety === 4) {
    score += dynamicScoring.safety.four;
  } else if (safety === 0) {
    score += dynamicScoring.safety.none;
  }

  // Match schools scoring (0-45 points)
  if (match >= dynamicIdeal.match.min && match <= dynamicIdeal.match.max) {
    score += dynamicScoring.match.ideal;
  } else if (match >= 2 && match <= 3) {
    score += dynamicScoring.match.few;
  } else if (match === 1) {
    score += dynamicScoring.match.single;
  } else if (match >= 7) {
    score += dynamicScoring.match.many;
  } else if (match === 0) {
    score += dynamicScoring.match.none;
  }

  // Reach schools scoring (0-40 points depending on strategy)
  if (reach >= dynamicIdeal.reach.min && reach <= dynamicIdeal.reach.max) {
    score += dynamicScoring.reach.ideal;
  } else if (reach === 1 || reach === 4) {
    score += dynamicScoring.reach.moderate;
  } else if (reach >= 5) {
    score += dynamicScoring.reach.tooMany;
  } else if (reach === 0) {
    score += dynamicScoring.reach.none;
  }

  // Determine risk level
  let riskLevel: 'LOW RISK' | 'MODERATE RISK' | 'HIGH RISK' = 'HIGH RISK';
  let riskColor: 'green' | 'yellow' | 'red' = 'red';

  if (score >= RISK_LEVELS.low.threshold) {
    riskLevel = RISK_LEVELS.low.label;
    riskColor = RISK_LEVELS.low.color;
  } else if (score >= RISK_LEVELS.moderate.threshold) {
    riskLevel = RISK_LEVELS.moderate.label;
    riskColor = RISK_LEVELS.moderate.color;
  }

  // Generate recommendations using dynamic function
  const recommendations = getDynamicPortfolioRecommendations(
    { safety, match, reach, total },
    student
  );

  const result: PortfolioBalance = {
    safety,
    match,
    reach,
    possible,
    total,
    score,
    riskLevel,
    riskColor,
    recommendations,
  };

  console.log('📊 Portfolio Balance Result:', result);
  return result;
}

/**
 * Bucketizes schools by classification category
 *
 * @param student - Student profile
 * @param schools - Array of schools to classify
 * @returns Object with schools grouped by category
 *
 * @example
 * bucketizeSchools(
 *   { gpa: 3.7, satScore: 1300 },
 *   [school1, school2, school3]
 * )
 * // Returns: {
 * //   safety: [school1],
 * //   match: [school2],
 * //   reach: [school3],
 * //   possible: []
 * // }
 */
export function bucketizeSchools(
  student: StudentProfile,
  schools: School[]
): Record<string, ClassifiedApplication[]> {
  const buckets: Record<string, ClassifiedApplication[]> = {
    safety: [],
    match: [],
    reach: [],
    possible: [],
  };

  schools.forEach((school) => {
    const classification = classifySchool(student, school);
    const classified: ClassifiedApplication = {
      name: school.name,
      classification,
      chance: classification.chance,
      schoolData: school,
    };

    buckets[classification.category].push(classified);
  });

  return buckets;
}
