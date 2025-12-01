/**
 * HYBRID TIERED PROGRAM DATA STRATEGY
 *
 * Implements 3-tier approach for handling program data:
 * - Tier 1: College Scorecard with earnings-based tiers (14.3% coverage)
 * - Tier 2: Web scraped program listings without tiers (target +30%)
 * - Tier 3: No program data - silent degradation (remaining ~55%)
 *
 * Key Principles:
 * - Tier 3 schools get neutral score (50), not penalized
 * - UI conditionally shows/hides program sections
 * - Positive framing (no "data unavailable" messages)
 */

export type ProgramTier = 'Top-Tier' | 'Strong' | 'Solid' | 'Developing';

export type SchoolStrengths = {
  [programName: string]: ProgramTier;
} | null | undefined;

export interface School {
  id: string;
  name: string;
  strengths: SchoolStrengths;
  acceptance_rate?: number;
}

export enum ProgramDataTier {
  TIER_1_SCORECARD = 'tier1', // College Scorecard with earnings-based tiers
  TIER_2_SCRAPED = 'tier2',   // Web scraped program listings (no tiers)
  TIER_3_NO_DATA = 'tier3'    // No program data available
}

// ============================================================================
// TIER DETECTION
// ============================================================================

/**
 * Detect which tier of program data a school has
 *
 * Logic:
 * - Tier 1: Has programs with varied tiers (indicates College Scorecard data)
 * - Tier 2: Has programs with all same tier (indicates scraped data)
 * - Tier 3: No programs or empty object
 */
export function detectProgramDataTier(school: School): ProgramDataTier {
  const strengths = school.strengths;

  // Tier 3: No data
  if (!strengths || Object.keys(strengths).length === 0) {
    return ProgramDataTier.TIER_3_NO_DATA;
  }

  // Get all tier values
  const tiers = Object.values(strengths);

  // Tier 1: Mixed tiers (College Scorecard with earnings-based inference)
  const uniqueTiers = new Set(tiers);
  if (uniqueTiers.size > 1) {
    return ProgramDataTier.TIER_1_SCORECARD;
  }

  // Check if it's all "Solid" (web scraped default)
  const allSolid = tiers.every(tier => tier === 'Solid');
  if (allSolid && tiers.length >= 2) {
    return ProgramDataTier.TIER_2_SCRAPED;
  }

  // Single program with any tier = Tier 1 (likely College Scorecard)
  // Multiple programs with same non-Solid tier = Tier 1
  return ProgramDataTier.TIER_1_SCORECARD;
}

// ============================================================================
// PROGRAM SIMILARITY SCORING
// ============================================================================

/**
 * Calculate program similarity score based on tier
 *
 * @param school - School with strengths data
 * @param userInterests - User's program interests
 * @returns Score 0-100 (50 = neutral for Tier 3)
 */
export function calculateProgramSimilarity(
  school: School,
  userInterests: string[]
): number {
  const tier = detectProgramDataTier(school);

  // Tier 3: Return neutral score - don't penalize schools without data
  if (tier === ProgramDataTier.TIER_3_NO_DATA) {
    return 50;
  }

  // No user interests = neutral
  if (!userInterests || userInterests.length === 0) {
    return 50;
  }

  const strengths = school.strengths!;

  // Normalize program names for matching (case-insensitive)
  const normalizedStrengths: { [key: string]: ProgramTier } = {};
  Object.entries(strengths).forEach(([program, tier]) => {
    normalizedStrengths[program.toLowerCase()] = tier;
  });

  const normalizedInterests = userInterests.map(i => i.toLowerCase());

  // Calculate matches
  let totalScore = 0;
  let maxPossibleScore = 0;

  normalizedInterests.forEach(interest => {
    maxPossibleScore += 100; // Each interest worth 100 points

    // Check for exact match
    if (normalizedStrengths[interest]) {
      const programTier = normalizedStrengths[interest];

      if (tier === ProgramDataTier.TIER_1_SCORECARD) {
        // Tier 1: Weight by program tier
        const tierWeight = {
          'Top-Tier': 100,
          'Strong': 80,
          'Solid': 60,
          'Developing': 40
        }[programTier] || 50;

        totalScore += tierWeight;
      } else {
        // Tier 2: All programs equal weight (no tier differentiation)
        totalScore += 70; // Decent match but no tier bonus
      }
    } else {
      // Check for partial match (substring)
      let bestPartialScore = 0;

      Object.keys(normalizedStrengths).forEach(program => {
        if (program.includes(interest) || interest.includes(program)) {
          const programTier = normalizedStrengths[program];

          if (tier === ProgramDataTier.TIER_1_SCORECARD) {
            const tierWeight = {
              'Top-Tier': 60,  // Partial match with Top-Tier
              'Strong': 50,
              'Solid': 40,
              'Developing': 30
            }[programTier] || 30;

            bestPartialScore = Math.max(bestPartialScore, tierWeight);
          } else {
            bestPartialScore = Math.max(bestPartialScore, 40);
          }
        }
      });

      totalScore += bestPartialScore;
    }
  });

  // Calculate final score (0-100)
  const finalScore = maxPossibleScore > 0
    ? Math.round((totalScore / maxPossibleScore) * 100)
    : 50;

  // If school has data but NO matches, score below neutral
  if (finalScore === 0 && tier !== ProgramDataTier.TIER_3_NO_DATA) {
    return 20; // Penalize schools with data that don't match
  }

  return Math.min(100, Math.max(0, finalScore));
}

// ============================================================================
// UI RENDERING LOGIC
// ============================================================================

/**
 * Determine if program section should be shown in UI
 *
 * @param school - School with strengths data
 * @returns true for Tier 1 & 2, false for Tier 3
 */
export function shouldShowProgramSection(school: School): boolean {
  const tier = detectProgramDataTier(school);
  return tier !== ProgramDataTier.TIER_3_NO_DATA;
}

/**
 * Get badge text for program section
 *
 * @param school - School with strengths data
 * @returns Badge text or null for Tier 3
 */
export function getProgramBadgeText(school: School): string | null {
  const tier = detectProgramDataTier(school);

  switch (tier) {
    case ProgramDataTier.TIER_1_SCORECARD:
      return 'Strong programs in your interests';
    case ProgramDataTier.TIER_2_SCRAPED:
      return 'Offers programs in your interests';
    case ProgramDataTier.TIER_3_NO_DATA:
      return null;
  }
}
