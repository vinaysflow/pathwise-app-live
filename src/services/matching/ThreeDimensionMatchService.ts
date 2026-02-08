/**
 * Enhanced Three-Dimension Match Score Service
 * 
 * Calculates match score based on 3 core dimensions with:
 * 1. Weighted scoring based on student priorities
 * 2. Deal-breaker logic (minimum thresholds)
 * 3. Confidence scores for missing data
 * 4. Multi-factor bucketing (not just average)
 * 5. Enhanced explainability with actionable insights
 * 
 * Dimensions:
 * 1. Admission Fit (0-100%) - How likely you are to get in
 * 2. Major Fit (0-100%) - How well the school fits your major/career goals
 * 3. Financial Fit (0-100%) - How affordable it is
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
  // Individual dimension scores with confidence
  admissionFit: DimensionScore;
  majorFit: DimensionScore;
  financialFit: DimensionScore;
  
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
  };
  
  // Breakdown for UI
  breakdown: {
    admissionFit: { score: number; percentage: number; label: string; confidence: string };
    majorFit: { score: number; percentage: number; label: string; confidence: string };
    financialFit: { score: number; percentage: number; label: string; confidence: string };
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
    // Calculate weights based on student priorities
    const weights = this.calculateWeights(student);

    // Check if school has real program data (vs null / [] placeholder)
    const schoolHasProgramData = hasProgramData(school);
    
    // 1. Admission Fit (0-100%)
    const admissionFit = this.calculateAdmissionFit(student, school);
    
    // 2. Major Fit (0-100%)
    // Skip the expensive major-fit calculation when the school has no program
    // data — we cannot distinguish "program not offered" from "data missing",
    // so assign a neutral score with confidence 'none'.
    // Module D: When program data is missing and student HAS a major, penalize
    // (score 30) instead of staying neutral (score 50). If the student hasn't
    // selected a major, remain neutral since there's nothing to penalize against.
    const majorFit: DimensionScore = schoolHasProgramData
      ? await this.calculateMajorFit(student, school)
      : {
          score: student.major ? 30 : 50,
          confidence: 'none',
          reason: 'No program data available for this school'
        };
    
    // 3. Financial Fit (0-100%)
    const financialFit = this.calculateFinancialFit(student, school);
    
    // Calculate weighted and average scores with NaN guards
    const admissionScore = isNaN(admissionFit.score) || !isFinite(admissionFit.score) ? 0 : admissionFit.score;
    const majorScore = isNaN(majorFit.score) || !isFinite(majorFit.score) ? 0 : majorFit.score;
    const financialScore = isNaN(financialFit.score) || !isFinite(financialFit.score) ? 0 : financialFit.score;

    // Module D: When program data is missing, keep 40% of major weight as a
    // penalty signal (when the student has a major) instead of fully zeroing it.
    // This ensures the student's interest is reflected in the score.
    let effectiveWeights = weights;
    if (!schoolHasProgramData) {
      const majorPenaltyWeight = student.major ? weights.major * 0.4 : 0;
      const redistributable = weights.major - majorPenaltyWeight;
      const totalNonMajor = weights.admission + weights.financial;
      effectiveWeights = {
        admission: weights.admission + (totalNonMajor > 0 ? redistributable * (weights.admission / totalNonMajor) : redistributable / 2),
        major: majorPenaltyWeight,
        financial: weights.financial + (totalNonMajor > 0 ? redistributable * (weights.financial / totalNonMajor) : redistributable / 2),
      };
    }
    
    const weightedScore = Math.round(
      admissionScore * effectiveWeights.admission +
      majorScore * effectiveWeights.major +
      financialScore * effectiveWeights.financial
    );
    
    // Include major in averages when: (a) school has program data, or
    // (b) school has no program data BUT student has a major (penalty is active).
    // Exclude major only when no program data AND no major selected.
    const includeMajorInAverages = schoolHasProgramData || !!student.major;
    const averageScore = includeMajorInAverages
      ? Math.round((admissionScore + majorScore + financialScore) / 3)
      : Math.round((admissionScore + financialScore) / 2);
    
    // Module G: Confidence discount - penalize schools where most dimensions
    // lack data so they rank below schools with similar raw scores but better data.
    const confidenceLevels = [admissionFit.confidence, majorFit.confidence, financialFit.confidence];
    const noneCount = confidenceLevels.filter(c => c === 'none').length;
    const lowCount = confidenceLevels.filter(c => c === 'low').length;

    let confidenceDiscount = 1.0;
    if (noneCount >= 2) confidenceDiscount = 0.80;            // 2+ unknown dimensions: -20%
    else if (noneCount === 1 && lowCount >= 1) confidenceDiscount = 0.88; // 1 unknown + 1 low: -12%
    else if (noneCount === 1) confidenceDiscount = 0.92;      // 1 unknown: -8%
    else if (lowCount >= 2) confidenceDiscount = 0.90;        // 2+ low: -10%

    const discountedWeightedScore = Math.round(weightedScore * confidenceDiscount);
    const discountedAverageScore = Math.round(averageScore * confidenceDiscount);

    // Final guard - ensure scores are valid numbers
    const finalWeightedScore = isNaN(discountedWeightedScore) || !isFinite(discountedWeightedScore) ? 0 : discountedWeightedScore;
    const finalAverageScore = isNaN(discountedAverageScore) || !isFinite(discountedAverageScore) ? 0 : discountedAverageScore;
    
    // Identify deal-breakers and warnings
    const dealBreakers = this.identifyDealBreakers(admissionFit, majorFit, financialFit, student);
    const warnings = this.identifyWarnings(admissionFit, majorFit, financialFit, student);
    
    // Calculate bucket factors with NaN guards
    const scoresToCompare = includeMajorInAverages
      ? [admissionScore, majorScore, financialScore]
      : [admissionScore, financialScore];
    const bucketFactors = {
      average: finalAverageScore,
      weighted: finalWeightedScore,
      minimums: Math.min(...scoresToCompare),
      consistency: 100 - (Math.max(...scoresToCompare) - Math.min(...scoresToCompare))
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
    
    // Assign letter grade
    const letterGrade = this.getLetterGrade(finalWeightedScore);
    
    return {
      admissionFit: { ...admissionFit, score: admissionScore },
      majorFit: { ...majorFit, score: majorScore },
      financialFit: { ...financialFit, score: financialScore },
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
        }
      }
    };
   } catch (err) {
    // One bad school must not crash the entire Promise.all scoring loop.
    console.error(`⚠️ calculateMatch failed for school "${school?.name ?? 'unknown'}":`, err);
    const fallback: DimensionScore = { score: 0, confidence: 'low', reason: 'Scoring error' };
    return {
      admissionFit: fallback,
      majorFit: fallback,
      financialFit: fallback,
      weightedScore: 0,
      averageScore: 0,
      letterGrade: 'F',
      dealBreakers: [],
      warnings: ['Scoring error — this school could not be fully evaluated'],
      bucket: 'match',
      bucketReason: 'Default bucket (scoring error)',
      bucketFactors: { average: 0, weighted: 0, minimums: 0, consistency: 100 },
      weights: { admission: 0.33, major: 0.33, financial: 0.34 },
      breakdown: {
        admissionFit: { score: 0, percentage: 0, label: 'Unknown', confidence: 'low' },
        majorFit: { score: 0, percentage: 0, label: 'Unknown', confidence: 'low' },
        financialFit: { score: 0, percentage: 0, label: 'Unknown', confidence: 'low' },
      },
    };
   }
  }
  
  /**
   * Calculate weights based on student priorities
   */
  private static calculateWeights(student: StudentProfile): {
    admission: number;
    major: number;
    financial: number;
  } {
    // Default: Equal weighting
    let weights = { admission: 0.33, major: 0.33, financial: 0.34 };
    
    const familyIncome = parseFinancialValue(student.familyIncome);
    const budget = parseFinancialValue(student.budget);
    const hasMajor = !!student.major;
    const careerEarningsGoal = student.careerEarningsGoal || 0;
    
    // Low-income: Financial matters more
    if (familyIncome > 0 && familyIncome < 48000) {
      weights.financial = 0.50;
      weights.admission = 0.25;
      weights.major = 0.25;
    }
    
    // High career goals: Major matters more
    if (careerEarningsGoal > 100000) {
      weights.major = 0.50;
      weights.admission = 0.25;
      weights.financial = 0.25;
    }
    
    // Undecided major: Major matters less
    if (!hasMajor) {
      weights.major = 0.20;
      weights.admission = 0.40;
      weights.financial = 0.40;
    }
    
    // Strict budget: Financial matters more
    if (budget > 0 && budget < 30000) {
      weights.financial = Math.max(weights.financial, 0.45);
      // Rebalance others
      const remaining = 1 - weights.financial;
      weights.admission = remaining * 0.6;
      weights.major = remaining * 0.4;
    }
    
    // Normalize to ensure sum = 1
    const sum = weights.admission + weights.major + weights.financial;
    weights.admission /= sum;
    weights.major /= sum;
    weights.financial /= sum;
    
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
