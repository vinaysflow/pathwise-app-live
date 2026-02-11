/**
 * Multi-Dimensional Fit Score Service
 *
 * Level 4 orchestrator that computes fit scores across 5 dimensions:
 * Academic, Financial, Culture, Outcomes, Geographic.
 *
 * All data comes from College Scorecard fields already in the normalized
 * School object. This service runs ALONGSIDE the existing classification
 * system — it adds the "why" layer without replacing reach/match/safety.
 *
 * Architecture:
 *   StudentFitProfile + School → 5 dimension scorers → assembly → SchoolFitScore
 *
 * Every factor explanation is written in plain English a 17-year-old can understand.
 */

import type { School } from '../../types/School.types';
import type {
  StudentFitProfile,
  FitWeights,
  SchoolFitScore,
  DimensionScore,
  FitFactor,
  FitDimension,
} from '../../types/FitScore.types';
import { DEFAULT_FIT_WEIGHTS } from '../../types/FitScore.types';
import { getNetPriceForIncome, getEarningsAfterYears } from './utils/dataExtractors';
import { parseBudget } from './utils/budgetParsing';

// ============================================
// Constants
// ============================================

/**
 * Maps College Scorecard locale codes to student-facing locale labels.
 * Codes: 11-13 = city, 21-23 = suburb, 31-33 = town, 41-43 = rural.
 */
const LOCALE_MAP: Record<number, 'city' | 'suburb' | 'town' | 'rural'> = {
  11: 'city', 12: 'city', 13: 'city',
  21: 'suburb', 22: 'suburb', 23: 'suburb',
  31: 'town', 32: 'town', 33: 'town',
  41: 'rural', 42: 'rural', 43: 'rural',
};

/**
 * Which locale pairs are "adjacent" (partial match) vs. far mismatch.
 */
const LOCALE_ADJACENCY: Record<string, string[]> = {
  city: ['suburb'],
  suburb: ['city', 'town'],
  town: ['suburb', 'rural'],
  rural: ['town'],
};

/**
 * Maps two-letter state codes to US census regions.
 * Used for geographic same-region detection.
 */
const STATE_REGIONS: Record<string, string> = {
  // Northeast
  CT: 'northeast', ME: 'northeast', MA: 'northeast', NH: 'northeast',
  RI: 'northeast', VT: 'northeast', NJ: 'northeast', NY: 'northeast',
  PA: 'northeast',
  // Southeast
  AL: 'southeast', AR: 'southeast', FL: 'southeast', GA: 'southeast',
  KY: 'southeast', LA: 'southeast', MS: 'southeast', NC: 'southeast',
  SC: 'southeast', TN: 'southeast', VA: 'southeast', WV: 'southeast',
  DC: 'southeast', DE: 'southeast', MD: 'southeast',
  // Midwest
  IL: 'midwest', IN: 'midwest', IA: 'midwest', KS: 'midwest',
  MI: 'midwest', MN: 'midwest', MO: 'midwest', NE: 'midwest',
  ND: 'midwest', OH: 'midwest', SD: 'midwest', WI: 'midwest',
  // Southwest
  AZ: 'southwest', NM: 'southwest', OK: 'southwest', TX: 'southwest',
  // West
  AK: 'west', CA: 'west', CO: 'west', HI: 'west', ID: 'west',
  MT: 'west', NV: 'west', OR: 'west', UT: 'west', WA: 'west',
  WY: 'west',
};

/** Campus size enrollment thresholds */
const SIZE_SMALL_MAX = 5_000;
const SIZE_MEDIUM_MAX = 15_000;

/** Income bracket dollar midpoints for net-price lookup */
const INCOME_DOLLARS: Record<string, number> = {
  low: 25_000,
  middle: 60_000,
  high: 90_000,
};

/** Outcomes benchmarks */
const EARNINGS_BENCHMARK = 45_000;
const DEBT_LOW_MAX = 20_000;
const DEBT_MODERATE_MAX = 30_000;

// ============================================
// Main Entry Point
// ============================================

/**
 * Calculate a multi-dimensional fit score for one school relative to one student.
 *
 * @param student - Fit-relevant student profile
 * @param school  - Normalized school record (output of normalizeSchoolData)
 * @param weights - Optional custom weights; defaults to DEFAULT_FIT_WEIGHTS
 * @returns Complete SchoolFitScore with all 5 dimensions, classification, and summary
 */
export function calculateSchoolFit(
  student: StudentFitProfile,
  school: School,
  weights: FitWeights = DEFAULT_FIT_WEIGHTS,
): SchoolFitScore {
  // 1. Score all 5 dimensions
  const academic = scoreAcademicFit(student, school);
  const financial = scoreFinancialFit(student, school);
  const culture = scoreCultureFit(student, school);
  const outcomes = scoreOutcomesFit(student, school);
  const geographic = scoreGeographicFit(student, school);

  const dimensions: DimensionScore[] = [academic, financial, culture, outcomes, geographic];

  // 2. Weighted composite
  const overallScore = Math.round(
    academic.score * weights.academic +
    financial.score * weights.financial +
    culture.score * weights.culture +
    outcomes.score * weights.outcomes +
    geographic.score * weights.geographic,
  );

  // 3. Classification & confidence
  const classification = deriveClassification(overallScore, academic.score);
  const classificationConfidence = deriveClassificationConfidence(dimensions);

  // 4. Top strengths & concerns
  const topStrengths = pickTopFactors(dimensions, 'positive', 3);
  const topConcerns = pickTopFactors(dimensions, 'negative', 3);

  // 5. Summary
  const summary = generateSummary(classification, dimensions);

  // 6. School ID — use any available identifier
  const schoolId = (school as any).id ?? (school as any).unitid ?? school.name ?? '';

  return {
    schoolId: String(schoolId),
    overallScore: clamp(overallScore, 0, 100),
    classification,
    classificationConfidence,
    dimensions,
    topStrengths,
    topConcerns,
    summary,
  };
}

// ============================================
// Dimension Scorers
// ============================================

/**
 * Academic Fit — How well the student's stats match the school's admitted profile.
 * GPA is weighted ~2x test scores (0.45 vs 0.22) per NACAC research.
 */
function scoreAcademicFit(student: StudentFitProfile, school: School): DimensionScore {
  const factors: FitFactor[] = [];
  let totalWeightedScore = 0;
  let totalWeight = 0;

  // --- Factor 1: GPA comparison (weight 0.45) ---
  const schoolGpaMid = midpoint(school.gpa25, school.gpa75);
  if (student.gpa != null && schoolGpaMid != null) {
    const gap = student.gpa - schoolGpaMid;
    const absGap = Math.abs(gap);
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (gap > 0.3 && school.gpa75 != null && student.gpa > school.gpa75 + 0.3) {
      // Overqualified — still good but flag it
      score = 90;
      impact = 'positive';
      explanation = `Your GPA of ${fmt(student.gpa)} is well above this school's average of ${fmt(schoolGpaMid)} — you'd likely get in easily`;
    } else if (absGap <= 0.2) {
      score = 85 + Math.round((0.2 - absGap) * 75); // 85-100
      impact = 'positive';
      explanation = `Your GPA of ${fmt(student.gpa)} is right in line with this school's average of ${fmt(schoolGpaMid)}`;
    } else if (absGap <= 0.5) {
      score = 60 + Math.round((0.5 - absGap) * 80); // 60-84
      impact = gap > 0 ? 'positive' : 'neutral';
      explanation = gap > 0
        ? `Your GPA of ${fmt(student.gpa)} is a bit above the school average of ${fmt(schoolGpaMid)}`
        : `Your GPA of ${fmt(student.gpa)} is a bit below the school average of ${fmt(schoolGpaMid)} — still competitive`;
    } else if (gap < -0.5) {
      score = Math.max(20, 59 - Math.round((absGap - 0.5) * 40)); // 20-59
      impact = 'negative';
      explanation = `Your GPA of ${fmt(student.gpa)} is below the school average of ${fmt(schoolGpaMid)} — this would be a reach`;
    } else {
      // gap > 0.5 above (strong safety)
      score = 90;
      impact = 'positive';
      explanation = `Your GPA of ${fmt(student.gpa)} is above this school's average of ${fmt(schoolGpaMid)}`;
    }

    factors.push({
      name: 'GPA vs. School Average',
      studentValue: student.gpa,
      schoolValue: schoolGpaMid,
      impact,
      weight: 0.45,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.45;
    totalWeight += 0.45;
  }

  // --- Factor 2: Test score comparison (weight 0.22) ---
  const satScore = student.satScore ?? (student.actScore != null ? student.actScore * 40 : null);
  if (satScore != null && school.sat25 != null && school.sat75 != null) {
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (satScore >= school.sat75) {
      score = 85 + Math.min(15, Math.round((satScore - school.sat75) / 10));
      impact = 'positive';
      explanation = `Your test score of ${satScore} is above the top 25% of admits (${school.sat75}) — strong safety signal`;
    } else if (satScore >= school.sat25) {
      const range = school.sat75 - school.sat25;
      const position = range > 0 ? (satScore - school.sat25) / range : 0.5;
      score = 55 + Math.round(position * 30); // 55-85
      impact = position >= 0.4 ? 'positive' : 'neutral';
      explanation = `Your test score of ${satScore} falls within the middle 50% range (${school.sat25}–${school.sat75})`;
    } else {
      const deficit = school.sat25 - satScore;
      score = Math.max(15, 55 - Math.round(deficit / 5));
      impact = 'negative';
      explanation = `Your test score of ${satScore} is below the 25th percentile (${school.sat25}) — this is a reach factor`;
    }

    factors.push({
      name: 'Test Scores vs. School Range',
      studentValue: satScore,
      schoolValue: `${school.sat25}–${school.sat75}`,
      impact,
      weight: 0.22,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.22;
    totalWeight += 0.22;
  }

  // --- Factor 3: AP/IB bonus (weight 0.13) ---
  const acceptanceRate = school.acceptanceRate ?? school.acceptance_rate ?? null;
  {
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (student.apCourseCount >= 4 && acceptanceRate != null && acceptanceRate < 30) {
      score = 80 + Math.min(20, student.apCourseCount * 2);
      impact = 'positive';
      explanation = `Taking ${student.apCourseCount} AP/IB courses shows strong academic rigor for a selective school`;
    } else if (student.apCourseCount >= 4) {
      score = 75;
      impact = 'positive';
      explanation = `Your ${student.apCourseCount} AP/IB courses demonstrate strong course rigor`;
    } else if (student.apCourseCount > 0) {
      score = 55 + student.apCourseCount * 5;
      impact = 'neutral';
      explanation = `You have ${student.apCourseCount} AP/IB course${student.apCourseCount > 1 ? 's' : ''} — more can strengthen your profile`;
    } else {
      score = 50;
      impact = 'neutral';
      explanation = 'No AP/IB courses reported — consider adding some if available at your school';
    }

    factors.push({
      name: 'AP/IB Course Rigor',
      studentValue: student.apCourseCount,
      schoolValue: acceptanceRate != null ? `${Math.round(acceptanceRate)}% acceptance` : null,
      impact,
      weight: 0.13,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.13;
    totalWeight += 0.13;
  }

  // --- Factor 4: Extracurricular score (weight 0.10) ---
  {
    const ecScore = student.extracurricularScore;
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (ecScore >= 70) {
      score = 80 + Math.round((ecScore - 70) * (20 / 30)); // 80-100
      impact = 'positive';
      explanation = 'Your extracurricular activities are strong — leadership and commitment stand out';
    } else if (ecScore >= 40) {
      score = 50 + Math.round((ecScore - 40) * (30 / 30)); // 50-80
      impact = 'neutral';
      explanation = 'Your extracurricular involvement is solid — deepening a few activities could help';
    } else if (ecScore > 0) {
      score = 30 + Math.round(ecScore * (20 / 40)); // 30-50
      impact = 'negative';
      explanation = 'Your extracurricular profile is light — try to commit more deeply to a few activities';
    } else {
      score = 30;
      impact = 'neutral';
      explanation = 'No extracurricular data available';
    }

    factors.push({
      name: 'Extracurricular Activities',
      studentValue: ecScore > 0 ? ecScore : null,
      schoolValue: null,
      impact: ecScore === 0 ? 'neutral' : impact,
      weight: 0.10,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.10;
    totalWeight += 0.10;
  }

  // --- Factor 5: Acceptance rate context (weight 0.10) ---
  if (acceptanceRate != null) {
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (acceptanceRate < 15) {
      score = 30;
      impact = 'negative';
      explanation = `This school accepts fewer than 15% of applicants — highly selective, a reach for most students`;
    } else if (acceptanceRate < 30) {
      score = 50;
      impact = 'neutral';
      explanation = `This school accepts about ${Math.round(acceptanceRate)}% of applicants — selective but reachable with a strong profile`;
    } else if (acceptanceRate < 60) {
      score = 70;
      impact = 'neutral';
      explanation = `This school accepts about ${Math.round(acceptanceRate)}% of applicants — moderately competitive`;
    } else {
      score = 85;
      impact = 'positive';
      explanation = `This school accepts ${Math.round(acceptanceRate)}% of applicants — you have a good chance of getting in`;
    }

    factors.push({
      name: 'School Selectivity',
      studentValue: null,
      schoolValue: `${Math.round(acceptanceRate)}% acceptance rate`,
      impact,
      weight: 0.10,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.10;
    totalWeight += 0.10;
  }

  // Compute final dimension score
  const finalScore = totalWeight > 0 ? Math.round(totalWeightedScore / totalWeight) : 50;

  // Confidence
  const hasGpa = student.gpa != null && schoolGpaMid != null;
  const hasTest = satScore != null && school.sat25 != null;
  const confidence: DimensionScore['confidence'] = hasGpa && hasTest
    ? 'high'
    : hasGpa
      ? 'medium'
      : 'low';

  return {
    dimension: 'academic',
    score: clamp(finalScore, 0, 100),
    confidence,
    factors,
    label: labelForScore('Academic', finalScore),
    reason: factors.find(f => f.weight === 0.45)?.explanation,
  };
}

/**
 * Financial Fit — How affordable the school is for this student.
 */
function scoreFinancialFit(student: StudentFitProfile, school: School): DimensionScore {
  const factors: FitFactor[] = [];
  let totalWeightedScore = 0;
  let totalWeight = 0;

  // --- Factor 1: Net price vs. budget (weight 0.60) ---
  const incomeDollars = student.familyIncome ? INCOME_DOLLARS[student.familyIncome] : null;
  const netPrice = incomeDollars != null
    ? getNetPriceForIncome(school as any, incomeDollars)
    : (school.averageNetPrice ?? school.avg_net_price ?? 0);
  const budget = parseBudget(student.budgetPreference);
  const hasBracketData = incomeDollars != null
    && school.average_net_price_by_income != null
    && typeof school.average_net_price_by_income === 'object';

  if (netPrice > 0 && budget > 0) {
    const ratio = netPrice / budget;
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (ratio < 0.5) {
      score = 90 + Math.round((0.5 - ratio) * 20); // 90-100
      impact = 'positive';
      explanation = `The estimated net price ($${formatDollars(netPrice)}/yr) is well within your budget of $${formatDollars(budget)}/yr`;
    } else if (ratio <= 0.8) {
      score = 70 + Math.round((0.8 - ratio) * (20 / 0.3)); // 70-89
      impact = 'positive';
      explanation = `The estimated net price ($${formatDollars(netPrice)}/yr) fits comfortably in your budget of $${formatDollars(budget)}/yr`;
    } else if (ratio <= 1.0) {
      score = 50 + Math.round((1.0 - ratio) * (20 / 0.2)); // 50-69
      impact = 'neutral';
      explanation = `The estimated net price ($${formatDollars(netPrice)}/yr) is close to your budget of $${formatDollars(budget)}/yr — tight but possible`;
    } else {
      const overBudgetPct = Math.round((ratio - 1) * 100);
      score = Math.max(20, 49 - Math.round(overBudgetPct * 0.5));
      impact = 'negative';
      explanation = `The estimated net price ($${formatDollars(netPrice)}/yr) is about ${overBudgetPct}% over your budget of $${formatDollars(budget)}/yr`;
    }

    factors.push({
      name: 'Net Price vs. Your Budget',
      studentValue: `$${formatDollars(budget)}/yr`,
      schoolValue: `$${formatDollars(netPrice)}/yr`,
      impact,
      weight: 0.60,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.60;
    totalWeight += 0.60;
  }

  // --- Factor 2: Pell grant generosity (weight 0.25) ---
  const pellRate = (school as any).pell_grant_rate ?? null;
  if (pellRate != null && typeof pellRate === 'number') {
    const pellPct = pellRate > 1 ? pellRate : pellRate * 100; // Normalize to percentage
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (pellPct > 40 && student.familyIncome === 'low') {
      score = 90;
      impact = 'positive';
      explanation = `${Math.round(pellPct)}% of students receive Pell Grants — this school is generous with financial aid for families like yours`;
    } else if (pellPct > 40) {
      score = 75;
      impact = 'positive';
      explanation = `${Math.round(pellPct)}% of students receive Pell Grants — a sign of strong financial aid`;
    } else if (pellPct > 20) {
      score = 60;
      impact = 'neutral';
      explanation = `${Math.round(pellPct)}% of students receive Pell Grants — moderate financial aid availability`;
    } else {
      score = 40;
      impact = student.familyIncome === 'low' ? 'negative' : 'neutral';
      explanation = `Only ${Math.round(pellPct)}% of students receive Pell Grants — financial aid may be limited`;
    }

    factors.push({
      name: 'Financial Aid Generosity',
      studentValue: student.familyIncome,
      schoolValue: `${Math.round(pellPct)}% Pell Grant rate`,
      impact,
      weight: 0.25,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.25;
    totalWeight += 0.25;
  }

  // --- Factor 3: In-state tuition advantage (weight 0.15) ---
  const schoolState = school.stateCode ?? (school as any).state_code ?? (school as any).state ?? null;
  const schoolType = school.type ?? (school as any).school_type ?? null;
  if (student.homeState && schoolState) {
    const isInState = student.homeState.toUpperCase() === String(schoolState).toUpperCase();
    const isPublic = typeof schoolType === 'string' && schoolType.toLowerCase().includes('public');
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (isInState && isPublic) {
      score = 95;
      impact = 'positive';
      explanation = `You're in-state for this public school — you'll pay the lower in-state tuition rate`;
    } else if (isInState) {
      score = 70;
      impact = 'neutral';
      explanation = 'You\'re in-state, but this is a private school so tuition is the same for everyone';
    } else if (isPublic) {
      score = 40;
      impact = 'negative';
      explanation = 'You\'re out-of-state for this public school — expect to pay the higher out-of-state rate';
    } else {
      score = 60;
      impact = 'neutral';
      explanation = 'This is a private school — tuition is the same regardless of where you live';
    }

    factors.push({
      name: 'In-State Tuition Advantage',
      studentValue: student.homeState,
      schoolValue: `${schoolState} (${isPublic ? 'Public' : 'Private'})`,
      impact,
      weight: 0.15,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.15;
    totalWeight += 0.15;
  }

  const finalScore = totalWeight > 0 ? Math.round(totalWeightedScore / totalWeight) : 50;

  // Confidence
  const confidence: DimensionScore['confidence'] = hasBracketData
    ? 'high'
    : netPrice > 0
      ? 'medium'
      : 'low';

  return {
    dimension: 'financial',
    score: clamp(finalScore, 0, 100),
    confidence,
    factors,
    label: labelForScore('Financial', finalScore),
    reason: factors.find(f => f.weight === 0.60)?.explanation,
  };
}

/**
 * Culture Fit — Campus environment match (size, locale).
 */
function scoreCultureFit(student: StudentFitProfile, school: School): DimensionScore {
  const factors: FitFactor[] = [];

  const hasAnyPreference = student.preferredSize != null || student.preferredLocale != null;

  // If student has no preferences, return neutral
  if (!hasAnyPreference) {
    return {
      dimension: 'culture',
      score: 70,
      confidence: 'low',
      factors: [{
        name: 'Campus Preferences',
        studentValue: null,
        schoolValue: null,
        impact: 'neutral',
        weight: 1.0,
        explanation: 'You haven\'t set campus size or location preferences yet — add them to get personalized culture fit scores',
      }],
      label: 'Neutral Culture Fit',
      reason: 'No campus preferences set',
    };
  }

  let totalWeightedScore = 0;
  let totalWeight = 0;
  let hasSchoolData = false;

  // --- Factor 1: Campus size match (weight 0.50) ---
  if (student.preferredSize != null) {
    const schoolSize = parseSchoolSize(school.size);
    if (schoolSize != null) {
      hasSchoolData = true;
      const schoolCategory = sizeToCategory(schoolSize);
      const sizeMatch = categoriesMatch(student.preferredSize, schoolCategory);
      let score: number;
      let impact: FitFactor['impact'];
      let explanation: string;

      if (sizeMatch === 'exact') {
        score = 90;
        impact = 'positive';
        explanation = `This is a ${schoolCategory}-sized school (${formatDollars(schoolSize)} students) — exactly what you're looking for`;
      } else if (sizeMatch === 'adjacent') {
        score = 65;
        impact = 'neutral';
        explanation = `This is a ${schoolCategory}-sized school (${formatDollars(schoolSize)} students) — close to your ${student.preferredSize} preference`;
      } else {
        score = 40;
        impact = 'negative';
        explanation = `This is a ${schoolCategory}-sized school (${formatDollars(schoolSize)} students) — you prefer ${student.preferredSize}`;
      }

      factors.push({
        name: 'Campus Size',
        studentValue: student.preferredSize,
        schoolValue: `${schoolCategory} (${formatDollars(schoolSize)})`,
        impact,
        weight: 0.50,
        explanation,
      });
      totalWeightedScore += clamp(score, 0, 100) * 0.50;
      totalWeight += 0.50;
    }
  }

  // --- Factor 2: Locale match (weight 0.50) ---
  if (student.preferredLocale != null) {
    const schoolLocale = resolveLocale(school);
    if (schoolLocale != null) {
      hasSchoolData = true;
      const localeMatch = localesMatch(student.preferredLocale, schoolLocale);
      let score: number;
      let impact: FitFactor['impact'];
      let explanation: string;

      if (localeMatch === 'exact') {
        score = 90;
        impact = 'positive';
        explanation = `This school is in a ${schoolLocale} area — just what you want`;
      } else if (localeMatch === 'adjacent') {
        score = 70;
        impact = 'neutral';
        explanation = `This school is in a ${schoolLocale} area — close to your ${student.preferredLocale} preference`;
      } else {
        score = 40;
        impact = 'negative';
        explanation = `This school is in a ${schoolLocale} area — you prefer ${student.preferredLocale}`;
      }

      factors.push({
        name: 'Campus Location Type',
        studentValue: student.preferredLocale,
        schoolValue: schoolLocale,
        impact,
        weight: 0.50,
        explanation,
      });
      totalWeightedScore += clamp(score, 0, 100) * 0.50;
      totalWeight += 0.50;
    }
  }

  const finalScore = totalWeight > 0 ? Math.round(totalWeightedScore / totalWeight) : 70;

  const confidence: DimensionScore['confidence'] = hasAnyPreference && hasSchoolData
    ? 'high'
    : hasAnyPreference
      ? 'medium'
      : 'low';

  return {
    dimension: 'culture',
    score: clamp(finalScore, 0, 100),
    confidence,
    factors,
    label: labelForScore('Culture', finalScore),
    reason: factors[0]?.explanation,
  };
}

/**
 * Outcomes Fit — Graduation rates, earnings, and debt burden.
 */
function scoreOutcomesFit(student: StudentFitProfile, school: School): DimensionScore {
  const factors: FitFactor[] = [];
  let totalWeightedScore = 0;
  let totalWeight = 0;
  let metricsAvailable = 0;

  // --- Factor 1: Completion rate (weight 0.35) ---
  const gradRate = school.sixYearGraduationRate ?? school.fourYearGraduationRate ?? null;
  if (gradRate != null && gradRate > 0) {
    metricsAvailable++;
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (gradRate > 80) {
      score = 90 + Math.min(10, Math.round((gradRate - 80) * 0.5));
      impact = 'positive';
      explanation = `${Math.round(gradRate)}% of students graduate — that's excellent and means strong student support`;
    } else if (gradRate >= 60) {
      score = 70 + Math.round((gradRate - 60) * (20 / 20));
      impact = 'positive';
      explanation = `${Math.round(gradRate)}% of students graduate — that's a solid rate`;
    } else if (gradRate >= 40) {
      score = 50 + Math.round((gradRate - 40) * (20 / 20));
      impact = 'neutral';
      explanation = `${Math.round(gradRate)}% of students graduate — that's below average and worth noting`;
    } else {
      score = Math.max(20, Math.round(gradRate * 0.75));
      impact = 'negative';
      explanation = `Only ${Math.round(gradRate)}% of students graduate — a significant concern`;
    }

    factors.push({
      name: 'Graduation Rate',
      studentValue: null,
      schoolValue: `${Math.round(gradRate)}%`,
      impact,
      weight: 0.35,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.35;
    totalWeight += 0.35;
  }

  // --- Factor 2: Median earnings (weight 0.35) ---
  const earnings = getEarningsAfterYears(school as any, 10);
  if (earnings > 0) {
    metricsAvailable++;
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (earnings > 70_000) {
      score = 90 + Math.min(10, Math.round((earnings - 70_000) / 5_000));
      impact = 'positive';
      explanation = `Graduates earn about $${formatDollars(earnings)}/yr — well above the national average of $${formatDollars(EARNINGS_BENCHMARK)}/yr`;
    } else if (earnings >= 50_000) {
      score = 70 + Math.round((earnings - 50_000) * (20 / 20_000));
      impact = 'positive';
      explanation = `Graduates earn about $${formatDollars(earnings)}/yr — above the national average`;
    } else if (earnings >= 30_000) {
      score = 50 + Math.round((earnings - 30_000) * (20 / 20_000));
      impact = 'neutral';
      explanation = `Graduates earn about $${formatDollars(earnings)}/yr — around the national average of $${formatDollars(EARNINGS_BENCHMARK)}/yr`;
    } else {
      score = Math.max(20, 30 + Math.round((earnings / 30_000) * 20));
      impact = 'negative';
      explanation = `Graduates earn about $${formatDollars(earnings)}/yr — below the national average`;
    }

    factors.push({
      name: 'Graduate Earnings',
      studentValue: null,
      schoolValue: `$${formatDollars(earnings)}/yr`,
      impact,
      weight: 0.35,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.35;
    totalWeight += 0.35;
  }

  // --- Factor 3: Median debt (weight 0.30) ---
  const medianDebt = (school as any).median_debt_completers ?? null;
  if (medianDebt != null && typeof medianDebt === 'number' && medianDebt > 0) {
    metricsAvailable++;
    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (medianDebt < DEBT_LOW_MAX) {
      score = 90 + Math.round((DEBT_LOW_MAX - medianDebt) / 2_000);
      impact = 'positive';
      explanation = `The typical graduate owes about $${formatDollars(medianDebt)} — that's a low and manageable amount`;
    } else if (medianDebt <= DEBT_MODERATE_MAX) {
      const position = (medianDebt - DEBT_LOW_MAX) / (DEBT_MODERATE_MAX - DEBT_LOW_MAX);
      score = 70 + Math.round((1 - position) * 19);
      impact = 'neutral';
      explanation = `The typical graduate owes about $${formatDollars(medianDebt)} — moderate, about average for a 4-year degree`;
    } else {
      const overAmount = medianDebt - DEBT_MODERATE_MAX;
      score = Math.max(30, 69 - Math.round(overAmount / 1_000));
      impact = 'negative';
      explanation = `The typical graduate owes about $${formatDollars(medianDebt)} — higher than average, think carefully about borrowing`;
    }

    factors.push({
      name: 'Student Debt at Graduation',
      studentValue: null,
      schoolValue: `$${formatDollars(medianDebt)}`,
      impact,
      weight: 0.30,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.30;
    totalWeight += 0.30;
  }

  const finalScore = totalWeight > 0 ? Math.round(totalWeightedScore / totalWeight) : 50;

  const confidence: DimensionScore['confidence'] = metricsAvailable >= 3
    ? 'high'
    : metricsAvailable >= 2
      ? 'medium'
      : 'low';

  return {
    dimension: 'outcomes',
    score: clamp(finalScore, 0, 100),
    confidence,
    factors,
    label: labelForScore('Outcomes', finalScore),
    reason: factors[0]?.explanation,
  };
}

/**
 * Geographic Fit — Location, distance, and region alignment.
 */
function scoreGeographicFit(student: StudentFitProfile, school: School): DimensionScore {
  const factors: FitFactor[] = [];
  const schoolState = school.stateCode ?? (school as any).state_code ?? (school as any).state ?? null;

  const hasAnyPreference = student.homeState != null || student.preferredLocale != null;

  // If student has no geographic preferences, return neutral
  if (!hasAnyPreference) {
    return {
      dimension: 'geographic',
      score: 70,
      confidence: 'low',
      factors: [{
        name: 'Location Preferences',
        studentValue: null,
        schoolValue: null,
        impact: 'neutral',
        weight: 1.0,
        explanation: 'You haven\'t set a home state or location preference — add them for personalized geographic scoring',
      }],
      label: 'Neutral Geographic Fit',
      reason: 'No geographic preferences set',
    };
  }

  let totalWeightedScore = 0;
  let totalWeight = 0;

  // --- Factor 1: In-state / distance match (weight 0.40) ---
  if (student.homeState && schoolState) {
    const studentState = student.homeState.toUpperCase();
    const schState = String(schoolState).toUpperCase();
    const isInState = studentState === schState;
    const studentRegion = STATE_REGIONS[studentState];
    const schoolRegion = STATE_REGIONS[schState];
    const sameRegion = studentRegion != null && studentRegion === schoolRegion;

    let score: number;
    let impact: FitFactor['impact'];
    let explanation: string;

    if (isInState) {
      score = 90;
      impact = 'positive';
      explanation = `This school is in your home state (${schState}) — close to home and possibly cheaper if it's a public school`;
    } else if (sameRegion) {
      score = 70;
      impact = 'neutral';
      explanation = `This school is in the same region as your home state — not too far away`;
    } else {
      // Cross-country — adjust if maxDistance is set
      if (student.maxDistanceMiles != null && student.maxDistanceMiles < 500) {
        score = 35;
        impact = 'negative';
        explanation = `This school is in ${schState}, across the country from your home state (${studentState}) — farther than your ${student.maxDistanceMiles}-mile preference`;
      } else {
        score = 50;
        impact = 'neutral';
        explanation = `This school is in ${schState}, a different region from your home state (${studentState})`;
      }
    }

    factors.push({
      name: 'Distance from Home',
      studentValue: studentState,
      schoolValue: schState,
      impact,
      weight: 0.40,
      explanation,
    });
    totalWeightedScore += clamp(score, 0, 100) * 0.40;
    totalWeight += 0.40;
  }

  // --- Factor 2: Region preference (weight 0.30) ---
  if (student.homeState && schoolState) {
    const studentRegion = STATE_REGIONS[student.homeState.toUpperCase()];
    const schoolRegion = STATE_REGIONS[String(schoolState).toUpperCase()];

    if (studentRegion && schoolRegion) {
      let score: number;
      let impact: FitFactor['impact'];
      let explanation: string;

      if (studentRegion === schoolRegion) {
        score = 80;
        impact = 'positive';
        explanation = `Both you and this school are in the ${capitalize(studentRegion)} — familiar territory`;
      } else if (areAdjacentRegions(studentRegion, schoolRegion)) {
        score = 65;
        impact = 'neutral';
        explanation = `This school is in the ${capitalize(schoolRegion)}, a neighboring region to your ${capitalize(studentRegion)}`;
      } else {
        score = 45;
        impact = 'neutral';
        explanation = `This school is in the ${capitalize(schoolRegion)}, far from your ${capitalize(studentRegion)} home`;
      }

      factors.push({
        name: 'Region Match',
        studentValue: capitalize(studentRegion),
        schoolValue: capitalize(schoolRegion),
        impact,
        weight: 0.30,
        explanation,
      });
      totalWeightedScore += clamp(score, 0, 100) * 0.30;
      totalWeight += 0.30;
    }
  }

  // --- Factor 3: Locale alignment (weight 0.30) ---
  if (student.preferredLocale != null) {
    const schoolLocale = resolveLocale(school);
    if (schoolLocale != null) {
      const match = localesMatch(student.preferredLocale, schoolLocale);
      let score: number;
      let impact: FitFactor['impact'];
      let explanation: string;

      if (match === 'exact') {
        score = 85;
        impact = 'positive';
        explanation = `This school is in a ${schoolLocale} area — matches your preference`;
      } else if (match === 'adjacent') {
        score = 65;
        impact = 'neutral';
        explanation = `This school is in a ${schoolLocale} area — close to your ${student.preferredLocale} preference`;
      } else {
        score = 40;
        impact = 'negative';
        explanation = `This school is in a ${schoolLocale} area — you prefer ${student.preferredLocale}`;
      }

      factors.push({
        name: 'Urban/Rural Setting',
        studentValue: student.preferredLocale,
        schoolValue: schoolLocale,
        impact,
        weight: 0.30,
        explanation,
      });
      totalWeightedScore += clamp(score, 0, 100) * 0.30;
      totalWeight += 0.30;
    }
  }

  const finalScore = totalWeight > 0 ? Math.round(totalWeightedScore / totalWeight) : 70;

  const confidence: DimensionScore['confidence'] = student.homeState != null && schoolState != null
    ? 'high'
    : 'low';

  return {
    dimension: 'geographic',
    score: clamp(finalScore, 0, 100),
    confidence,
    factors,
    label: labelForScore('Geographic', finalScore),
    reason: factors[0]?.explanation,
  };
}

// ============================================
// Output Assembly Helpers
// ============================================

/**
 * Derive reach / match / safety from overall + academic scores.
 * Academic fit still dominates because it determines admission likelihood.
 */
function deriveClassification(
  overallScore: number,
  academicScore: number,
): 'reach' | 'match' | 'safety' {
  if (overallScore >= 70 && academicScore >= 65) return 'safety';
  if (overallScore >= 50 && academicScore >= 45) return 'match';
  return 'reach';
}

/**
 * Derive classification confidence from dimension confidence levels.
 */
function deriveClassificationConfidence(
  dimensions: DimensionScore[],
): 'high' | 'medium' | 'low' {
  const academic = dimensions.find(d => d.dimension === 'academic');
  const others = dimensions.filter(d => d.dimension !== 'academic');
  const othersHighCount = others.filter(d => d.confidence === 'high').length;

  if (academic?.confidence === 'high' && othersHighCount >= 2) return 'high';
  if (academic?.confidence === 'high' || academic?.confidence === 'medium') return 'medium';
  return 'low';
}

/**
 * Pick the top N factors with the given impact across all dimensions, sorted by weight.
 */
function pickTopFactors(
  dimensions: DimensionScore[],
  impact: FitFactor['impact'],
  count: number,
): FitFactor[] {
  return dimensions
    .flatMap(d => d.factors)
    .filter(f => f.impact === impact)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, count);
}

/**
 * Generate a one-sentence plain English summary.
 */
function generateSummary(
  classification: 'reach' | 'match' | 'safety',
  dimensions: DimensionScore[],
): string {
  const academic = dimensions.find(d => d.dimension === 'academic');
  const financial = dimensions.find(d => d.dimension === 'financial');
  const outcomes = dimensions.find(d => d.dimension === 'outcomes');

  // Find best and worst non-academic dimensions for color
  const nonAcademic = dimensions.filter(d => d.dimension !== 'academic');
  const best = nonAcademic.reduce((a, b) => (a.score >= b.score ? a : b), nonAcademic[0]);
  const worst = nonAcademic.reduce((a, b) => (a.score <= b.score ? a : b), nonAcademic[0]);

  const academicLabel = academic ? academic.label.toLowerCase() : 'unknown academic fit';

  switch (classification) {
    case 'safety':
      if (financial && financial.score >= 70) {
        return `Safety — your academics are strong for this school and it fits your budget`;
      }
      return `Safety — you're above the academic profile, making admission very likely`;

    case 'match':
      if (best && best.score >= 75) {
        return `Match — your academics align well, and the ${best.dimension} fit is a strong point`;
      }
      return `Match — your academic profile lines up with what this school is looking for`;

    case 'reach':
      if (worst && worst.dimension !== 'academic' && worst.score < 50) {
        return `Reach — your academics are below typical admits, and ${worst.dimension} fit is also a concern`;
      }
      if (best && best.score >= 70) {
        return `Reach — your academics are below typical admits, but the ${best.dimension} fit is a great match`;
      }
      return `Reach — your academic profile is below the typical admitted student at this school`;

    default:
      return `This school has ${academicLabel} for your profile`;
  }
}

// ============================================
// Internal Utility Helpers
// ============================================

/** Clamp a number between min and max. */
function clamp(value: number, min: number, max: number): number {
  if (!isFinite(value) || isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Safe midpoint of two optional numbers. */
function midpoint(a: number | null | undefined, b: number | null | undefined): number | null {
  if (a != null && b != null) return (a + b) / 2;
  if (a != null) return a;
  if (b != null) return b;
  return null;
}

/** Format a number to 2 decimal places (for GPA display). */
function fmt(n: number): string {
  return n.toFixed(2);
}

/** Format a dollar amount with commas (no decimal). */
function formatDollars(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** Capitalize first letter of a string. */
function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Generate a human-readable label from dimension name and score. */
function labelForScore(dimension: string, score: number): string {
  if (score >= 85) return `Strong ${dimension} Fit`;
  if (score >= 70) return `Good ${dimension} Fit`;
  if (score >= 55) return `Moderate ${dimension} Fit`;
  if (score >= 40) return `Weak ${dimension} Fit`;
  return `Poor ${dimension} Fit`;
}

/** Parse school.size which can be a number or a string like 'small'/'medium'/'large'. */
function parseSchoolSize(size: number | string | undefined | null): number | null {
  if (size == null) return null;
  if (typeof size === 'number') return size;
  const lower = String(size).toLowerCase().trim();
  if (lower === 'small') return 3_000;
  if (lower === 'medium') return 10_000;
  if (lower === 'large') return 25_000;
  const parsed = parseInt(lower, 10);
  return isNaN(parsed) ? null : parsed;
}

/** Convert enrollment count to size category. */
function sizeToCategory(enrollment: number): 'small' | 'medium' | 'large' {
  if (enrollment < SIZE_SMALL_MAX) return 'small';
  if (enrollment <= SIZE_MEDIUM_MAX) return 'medium';
  return 'large';
}

/** Check if two size categories match exactly, are adjacent, or are a full mismatch. */
function categoriesMatch(
  a: 'small' | 'medium' | 'large',
  b: 'small' | 'medium' | 'large',
): 'exact' | 'adjacent' | 'mismatch' {
  if (a === b) return 'exact';
  // small<->medium or medium<->large are adjacent
  if ((a === 'medium' || b === 'medium')) return 'adjacent';
  return 'mismatch'; // small <-> large
}

/** Resolve school locale from urbanType (Scorecard code) or string label. */
function resolveLocale(school: School): 'city' | 'suburb' | 'town' | 'rural' | null {
  const urbanType = school.urbanType ?? (school as any).urban_type ?? (school as any).locale ?? null;
  if (urbanType == null) return null;

  // Numeric Scorecard code
  const code = typeof urbanType === 'number' ? urbanType : parseInt(String(urbanType), 10);
  if (!isNaN(code) && LOCALE_MAP[code]) return LOCALE_MAP[code];

  // Already a string label
  const lower = String(urbanType).toLowerCase().trim();
  if (lower.includes('city') || lower.includes('urban')) return 'city';
  if (lower.includes('suburb')) return 'suburb';
  if (lower.includes('town')) return 'town';
  if (lower.includes('rural')) return 'rural';

  return null;
}

/** Check if two locale types match exactly, are adjacent, or are a far mismatch. */
function localesMatch(
  a: string,
  b: string,
): 'exact' | 'adjacent' | 'mismatch' {
  if (a === b) return 'exact';
  if (LOCALE_ADJACENCY[a]?.includes(b)) return 'adjacent';
  return 'mismatch';
}

/** Check if two US regions are adjacent. */
function areAdjacentRegions(a: string, b: string): boolean {
  const adjacency: Record<string, string[]> = {
    northeast: ['southeast', 'midwest'],
    southeast: ['northeast', 'midwest', 'southwest'],
    midwest: ['northeast', 'southeast', 'southwest', 'west'],
    southwest: ['southeast', 'midwest', 'west'],
    west: ['midwest', 'southwest'],
  };
  return adjacency[a]?.includes(b) ?? false;
}
