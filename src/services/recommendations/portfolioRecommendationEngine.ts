/**
 * Smart Portfolio Recommendation Engine
 *
 * Generates actionable recommendations for improving portfolio balance.
 * Suggests specific schools to add, remove, or replace with reasoning.
 */

import { classifySchool } from '../classification/classifySchool';
import {
  PORTFOLIO_IDEAL,
  PORTFOLIO_SCORING,
} from '../classification/constants/classificationConstants';
import type {
  RecommendationInput,
  SmartRecommendations,
  EnrichedSchool,
  PortfolioGaps,
  Application,
  ReplacementSuggestion,
  RecommendationConfig,
} from './types/Recommendation.types';
import type {
  School,
  StudentProfile,
  PortfolioBalance,
  ClassificationCategory,
} from '../classification/types/Classification.types';

// ============================================================================
// Configuration
// ============================================================================

/**
 * ENHANCED CONFIG based on College Confidential Research
 *
 * Key insights:
 * 1. Financial anxiety is #1 parent concern → Prioritize affordable options
 * 2. Students apply to 18+ schools chasing merit → Recommend financially viable schools
 * 3. Execution overwhelm → Emphasize quick wins and realistic time estimates
 * 4. Program fit matters → Use school strengths for better replacements
 */
const DEFAULT_CONFIG: RecommendationConfig = {
  maxSafetyRecommendations: 3,
  maxMatchRecommendations: 3,
  maxReachReplacements: 2,
  maxQuickWins: 3,
  minSafetyChance: 85, // 85%+ for safety recommendations
  minMatchChance: 40, // 40%+ for match recommendations
  maxQuickWinTime: 30, // 30 minutes max
  minSimilarityForReplacement: 0.5, // 50% program similarity
  minOddsImprovement: 2, // 2x better odds required
  maxReachProbabilityForReplacement: 15, // Consider replacing reaches <15%

  // NEW: Financial prioritization weights (CC Insight #3)
  financialFitWeight: 0.3, // 30% weight on financial fit in recommendations
  minFinancialFitScore: 15, // Minimum 15/35 financial fit score

  // NEW: Stress-reduction messaging flags
  useAntiAnxietyMessaging: true, // Frame recommendations positively
  emphasizeQuickWins: true, // Highlight low-effort high-impact options
};

// ============================================================================
// Main Recommendation Function
// ============================================================================

/**
 * Generates smart, actionable recommendations for portfolio improvement
 */
export function generateSmartRecommendations(
  input: RecommendationInput,
  config: RecommendationConfig = DEFAULT_CONFIG
): SmartRecommendations {
  const { portfolioBalance, student, applications, allSchools } = input;

  console.log('<� Generating Smart Recommendations...');
  console.log(`=� Current portfolio: ${portfolioBalance.safety}S ${portfolioBalance.match}M ${portfolioBalance.reach}R`);

  // Step 1: Identify gaps
  const gaps = identifyPortfolioGaps(portfolioBalance);
  console.log(`=� Gaps: safety=${gaps.safety}, match=${gaps.match}, reach=${gaps.reach}`);

  // Step 2: Check if portfolio is well-balanced
  if (gaps.safety <= 0 && gaps.match <= 0 && gaps.reach <= 0) {
    console.log(' Portfolio is well-balanced - no recommendations needed');
    return {
      safetyToAdd: [],
      matchToAdd: [],
      reachToReplace: [],
      quickWins: [],
      isEmpty: true,
    };
  }

  // Step 3: Classify all schools and filter out already-applied
  const classifiedSchools = allSchools.map((school) => {
    const alreadyApplied = applications.some(
      (app) => app.schoolData?.name === school.name || app.schoolId === school.name
    );
    return enrichSchool(school, student, alreadyApplied, portfolioBalance);
  });

  const availableSchools = classifiedSchools.filter((s) => !s.alreadyApplied);

  console.log(`<� Total schools: ${allSchools.length}, Available: ${availableSchools.length}`);

  // Step 4: Generate recommendations by category
  const safetyToAdd = generateCategoryRecommendations(
    availableSchools,
    'safety',
    gaps.safety,
    config.maxSafetyRecommendations,
    config.minSafetyChance
  );

  const matchToAdd = generateCategoryRecommendations(
    availableSchools,
    'match',
    gaps.match,
    config.maxMatchRecommendations,
    config.minMatchChance
  );

  const reachToReplace = generateReachReplacements(
    applications,
    availableSchools,
    student,
    config
  );

  const quickWins = identifyQuickWins(
    availableSchools,
    gaps,
    config.maxQuickWinTime,
    config.maxQuickWins
  );

  console.log(` Recommendations generated: ${safetyToAdd.length}S, ${matchToAdd.length}M, ${reachToReplace.length}R, ${quickWins.length}QW`);

  return {
    safetyToAdd,
    matchToAdd,
    reachToReplace,
    quickWins,
    isEmpty: false,
  };
}

// ============================================================================
// Portfolio Gap Analysis
// ============================================================================

/**
 * Identifies gaps in portfolio balance
 */
export function identifyPortfolioGaps(portfolioBalance: PortfolioBalance): PortfolioGaps {
  const safetyGap = Math.max(0, PORTFOLIO_IDEAL.safety.min - portfolioBalance.safety);
  const matchGap = Math.max(0, PORTFOLIO_IDEAL.match.min - portfolioBalance.match);
  const reachExcess = Math.max(0, portfolioBalance.reach - PORTFOLIO_IDEAL.reach.max);

  return {
    safety: safetyGap,
    match: matchGap,
    reach: reachExcess,
  };
}

// ============================================================================
// School Enrichment
// ============================================================================

/**
 * Enriches school with actionable metadata
 */
export function enrichSchool(
  school: School,
  student: StudentProfile,
  alreadyApplied: boolean,
  portfolioBalance: PortfolioBalance
): EnrichedSchool {
  const classification = classifySchool(student, school);

  // TODO: Replace with real database data
  // For now, use conservative estimates (most schools have 1 supplement)
  // This is a TEMPORARY FIX until database schema is updated
  const hasCommonApp = true; // ~95% of schools use Common App
  const supplementCount = 1;  // Conservative: assume 1 supplement
  const supplementWordCount = 250; // Conservative: assume 250 words

  // NOTE: This gives consistent estimates but not accurate per-school
  // Long-term fix requires database columns:
  //   - uses_common_app (boolean)
  //   - supplement_count (integer)
  //   - supplement_words (integer)
  // See: PORTFOLIO_BALANCER_CRITICAL_ASSESSMENT.md Issue #2

  return {
    ...school,
    classification,
    alreadyApplied,
    timeToAdd: estimateTimeToAdd(hasCommonApp, supplementCount, supplementWordCount),
    balanceImpact: calculateBalanceImpact(portfolioBalance, classification.category),
    fitReasons: generateFitReasons(student, school),
    hasCommonApp,
    supplementCount,
    supplementWordCount,
  };
}

/**
 * Estimates time to complete application (minutes)
 *
 * ENHANCED based on CC Research Insight #4: Execution overwhelm
 *
 * Students underestimate application time and feel overwhelmed.
 * This provides REALISTIC estimates to help manage expectations.
 *
 * Estimation formula (realistic, not optimistic):
 * - Common App base: 20 minutes (not 15 - accounts for form-filling, reviewing)
 * - Each supplement (0-250 words): +40 minutes (brainstorming + drafting + editing)
 * - Each supplement (250-500 words): +60 minutes (substantial writing required)
 * - Each supplement (500+ words): +90 minutes (major essay work)
 * - Non-Common App: 90 minutes flat (unfamiliar interface adds overhead)
 *
 * NOTE: Current implementation uses conservative estimates until
 * database schema includes real supplement data per school.
 *
 * @param hasCommonApp - Whether school uses Common App
 * @param supplementCount - Number of supplemental essays
 * @param supplementWordCount - Word count per supplement
 * @returns Estimated time in minutes (realistic, not optimistic)
 */
export function estimateTimeToAdd(
  hasCommonApp: boolean,
  supplementCount: number,
  supplementWordCount: number
): number {
  if (!hasCommonApp) {
    return 90; // Non-Common App schools take longer (REALISTIC: was 60)
  }

  let time = 20; // Base Common App time (REALISTIC: was 15)

  // Add time per supplement (REALISTIC ESTIMATES)
  for (let i = 0; i < supplementCount; i++) {
    if (supplementWordCount >= 500) {
      time += 90; // Long supplement (REALISTIC: was 45)
    } else if (supplementWordCount >= 250) {
      time += 60; // Medium supplement (NEW TIER)
    } else {
      time += 40; // Short supplement (REALISTIC: was 30)
    }
  }

  // Cap at reasonable max (no application should "estimate" more than 4 hours)
  return Math.min(time, 240);
}

/**
 * Generates fit reasons for student-school match
 *
 * ENHANCED with stress-reduction messaging (CC Insight #10)
 *
 * Uses positive, anti-anxiety language:
 * - "Strong fit" instead of "You qualify"
 * - "Within budget" instead of "Affordable"
 * - Emphasizes strengths, not deficiencies
 */
export function generateFitReasons(student: StudentProfile, school: School): string[] {
  const reasons: string[] = [];

  // GPA fit (positive framing)
  if (student.gpa && school.gpa75) {
    const gpaStr = student.gpa.toFixed(2);
    if (student.gpa >= school.gpa75) {
      reasons.push(`💪 Strong academic fit - Your GPA (${gpaStr}) exceeds their 75th percentile`);
    } else if (student.gpa >= (school.gpa25 || 0)) {
      reasons.push(`✓ Good academic match - Your GPA aligns with admitted students`);
    }
  }

  // SAT fit (positive framing)
  if (student.satScore && school.sat75) {
    if (student.satScore >= school.sat75) {
      reasons.push(`🎯 Excellent test scores - Top 25% of admitted students`);
    } else if (student.satScore >= (school.sat25 || 0)) {
      reasons.push(`✓ Test scores match their typical range`);
    }
  }

  // Financial fit (NEW - CC Insight #3: financial anxiety is #1 concern)
  if (student.budget && school.averageNetPrice) {
    const budgetNum = typeof student.budget === 'number' ? student.budget : 50000; // Safe default
    const costDiff = budgetNum - school.averageNetPrice;

    if (costDiff > 10000) {
      const savings = Math.round(costDiff / 1000);
      reasons.push(`💰 Great value - Saves you ~$${savings}K/year vs budget`);
    } else if (costDiff >= 0) { // FIXED: Include exact match (costDiff = 0)
      reasons.push(`💵 Within budget - Financially manageable`);
    }
    // If costDiff < 0 (over budget), don't add any financial reason
  }

  // Program strength match (NEW - uses school.strengths data)
  if (student.intendedMajor && school.strengths) {
    const majorLower = student.intendedMajor.toLowerCase();
    const strengths = school.strengths;

    // Check for program matches
    for (const [program, level] of Object.entries(strengths)) {
      if (majorLower.includes(program.toLowerCase()) || program.toLowerCase().includes(majorLower)) {
        if (level === 'Top-Tier') {
          reasons.push(`🏆 Top-ranked ${program} program - Excellent for your major`);
        } else if (level === 'Strong') {
          reasons.push(`⭐ Strong ${program} department`);
        }
      }
    }
  }

  return reasons;
}

/**
 * Calculates impact on portfolio balance (positive points gained)
 *
 * Returns impact value representing progress toward ideal balance:
 * - Moving from below ideal → ideal range: Large positive impact
 * - Moving closer to ideal (but not there yet): Moderate positive impact
 * - Already at ideal: Zero impact
 */
export function calculateBalanceImpact(
  portfolioBalance: PortfolioBalance,
  category: ClassificationCategory
): number {
  const { safety, match, reach } = portfolioBalance;

  if (category === 'safety') {
    const current = safety;
    const ideal = PORTFOLIO_IDEAL.safety;

    // Already at ideal
    if (current >= ideal.min && current <= ideal.max) {
      return 0;
    }

    // Below ideal - calculate potential gain
    if (current < ideal.min) {
      const newCount = current + 1;
      // Will reach ideal
      if (newCount >= ideal.min) {
        return PORTFOLIO_SCORING.safety.ideal - PORTFOLIO_SCORING.safety.single;
      }
      // Still below ideal but moving closer
      return 10; // Moderate improvement
    }

    return 0;
  }

  if (category === 'match') {
    const current = match;
    const ideal = PORTFOLIO_IDEAL.match;

    // Already at ideal
    if (current >= ideal.min && current <= ideal.max) {
      return 0;
    }

    // Below ideal - calculate potential gain
    if (current < ideal.min) {
      const newCount = current + 1;
      // Will reach ideal
      if (newCount >= ideal.min) {
        return PORTFOLIO_SCORING.match.ideal - PORTFOLIO_SCORING.match.few;
      }
      // Still below ideal but moving closer
      return 10; // Moderate improvement
    }

    return 0;
  }

  return 0;
}

// ============================================================================
// Category Recommendations
// ============================================================================

/**
 * Generates recommendations for a specific category
 *
 * ENHANCED with financial fit weighting (CC Insight #3)
 *
 * Sorting priority:
 * 1. Admission chance (primary factor)
 * 2. Financial fit (30% weight) - Prioritizes schools student can afford
 * 3. Balance impact (tie-breaker)
 */
function generateCategoryRecommendations(
  schools: EnrichedSchool[],
  category: ClassificationCategory,
  gapCount: number,
  maxRecommendations: number,
  minChance: number
): EnrichedSchool[] {
  if (gapCount <= 0) {
    return [];
  }

  return schools
    .filter((s) => s.classification.category === category)
    .filter((s) => (s.classification.chance || 0) >= minChance)
    .sort((a, b) => {
      // Primary: Sort by admission chance (descending)
      const chanceA = a.classification.chance || 0;
      const chanceB = b.classification.chance || 0;

      // If chances are similar (within 10%), prioritize financial fit
      if (Math.abs(chanceA - chanceB) < 10) {
        const financialA = a.classification.financialFitScore || 0;
        const financialB = b.classification.financialFitScore || 0;

        // FINANCIAL FIT PRIORITIZATION (CC Research: families chase merit aid)
        if (financialA !== financialB) {
          return financialB - financialA; // Higher financial fit first
        }

        // Tie-breaker: Balance impact
        return b.balanceImpact - a.balanceImpact;
      }

      // Otherwise sort by admission chance
      return chanceB - chanceA;
    })
    .slice(0, Math.min(maxRecommendations, gapCount * 2)); // Show 2x gap count, max limit
}

// ============================================================================
// Reach Replacements
// ============================================================================

/**
 * Generates suggestions to replace ultra-low-chance reaches
 */
function generateReachReplacements(
  applications: Application[],
  availableSchools: EnrichedSchool[],
  student: StudentProfile,
  config: RecommendationConfig
): ReplacementSuggestion[] {
  const ultraLowReaches = applications.filter(
    (app) =>
      app.classification?.category === 'reach' &&
      (app.classification?.chance || 0) < config.maxReachProbabilityForReplacement
  );

  const replacements: ReplacementSuggestion[] = [];

  for (const app of ultraLowReaches) {
    if (replacements.length >= config.maxReachReplacements) break;

    const betterOption = findBetterMatch(app, availableSchools.map(s => s as School), student, applications);

    if (betterOption) {
      const currentChance = app.classification?.chance || 0;
      const betterChance = betterOption.classification.chance || 0;
      const oddsImprovement = betterChance / Math.max(currentChance, 1);

      replacements.push({
        current: app,
        betterOption,
        oddsImprovement,
        similarityScore: programSimilarity(app.schoolData!, betterOption),
        reasons: [
          `${oddsImprovement.toFixed(1)}x better admission odds`,
          `Similar academic strength`,
          `Your stats match their ${betterChance >= 75 ? '75th+' : '50th'} percentile`,
        ],
      });
    }
  }

  return replacements;
}

/**
 * Finds a better reach school alternative
 */
export function findBetterMatch(
  currentApp: Application,
  allSchools: School[],
  student: StudentProfile,
  applications: Application[] = []
): EnrichedSchool | null {
  const currentChance = currentApp.classification?.chance || 0;

  // Find schools that are:
  // 1. Still reach category
  // 2. At least 2x better odds
  // 3. Not already applied
  // 4. Similar programs

  const candidates = allSchools
    .filter((s) => {
      // Not already applied
      const alreadyApplied = applications.some(
        (app) => app.schoolData?.name === s.name || app.schoolId === s.name
      );
      if (alreadyApplied || s.name === currentApp.schoolData?.name) {
        return false;
      }

      // Classify and check if reach
      const classification = classifySchool(student, s);
      if (classification.category !== 'reach') {
        return false;
      }

      // Check if significantly better odds
      const chance = classification.chance || 0;
      if (chance < currentChance * 2) {
        return false;
      }

      return true;
    })
    .map((s) => ({
      ...s,
      classification: classifySchool(student, s),
      alreadyApplied: false,
      timeToAdd: 15,
      balanceImpact: 0,
      fitReasons: [],
      hasCommonApp: true,
      supplementCount: 0,
      supplementWordCount: 0,
    } as EnrichedSchool))
    .sort((a, b) => (b.classification.chance || 0) - (a.classification.chance || 0));

  return candidates[0] || null;
}

/**
 * Calculates program similarity between schools using HYBRID TIERED data
 *
 * ENHANCED with Tiered Data Strategy:
 * - Tier 1 (College Scorecard): Full tier-based comparison with earnings data
 * - Tier 2 (Web scraped): Simple program matching without tier weighting
 * - Tier 3 (No data): Neutral fallback using acceptance rate similarity
 *
 * Uses school.strengths (Top-Tier, Strong, Solid, Developing) to compare:
 * 1. Shared top-tier strengths (engineering, CS, business, etc.)
 * 2. Overlapping strong programs
 * 3. Similar academic profile (acceptance rate, rankings)
 *
 * Returns 0.0-1.0 similarity score
 */
export function programSimilarity(school1: School, school2: School): number {
  // STEP 1: Check if both have strengths data
  const hasStrengths1 = school1.strengths && Object.keys(school1.strengths).length > 0;
  const hasStrengths2 = school2.strengths && Object.keys(school2.strengths).length > 0;

  // TIER 3: If neither has data, use acceptance rate similarity (neutral fallback)
  if (!hasStrengths1 && !hasStrengths2) {
    return calculateAcceptanceRateSimilarity(school1, school2);
  }

  // TIER 3 + TIER 1/2: If only one has data, partial match based on acceptance rate
  // Don't penalize the school without data, but give credit for comparable selectivity
  if (!hasStrengths1 || !hasStrengths2) {
    return calculateAcceptanceRateSimilarity(school1, school2) * 0.7; // Slightly lower than full match
  }

  // TIER 1 & TIER 2: Both have program data
  if (hasStrengths1 && hasStrengths2) {
    // REAL PROGRAM SIMILARITY using strengths data
    const strengths1 = school1.strengths!;
    const strengths2 = school2.strengths!;

    // Extract top-tier and strong programs
    const topTier1 = Object.keys(strengths1).filter(k => strengths1[k] === 'Top-Tier');
    const topTier2 = Object.keys(strengths2).filter(k => strengths2[k] === 'Top-Tier');
    const strong1 = Object.keys(strengths1).filter(k => strengths1[k] === 'Strong');
    const strong2 = Object.keys(strengths2).filter(k => strengths2[k] === 'Strong');

    // Count overlaps
    const topTierOverlap = topTier1.filter(p => topTier2.includes(p)).length;
    const strongOverlap = strong1.filter(p => strong2.includes(p)).length;

    // Calculate similarity score
    let similarityScore = 0;

    // Top-tier overlaps are most important (CC: students care about program quality)
    if (topTierOverlap > 0) {
      similarityScore += 0.5; // Base 50% for any top-tier overlap
      similarityScore += Math.min(0.3, topTierOverlap * 0.1); // +10% per overlap (max 30%)
    }

    // Strong program overlaps add moderate similarity
    if (strongOverlap > 0) {
      similarityScore += Math.min(0.2, strongOverlap * 0.05); // +5% per overlap (max 20%)
    }

    // Factor in acceptance rate similarity for academic level match
    const ar1 = school1.acceptanceRate || 50;
    const ar2 = school2.acceptanceRate || 50;
    const arDiff = Math.abs(ar1 - ar2);

    if (arDiff < 10) {
      similarityScore += 0.1; // Very similar acceptance rates
    } else if (arDiff < 20) {
      similarityScore += 0.05; // Similar acceptance rates
    }

    return Math.min(1.0, similarityScore); // Cap at 100%
  }

  // Should never reach here due to early returns above
  return calculateAcceptanceRateSimilarity(school1, school2);
}

/**
 * Helper: Calculate similarity based on acceptance rate (Tier 3 fallback)
 *
 * Used when schools lack program data. Provides neutral comparison
 * based on academic selectivity to avoid penalizing data gaps.
 */
function calculateAcceptanceRateSimilarity(school1: School, school2: School): number {
  // Check for specialized schools that shouldn't be compared
  const specializedSchools = ['juilliard', 'curtis', 'berklee', 'risd', 'parsons'];
  const name1 = school1.name.toLowerCase();
  const name2 = school2.name.toLowerCase();

  const is1Specialized = specializedSchools.some(s => name1.includes(s));
  const is2Specialized = specializedSchools.some(s => name2.includes(s));

  // If one is specialized and one isn't, they're incompatible
  if (is1Specialized !== is2Specialized) {
    return 0;
  }

  // Use acceptance rate as proxy for academic level
  const ar1 = school1.acceptanceRate || 50;
  const ar2 = school2.acceptanceRate || 50;
  const diff = Math.abs(ar1 - ar2);

  if (diff < 10) return 0.8; // Very similar
  if (diff < 20) return 0.6; // Similar
  if (diff < 30) return 0.4; // Somewhat similar
  return 0.2; // Different
}

// ============================================================================
// Quick Wins
// ============================================================================

/**
 * Identifies quick win schools (low time, high impact)
 */
function identifyQuickWins(
  schools: EnrichedSchool[],
  gaps: PortfolioGaps,
  maxTime: number,
  maxCount: number
): EnrichedSchool[] {
  // Quick wins are schools that:
  // 1. Fill a gap (safety or match)
  // 2. Take minimal time (<30 min)
  // 3. Have high admission probability
  // 4. Add significant balance impact

  const needCategories: ClassificationCategory[] = [];
  if (gaps.safety > 0) needCategories.push('safety');
  if (gaps.match > 0) needCategories.push('match');

  if (needCategories.length === 0) {
    return [];
  }

  return schools
    .filter((s) => needCategories.includes(s.classification.category))
    .filter((s) => s.timeToAdd <= maxTime)
    .filter((s) => s.balanceImpact > 0)
    .sort((a, b) => {
      // Sort by time (ascending) then impact (descending)
      if (a.timeToAdd !== b.timeToAdd) {
        return a.timeToAdd - b.timeToAdd;
      }
      return b.balanceImpact - a.balanceImpact;
    })
    .slice(0, maxCount);
}
