/**
 * Essay Quality Boost Calculator
 *
 * Calculates admission probability boost/penalty based on essay quality.
 * Only applies to holistic admissions schools (acceptance rate <50% or essayImportance flag).
 * Can return negative boost for poor essays.
 */

import type { School } from '../../../types/School.types';
import { logError } from '../../../utils/monitoring';

/**
 * Essay analysis data (from EssayAnalyzer)
 */
export interface EssayAnalysisData {
  readabilityScore?: number;        // 0-100
  showVsTellScore?: number;         // 0-100
  sentenceComplexityScore?: number; // 0-100
  clicheCount?: number;              // Number of clichés found
}

/**
 * Essay boost tier constants
 */
export const ESSAY_BOOST_TIERS = {
  EXCEPTIONAL: { minScore: 85, boost: { min: 0.10, max: 0.17 } }, // +10-17%
  STRONG: { minScore: 70, boost: { min: 0.03, max: 0.10 } },     // +3-10%
  AVERAGE: { minScore: 50, boost: { min: 0, max: 0 } },         // 0%
  WEAK: { minScore: 30, boost: { min: -0.10, max: -0.03 } },    // -10 to -3%
  POOR: { minScore: 0, boost: { min: -0.17, max: -0.10 } },      // -17 to -10%
} as const;

/**
 * Maximum absolute boost (17%)
 */
export const MAX_ESSAY_BOOST = 0.17;

/**
 * Essay boost result
 */
export interface EssayBoostResult {
  /** Boost percentage (-0.17 to +0.17) */
  boost: number;
  /** Composite essay quality score (0-100) */
  compositeScore: number;
  /** Tier level */
  tier: 'exceptional' | 'strong' | 'average' | 'weak' | 'poor' | 'none';
  /** Whether boost applies (holistic school) */
  applies: boolean;
  /** Breakdown of score components */
  breakdown: {
    readability: number;
    complexity: number;
    showVsTell: number;
    clichePenalty: number;
  };
  /** Human-readable explanation */
  explanation: string;
}

/**
 * Calculate composite essay quality score from analysis components
 */
function calculateCompositeScore(analysis: EssayAnalysisData): number {
  const readability = analysis.readabilityScore ?? 50;
  const complexity = analysis.sentenceComplexityScore ?? 50;
  const showVsTell = analysis.showVsTellScore ?? 50;
  const clicheCount = analysis.clicheCount ?? 0;

  // Cliché penalty: -5 points per cliché, max -20 points
  const clichePenalty = Math.min(clicheCount * 5, 20);

  // Weighted average: readability (30%), complexity (30%), show vs tell (40%)
  const baseScore = (readability * 0.3) + (complexity * 0.3) + (showVsTell * 0.4);

  // Apply cliché penalty
  const compositeScore = Math.max(0, Math.min(100, baseScore - clichePenalty));

  return compositeScore;
}

/**
 * Determine if school is holistic (considers essays significantly)
 */
function isHolisticSchool(school: School): boolean {
  // Check essayImportance flag
  if (school.essayImportance === true) {
    return true;
  }

  // Check acceptance rate (<50% is typically holistic)
  const acceptanceRate = school.acceptanceRate ?? school.ar ?? school.acceptance_rate;
  if (acceptanceRate !== undefined && acceptanceRate !== null) {
    const rate = typeof acceptanceRate === 'number'
      ? (acceptanceRate <= 1 ? acceptanceRate * 100 : acceptanceRate)
      : parseFloat(String(acceptanceRate));
    if (rate > 0 && rate < 50) {
      return true;
    }
  }

  return false;
}

/**
 * Calculate essay quality boost for admission probability
 *
 * @param analysis - Essay analysis data from EssayAnalyzer
 * @param school - School to check if holistic
 * @returns EssayBoostResult with boost percentage and explanation
 */
export function calculateEssayBoost(
  analysis: EssayAnalysisData | null | undefined,
  school: School
): EssayBoostResult {
  // Check if school is holistic
  const isHolistic = isHolisticSchool(school);

  // Handle undefined/null/empty analysis
  if (!analysis || !isHolistic) {
    return {
      boost: 0,
      compositeScore: 0,
      tier: 'none',
      applies: false,
      breakdown: {
        readability: 0,
        complexity: 0,
        showVsTell: 0,
        clichePenalty: 0,
      },
      explanation: isHolistic 
        ? 'No essay analysis data provided'
        : 'Essay boost only applies to holistic admissions schools',
    };
  }

  try {
    // Calculate composite score
    const compositeScore = calculateCompositeScore(analysis);

    // Determine tier and boost range
    let tier: 'exceptional' | 'strong' | 'average' | 'weak' | 'poor';
    let boostRange: { min: number; max: number };

    if (compositeScore >= ESSAY_BOOST_TIERS.EXCEPTIONAL.minScore) {
      tier = 'exceptional';
      boostRange = ESSAY_BOOST_TIERS.EXCEPTIONAL.boost;
    } else if (compositeScore >= ESSAY_BOOST_TIERS.STRONG.minScore) {
      tier = 'strong';
      boostRange = ESSAY_BOOST_TIERS.STRONG.boost;
    } else if (compositeScore >= ESSAY_BOOST_TIERS.AVERAGE.minScore) {
      tier = 'average';
      boostRange = ESSAY_BOOST_TIERS.AVERAGE.boost;
    } else if (compositeScore >= ESSAY_BOOST_TIERS.WEAK.minScore) {
      tier = 'weak';
      boostRange = ESSAY_BOOST_TIERS.WEAK.boost;
    } else {
      tier = 'poor';
      boostRange = ESSAY_BOOST_TIERS.POOR.boost;
    }

    // Calculate boost within range (linear interpolation based on score)
    let boost: number;
    if (tier === 'exceptional') {
      // 85-100: 0.10 to 0.17
      const progress = (compositeScore - 85) / 15;
      boost = boostRange.min + (boostRange.max - boostRange.min) * progress;
    } else if (tier === 'strong') {
      // 70-85: 0.03 to 0.10
      const progress = (compositeScore - 70) / 15;
      boost = boostRange.min + (boostRange.max - boostRange.min) * progress;
    } else if (tier === 'average') {
      boost = 0;
    } else if (tier === 'weak') {
      // 30-50: -0.10 to -0.03
      const progress = (compositeScore - 30) / 20;
      boost = boostRange.min + (boostRange.max - boostRange.min) * progress;
    } else {
      // 0-30: -0.17 to -0.10
      const progress = compositeScore / 30;
      boost = boostRange.min + (boostRange.max - boostRange.min) * progress;
    }

    // Clamp to maximum absolute boost
    boost = Math.max(-MAX_ESSAY_BOOST, Math.min(MAX_ESSAY_BOOST, boost));

    // Calculate breakdown
    const readability = analysis.readabilityScore ?? 50;
    const complexity = analysis.sentenceComplexityScore ?? 50;
    const showVsTell = analysis.showVsTellScore ?? 50;
    const clicheCount = analysis.clicheCount ?? 0;
    const clichePenalty = Math.min(clicheCount * 5, 20);

    // Generate explanation
    const boostSign = boost >= 0 ? '+' : '';
    const explanation = `Essay ${tier} quality: ${compositeScore.toFixed(1)}/100 → ${boostSign}${(boost * 100).toFixed(1)}% boost`;

    return {
      boost,
      compositeScore,
      tier,
      applies: true,
      breakdown: {
        readability,
        complexity,
        showVsTell,
        clichePenalty,
      },
      explanation,
    };
  } catch (error) {
    logError('Error calculating essay boost', error as Error);
    return {
      boost: 0,
      compositeScore: 0,
      tier: 'none',
      applies: false,
      breakdown: {
        readability: 0,
        complexity: 0,
        showVsTell: 0,
        clichePenalty: 0,
      },
      explanation: 'Error calculating essay boost',
    };
  }
}
