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
  ScoringBreakdown,
  ScoringPenalty,
} from './types/Classification.types';
import { classifySchool } from './classifySchool';
import {
  PORTFOLIO_IDEAL,
  PORTFOLIO_SCORING,
  RISK_LEVELS,
} from './constants/classificationConstants';

/**
 * Calculates detailed scoring breakdown with penalties
 *
 * @param safety - Number of safety schools
 * @param match - Number of match schools
 * @param reach - Number of reach schools
 * @returns Detailed scoring breakdown object
 */
function calculateScoringBreakdown(
  safety: number,
  match: number,
  reach: number
): ScoringBreakdown {
  const penalties: ScoringPenalty[] = [];

  // Calculate safety points
  let safetyPoints = 0;
  if (safety >= PORTFOLIO_IDEAL.safety.min && safety <= PORTFOLIO_IDEAL.safety.max) {
    safetyPoints = PORTFOLIO_SCORING.safety.ideal;
  } else if (safety === 1) {
    safetyPoints = PORTFOLIO_SCORING.safety.single;
    penalties.push({
      category: 'safety',
      reason: `Only 1 safety school (need ${PORTFOLIO_IDEAL.safety.min}-${PORTFOLIO_IDEAL.safety.max})`,
      pointsLost: PORTFOLIO_SCORING.safety.single - PORTFOLIO_SCORING.safety.ideal
    });
  } else if (safety === 4) {
    safetyPoints = PORTFOLIO_SCORING.safety.four;
    penalties.push({
      category: 'safety',
      reason: `4 safety schools (ideal is ${PORTFOLIO_IDEAL.safety.min}-${PORTFOLIO_IDEAL.safety.max})`,
      pointsLost: PORTFOLIO_SCORING.safety.four - PORTFOLIO_SCORING.safety.ideal
    });
  } else if (safety === 0) {
    safetyPoints = PORTFOLIO_SCORING.safety.none;
    penalties.push({
      category: 'safety',
      reason: `No safety schools (need ${PORTFOLIO_IDEAL.safety.min}-${PORTFOLIO_IDEAL.safety.max})`,
      pointsLost: PORTFOLIO_SCORING.safety.none - PORTFOLIO_SCORING.safety.ideal
    });
  } else if (safety > 4) {
    // More than 4 safeties (not explicitly scored, treat as acceptable)
    safetyPoints = PORTFOLIO_SCORING.safety.four;
    penalties.push({
      category: 'safety',
      reason: `${safety} safety schools (more than needed)`,
      pointsLost: PORTFOLIO_SCORING.safety.four - PORTFOLIO_SCORING.safety.ideal
    });
  }

  // Calculate match points
  let matchPoints = 0;
  if (match >= PORTFOLIO_IDEAL.match.min && match <= PORTFOLIO_IDEAL.match.max) {
    matchPoints = PORTFOLIO_SCORING.match.ideal;
  } else if (match >= 2 && match <= 3) {
    matchPoints = PORTFOLIO_SCORING.match.few;
    penalties.push({
      category: 'match',
      reason: `Only ${match} match schools (need ${PORTFOLIO_IDEAL.match.min}-${PORTFOLIO_IDEAL.match.max})`,
      pointsLost: PORTFOLIO_SCORING.match.few - PORTFOLIO_SCORING.match.ideal
    });
  } else if (match === 1) {
    matchPoints = PORTFOLIO_SCORING.match.single;
    penalties.push({
      category: 'match',
      reason: `Only 1 match school (need ${PORTFOLIO_IDEAL.match.min}-${PORTFOLIO_IDEAL.match.max})`,
      pointsLost: PORTFOLIO_SCORING.match.single - PORTFOLIO_SCORING.match.ideal
    });
  } else if (match >= 7) {
    matchPoints = PORTFOLIO_SCORING.match.many;
    penalties.push({
      category: 'match',
      reason: `${match} match schools (${PORTFOLIO_IDEAL.match.min}-${PORTFOLIO_IDEAL.match.max} is ideal)`,
      pointsLost: PORTFOLIO_SCORING.match.many - PORTFOLIO_SCORING.match.ideal
    });
  } else if (match === 0) {
    matchPoints = PORTFOLIO_SCORING.match.none;
    penalties.push({
      category: 'match',
      reason: `No match schools (need ${PORTFOLIO_IDEAL.match.min}-${PORTFOLIO_IDEAL.match.max})`,
      pointsLost: PORTFOLIO_SCORING.match.none - PORTFOLIO_SCORING.match.ideal
    });
  }

  // Calculate reach points
  let reachPoints = 0;
  if (reach >= PORTFOLIO_IDEAL.reach.min && reach <= PORTFOLIO_IDEAL.reach.max) {
    reachPoints = PORTFOLIO_SCORING.reach.ideal;
  } else if (reach === 1 || reach === 4) {
    reachPoints = PORTFOLIO_SCORING.reach.moderate;
    penalties.push({
      category: 'reach',
      reason: `${reach} reach school${reach > 1 ? 's' : ''} (${PORTFOLIO_IDEAL.reach.min}-${PORTFOLIO_IDEAL.reach.max} is ideal)`,
      pointsLost: PORTFOLIO_SCORING.reach.moderate - PORTFOLIO_SCORING.reach.ideal
    });
  } else if (reach >= 5) {
    reachPoints = PORTFOLIO_SCORING.reach.tooMany;
    penalties.push({
      category: 'reach',
      reason: `${reach} reach schools (too many, aim for ${PORTFOLIO_IDEAL.reach.min}-${PORTFOLIO_IDEAL.reach.max})`,
      pointsLost: PORTFOLIO_SCORING.reach.tooMany - PORTFOLIO_SCORING.reach.ideal
    });
  } else if (reach === 0) {
    reachPoints = PORTFOLIO_SCORING.reach.none;
    penalties.push({
      category: 'reach',
      reason: `No reach schools (consider adding ${PORTFOLIO_IDEAL.reach.min}-${PORTFOLIO_IDEAL.reach.max})`,
      pointsLost: PORTFOLIO_SCORING.reach.none - PORTFOLIO_SCORING.reach.ideal
    });
  }

  return {
    safetyPoints,
    safetyMaxPoints: PORTFOLIO_SCORING.safety.ideal,
    matchPoints,
    matchMaxPoints: PORTFOLIO_SCORING.match.ideal,
    reachPoints,
    reachMaxPoints: PORTFOLIO_SCORING.reach.ideal,
    penalties
  };
}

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

  // Calculate balance score (0-100)
  let score = 0;

  // Safety schools scoring (0-35 points)
  if (safety >= PORTFOLIO_IDEAL.safety.min && safety <= PORTFOLIO_IDEAL.safety.max) {
    score += PORTFOLIO_SCORING.safety.ideal;
  } else if (safety === 1) {
    score += PORTFOLIO_SCORING.safety.single;
  } else if (safety === 4) {
    score += PORTFOLIO_SCORING.safety.four;
  } else if (safety === 0) {
    score += PORTFOLIO_SCORING.safety.none;
  }

  // Match schools scoring (0-45 points)
  if (match >= PORTFOLIO_IDEAL.match.min && match <= PORTFOLIO_IDEAL.match.max) {
    score += PORTFOLIO_SCORING.match.ideal;
  } else if (match >= 2 && match <= 3) {
    score += PORTFOLIO_SCORING.match.few;
  } else if (match === 1) {
    score += PORTFOLIO_SCORING.match.single;
  } else if (match >= 7) {
    score += PORTFOLIO_SCORING.match.many;
  } else if (match === 0) {
    score += PORTFOLIO_SCORING.match.none;
  }

  // Reach schools scoring (0-20 points)
  if (reach >= PORTFOLIO_IDEAL.reach.min && reach <= PORTFOLIO_IDEAL.reach.max) {
    score += PORTFOLIO_SCORING.reach.ideal;
  } else if (reach === 1 || reach === 4) {
    score += PORTFOLIO_SCORING.reach.moderate;
  } else if (reach >= 5) {
    score += PORTFOLIO_SCORING.reach.tooMany;
  } else if (reach === 0) {
    score += PORTFOLIO_SCORING.reach.none;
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

  // Generate recommendations
  const recommendations: string[] = [];

  if (safety < PORTFOLIO_IDEAL.safety.min) {
    const needed = PORTFOLIO_IDEAL.safety.min - safety;
    recommendations.push(`Add ${needed} more safety school${needed > 1 ? 's' : ''}`);
  }

  if (match < PORTFOLIO_IDEAL.match.min) {
    const needed = PORTFOLIO_IDEAL.match.min - match;
    recommendations.push(`Add ${needed} more match school${needed > 1 ? 's' : ''}`);
  }

  if (reach > PORTFOLIO_IDEAL.reach.max) {
    recommendations.push(`Consider reducing reach schools to ${PORTFOLIO_IDEAL.reach.max}`);
  }

  if (total < PORTFOLIO_IDEAL.total.min) {
    recommendations.push(
      `Aim for ${PORTFOLIO_IDEAL.total.min}-${PORTFOLIO_IDEAL.total.max} schools total for best outcomes`
    );
  }

  // Generate detailed scoring breakdown
  const scoringBreakdown = calculateScoringBreakdown(safety, match, reach);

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
    scoringBreakdown,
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
