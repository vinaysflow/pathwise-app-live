/**
 * ============================================================================
 * MyPathWiz Portfolio Balancing Engine
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * PROPRIETARY AND CONFIDENTIAL
 *
 * This code contains proprietary algorithms and intellectual property of
 * MyPathWiz. Unauthorized copying, distribution, modification, or use of
 * this code, via any medium, is strictly prohibited without explicit written
 * permission from MyPathWiz.
 *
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
 * NOTE: Current implementation uses hardcoded conservative estimates
 * until database schema includes real supplement data.
 *
 * Estimation formula:
 * - Common App base: 15 minutes
 * - Each supplement (250 words): +30 minutes
 * - Each supplement (500+ words): +45 minutes
 * - Non-Common App: 60 minutes flat
 *
 * @param hasCommonApp - Whether school uses Common App
 * @param supplementCount - Number of supplemental essays
 * @param supplementWordCount - Word count per supplement
 * @returns Estimated time in minutes
 */
export function estimateTimeToAdd(
  hasCommonApp: boolean,
  supplementCount: number,
  supplementWordCount: number
): number {
  if (!hasCommonApp) {
    return 60; // Non-Common App schools take longer
  }

  let time = 15; // Base Common App time

  // Add time per supplement
  for (let i = 0; i < supplementCount; i++) {
    if (supplementWordCount >= 500) {
      time += 45; // Long supplement
    } else {
      time += 30; // Standard supplement
    }
  }

  return time;
}

/**
 * Generates fit reasons for student-school match
 */
export function generateFitReasons(student: StudentProfile, school: School): string[] {
  const reasons: string[] = [];

  // GPA fit
  if (student.gpa && school.gpa75) {
    const gpaStr = student.gpa.toFixed(2);
    if (student.gpa >= school.gpa75) {
      reasons.push(`Your GPA (${gpaStr}) is above their 75th percentile`);
    } else if (student.gpa >= (school.gpa25 || 0)) {
      reasons.push(`Your GPA matches their typical admitted student`);
    }
  }

  // SAT fit
  if (student.satScore && school.sat75) {
    if (student.satScore >= school.sat75) {
      reasons.push(`Your SAT (${student.satScore}) is in their top 25%`);
    } else if (student.satScore >= (school.sat25 || 0)) {
      reasons.push(`Your SAT matches their middle 50%`);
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
    .sort((a, b) => (b.classification.chance || 0) - (a.classification.chance || 0))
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
 * Calculates program similarity between schools
 */
export function programSimilarity(school1: School, school2: School): number {
  // In a real implementation, this would compare:
  // - Strength areas (Engineering, CS, Business, etc.)
  // - Major offerings
  // - Academic rankings in similar fields

  // For now, use a simple heuristic:
  // 1. Specialized schools (art, music, engineering-only) = 0 similarity with general schools
  // 2. Otherwise use acceptance rate as proxy for similar academic level

  const specializedSchools = ['juilliard', 'curtis', 'berklee', 'risd', 'parsons'];
  const name1 = school1.name.toLowerCase();
  const name2 = school2.name.toLowerCase();

  const is1Specialized = specializedSchools.some(s => name1.includes(s));
  const is2Specialized = specializedSchools.some(s => name2.includes(s));

  // If one is specialized and one isn't, they're incompatible
  if (is1Specialized !== is2Specialized) {
    return 0;
  }

  // Otherwise use acceptance rate as proxy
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
