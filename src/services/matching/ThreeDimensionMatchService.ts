/**
 * Multi-Dimension Match Score Service
 * 
 * Calculates match score based on 5 dimensions with:
 * 1. Weighted scoring based on student priorities
 * 2. Deal-breaker logic (minimum thresholds)
 * 3. Confidence scores for missing data
 * 4. Multi-factor bucketing (not just average)
 * 5. Enhanced explainability with actionable insights
 * 
 * Dimensions:
 * 1. Admission Fit (0-100%) — How likely you are to get in
 * 2. Major Fit (0-100%)     — How well the school fits your major/career goals
 * 3. Financial Fit (0-100%) — How affordable it is
 * 4. Culture Fit (0-100%)   — Campus size, location, diversity alignment
 * 5. Outcomes Fit (0-100%)  — Graduation rate, earnings, debt-to-earnings ROI
 */

import type { StudentProfile, School } from './types/MatchingAlgorithm.types';
import { getAdmissionProbability, computePercentiles } from '../classification/utils/classificationHelpers';
import { calculateEnhancedProgramFit } from './scorers/enhancedProgramFit';
import { calculateEnhancedFinancialFit } from './scorers/enhancedFinancialFit';
import { getMajorPercentage, getMajorKey, getNetPriceForIncome, hasProgramData } from './utils/dataExtractors';

/**
 * Parse income/budget value that can be string or number
 */
function parseFinancialValue(value: string | number | undefined): number {
  if (!value) return 0;
  if (typeof value === 'number') return value;

  const str = String(value).toLowerCase().trim();

  if (str.includes('-')) {
    const [low, high] = str.split('-').map(v => {
      const num = parseInt(v.replace(/[^0-9]/g, ''));
      const multiplier = v.includes('k') ? 1000 : 1;
      return num * multiplier;
    });
    return (low + high) / 2;
  }

  const num = parseInt(str.replace(/[^0-9]/g, ''));
  const multiplier = str.includes('k') ? 1000 : 1;
  return num * multiplier;
}

export interface DimensionScore {
  score: number;           // 0-100%
  confidence: 'high' | 'medium' | 'low' | 'none';  // Data quality ('none' = no data available)
  reason: string;          // Why this score
  actionable?: string;     // What to improve
}

export interface EnhancedThreeDimensionMatchResult {
  // Individual dimension scores with confidence (5 dimensions)
  admissionFit: DimensionScore;
  majorFit: DimensionScore;
  financialFit: DimensionScore;
  cultureFit: DimensionScore;
  outcomesFit: DimensionScore;
  
  // Weighted average (based on student priorities)
  weightedScore: number;     // 0-100%
  averageScore: number;     // Simple average (for comparison)
  letterGrade: 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' | 'F';
  
  // Deal-breaker analysis
  dealBreakers: string[];    // Critical failures
  warnings: string[];       // Non-critical issues
  
  // Bucketing (multi-factor)
  bucket: 'safety' | 'match' | 'reach';
  bucketReason: string;
  bucketFactors: {
    average: number;
    weighted: number;
    minimums: number;       // Weakest dimension
    consistency: number;    // How consistent (100 - range)
  };
  
  // Weights used (for transparency)
  weights: {
    admission: number;
    major: number;
    financial: number;
    culture: number;
    outcomes: number;
  };
  
  // Breakdown for UI
  breakdown: {
    admissionFit: { score: number; percentage: number; label: string; confidence: string };
    majorFit: { score: number; percentage: number; label: string; confidence: string };
    financialFit: { score: number; percentage: number; label: string; confidence: string };
    cultureFit: { score: number; percentage: number; label: string; confidence: string };
    outcomesFit: { score: number; percentage: number; label: string; confidence: string };
  };
}

export class ThreeDimensionMatchService {
  /**
   * Calculate enhanced 3-dimension match score
   */
  static async calculateMatch(
    student: StudentProfile,
    school: School
  ): Promise<EnhancedThreeDimensionMatchResult> {
   try {
    // Calculate weights based on student priorities (5 dimensions)
    const weights = this.calculateWeights(student);

    // Check if school has real program data (vs null / [] placeholder)
    const schoolHasProgramData = hasProgramData(school);
    
    // 1. Admission Fit (0-100%)
    const admissionFit = this.calculateAdmissionFit(student, school);
    
    // 2. Major Fit (0-100%)
    const majorFit: DimensionScore = schoolHasProgramData
      ? await this.calculateMajorFit(student, school)
      : {
          score: student.major ? 30 : 50,
          confidence: 'none',
          reason: 'No program data available for this school'
        };
    
    // 3. Financial Fit (0-100%)
    const financialFit = this.calculateFinancialFit(student, school);

    // 4. Culture Fit (0-100%) — campus size, location, diversity, student-faculty ratio
    const cultureFit = this.calculateCultureFit(student, school);

    // 5. Outcomes Fit (0-100%) — graduation rate, earnings, debt-to-earnings
    const outcomesFit = this.calculateOutcomesFit(student, school);
    
    // NaN guards
    const admissionScore = isNaN(admissionFit.score) || !isFinite(admissionFit.score) ? 0 : admissionFit.score;
    const majorScore = isNaN(majorFit.score) || !isFinite(majorFit.score) ? 0 : majorFit.score;
    const financialScore = isNaN(financialFit.score) || !isFinite(financialFit.score) ? 0 : financialFit.score;
    const cultureScore = isNaN(cultureFit.score) || !isFinite(cultureFit.score) ? 0 : cultureFit.score;
    const outcomesScore = isNaN(outcomesFit.score) || !isFinite(outcomesFit.score) ? 0 : outcomesFit.score;

    // Module D: When program data is missing, keep 40% of major weight as a
    // penalty signal (when the student has a major) instead of fully zeroing it.
    let effectiveWeights = { ...weights };
    if (!schoolHasProgramData) {
      const majorPenaltyWeight = student.major ? weights.major * 0.4 : 0;
      const redistributable = weights.major - majorPenaltyWeight;
      const totalNonMajor = weights.admission + weights.financial + weights.culture + weights.outcomes;
      if (totalNonMajor > 0) {
        effectiveWeights.admission += redistributable * (weights.admission / totalNonMajor);
        effectiveWeights.financial += redistributable * (weights.financial / totalNonMajor);
        effectiveWeights.culture += redistributable * (weights.culture / totalNonMajor);
        effectiveWeights.outcomes += redistributable * (weights.outcomes / totalNonMajor);
      }
      effectiveWeights.major = majorPenaltyWeight;
    }
    
    const weightedScore = Math.round(
      admissionScore * effectiveWeights.admission +
      majorScore * effectiveWeights.major +
      financialScore * effectiveWeights.financial +
      cultureScore * effectiveWeights.culture +
      outcomesScore * effectiveWeights.outcomes
    );
    
    // Include major in averages when school has program data OR student has a major
    const includeMajorInAverages = schoolHasProgramData || !!student.major;
    const coreScores = includeMajorInAverages
      ? [admissionScore, majorScore, financialScore, cultureScore, outcomesScore]
      : [admissionScore, financialScore, cultureScore, outcomesScore];
    const averageScore = Math.round(coreScores.reduce((a, b) => a + b, 0) / coreScores.length);
    
    // Module G: Confidence discount — penalize schools where most dimensions lack data
    const confidenceLevels = [
      admissionFit.confidence, majorFit.confidence, financialFit.confidence,
      cultureFit.confidence, outcomesFit.confidence
    ];
    const noneCount = confidenceLevels.filter(c => c === 'none').length;
    const lowCount = confidenceLevels.filter(c => c === 'low').length;

    let confidenceDiscount = 1.0;
    if (noneCount >= 3) confidenceDiscount = 0.75;
    else if (noneCount >= 2) confidenceDiscount = 0.82;
    else if (noneCount === 1 && lowCount >= 1) confidenceDiscount = 0.88;
    else if (noneCount === 1) confidenceDiscount = 0.92;
    else if (lowCount >= 2) confidenceDiscount = 0.90;

    const discountedWeightedScore = Math.round(weightedScore * confidenceDiscount);
    const discountedAverageScore = Math.round(averageScore * confidenceDiscount);

    const finalWeightedScore = isNaN(discountedWeightedScore) || !isFinite(discountedWeightedScore) ? 0 : discountedWeightedScore;
    const finalAverageScore = isNaN(discountedAverageScore) || !isFinite(discountedAverageScore) ? 0 : discountedAverageScore;
    
    // Identify deal-breakers and warnings (still uses core 3 — culture/outcomes can't be deal-breakers)
    const dealBreakers = this.identifyDealBreakers(admissionFit, majorFit, financialFit, student);
    const warnings = this.identifyWarnings(admissionFit, majorFit, financialFit, student);
    
    // Bucket factors — use all available dimensions
    const bucketFactors = {
      average: finalAverageScore,
      weighted: finalWeightedScore,
      minimums: Math.min(...coreScores),
      consistency: 100 - (Math.max(...coreScores) - Math.min(...coreScores))
    };
    
    // Determine bucket with explainability
    const { bucket, bucketReason } = this.determineBucket(
      admissionFit,
      majorFit,
      financialFit,
      finalWeightedScore,
      finalAverageScore,
      bucketFactors,
      dealBreakers
    );
    
    const letterGrade = this.getLetterGrade(finalWeightedScore);
    
    return {
      admissionFit: { ...admissionFit, score: admissionScore },
      majorFit: { ...majorFit, score: majorScore },
      financialFit: { ...financialFit, score: financialScore },
      cultureFit: { ...cultureFit, score: cultureScore },
      outcomesFit: { ...outcomesFit, score: outcomesScore },
      weightedScore: finalWeightedScore,
      averageScore: finalAverageScore,
      letterGrade,
      dealBreakers,
      warnings,
      bucket,
      bucketReason,
      bucketFactors,
      weights: effectiveWeights,
      breakdown: {
        admissionFit: {
          score: admissionFit.score,
          percentage: admissionFit.score,
          label: this.getFitLabel(admissionFit.score, 'Admission'),
          confidence: admissionFit.confidence
        },
        majorFit: {
          score: majorFit.score,
          percentage: majorFit.score,
          label: this.getFitLabel(majorFit.score, 'Major'),
          confidence: majorFit.confidence
        },
        financialFit: {
          score: financialFit.score,
          percentage: financialFit.score,
          label: this.getFitLabel(financialFit.score, 'Financial'),
          confidence: financialFit.confidence
        },
        cultureFit: {
          score: cultureFit.score,
          percentage: cultureFit.score,
          label: this.getFitLabel(cultureFit.score, 'Culture'),
          confidence: cultureFit.confidence
        },
        outcomesFit: {
          score: outcomesFit.score,
          percentage: outcomesFit.score,
          label: this.getFitLabel(outcomesFit.score, 'Outcomes'),
          confidence: outcomesFit.confidence
        }
      }
    };
   } catch (err) {
    console.error(`⚠️ calculateMatch failed for school "${school?.name ?? 'unknown'}":`, err);
    const fallback: DimensionScore = { score: 0, confidence: 'low', reason: 'Scoring error' };
    return {
      admissionFit: fallback,
      majorFit: fallback,
      financialFit: fallback,
      cultureFit: fallback,
      outcomesFit: fallback,
      weightedScore: 0,
      averageScore: 0,
      letterGrade: 'F',
      dealBreakers: [],
      warnings: ['Scoring error — this school could not be fully evaluated'],
      bucket: 'match',
      bucketReason: 'Default bucket (scoring error)',
      bucketFactors: { average: 0, weighted: 0, minimums: 0, consistency: 100 },
      weights: { admission: 0.25, major: 0.25, financial: 0.25, culture: 0.13, outcomes: 0.12 },
      breakdown: {
        admissionFit: { score: 0, percentage: 0, label: 'Unknown', confidence: 'low' },
        majorFit: { score: 0, percentage: 0, label: 'Unknown', confidence: 'low' },
        financialFit: { score: 0, percentage: 0, label: 'Unknown', confidence: 'low' },
        cultureFit: { score: 0, percentage: 0, label: 'Unknown', confidence: 'low' },
        outcomesFit: { score: 0, percentage: 0, label: 'Unknown', confidence: 'low' },
      },
    };
   }
  }
  
  /**
   * Calculate weights based on student priorities (5 dimensions)
   */
  private static calculateWeights(student: StudentProfile): {
    admission: number;
    major: number;
    financial: number;
    culture: number;
    outcomes: number;
  } {
    // Default: Core 3 still dominate; culture & outcomes are secondary
    let weights = {
      admission: 0.25,
      major: 0.25,
      financial: 0.25,
      culture: 0.13,
      outcomes: 0.12,
    };
    
    const familyIncome = parseFinancialValue(student.familyIncome);
    const budget = parseFinancialValue(student.budget);
    const hasMajor = !!student.major;
    const careerEarningsGoal = student.careerEarningsGoal || 0;
    const hasLocationPref = !!(student.locationPreference || student.location_preference);
    const hasSizePref = !!(student.preferredSize || student.schoolSizePreference || student.school_size_preference);
    
    // Low-income: Financial matters more
    if (familyIncome > 0 && familyIncome < 48000) {
      weights.financial = 0.40;
      weights.admission = 0.22;
      weights.major = 0.18;
      weights.culture = 0.10;
      weights.outcomes = 0.10;
    }
    
    // High career goals: Major and outcomes matter more
    if (careerEarningsGoal > 100000) {
      weights.major = 0.35;
      weights.outcomes = 0.20;
      weights.admission = 0.20;
      weights.financial = 0.15;
      weights.culture = 0.10;
    }
    
    // Undecided major: Major matters less, culture and outcomes fill the gap
    if (!hasMajor) {
      weights.major = 0.10;
      weights.admission = 0.30;
      weights.financial = 0.30;
      weights.culture = 0.15;
      weights.outcomes = 0.15;
    }
    
    // Strict budget: Financial matters more
    if (budget > 0 && budget < 30000) {
      weights.financial = Math.max(weights.financial, 0.40);
    }
    
    // Strong campus preferences: Culture matters more
    if (hasLocationPref && hasSizePref) {
      weights.culture = Math.max(weights.culture, 0.18);
    }
    
    // Normalize to ensure sum = 1
    const sum = weights.admission + weights.major + weights.financial + weights.culture + weights.outcomes;
    weights.admission /= sum;
    weights.major /= sum;
    weights.financial /= sum;
    weights.culture /= sum;
    weights.outcomes /= sum;
    
    return weights;
  }
  
  /**
   * Calculate Admission Fit with confidence and explainability
   */
  private static calculateAdmissionFit(
    student: StudentProfile,
    school: School
  ): DimensionScore {
    // Module C: Early-return when school has NO real admissions data.
    // Without acceptance_rate or SAT/GPA ranges, the system would fabricate
    // ranges from a default 50% acceptance rate and inflate the probability.
    const hasRealAdmissionData = !!(
      (school as any).acceptance_rate ||
      (school as any).acceptanceRate ||
      (school as any).ar ||
      school.sat25 || school.sat75 ||
      school.gpa25 || school.gpa75 ||
      (school as any).sat_25th || (school as any).sat_75th ||
      (school as any).gpa_25th || (school as any).gpa_75th
    );

    if (!hasRealAdmissionData) {
      return {
        score: 45, // Below-neutral: unknown selectivity should not be assumed easy
        confidence: 'none',
        reason: 'No admission data available for this school',
        actionable: 'Research this school directly for admission requirements'
      };
    }

    const admissionProbability = getAdmissionProbability(student, school);
    // Guard against NaN/undefined
    const score = isNaN(admissionProbability) || !isFinite(admissionProbability) 
      ? 0 
      : Math.round(admissionProbability);
    
    // Calculate confidence
    const hasGpa = !!(student.gpa || (student.gpa_min && student.gpa_max));
    const hasTestScore = !!(student.satScore || student.actScore || 
                           (student.sat_min && student.sat_max));
    const hasSchoolData = !!(school.acceptance_rate && 
                             (school.sat25 || school.gpa25));
    
    let confidence: 'high' | 'medium' | 'low' = 'high';
    if (!hasGpa || !hasTestScore) confidence = 'medium';
    if (!hasSchoolData) confidence = 'low';
    
    // Generate reason
    const percentiles = computePercentiles(student, school);
    const percentile = percentiles.overallPercentile;
    
    let reason = '';
    let actionable: string | undefined;
    
    if (score >= 75) {
      reason = `Above 75th percentile - very competitive applicant`;
    } else if (score >= 50) {
      reason = `At ${percentile}th percentile - competitive applicant`;
    } else if (score >= 30) {
      reason = `Below 50th percentile - challenging admission`;
      actionable = `Consider improving test scores or GPA to increase chances`;
    } else {
      reason = `Below 25th percentile - very challenging admission`;
      actionable = `This is a reach school. Consider test prep or GPA improvement`;
    }
    
    return { score, confidence, reason, actionable };
  }
  
  /**
   * Calculate Major Fit with confidence and explainability
   */
  private static async calculateMajorFit(
    student: StudentProfile,
    school: School
  ): Promise<DimensionScore> {
    if (!student.major) {
      return {
        score: 50, // Neutral score for undecided
        confidence: 'high',
        reason: 'No major selected - neutral score',
        actionable: 'Select a major to see program-specific fit'
      };
    }
    
    const programFitPoints = await calculateEnhancedProgramFit(student, school);
    // Guard against NaN/undefined
    const points = isNaN(programFitPoints) || !isFinite(programFitPoints) ? 0 : programFitPoints;
    const score = Math.round((points / 20) * 100);
    
    // Calculate confidence
    const majorKey = getMajorKey(student.major);
    const hasProgramData = !!(school.programs && typeof school.programs === 'object');
    const majorPercentage = hasProgramData ? getMajorPercentage(school, majorKey) : 0;
    
    let confidence: 'high' | 'medium' | 'low' = 'high';
    if (!hasProgramData) confidence = 'low';
    else if (majorPercentage === 0 && score === 0) confidence = 'medium'; // Might be real 0 or missing
    
    // Generate reason
    const major = Array.isArray(student.major) ? student.major[0] : student.major;
    let reason = '';
    let actionable: string | undefined;
    
    if (score === 0) {
      reason = `Program "${major}" not offered at this school`;
      actionable = `Consider schools that offer ${major} or explore related programs`;
    } else if (score < 30) {
      const pct = (majorPercentage * 100).toFixed(1);
      reason = `Program offered but low enrollment (${pct}% of students)`;
      actionable = `Verify program strength and career outcomes for ${major}`;
    } else if (score < 50) {
      const pct = (majorPercentage * 100).toFixed(1);
      reason = `Program offered with moderate enrollment (${pct}% of students)`;
    } else {
      const pct = (majorPercentage * 100).toFixed(1);
      reason = `Strong program with ${pct}% enrollment`;
    }
    
    return { score, confidence, reason, actionable };
  }
  
  /**
   * Calculate Financial Fit with confidence and explainability
   */
  private static calculateFinancialFit(
    student: StudentProfile,
    school: School
  ): DimensionScore {
    const financialFitPoints = calculateEnhancedFinancialFit(student, school);
    // Guard against NaN/undefined
    const points = isNaN(financialFitPoints) || !isFinite(financialFitPoints) ? 0 : financialFitPoints;
    const score = Math.round((points / 25) * 100);
    
    // Calculate confidence
    const familyIncome = parseFinancialValue(student.familyIncome);
    const budget = parseFinancialValue(student.budget);
    const hasIncomeData = familyIncome > 0;
    const hasBudgetData = budget > 0;
    const hasPricingData = !!(school.average_net_price_by_income || 
                             school.tuition_in_state || school.tuition_out_of_state);
    
    let confidence: 'high' | 'medium' | 'low' = 'high';
    if (!hasIncomeData || !hasBudgetData) confidence = 'medium';
    if (!hasPricingData) confidence = 'low';
    
    // Generate reason
    const netPrice = getNetPriceForIncome(school, familyIncome);
    let reason = '';
    let actionable: string | undefined;
    
    if (budget === 0) {
      reason = 'No budget information provided';
      actionable = 'Add budget information for accurate affordability assessment';
    } else if (score < 30) {
      const overBudget = netPrice - budget;
      reason = `Over budget by $${Math.round(overBudget).toLocaleString()} per year`;
      actionable = `Consider financial aid, scholarships, or more affordable options`;
    } else if (score < 50) {
      reason = `Slightly over budget - may require financial aid`;
      actionable = `Explore financial aid options and scholarship opportunities`;
    } else if (score < 75) {
      const underBudget = budget - netPrice;
      reason = `Within budget with $${Math.round(underBudget).toLocaleString()} remaining per year`;
    } else {
      const underBudget = budget - netPrice;
      reason = `Well within budget with $${Math.round(underBudget).toLocaleString()} remaining per year`;
    }
    
    return { score, confidence, reason, actionable };
  }
  
  /**
   * Identify deal-breakers (critical failures)
   */
  private static identifyDealBreakers(
    admissionFit: DimensionScore,
    majorFit: DimensionScore,
    financialFit: DimensionScore,
    student: StudentProfile
  ): string[] {
    const dealBreakers: string[] = [];
    
    // Major is critical if student has selected one AND we have actual data
    // confirming the program is not offered (confidence !== 'none').
    if (student.major && majorFit.score === 0 && majorFit.confidence !== 'none') {
      dealBreakers.push('Program not offered');
    }
    
    // Financial is critical if student has strict budget
    const budget = parseFinancialValue(student.budget);
    if (budget > 0 && financialFit.score < 20 && budget < 30000) {
      dealBreakers.push('Unaffordable (over budget)');
    }
    
    // Admission is critical if very low
    if (admissionFit.score < 10) {
      dealBreakers.push('Very low admission probability (<10%)');
    }
    
    return dealBreakers;
  }
  
  /**
   * Identify warnings (non-critical issues)
   */
  private static identifyWarnings(
    admissionFit: DimensionScore,
    majorFit: DimensionScore,
    financialFit: DimensionScore,
    student: StudentProfile
  ): string[] {
    const warnings: string[] = [];
    
    if (admissionFit.score < 30 && admissionFit.score >= 10) {
      warnings.push('Low admission probability');
    }
    
    if (majorFit.score < 30 && majorFit.score > 0) {
      warnings.push('Weak program fit');
    }
    
    const budget = parseFinancialValue(student.budget);
    if (budget > 0 && financialFit.score < 50 && financialFit.score >= 20) {
      warnings.push('Financial stretch');
    }
    
    // Low confidence warnings
    if (admissionFit.confidence === 'low') {
      warnings.push('Limited admission data available');
    }
    if (majorFit.confidence === 'low') {
      warnings.push('Limited program data available');
    }
    if (financialFit.confidence === 'low') {
      warnings.push('Limited financial data available');
    }
    
    return warnings;
  }
  
  /**
   * Determine bucket with multi-factor analysis
   */
  private static determineBucket(
    admissionFit: DimensionScore,
    majorFit: DimensionScore,
    financialFit: DimensionScore,
    weightedScore: number,
    averageScore: number,
    bucketFactors: { average: number; weighted: number; minimums: number; consistency: number },
    dealBreakers: string[]
  ): {
    bucket: 'safety' | 'match' | 'reach';
    bucketReason: string;
  } {
    // Deal-breakers automatically make it Reach
    if (dealBreakers.length > 0) {
      return {
        bucket: 'reach',
        bucketReason: `Deal-breaker: ${dealBreakers.join(', ')}`
      };
    }
    
    const { average, minimums, consistency } = bucketFactors;
    
    // Safety: High average AND reasonable minimum (relaxed from 60 to 50)
    // Consistency threshold relaxed from 70 to 50
    if (average >= 70 && minimums >= 50 && consistency >= 50) {
      return {
        bucket: 'safety',
        bucketReason: 'Strong across all dimensions with consistent performance'
      };
    }
    
    // Reach: Low average OR very low minimum OR very inconsistent
    if (average < 45 || minimums < 25 || consistency < 30) {
      const reasons: string[] = [];
      if (average < 45) reasons.push('low average score');
      if (minimums < 25) reasons.push('weak dimension');
      if (consistency < 30) reasons.push('inconsistent fit');
      
      return {
        bucket: 'reach',
        bucketReason: `Challenging fit: ${reasons.join(', ')}`
      };
    }
    
    // Match: Everything else
    const strengths: string[] = [];
    if (admissionFit.score >= 75) strengths.push('admission');
    if (majorFit.score >= 75) strengths.push('major');
    if (financialFit.score >= 75) strengths.push('financial');
    
    if (strengths.length >= 2) {
      return {
        bucket: 'match',
        bucketReason: `Strong in ${strengths.join(' and ')} - balanced fit`
      };
    }
    
    return {
      bucket: 'match',
      bucketReason: 'Moderate fit across dimensions'
    };
  }
  
  // ====================================================================
  // Culture Fit — campus size, urbanity, geographic, diversity
  // ====================================================================
  
  /**
   * Calculate Culture Fit (0-100) with confidence and explainability.
   *
   * Sub-factors (equal 25-point slices):
   *  1. Campus size match        (25 pts)
   *  2. Location/urbanity match  (25 pts)
   *  3. Geographic proximity     (25 pts)  — in-state or same region
   *  4. Diversity / first-gen    (25 pts)
   */
  private static calculateCultureFit(
    student: StudentProfile,
    school: School
  ): DimensionScore {
    let score = 0;
    let dataPoints = 0;
    const reasons: string[] = [];

    // --- 1. Campus size match (25 pts) ---
    const preferredSize = student.preferredSize || student.schoolSizePreference || student.school_size_preference;
    const schoolSize = (school as any).size;

    if (preferredSize && schoolSize) {
      dataPoints++;
      const sizeNorm = typeof schoolSize === 'string' ? schoolSize.toLowerCase() : '';
      const prefNorm = typeof preferredSize === 'string' ? preferredSize.toLowerCase() : '';

      if (sizeNorm === prefNorm) {
        score += 25; // Perfect match
        reasons.push(`Campus size matches your preference (${prefNorm})`);
      } else if (
        (prefNorm === 'medium') || // Medium-pref students tolerate all sizes
        (prefNorm === 'small' && sizeNorm === 'medium') ||
        (prefNorm === 'large' && sizeNorm === 'medium')
      ) {
        score += 15; // Close match
      } else {
        score += 5; // Mismatch
        reasons.push(`Campus size (${sizeNorm}) differs from your preference (${prefNorm})`);
      }
    } else {
      score += 15; // Neutral when no preference
    }

    // --- 2. Location/urbanity match (25 pts) ---
    const locPref = student.locationPreference || student.location_preference;
    const schoolLocale = (school as any).locale || (school as any).urban_type || '';

    if (locPref && schoolLocale) {
      dataPoints++;
      // Scorecard locale codes: 11-13 = City, 21-23 = Suburb, 31-33 = Town, 41-43 = Rural
      const localeNum = parseInt(String(schoolLocale));
      let schoolUrbanity = 'unknown';
      if (!isNaN(localeNum)) {
        if (localeNum <= 13) schoolUrbanity = 'urban';
        else if (localeNum <= 23) schoolUrbanity = 'suburban';
        else if (localeNum <= 33) schoolUrbanity = 'suburban'; // Towns ≈ suburban
        else schoolUrbanity = 'rural';
      } else {
        schoolUrbanity = String(schoolLocale).toLowerCase();
      }

      if (schoolUrbanity === locPref) {
        score += 25;
        reasons.push(`${schoolUrbanity.charAt(0).toUpperCase() + schoolUrbanity.slice(1)} location matches your preference`);
      } else if (
        (locPref === 'suburban' && (schoolUrbanity === 'urban' || schoolUrbanity === 'rural')) ||
        (schoolUrbanity === 'suburban')
      ) {
        score += 15; // Suburban is a reasonable middle ground
      } else {
        score += 5;
      }
    } else {
      score += 15; // Neutral
    }

    // --- 3. Geographic proximity (25 pts) ---
    const studentState = (student.homeState || student.state || '').toUpperCase();
    const schoolState = ((school as any).stateCode || (school as any).state_code || (school as any).state || '').toUpperCase();

    if (studentState && schoolState) {
      dataPoints++;
      if (studentState === schoolState) {
        score += 25; // In-state
        reasons.push('In-state school');
      } else {
        // Same region gets partial credit
        const REGIONS: Record<string, string[]> = {
          northeast: ['CT','DE','MA','MD','ME','NH','NJ','NY','PA','RI','VT','DC'],
          southeast: ['AL','AR','FL','GA','KY','LA','MS','NC','SC','TN','VA','WV'],
          midwest: ['IA','IL','IN','KS','MI','MN','MO','ND','NE','OH','SD','WI'],
          west: ['AK','AZ','CA','CO','HI','ID','MT','NM','NV','OR','UT','WA','WY'],
          southwest: ['OK','TX'],
        };
        const studentRegion = Object.entries(REGIONS).find(([, states]) => states.includes(studentState))?.[0];
        const schoolRegion = Object.entries(REGIONS).find(([, states]) => states.includes(schoolState))?.[0];

        if (studentRegion && studentRegion === schoolRegion) {
          score += 15; // Same region
        } else {
          score += 8; // Different region
        }
      }
    } else {
      score += 15; // Neutral
    }

    // --- 4. Diversity / first-gen alignment (25 pts) ---
    const firstGen = student.firstGeneration || student.firstGen || student.first_generation;
    const schoolFirstGenShare = (school as any).first_generation_share;
    const schoolPellRate = (school as any).pell_grant_rate;

    if (firstGen && (schoolFirstGenShare || schoolPellRate)) {
      dataPoints++;
      // First-gen students benefit from schools with strong first-gen/Pell populations
      const fgShare = schoolFirstGenShare || 0;
      const pellRate = schoolPellRate || 0;
      const supportScore = (fgShare + pellRate) / 2; // 0-1 scale

      if (supportScore >= 0.30) {
        score += 25;
        reasons.push(`Strong first-generation student support (${Math.round(fgShare * 100)}% first-gen)`);
      } else if (supportScore >= 0.15) {
        score += 18;
      } else {
        score += 10;
        reasons.push('Lower first-generation representation');
      }
    } else if (!firstGen) {
      // Non-first-gen: give moderate score (this dimension is less relevant)
      score += 18;
    } else {
      score += 15; // Neutral — no data
    }

    // Confidence
    let confidence: 'high' | 'medium' | 'low' | 'none' = 'none';
    if (dataPoints >= 3) confidence = 'high';
    else if (dataPoints >= 2) confidence = 'medium';
    else if (dataPoints >= 1) confidence = 'low';

    const reason = reasons.length > 0 ? reasons.join('. ') : 'Limited culture fit data available';

    return { score, confidence, reason };
  }

  // ====================================================================
  // Outcomes Fit — graduation rate, earnings, debt-to-earnings
  // ====================================================================

  /**
   * Calculate Outcomes Fit (0-100) with confidence and explainability.
   *
   * Sub-factors:
   *  1. Graduation rate vs national avg        (35 pts)
   *  2. Earnings vs student's career goal      (35 pts)
   *  3. Debt-to-earnings ratio                 (30 pts)
   */
  private static calculateOutcomesFit(
    student: StudentProfile,
    school: School
  ): DimensionScore {
    let score = 0;
    let dataPoints = 0;
    const reasons: string[] = [];

    // National averages for context
    const NATIONAL_AVG_GRAD_RATE = 0.63; // 63% six-year graduation rate
    const NATIONAL_AVG_EARNINGS = 48000;  // Median 6-year post-enrollment earnings
    const GOOD_DEBT_TO_EARNINGS = 0.10;   // 10% of annual earnings
    const BAD_DEBT_TO_EARNINGS = 0.20;    // 20% of annual earnings

    // --- 1. Graduation rate (35 pts) ---
    const gradRate = (school as any).six_year_graduation_rate ??
      ((school as any).sixYearGraduationRate ? (school as any).sixYearGraduationRate / 100 : null) ??
      (school as any).four_year_graduation_rate ??
      ((school as any).fourYearGraduationRate ? (school as any).fourYearGraduationRate / 100 : null);

    if (gradRate != null && gradRate > 0) {
      dataPoints++;
      const rate = gradRate > 1 ? gradRate / 100 : gradRate; // Normalize to 0-1

      if (rate >= 0.85) {
        score += 35;
        reasons.push(`Excellent graduation rate (${Math.round(rate * 100)}%)`);
      } else if (rate >= 0.70) {
        score += 28;
        reasons.push(`Strong graduation rate (${Math.round(rate * 100)}%)`);
      } else if (rate >= NATIONAL_AVG_GRAD_RATE) {
        score += 20;
        reasons.push(`Above-average graduation rate (${Math.round(rate * 100)}%)`);
      } else if (rate >= 0.45) {
        score += 12;
        reasons.push(`Below-average graduation rate (${Math.round(rate * 100)}%)`);
      } else {
        score += 5;
        reasons.push(`Low graduation rate (${Math.round(rate * 100)}%) — investigate retention support`);
      }
    } else {
      score += 18; // Neutral when no data
    }

    // --- 2. Earnings vs career goal (35 pts) ---
    const medianEarnings = (school as any).median_earnings_6_yrs ??
      (school as any).median_earnings_8_yrs ??
      (school as any).median_earnings_10_yrs;
    const careerGoal = student.careerEarningsGoal || 0;

    if (medianEarnings && medianEarnings > 0) {
      dataPoints++;

      if (careerGoal > 0) {
        // Compare to student's career earnings goal
        const ratio = medianEarnings / careerGoal;
        if (ratio >= 0.8) {
          score += 35;
          reasons.push(`Median earnings ($${medianEarnings.toLocaleString()}) align well with your career goal`);
        } else if (ratio >= 0.6) {
          score += 25;
        } else if (ratio >= 0.4) {
          score += 15;
          reasons.push(`Median earnings ($${medianEarnings.toLocaleString()}) below your career goal`);
        } else {
          score += 8;
        }
      } else {
        // No career goal — compare to national average
        if (medianEarnings >= NATIONAL_AVG_EARNINGS * 1.3) {
          score += 35;
          reasons.push(`High post-graduation earnings ($${medianEarnings.toLocaleString()})`);
        } else if (medianEarnings >= NATIONAL_AVG_EARNINGS) {
          score += 25;
        } else if (medianEarnings >= NATIONAL_AVG_EARNINGS * 0.7) {
          score += 15;
        } else {
          score += 8;
          reasons.push(`Below-average post-graduation earnings ($${medianEarnings.toLocaleString()})`);
        }
      }
    } else {
      score += 18; // Neutral
    }

    // --- 3. Debt-to-earnings ratio (30 pts) ---
    const medianDebt = (school as any).median_debt_completers;

    if (medianDebt && medianDebt > 0 && medianEarnings && medianEarnings > 0) {
      dataPoints++;
      // Annual debt payment ≈ debt / 10 (standard 10-year repayment)
      const annualPayment = medianDebt / 10;
      const debtToEarnings = annualPayment / medianEarnings;

      if (debtToEarnings <= GOOD_DEBT_TO_EARNINGS) {
        score += 30;
        reasons.push(`Low debt-to-earnings ratio (${Math.round(debtToEarnings * 100)}%)`);
      } else if (debtToEarnings <= 0.15) {
        score += 22;
      } else if (debtToEarnings <= BAD_DEBT_TO_EARNINGS) {
        score += 14;
        reasons.push(`Moderate debt burden (${Math.round(debtToEarnings * 100)}% of earnings)`);
      } else {
        score += 5;
        reasons.push(`High debt-to-earnings ratio (${Math.round(debtToEarnings * 100)}%) — consider ROI carefully`);
      }
    } else {
      score += 15; // Neutral
    }

    // Confidence
    let confidence: 'high' | 'medium' | 'low' | 'none' = 'none';
    if (dataPoints >= 3) confidence = 'high';
    else if (dataPoints >= 2) confidence = 'medium';
    else if (dataPoints >= 1) confidence = 'low';

    const reason = reasons.length > 0 ? reasons.join('. ') : 'Limited outcomes data available';

    return { score, confidence, reason };
  }
  
  /**
   * Get letter grade from weighted score
   */
  private static getLetterGrade(score: number): 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 90) return 'A+';
    if (score >= 80) return 'A';
    if (score >= 70) return 'B+';
    if (score >= 60) return 'B';
    if (score >= 50) return 'C';
    if (score >= 40) return 'D';
    return 'F';
  }
  
  /**
   * Get fit label
   */
  private static getFitLabel(score: number, dimension: string): string {
    if (score >= 75) return `${dimension}: Excellent`;
    if (score >= 50) return `${dimension}: Good`;
    if (score >= 25) return `${dimension}: Fair`;
    return `${dimension}: Poor`;
  }
}
