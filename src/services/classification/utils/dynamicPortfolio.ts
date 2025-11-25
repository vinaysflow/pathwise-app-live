/**
 * Dynamic Portfolio Ideals
 *
 * CRITICAL FIX: Adjusts portfolio balance ideals based on student's competitiveness preference.
 *
 * Previously: One-size-fits-all portfolio recommendations (everyone got same ideal)
 * Now: Portfolio adjusts based on student's risk tolerance
 *
 * - Conservative: More safeties, fewer reaches (risk-averse students)
 * - Balanced: Standard distribution (default)
 * - Aggressive: Fewer safeties, more reaches (risk-tolerant students)
 */

import type { PortfolioIdeal, StudentProfile } from '../types/Classification.types';

/**
 * Portfolio ideals by competitiveness level
 */
const PORTFOLIO_BY_COMPETITIVENESS = {
  conservative: {
    safety: { min: 4, max: 5 },
    match: { min: 3, max: 4 },
    reach: { min: 1, max: 2 },
    total: { min: 8, max: 11 }
  },
  balanced: {
    safety: { min: 2, max: 3 },
    match: { min: 4, max: 6 },
    reach: { min: 2, max: 3 },
    total: { min: 8, max: 12 }
  },
  aggressive: {
    safety: { min: 1, max: 2 },
    match: { min: 2, max: 3 },
    reach: { min: 5, max: 7 },
    total: { min: 8, max: 12 }
  }
};

/**
 * Get portfolio ideal based on student's competitiveness preference
 *
 * @param student - Student profile with competitiveness preference
 * @returns Portfolio ideal adjusted for student's risk tolerance
 *
 * @example
 * // Conservative student
 * const ideal = getDynamicPortfolioIdeal({ competitiveness: 'conservative' });
 * // Returns: { safety: {min: 4, max: 5}, match: {min: 3, max: 4}, reach: {min: 1, max: 2} }
 *
 * @example
 * // Aggressive student
 * const ideal = getDynamicPortfolioIdeal({ competitiveness: 'aggressive' });
 * // Returns: { safety: {min: 1, max: 2}, match: {min: 2, max: 3}, reach: {min: 5, max: 7} }
 */
export function getDynamicPortfolioIdeal(student: StudentProfile): PortfolioIdeal {
  // Extract competitiveness preference
  const competitiveness = (student as any).competitiveness || 'balanced';

  // Get ideal for competitiveness level
  const ideal = PORTFOLIO_BY_COMPETITIVENESS[competitiveness as keyof typeof PORTFOLIO_BY_COMPETITIVENESS];

  // Fallback to balanced if invalid
  if (!ideal) {
    console.warn(`⚠️ Unknown competitiveness level: ${competitiveness}, using balanced`);
    return PORTFOLIO_BY_COMPETITIVENESS.balanced;
  }

  console.log(`📊 Portfolio ideal for ${competitiveness} student:`, ideal);

  return ideal;
}

/**
 * Get portfolio scoring weights adjusted for competitiveness
 *
 * Adjusts point values based on what's important for each strategy:
 * - Conservative: Heavily penalize missing safeties
 * - Balanced: Standard scoring
 * - Aggressive: Heavily penalize missing reaches
 */
export function getDynamicPortfolioScoring(student: StudentProfile) {
  const competitiveness = (student as any).competitiveness || 'balanced';

  const scoringByCompetitiveness = {
    conservative: {
      safety: {
        ideal: 40, // Higher weight on safeties for conservative
        single: 15,
        four: 30,
        none: 0
      },
      match: {
        ideal: 40,
        few: 25,
        single: 10,
        many: 30,
        none: 0
      },
      reach: {
        ideal: 20,
        moderate: 15,
        tooMany: 5, // Penalize too many reaches for conservative
        none: 15 // OK to have no reaches if conservative
      }
    },
    balanced: {
      safety: {
        ideal: 35,
        single: 15,
        four: 25,
        none: 0
      },
      match: {
        ideal: 45,
        few: 30,
        single: 15,
        many: 35,
        none: 0
      },
      reach: {
        ideal: 20,
        moderate: 15,
        tooMany: 5,
        none: 10
      }
    },
    aggressive: {
      safety: {
        ideal: 25, // Lower weight on safeties for aggressive
        single: 20, // Single safety is OK for aggressive
        four: 15, // Too many safeties is not ideal
        none: 0
      },
      match: {
        ideal: 35,
        few: 30,
        single: 15,
        many: 25,
        none: 0
      },
      reach: {
        ideal: 40, // Higher weight on reaches for aggressive
        moderate: 25,
        tooMany: 30, // OK to have many reaches if aggressive
        none: 0 // Heavily penalize no reaches for aggressive
      }
    }
  };

  const scoring = scoringByCompetitiveness[competitiveness as keyof typeof scoringByCompetitiveness];

  if (!scoring) {
    console.warn(`⚠️ Unknown competitiveness level: ${competitiveness}, using balanced scoring`);
    return scoringByCompetitiveness.balanced;
  }

  return scoring;
}

/**
 * Get portfolio recommendations adjusted for competitiveness
 *
 * Generates specific recommendations based on student's strategy.
 */
export function getDynamicPortfolioRecommendations(
  counts: { safety: number; match: number; reach: number; total: number },
  student: StudentProfile
): string[] {
  const competitiveness = (student as any).competitiveness || 'balanced';
  const ideal = getDynamicPortfolioIdeal(student);
  const recommendations: string[] = [];

  // Safety school recommendations
  if (counts.safety < ideal.safety.min) {
    const needed = ideal.safety.min - counts.safety;
    if (competitiveness === 'conservative') {
      recommendations.push(`⚠️ Add ${needed} more Safety ${needed === 1 ? 'school' : 'schools'} (critical for conservative strategy)`);
    } else if (competitiveness === 'aggressive') {
      recommendations.push(`Consider adding ${needed} Safety ${needed === 1 ? 'school' : 'schools'} (recommended even for aggressive strategy)`);
    } else {
      recommendations.push(`Add ${needed} more Safety ${needed === 1 ? 'school' : 'schools'}`);
    }
  } else if (counts.safety > ideal.safety.max) {
    if (competitiveness === 'aggressive') {
      const extra = counts.safety - ideal.safety.max;
      recommendations.push(`Consider removing ${extra} Safety ${extra === 1 ? 'school' : 'schools'} to add more reaches`);
    }
  }

  // Match school recommendations
  if (counts.match < ideal.match.min) {
    const needed = ideal.match.min - counts.match;
    recommendations.push(`Add ${needed} more Match ${needed === 1 ? 'school' : 'schools'}`);
  } else if (counts.match > ideal.match.max) {
    const extra = counts.match - ideal.match.max;
    recommendations.push(`Consider narrowing down your Match schools (currently ${extra} over ideal)`);
  }

  // Reach school recommendations
  if (counts.reach < ideal.reach.min) {
    const needed = ideal.reach.min - counts.reach;
    if (competitiveness === 'aggressive') {
      recommendations.push(`⚠️ Add ${needed} more Reach ${needed === 1 ? 'school' : 'schools'} (critical for aggressive strategy)`);
    } else if (competitiveness === 'conservative') {
      recommendations.push(`Consider adding ${needed} Reach ${needed === 1 ? 'school' : 'schools'} (optional for conservative strategy)`);
    } else {
      recommendations.push(`Add ${needed} more Reach ${needed === 1 ? 'school' : 'schools'}`);
    }
  } else if (counts.reach > ideal.reach.max) {
    if (competitiveness === 'conservative') {
      const extra = counts.reach - ideal.reach.max;
      recommendations.push(`⚠️ Consider removing ${extra} Reach ${extra === 1 ? 'school' : 'schools'} (too ambitious for conservative strategy)`);
    } else if (competitiveness === 'aggressive') {
      // No warning for aggressive students with many reaches
    } else {
      const extra = counts.reach - ideal.reach.max;
      recommendations.push(`Consider focusing on your top ${ideal.reach.max} Reach schools`);
    }
  }

  // Total portfolio size
  if (counts.total < ideal.total.min) {
    const needed = ideal.total.min - counts.total;
    recommendations.push(`Add ${needed} more ${needed === 1 ? 'school' : 'schools'} total (minimum recommended: ${ideal.total.min})`);
  } else if (counts.total > ideal.total.max) {
    const extra = counts.total - ideal.total.max;
    recommendations.push(`Consider narrowing down to ${ideal.total.max} schools (currently ${extra} over ideal)`);
  }

  return recommendations;
}

/**
 * Get human-readable description of competitiveness strategy
 */
export function getCompetitivenessDescription(competitiveness: string): string {
  const descriptions = {
    conservative: 'Conservative Strategy: Prioritize admissions security with more safety schools',
    balanced: 'Balanced Strategy: Mix of safety, match, and reach schools for optimal outcomes',
    aggressive: 'Aggressive Strategy: Aim high with more reach schools, accepting higher risk'
  };

  return descriptions[competitiveness as keyof typeof descriptions] || descriptions.balanced;
}
