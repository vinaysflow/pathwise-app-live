/**
 * ============================================================================
 * MyPathWiz Cross-Referenced Recommendation Engine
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
 * THE MOAT FEATURE: Combines school matching + scholarship matching + portfolio balancing
 * in ONE recommendation system.
 *
 * No competitor does this comprehensively:
 * - Naviance: School matching only, no scholarships
 * - Scoir: Basic financial transparency, no scholarship cross-reference
 * - CollegeVine: ML chancing, no scholarship integration
 * - Bold.org: Scholarships only, no school matching
 *
 * PathWise: School + Scholarships + Portfolio in ONE recommendation
 *
 * Value Proposition:
 * "Apply to Georgia Tech + these 5 scholarships = $85,000 total aid → $15,000 net cost"
 */

import type { StudentProfile, School } from '../classification/types/Classification.types';
import type { Scholarship, ScholarshipMatch } from '../scholarships/types';
import { calculateEnhancedMatchWithV2 } from '../matching/MatchingService';
import { ScholarshipMatcher } from '../scholarships/core/ScholarshipMatcher';
import { classifySchool } from '../classification/classifySchool';
import { identifyPortfolioGaps } from './portfolioRecommendationEngine';
import type { PortfolioBalance } from '../classification/types/Classification.types';

/**
 * Cross-referenced recommendation result
 * This is the unique value proposition!
 */
export interface CrossReferencedRecommendation {
  school: School;
  matchScore: number;
  admissionProbability?: number;

  // School's own financial aid
  schoolAid: number;

  // Matched scholarships for THIS specific school
  applicableScholarships: Array<{
    scholarship: Scholarship;
    matchScore: number;
    amount: number;
  }>;

  // Total aid = school aid + all matched scholarships
  totalAid: number;

  // Net cost = tuition - total aid
  netCost: number;

  // Financial aid breakdown
  aidBreakdown: {
    tuition: number;
    schoolGrants: number;
    scholarships: number;
    totalAid: number;
    netCost: number;
  };

  // Classification for portfolio balance
  category: 'safety' | 'match' | 'reach';

  // Time to apply (school + all scholarships)
  timeToApply: number;

  // Recommendation label
  recommendation: string;

  // Reasoning (why this is a good combo)
  reasoning: string[];

  // Affordability score (0-100)
  affordabilityScore: number;

  // Value score (combines match + affordability)
  valueScore: number;
}

/**
 * Configuration for cross-referenced recommendations
 */
export interface CrossReferencedConfig {
  maxRecommendations?: number;
  requirePortfolioBalance?: boolean;
  minAffordabilityScore?: number;
  includeScholarshipDetails?: boolean;
  studentBudget?: number; // Annual budget for college
}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<CrossReferencedConfig> = {
  maxRecommendations: 10,
  requirePortfolioBalance: true,
  minAffordabilityScore: 50,
  includeScholarshipDetails: true,
  studentBudget: 30000, // $30k/year default
};

/**
 * Main function: Generate cross-referenced recommendations
 *
 * This is THE MOAT - combines everything into actionable recommendations
 *
 * @param student - Student profile
 * @param schools - All available schools
 * @param scholarships - All available scholarships
 * @param portfolioBalance - Optional current portfolio state
 * @param config - Optional configuration
 * @returns Cross-referenced recommendations sorted by value
 */
export async function generateCrossReferencedRecommendations(
  student: StudentProfile,
  schools: School[],
  scholarships: Scholarship[],
  portfolioBalance?: PortfolioBalance,
  config: CrossReferencedConfig = {}
): Promise<CrossReferencedRecommendation[]> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };

  console.log('🔗 Generating Cross-Referenced Recommendations...');
  console.log(`   Schools: ${schools.length}, Scholarships: ${scholarships.length}`);

  // Step 1: Initialize scholarship matcher
  const scholarshipMatcher = new ScholarshipMatcher();

  // Step 2: Match scholarships to student (independent of schools)
  // CRITICAL FIX: Filter out expired scholarships FIRST
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Reset to start of day for date-only comparison

  const activeScholarships = scholarships.filter(scholarship => {
    // Handle different deadline formats
    const deadline = typeof scholarship.deadline === 'string'
      ? new Date(scholarship.deadline)
      : scholarship.deadline;

    // If no deadline or invalid date, include it (assume always available)
    if (!deadline || isNaN(deadline.getTime())) {
      return true;
    }

    // Reset deadline to start of day for fair comparison
    deadline.setHours(0, 0, 0, 0);

    // Include scholarships with today's deadline or future deadlines
    return deadline >= today;
  });

  console.log(`   Active Scholarships (not expired): ${activeScholarships.length}/${scholarships.length}`);

  const allMatchedScholarships = scholarshipMatcher.matchScholarships(student, activeScholarships);
  console.log(`   Matched Scholarships: ${allMatchedScholarships.length}`);

  // Step 3: For each school, calculate combined recommendation
  const recommendations: CrossReferencedRecommendation[] = [];

  for (const school of schools) {
    // 3a. Calculate school match score using existing MatchingService
    const matchScores = calculateEnhancedMatchWithV2(student, school);
    const matchScore = matchScores.totalScore;

    // 3b. Classify school for portfolio balance
    const classification = classifySchool(student, school);

    // 3c. Filter scholarships applicable to THIS school
    // CRITICAL FIX: Only show scholarships that apply to this specific school
    const schoolName = school.name.toLowerCase();
    const schoolState = (school as any).stateCode || (school as any).state;

    const applicableScholarships = allMatchedScholarships
      .filter(match => match.eligibilityMet)
      .filter(match => {
        const scholarship = match.scholarship as any; // Type cast for flexibility

        // SCHOOL-SPECIFIC scholarships: Only show if the scholarship name contains the school name
        if (scholarship.scholarship_type === 'school-specific' || scholarship.type === 'school-specific') {
          // Extract school name from scholarship name (e.g., "UC Berkeley Regents Scholarship" → "UC Berkeley")
          const scholarshipName = scholarship.name.toLowerCase();

          // Check if scholarship name contains any part of the school name
          // This handles cases like "University of California, Berkeley" vs "UC Berkeley"
          // Split on spaces, commas, AND hyphens to handle "California-Berkeley" → ["California", "Berkeley"]
          const schoolNameParts = schoolName.split(/[\s,\-]+/).filter((part: string) => part.length > 2);
          const isMatch = schoolNameParts.some((part: string) => scholarshipName.includes(part));

          if (!isMatch) {
            return false; // Don't show UC Berkeley scholarships for Grove City College
          }
        }

        // STATE scholarships: Only apply to schools IN THAT STATE
        if (scholarship.scholarship_type === 'state' || scholarship.type === 'state') {
          const scholarshipStates = scholarship.eligibility_criteria?.states ||
                                   scholarship.eligibility?.states ||
                                   [];

          // If scholarship has state restrictions, check if school is in that state
          if (scholarshipStates.length > 0 && schoolState) {
            const schoolStateUpper = schoolState.toUpperCase();
            return scholarshipStates.some((state: string) =>
              state.toUpperCase() === schoolStateUpper
            );
          }

          // If state scholarship has no state data, skip it (data quality issue)
          return false;
        }

        // Federal/national/institutional scholarships apply to all schools
        return true;
      })
      .map(match => ({
        scholarship: match.scholarship,
        matchScore: match.matchScore,
        amount: match.scholarship.amount,
      }))
      .slice(0, 5); // Top 5 scholarships per school

    // 3d. Calculate financial aid
    const schoolAid = school.averageAid || 0;
    const scholarshipAid = applicableScholarships.reduce((sum, s) => sum + s.amount, 0);
    const totalAid = schoolAid + scholarshipAid;

    // CRITICAL FIX: Use correct tuition based on in-state vs out-of-state
    let tuition: number;
    const studentState = (student as any).homeState || (student as any).state;
    const schoolState = (school as any).stateCode || (school as any).state;
    const isInState = studentState && schoolState && studentState.toLowerCase() === schoolState.toLowerCase();

    if (isInState && (school as any).tuitionInState !== undefined) {
      tuition = (school as any).tuitionInState;
    } else if (!isInState && (school as any).tuitionOutState !== undefined) {
      tuition = (school as any).tuitionOutState;
    } else if ((school as any).tuition !== undefined) {
      tuition = (school as any).tuition;
    } else {
      tuition = 50000; // Default fallback
    }

    // CRITICAL FIX: Add room & board costs if available
    let roomAndBoard = 0;
    const totalCOA = (school as any).totalCostOfAttendance;
    if (totalCOA && totalCOA > tuition) {
      // Estimate room & board as difference between COA and tuition
      roomAndBoard = totalCOA - tuition;
    } else if (totalCOA && totalCOA === tuition) {
      // Commuter school: COA equals tuition, so no room & board
      roomAndBoard = 0;
    } else {
      // Default estimate: $15k for room & board (when COA missing or invalid)
      roomAndBoard = 15000;
    }

    const totalCostOfAttendance = tuition + roomAndBoard;
    const netCost = Math.max(0, totalCostOfAttendance - totalAid);

    // 3e. Calculate affordability score (0-100)
    const affordabilityScore = calculateAffordabilityScore(netCost, finalConfig.studentBudget);

    // 3f. Calculate value score (combines match + affordability)
    const valueScore = calculateValueScore(matchScore, affordabilityScore, totalAid);

    // 3g. Generate recommendation label and reasoning
    const recommendation = generateRecommendationLabel(
      matchScore,
      affordabilityScore,
      classification.category
    );
    const reasoning = generateReasoning(
      school,
      matchScore,
      classification.chance,
      totalAid,
      netCost,
      applicableScholarships.length,
      classification.category
    );

    // 3h. Estimate time to apply (school + scholarships)
    const timeToApply = estimateApplicationTime(school, applicableScholarships.length);

    // 3i. Create recommendation
    recommendations.push({
      school,
      matchScore,
      admissionProbability: classification.chance,
      schoolAid,
      applicableScholarships,
      totalAid,
      netCost,
      aidBreakdown: {
        tuition,
        roomAndBoard,
        totalCostOfAttendance,
        schoolGrants: schoolAid,
        scholarships: scholarshipAid,
        totalAid,
        netCost,
      },
      category: classification.category,
      timeToApply,
      recommendation,
      reasoning,
      affordabilityScore,
      valueScore,
    });
  }

  // Step 4: Apply portfolio-aware filtering (if enabled)
  let filteredRecommendations = recommendations;
  if (finalConfig.requirePortfolioBalance && portfolioBalance) {
    filteredRecommendations = applyPortfolioFiltering(
      recommendations,
      portfolioBalance,
      finalConfig
    );
  }

  // Step 5: Sort by value score (highest first)
  filteredRecommendations.sort((a, b) => b.valueScore - a.valueScore);

  // Step 6: Apply max recommendations limit
  const finalRecommendations = filteredRecommendations.slice(0, finalConfig.maxRecommendations);

  console.log(`   Final Recommendations: ${finalRecommendations.length}`);
  return finalRecommendations;
}

/**
 * Calculate affordability score (0-100)
 *
 * 100 = Fully affordable (net cost <= budget)
 * 50 = On the edge (net cost = 2x budget)
 * 0 = Unaffordable (net cost >= 3x budget)
 */
function calculateAffordabilityScore(netCost: number, budget: number): number {
  if (netCost <= budget) {
    // Fully affordable or better
    return 100;
  }

  if (netCost >= budget * 3) {
    // Way too expensive
    return 0;
  }

  // Linear scale from 100 to 0 between budget and 3x budget
  const overBudget = netCost - budget;
  const maxOverBudget = budget * 2; // (3x - 1x)
  const affordability = 100 - (overBudget / maxOverBudget) * 100;

  return Math.max(0, Math.min(100, Math.round(affordability)));
}

/**
 * Calculate value score (0-100)
 *
 * Combines match quality + affordability + total aid
 * Weight: 40% match, 40% affordability, 20% total aid
 */
function calculateValueScore(
  matchScore: number,
  affordabilityScore: number,
  totalAid: number
): number {
  const matchWeight = 0.4;
  const affordabilityWeight = 0.4;
  const aidWeight = 0.2;

  // Normalize total aid to 0-100 scale (assume max $50k aid)
  const normalizedAid = Math.min(100, (totalAid / 50000) * 100);

  const value =
    matchScore * matchWeight +
    affordabilityScore * affordabilityWeight +
    normalizedAid * aidWeight;

  return Math.round(value);
}

/**
 * Generate recommendation label
 */
function generateRecommendationLabel(
  matchScore: number,
  affordabilityScore: number,
  category: 'safety' | 'match' | 'reach'
): string {
  // Excellent fit + affordable
  if (matchScore >= 75 && affordabilityScore >= 80) {
    return '⭐ Top Choice';
  }

  // Good fit + very affordable
  if (matchScore >= 60 && affordabilityScore >= 90) {
    return '💰 Great Value';
  }

  // Safety school + affordable
  if (category === 'safety' && affordabilityScore >= 70) {
    return '✅ Solid Safety';
  }

  // Match school + affordable
  if (category === 'match' && affordabilityScore >= 70) {
    return '🎯 Strong Match';
  }

  // Reach school + affordable
  if (category === 'reach' && affordabilityScore >= 70) {
    return '🚀 Worth the Shot';
  }

  // Affordable but weaker fit
  if (affordabilityScore >= 80) {
    return '💵 Affordable Option';
  }

  // Good fit but expensive
  if (matchScore >= 70) {
    return '📚 Good Fit (Pricey)';
  }

  return '🤔 Consider Carefully';
}

/**
 * Generate reasoning for recommendation
 */
function generateReasoning(
  school: School,
  matchScore: number,
  admissionChance: number | undefined,
  totalAid: number,
  netCost: number,
  scholarshipCount: number,
  category: 'safety' | 'match' | 'reach'
): string[] {
  const reasons: string[] = [];

  // Academic fit
  if (matchScore >= 75) {
    reasons.push(`Strong academic fit (${matchScore}% match score)`);
  } else if (matchScore >= 60) {
    reasons.push(`Good academic fit (${matchScore}% match score)`);
  }

  // Admission probability
  if (admissionChance !== undefined) {
    if (admissionChance >= 85) {
      reasons.push(`High admission probability (${admissionChance}%)`);
    } else if (admissionChance >= 50) {
      reasons.push(`Realistic admission probability (${admissionChance}%)`);
    } else if (admissionChance < 15) {
      reasons.push(`Low admission probability (${admissionChance}%) - reach school`);
    }
  }

  // Financial aid
  if (totalAid > 0) {
    const formattedAid = totalAid.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    });
    reasons.push(`${formattedAid} in total aid from school + ${scholarshipCount} scholarships`);
  }

  // Net cost
  const formattedCost = netCost.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  reasons.push(`Net cost: ${formattedCost}/year after aid`);

  // Portfolio fit
  if (category === 'safety') {
    reasons.push('Helps balance your portfolio with a safety school');
  } else if (category === 'match') {
    reasons.push('Good match school for a balanced portfolio');
  }

  return reasons;
}

/**
 * Estimate total application time (school + scholarships)
 */
function estimateApplicationTime(school: School, scholarshipCount: number): number {
  // School application time
  // TODO: Use real data from school.supplementCount when available
  const schoolTime = 45; // Conservative estimate: Common App (15) + 1 supplement (30)

  // Scholarship application time (assume 20 min each)
  const scholarshipTime = scholarshipCount * 20;

  return schoolTime + scholarshipTime;
}

/**
 * Apply portfolio-aware filtering
 *
 * Prioritizes schools that fill portfolio gaps
 */
function applyPortfolioFiltering(
  recommendations: CrossReferencedRecommendation[],
  portfolioBalance: PortfolioBalance,
  config: Required<CrossReferencedConfig>
): CrossReferencedRecommendation[] {
  const gaps = identifyPortfolioGaps(portfolioBalance);

  console.log(`   Portfolio gaps: ${gaps.safety}S, ${gaps.match}M, ${gaps.reach}R`);

  // If no gaps, return all recommendations
  if (gaps.safety <= 0 && gaps.match <= 0 && gaps.reach <= 0) {
    console.log('   ✅ Portfolio is balanced - no filtering needed');
    return recommendations;
  }

  // Prioritize schools that fill gaps
  const prioritized: CrossReferencedRecommendation[] = [];
  const other: CrossReferencedRecommendation[] = [];

  for (const rec of recommendations) {
    if (gaps.safety > 0 && rec.category === 'safety') {
      prioritized.push(rec);
    } else if (gaps.match > 0 && rec.category === 'match') {
      prioritized.push(rec);
    } else {
      other.push(rec);
    }
  }

  console.log(`   Prioritized: ${prioritized.length}, Other: ${other.length}`);

  // Return prioritized first, then others
  return [...prioritized, ...other];
}

/**
 * Quick helper: Get top N recommendations by value
 */
export function getTopRecommendations(
  recommendations: CrossReferencedRecommendation[],
  count: number = 5
): CrossReferencedRecommendation[] {
  return recommendations.slice(0, count);
}

/**
 * Quick helper: Filter by affordability
 */
export function getAffordableRecommendations(
  recommendations: CrossReferencedRecommendation[],
  minAffordabilityScore: number = 70
): CrossReferencedRecommendation[] {
  return recommendations.filter(rec => rec.affordabilityScore >= minAffordabilityScore);
}

/**
 * Quick helper: Filter by category
 */
export function getRecommendationsByCategory(
  recommendations: CrossReferencedRecommendation[],
  category: 'safety' | 'match' | 'reach'
): CrossReferencedRecommendation[] {
  return recommendations.filter(rec => rec.category === category);
}

/**
 * Quick helper: Get "quick wins" (high value, low time)
 */
export function getQuickWins(
  recommendations: CrossReferencedRecommendation[],
  maxTime: number = 60 // 60 minutes
): CrossReferencedRecommendation[] {
  return recommendations
    .filter(rec => rec.timeToApply <= maxTime)
    .filter(rec => rec.valueScore >= 70)
    .sort((a, b) => a.timeToApply - b.timeToApply) // Fastest first
    .slice(0, 3);
}
