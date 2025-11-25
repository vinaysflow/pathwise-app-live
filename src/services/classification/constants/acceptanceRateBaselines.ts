/**
 * Acceptance Rate Baseline Inference
 *
 * For schools with ONLY acceptance rate data (no other metadata),
 * this provides baseline admission ranges based on national selectivity patterns.
 *
 * This is a middle tier between peer-based inference and category benchmarks:
 * - More specific than category benchmarks (uses actual acceptance rate)
 * - Less accurate than peer-based inference (no peer comparison)
 * - Confidence: 35-45% (higher than benchmarks, lower than peer inference)
 */

export interface BaselineData {
  gpa25: number;
  gpa75: number;
  sat25: number;
  sat75: number;
  confidence: number;
  description: string;
}

/**
 * Acceptance Rate-Based Baselines
 *
 * Data sources:
 * - IPEDS national admission statistics
 * - College Board admission trends
 * - NACAC State of College Admission reports
 */
export const ACCEPTANCE_RATE_BASELINES: Record<string, BaselineData> = {
  // Ultra-selective (< 10%)
  ultra_selective: {
    gpa25: 3.8,
    gpa75: 4.0,
    sat25: 1400,
    sat75: 1600,
    confidence: 0.45,
    description: 'Ultra-selective schools (< 10% acceptance)',
  },

  // Highly selective (10-25%)
  highly_selective: {
    gpa25: 3.5,
    gpa75: 3.9,
    sat25: 1250,
    sat75: 1450,
    confidence: 0.45,
    description: 'Highly selective schools (10-25% acceptance)',
  },

  // Selective (25-50%)
  selective: {
    gpa25: 3.2,
    gpa75: 3.7,
    sat25: 1100,
    sat75: 1300,
    confidence: 0.40,
    description: 'Selective schools (25-50% acceptance)',
  },

  // Moderately selective (50-70%)
  moderately_selective: {
    gpa25: 2.8,
    gpa75: 3.4,
    sat25: 1000,
    sat75: 1200,
    confidence: 0.40,
    description: 'Moderately selective schools (50-70% acceptance)',
  },

  // Less selective (70-90%)
  less_selective: {
    gpa25: 2.5,
    gpa75: 3.2,
    sat25: 900,
    sat75: 1100,
    confidence: 0.35,
    description: 'Less selective schools (70-90% acceptance)',
  },

  // Open enrollment (> 90%)
  open_enrollment: {
    gpa25: 2.0,
    gpa75: 3.0,
    sat25: 800,
    sat75: 1000,
    confidence: 0.35,
    description: 'Open enrollment or minimally selective (> 90% acceptance)',
  },
};

/**
 * Determine selectivity tier based on acceptance rate
 */
export function getSelectivityTier(acceptanceRate: number): keyof typeof ACCEPTANCE_RATE_BASELINES {
  if (acceptanceRate < 10) return 'ultra_selective';
  if (acceptanceRate < 25) return 'highly_selective';
  if (acceptanceRate < 50) return 'selective';
  if (acceptanceRate < 70) return 'moderately_selective';
  if (acceptanceRate < 90) return 'less_selective';
  return 'open_enrollment';
}

/**
 * Get baseline admission data for a school based on acceptance rate
 */
export function getAcceptanceRateBaseline(acceptanceRate: number): BaselineData {
  const tier = getSelectivityTier(acceptanceRate);
  return ACCEPTANCE_RATE_BASELINES[tier];
}

/**
 * Check if school should use acceptance rate baseline
 *
 * Criteria:
 * - Has acceptance rate
 * - No real admission data
 * - No inferred admission data
 */
export function shouldUseAcceptanceRateBaseline(school: {
  acceptance_rate?: number;
  gpa_25?: number;
  sat_25th?: number;
  gpa_25_inferred?: number;
  sat_25th_inferred?: number;
}): boolean {
  // Must have acceptance rate
  if (!school.acceptance_rate) return false;

  // Must NOT have real data
  const hasRealData = school.gpa_25 !== null || school.sat_25th !== null;
  if (hasRealData) return false;

  // Must NOT have inferred data
  const hasInferredData = school.gpa_25_inferred !== null || school.sat_25th_inferred !== null;
  if (hasInferredData) return false;

  return true;
}
