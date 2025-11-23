/**
 * Admission Probability Calculator - Core Algorithm
 * Pure functions - no side effects, fully testable
 *
 * Phase 1.1: Core Engine Implementation
 * Following TDD: This makes the tests GREEN
 */

/**
 * Calculate GPA factor when school has real GPA data
 * @param {number} userGPA - Student's GPA (0-5.0 scale)
 * @param {number} school25th - School's 25th percentile GPA
 * @param {number} school75th - School's 75th percentile GPA
 * @returns {number} Factor between 0.3-2.0
 */
export function calculateGPAFactor(userGPA, school25th, school75th) {
  // Handle missing data
  if (!userGPA || !school25th || !school75th) {
    return 1.0; // Neutral when data missing
  }

  const schoolAvg = (school25th + school75th) / 2;
  const range = school75th - school25th;

  // Way above school average (more than 0.2 above 75th percentile)
  if (userGPA >= school75th + 0.2) {
    return 2.0;
  }

  // Above 75th percentile
  if (userGPA > school75th) {
    return 1.5;
  }

  // In middle 50% (between 25th and 75th percentile)
  if (userGPA >= school25th && userGPA <= school75th) {
    return 1.0;
  }

  // Below 25th percentile but not way below
  if (userGPA < school25th && userGPA >= school25th - range * 0.5) {
    return 0.5;
  }

  // Way below school range
  return 0.3;
}

/**
 * Calculate GPA factor when school missing GPA data (use acceptance rate as proxy)
 * @param {number} userGPA - Student's GPA
 * @param {number} acceptanceRate - School's acceptance rate (0-1)
 * @returns {number} Estimated factor
 */
export function calculateGPAFactorEstimated(userGPA, acceptanceRate) {
  if (!userGPA || acceptanceRate === null || acceptanceRate === undefined) {
    return 1.0;
  }

  // Estimate GPA requirements based on acceptance rate
  let estimatedGPA;

  if (acceptanceRate < 0.10) {
    // Elite schools: Estimate 3.9+ required
    estimatedGPA = 3.95;
  } else if (acceptanceRate < 0.20) {
    // Highly selective: Estimate 3.7+
    estimatedGPA = 3.75;
  } else if (acceptanceRate < 0.35) {
    // Selective: Estimate 3.5+
    estimatedGPA = 3.6;
  } else if (acceptanceRate < 0.65) {
    // Moderately selective: Estimate 3.2+
    estimatedGPA = 3.3;
  } else {
    // Less selective: Estimate 2.8+
    estimatedGPA = 2.9;
  }

  // Compare user GPA to estimated requirement
  const diff = userGPA - estimatedGPA;

  if (diff >= 0.3) return 1.5;
  if (diff >= 0) return 1.0;
  if (diff >= -0.3) return 0.8;
  if (diff >= -0.6) return 0.5;
  return 0.3;
}

/**
 * Calculate test score factor (SAT/ACT)
 * @param {number} userScore - Student's test score
 * @param {number} school25th - School's 25th percentile
 * @param {number} school75th - School's 75th percentile
 * @returns {number} Factor between 0.3-2.0
 */
export function calculateTestScoreFactor(userScore, school25th, school75th) {
  // Handle missing data
  if (!userScore || !school25th || !school75th) {
    return 1.0; // Neutral when data missing
  }

  const schoolAvg = (school25th + school75th) / 2;
  const range = school75th - school25th;

  // Way above school average (more than 100 points above 75th percentile for SAT, or similar for ACT)
  if (userScore >= school75th + 100) {
    return 2.0;
  }

  // Above 75th percentile
  if (userScore > school75th) {
    return 1.5;
  }

  // In middle 50%
  if (userScore >= school25th && userScore <= school75th) {
    return 1.0;
  }

  // Below 25th percentile
  if (userScore < school25th && userScore >= school25th - range * 0.5) {
    return 0.5;
  }

  // Way below school range
  return 0.3;
}

/**
 * Classify school into category based on probability
 * @param {number} probability - Admission probability (0-1)
 * @returns {string} 'unrealistic' | 'reach' | 'match' | 'safety'
 */
export function classifySchool(probability) {
  if (probability < 0.05) return 'unrealistic';
  if (probability < 0.20) return 'reach';
  if (probability < 0.70) return 'match';
  return 'safety';
}

/**
 * Calculate full admission probability for student-school pair
 * @param {Object} userProfile - Student's academic profile
 * @param {Object} schoolData - School's admission statistics
 * @returns {Object} { probability, category, factors, metadata }
 */
export function calculateAdmissionProbability(userProfile, schoolData) {
  // Validate inputs
  if (!userProfile || !schoolData) {
    return {
      probability: 0,
      category: 'unknown',
      factors: {},
      error: 'Missing user profile or school data',
    };
  }

  const { acceptance_rate } = schoolData;

  // Validate acceptance rate
  if (acceptance_rate === null || acceptance_rate === undefined || acceptance_rate < 0 || acceptance_rate > 1) {
    return {
      probability: 0,
      category: 'unknown',
      factors: {},
      error: 'Invalid acceptance rate',
    };
  }

  // Base probability = acceptance rate
  let baseProbability = acceptance_rate;

  // Calculate GPA factor
  let gpaFactor;
  let gpaDataSource;

  // Check for GPA data - support both field naming conventions
  const hasGPAData = (schoolData.gpa_lower && schoolData.gpa_upper) ||
                     (schoolData.gpa_25 && schoolData.gpa_75);

  if (hasGPAData) {
    // Has real GPA data - use whichever fields are available
    const gpaLower = schoolData.gpa_25 || schoolData.gpa_lower;
    const gpaUpper = schoolData.gpa_75 || schoolData.gpa_upper;

    gpaFactor = calculateGPAFactor(
      userProfile.gpa,
      gpaLower,
      gpaUpper
    );
    gpaDataSource = 'real';
  } else {
    // Use estimation
    gpaFactor = calculateGPAFactorEstimated(
      userProfile.gpa,
      acceptance_rate
    );
    gpaDataSource = 'estimated';
  }

  // Calculate test score factor
  let testScoreFactor;
  let testScoreDataSource;

  // Prefer SAT if available
  if (userProfile.sat_score && schoolData.sat_25th && schoolData.sat_75th) {
    testScoreFactor = calculateTestScoreFactor(
      userProfile.sat_score,
      schoolData.sat_25th,
      schoolData.sat_75th
    );
    testScoreDataSource = 'sat';
  } else if (userProfile.act_score && schoolData.act_25th && schoolData.act_75th) {
    testScoreFactor = calculateTestScoreFactor(
      userProfile.act_score,
      schoolData.act_25th,
      schoolData.act_75th
    );
    testScoreDataSource = 'act';
  } else {
    testScoreFactor = 1.0; // Neutral when missing
    testScoreDataSource = 'unavailable';
  }

  // Weighted calculation
  // GPA = 40%, Test Scores = 30%, Base = 30%
  const gpaWeight = 0.40;
  const testWeight = 0.30;
  const baseWeight = 0.30;

  const adjustedProbability =
    (baseProbability * baseWeight) +
    (baseProbability * gpaFactor * gpaWeight) +
    (baseProbability * testScoreFactor * testWeight);

  // Cap probability at 0.95 (nothing is 100% certain)
  const finalProbability = Math.min(adjustedProbability, 0.95);

  // Classify
  const category = classifySchool(finalProbability);

  return {
    probability: finalProbability,
    category,
    factors: {
      gpa: gpaFactor,
      testScore: testScoreFactor,
      base: baseProbability,
    },
    metadata: {
      gpaDataSource,
      testScoreDataSource,
      schoolName: schoolData.name,
    },
  };
}
