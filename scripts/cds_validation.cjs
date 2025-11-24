/**
 * CDS DATA VALIDATION & CONFIDENCE SCORING
 *
 * Comprehensive validation engine that:
 * - Validates extracted data against expected ranges
 * - Calculates confidence scores (0-100)
 * - Performs cross-field consistency checks
 * - Detects outliers and anomalies
 * - Flags data requiring manual review
 *
 * @version 2.0.1 - Fixed: null/undefined handling
 */

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if a value is present (not null and not undefined)
 * @param {*} value - Value to check
 * @returns {boolean} True if value is present
 */
function isPresent(value) {
  return value !== null && value !== undefined;
}

// ============================================================================
// VALIDATION RULES
// ============================================================================

const VALIDATION_RULES = {
  // Numeric ranges
  acceptance_rate: { min: 0, max: 100, typical: { min: 5, max: 95 } },
  total_applicants: { min: 50, max: 200000, typical: { min: 1000, max: 100000 } },
  total_admitted: { min: 10, max: 50000, typical: { min: 200, max: 20000 } },
  total_enrolled: { min: 10, max: 20000, typical: { min: 100, max: 10000 } },

  sat_25th: { min: 400, max: 1600, typical: { min: 800, max: 1550 } },
  sat_75th: { min: 400, max: 1600, typical: { min: 900, max: 1600 } },
  sat_math_25th: { min: 200, max: 800, typical: { min: 400, max: 800 } },
  sat_math_75th: { min: 200, max: 800, typical: { min: 450, max: 800 } },
  sat_ebrw_25th: { min: 200, max: 800, typical: { min: 400, max: 800 } },
  sat_ebrw_75th: { min: 200, max: 800, typical: { min: 450, max: 800 } },

  act_25th: { min: 1, max: 36, typical: { min: 15, max: 35 } },
  act_75th: { min: 1, max: 36, typical: { min: 18, max: 36 } },

  gpa_avg: { min: 0, max: 4.5, typical: { min: 2.0, max: 4.3 } },
  gpa_median: { min: 0, max: 4.5, typical: { min: 2.0, max: 4.3 } },
};

// ============================================================================
// CONFIDENCE SCORING WEIGHTS
// ============================================================================

const SCORING_WEIGHTS = {
  // Field presence (40% of total score)
  field_presence: {
    acceptance_rate: 15,
    total_applicants: 10,
    total_admitted: 10,
    sat_25th: 2.5,
    sat_75th: 2.5,
    act_25th: 2.5,
    act_75th: 2.5,
    gpa_avg: 2.5,
  },

  // Data quality (30% of total score)
  range_validation: 15,
  consistency_checks: 15,

  // Completeness (30% of total score)
  core_data_complete: 20,
  supplementary_data: 10,
};

// ============================================================================
// MAIN VALIDATION FUNCTION
// ============================================================================

/**
 * Validate extraction and calculate confidence score
 *
 * @param {Object} data - Extracted data
 * @param {Object} school - School metadata (for context)
 * @returns {Object} Validation result with confidence score
 */
function validateExtraction(data, school = {}) {
  const result = {
    isValid: false,
    confidenceScore: 0,
    warnings: [],
    errors: [],
    needsReview: false,
    metrics: {
      fieldPresence: 0,
      rangeValidation: 0,
      consistencyChecks: 0,
      completeness: 0,
    }
  };

  try {
    // Step 1: Field presence scoring
    result.metrics.fieldPresence = scoreFieldPresence(data);

    // Step 2: Range validation
    const rangeValidation = validateRanges(data);
    result.metrics.rangeValidation = rangeValidation.score;
    result.warnings.push(...rangeValidation.warnings);
    result.errors.push(...rangeValidation.errors);

    // Step 3: Consistency checks
    const consistencyChecks = checkConsistency(data);
    result.metrics.consistencyChecks = consistencyChecks.score;
    result.warnings.push(...consistencyChecks.warnings);
    result.errors.push(...consistencyChecks.errors);

    // Step 4: Completeness scoring
    result.metrics.completeness = scoreCompleteness(data);

    // Calculate total confidence score
    result.confidenceScore = Math.round(
      result.metrics.fieldPresence +
      result.metrics.rangeValidation +
      result.metrics.consistencyChecks +
      result.metrics.completeness
    );

    // Determine if valid
    result.isValid = result.confidenceScore >= 50 && result.errors.length === 0;

    // Flag for manual review
    result.needsReview = shouldFlagForReview(data, result);

    // Add contextual warnings based on school type
    if (school.type === 'Ivy League' && data.acceptance_rate > 20) {
      result.warnings.push('Acceptance rate seems high for Ivy League school');
      result.needsReview = true;
    }

    if (school.type === 'Community College' && data.acceptance_rate < 50) {
      result.warnings.push('Acceptance rate seems low for community college');
      result.needsReview = true;
    }

  } catch (error) {
    result.errors.push(`Validation error: ${error.message}`);
    result.confidenceScore = 0;
  }

  return result;
}

// ============================================================================
// SCORING FUNCTIONS
// ============================================================================

/**
 * Score based on presence of fields
 */
function scoreFieldPresence(data) {
  let score = 0;

  Object.keys(SCORING_WEIGHTS.field_presence).forEach(field => {
    if (data[field] !== null && data[field] !== undefined) {
      score += SCORING_WEIGHTS.field_presence[field];
    }
  });

  return score;
}

/**
 * Score completeness (core vs supplementary data)
 */
function scoreCompleteness(data) {
  let score = 0;

  // Core data: acceptance rate OR (applicants + admitted)
  const hasAcceptanceRate = isPresent(data.acceptance_rate);
  const hasApplicantData = isPresent(data.total_applicants) && isPresent(data.total_admitted);

  if (hasAcceptanceRate || hasApplicantData) {
    score += SCORING_WEIGHTS.core_data_complete;
  }

  // Supplementary data: test scores or GPA
  const hasTestScores = (isPresent(data.sat_25th) && isPresent(data.sat_75th)) ||
                        (isPresent(data.act_25th) && isPresent(data.act_75th));
  const hasGPA = isPresent(data.gpa_avg) || isPresent(data.gpa_median);

  if (hasTestScores || hasGPA) {
    score += SCORING_WEIGHTS.supplementary_data;
  }

  return score;
}

// ============================================================================
// VALIDATION CHECKS
// ============================================================================

/**
 * Validate all fields against expected ranges
 */
function validateRanges(data) {
  const result = {
    score: SCORING_WEIGHTS.range_validation,
    warnings: [],
    errors: [],
  };

  let validFields = 0;
  let totalFields = 0;

  Object.keys(VALIDATION_RULES).forEach(field => {
    if (data[field] === null || data[field] === undefined) {
      return; // Skip missing fields
    }

    totalFields++;
    const value = data[field];
    const rules = VALIDATION_RULES[field];

    // Check absolute bounds
    if (value < rules.min || value > rules.max) {
      result.errors.push(`${field} (${value}) outside valid range [${rules.min}, ${rules.max}]`);
      return;
    }

    validFields++;

    // Check typical bounds (warning only)
    if (rules.typical) {
      if (value < rules.typical.min || value > rules.typical.max) {
        result.warnings.push(`${field} (${value}) outside typical range [${rules.typical.min}, ${rules.typical.max}]`);
      }
    }
  });

  // Adjust score based on validation success rate
  if (totalFields > 0) {
    result.score = Math.round(SCORING_WEIGHTS.range_validation * (validFields / totalFields));
  }

  return result;
}

/**
 * Check cross-field consistency
 */
function checkConsistency(data) {
  const result = {
    score: SCORING_WEIGHTS.consistency_checks,
    warnings: [],
    errors: [],
  };

  let passedChecks = 0;
  let totalChecks = 0;

  // Check 1: Admitted <= Applicants
  if (isPresent(data.total_applicants) && isPresent(data.total_admitted)) {
    totalChecks++;
    if (data.total_admitted <= data.total_applicants) {
      passedChecks++;
    } else {
      result.errors.push(`Admitted (${data.total_admitted}) > Applicants (${data.total_applicants})`);
    }
  }

  // Check 2: Enrolled <= Admitted
  if (isPresent(data.total_admitted) && isPresent(data.total_enrolled)) {
    totalChecks++;
    if (data.total_enrolled <= data.total_admitted) {
      passedChecks++;
    } else {
      result.errors.push(`Enrolled (${data.total_enrolled}) > Admitted (${data.total_admitted})`);
    }
  }

  // Check 3: Calculated acceptance rate matches reported
  if (isPresent(data.acceptance_rate) && isPresent(data.total_applicants) && isPresent(data.total_admitted)) {
    totalChecks++;
    const calculated = (data.total_admitted / data.total_applicants) * 100;
    const diff = Math.abs(calculated - data.acceptance_rate);

    if (diff < 2) { // Allow 2% tolerance
      passedChecks++;
    } else if (diff < 5) {
      passedChecks++;
      result.warnings.push(`Acceptance rate discrepancy: reported ${data.acceptance_rate}%, calculated ${calculated.toFixed(2)}%`);
    } else {
      result.errors.push(`Large acceptance rate discrepancy: reported ${data.acceptance_rate}%, calculated ${calculated.toFixed(2)}%`);
    }
  }

  // Check 4: SAT 25th < SAT 75th
  if (isPresent(data.sat_25th) && isPresent(data.sat_75th)) {
    totalChecks++;
    if (data.sat_25th < data.sat_75th) {
      passedChecks++;
    } else {
      result.errors.push(`SAT 25th (${data.sat_25th}) >= SAT 75th (${data.sat_75th})`);
    }
  }

  // Check 5: ACT 25th < ACT 75th
  if (isPresent(data.act_25th) && isPresent(data.act_75th)) {
    totalChecks++;
    if (data.act_25th < data.act_75th) {
      passedChecks++;
    } else {
      result.errors.push(`ACT 25th (${data.act_25th}) >= ACT 75th (${data.act_75th})`);
    }
  }

  // Check 6: SAT Math + EBRW should roughly equal Composite
  if (isPresent(data.sat_25th) && isPresent(data.sat_math_25th) && isPresent(data.sat_ebrw_25th)) {
    totalChecks++;
    const compositeCalc = data.sat_math_25th + data.sat_ebrw_25th;
    const diff = Math.abs(compositeCalc - data.sat_25th);

    if (diff < 50) { // Allow 50 point tolerance
      passedChecks++;
    } else {
      result.warnings.push(`SAT composite mismatch: Math+EBRW=${compositeCalc}, Composite=${data.sat_25th}`);
    }
  }

  // Check 7: SAT and ACT correlation (rough check)
  if (isPresent(data.sat_25th) && isPresent(data.act_25th)) {
    totalChecks++;
    // Rough SAT-ACT conversion: ACT 36 = ~1600, ACT 20 = ~1000
    const expectedSAT = 400 + (data.act_25th / 36) * 1200;
    const diff = Math.abs(data.sat_25th - expectedSAT);

    if (diff < 200) { // Allow 200 point tolerance
      passedChecks++;
    } else {
      result.warnings.push(`SAT/ACT correlation seems off: SAT ${data.sat_25th}, ACT ${data.act_25th}`);
    }
  }

  // Check 8: GPA average and median should be close
  if (isPresent(data.gpa_avg) && isPresent(data.gpa_median)) {
    totalChecks++;
    const diff = Math.abs(data.gpa_avg - data.gpa_median);

    if (diff < 0.3) {
      passedChecks++;
    } else {
      result.warnings.push(`GPA avg (${data.gpa_avg}) and median (${data.gpa_median}) differ significantly`);
    }
  }

  // Adjust score based on consistency checks passed
  if (totalChecks > 0) {
    result.score = Math.round(SCORING_WEIGHTS.consistency_checks * (passedChecks / totalChecks));
  }

  return result;
}

// ============================================================================
// MANUAL REVIEW FLAGS
// ============================================================================

/**
 * Determine if extraction should be flagged for manual review
 */
function shouldFlagForReview(data, validationResult) {
  // Flag if there are any errors
  if (validationResult.errors.length > 0) {
    return true;
  }

  // Flag if confidence is low
  if (validationResult.confidenceScore < 70) {
    return true;
  }

  // Flag if too many warnings
  if (validationResult.warnings.length >= 3) {
    return true;
  }

  // Flag outlier acceptance rates
  if (isPresent(data.acceptance_rate)) {
    if (data.acceptance_rate < 3 || data.acceptance_rate > 98) {
      return true;
    }
  }

  // Flag very high or very low test scores
  if (isPresent(data.sat_25th) && (data.sat_25th < 700 || data.sat_25th > 1550)) {
    return true;
  }

  if (isPresent(data.act_25th) && (data.act_25th < 12 || data.act_25th > 35)) {
    return true;
  }

  // Flag unusually large or small applicant pools
  if (isPresent(data.total_applicants)) {
    if (data.total_applicants < 100 || data.total_applicants > 150000) {
      return true;
    }
  }

  return false;
}

// ============================================================================
// OUTLIER DETECTION
// ============================================================================

/**
 * Detect outliers by comparing against historical data or peer institutions
 * (Placeholder for future enhancement with database integration)
 */
function detectOutliers(data, historicalData = null, peerData = null) {
  const outliers = [];

  // TODO: Implement statistical outlier detection
  // - Compare against school's historical data (year-over-year changes)
  // - Compare against peer institutions (similar size, type, ranking)
  // - Use z-scores or IQR method for outlier detection

  return outliers;
}

// ============================================================================
// CROSS-YEAR CONSISTENCY
// ============================================================================

/**
 * Check consistency with previous years' data
 */
function checkYearOverYearConsistency(currentData, previousData) {
  const warnings = [];

  if (!previousData) return warnings;

  // Check for large year-over-year changes
  const fields = ['acceptance_rate', 'sat_25th', 'sat_75th', 'act_25th', 'act_75th'];

  fields.forEach(field => {
    if (currentData[field] !== null && previousData[field] !== null) {
      const change = Math.abs(currentData[field] - previousData[field]);
      const pctChange = (change / previousData[field]) * 100;

      // Flag if change is > 20%
      if (pctChange > 20) {
        warnings.push(`${field} changed ${pctChange.toFixed(1)}% from previous year (${previousData[field]} → ${currentData[field]})`);
      }
    }
  });

  return warnings;
}

// ============================================================================
// EXPORTS
// ============================================================================

module.exports = {
  validateExtraction,
  validateRanges,
  checkConsistency,
  shouldFlagForReview,
  detectOutliers,
  checkYearOverYearConsistency,
  VALIDATION_RULES,
  SCORING_WEIGHTS,
};
