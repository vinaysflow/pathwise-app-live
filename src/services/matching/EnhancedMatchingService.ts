/**
 * Enhanced Matching Service - Phase 1.1
 *
 * Orchestrates all 4 enhanced scorers and provides clean API for UI layer.
 * This is the service layer that wraps the enhanced matching engine.
 *
 * Architecture:
 * - Level 1: Data Extractors (pure data extraction)
 * - Level 2: Score Calculators (pure business logic)
 * - Level 3: Enhanced Scorers (composition)
 * - Level 4: THIS SERVICE (orchestration + API)
 */

import { calculateEnhancedProgramFit } from './scorers/enhancedProgramFit';
import { calculateEnhancedFinancialFit } from './scorers/enhancedFinancialFit';
import { calculateEnhancedOutcomesFit } from './scorers/enhancedOutcomesFit';
import { calculateDiversityFit } from './scorers/diversityFit';
import type { StudentProfile, School } from './types/MatchingAlgorithm.types';

/**
 * Letter grade type
 */
export type LetterGrade = 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' | 'F';

/**
 * Enhanced score result with all 4 dimensions
 */
export interface EnhancedScoreResult {
  programFit: number;      // 0-20 points
  financialFit: number;    // 0-20 points
  outcomesFit: number;     // 0-10 points
  diversityFit: number;    // 0-10 points
  totalScore: number;      // 0-60 points
  percentageScore: number; // 0-100%
  letterGrade: LetterGrade;
  emoji: string;
  breakdown: {
    programFit: { score: number; maxScore: number; percentage: number };
    financialFit: { score: number; maxScore: number; percentage: number };
    outcomesFit: { score: number; maxScore: number; percentage: number };
    diversityFit: { score: number; maxScore: number; percentage: number };
  };
}

/**
 * Batch processing result
 */
export interface BatchScoreResult {
  schoolId: string;
  schoolName: string;
  scores: EnhancedScoreResult;
}

/**
 * Formatted score breakdown for UI display
 */
export interface FormattedScoreBreakdown {
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
  icon: string;
}

/**
 * Enhanced Matching Service
 *
 * Public API for calculating enhanced matching scores.
 */
export class EnhancedMatchingService {
  /**
   * Calculate all 4 enhanced scores for a student-school pair
   *
   * NOW INCLUDES: Program-level ROI from Full ROI Dataset
   *
   * @param student - Student profile
   * @param school - School data
   * @returns Enhanced score result with breakdown
   *
   * @example
   * const scores = await EnhancedMatchingService.calculateEnhancedScores(student, school);
   * console.log(`Total: ${scores.totalScore}/60 (${scores.letterGrade})`);
   */
  static async calculateEnhancedScores(
    student: StudentProfile,
    school: School
  ): Promise<EnhancedScoreResult> {
    // Calculate all 4 dimensions (programFit is now async for ROI)
    let programFit = await calculateEnhancedProgramFit(student, school);
    let financialFit = calculateEnhancedFinancialFit(student, school);
    let outcomesFit = calculateEnhancedOutcomesFit(student, school);
    let diversityFit = calculateDiversityFit(student, school);

    // Guard against NaN and Infinity
    programFit = this.sanitizeScore(programFit, 0, 20);
    financialFit = this.sanitizeScore(financialFit, 0, 20);
    outcomesFit = this.sanitizeScore(outcomesFit, 0, 10);
    diversityFit = this.sanitizeScore(diversityFit, 0, 10);

    // Calculate total and percentage
    const totalScore = programFit + financialFit + outcomesFit + diversityFit;
    const percentageScore = Math.round((totalScore / 60) * 100);

    // Assign letter grade
    const letterGrade = this.getLetterGrade(totalScore);
    const emoji = this.getEmoji(letterGrade);

    // Build breakdown
    const breakdown = {
      programFit: {
        score: programFit,
        maxScore: 20,
        percentage: Math.round((programFit / 20) * 100),
      },
      financialFit: {
        score: financialFit,
        maxScore: 20,
        percentage: Math.round((financialFit / 20) * 100),
      },
      outcomesFit: {
        score: outcomesFit,
        maxScore: 10,
        percentage: Math.round((outcomesFit / 10) * 100),
      },
      diversityFit: {
        score: diversityFit,
        maxScore: 10,
        percentage: Math.round((diversityFit / 10) * 100),
      },
    };

    return {
      programFit,
      financialFit,
      outcomesFit,
      diversityFit,
      totalScore,
      percentageScore,
      letterGrade,
      emoji,
      breakdown,
    };
  }

  /**
   * Calculate scores for multiple schools (batch processing)
   *
   * @param student - Student profile
   * @param schools - Array of schools
   * @returns Array of results sorted by total score (highest first)
   *
   * @example
   * const results = EnhancedMatchingService.calculateBatchScores(student, schools);
   * const topMatch = results[0]; // Highest scoring school
   */
  static calculateBatchScores(
    student: StudentProfile,
    schools: School[]
  ): BatchScoreResult[] {
    if (schools.length === 0) return [];

    const results = schools.map(school => ({
      schoolId: school.id,
      schoolName: school.name || 'Unknown School',
      scores: this.calculateEnhancedScores(student, school),
    }));

    // Sort by total score (highest first)
    results.sort((a, b) => b.scores.totalScore - a.scores.totalScore);

    return results;
  }

  /**
   * Get letter grade for total score (0-60)
   *
   * @param totalScore - Total score (0-60)
   * @returns Letter grade (A+ to F)
   *
   * @example
   * getLetterGrade(54) // 'A+' (90%)
   * getLetterGrade(50) // 'A'  (83%)
   * getLetterGrade(15) // 'F'  (25%)
   */
  static getLetterGrade(totalScore: number): LetterGrade {
    const percentage = (totalScore / 60) * 100;

    if (percentage >= 90) return 'A+'; // 54+ points
    if (percentage >= 80) return 'A';  // 48+ points
    if (percentage >= 70) return 'B+'; // 42+ points
    if (percentage >= 60) return 'B';  // 36+ points
    if (percentage >= 50) return 'C';  // 30+ points
    if (percentage >= 40) return 'D';  // 24+ points
    return 'F';                        // <24 points
  }

  /**
   * Get emoji for letter grade
   *
   * @param letterGrade - Letter grade (A+ to F)
   * @returns Emoji representation
   *
   * @example
   * getEmoji('A+') // '🏆'
   * getEmoji('A')  // '💎'
   * getEmoji('F')  // '🚨'
   */
  static getEmoji(letterGrade: LetterGrade | string): string {
    const emojiMap: Record<string, string> = {
      'A+': '🏆',
      'A': '💎',
      'B+': '🌟',
      'B': '✨',
      'C': '⚠️',
      'D': '❌',
      'F': '🚨',
    };

    return emojiMap[letterGrade] || '❓';
  }

  /**
   * Format score breakdown for UI display
   *
   * @param scores - Enhanced score result
   * @returns Formatted breakdown with labels and icons
   *
   * @example
   * const formatted = EnhancedMatchingService.formatScoreBreakdown(scores);
   * // [{ label: 'Program Fit', score: 18, maxScore: 20, percentage: 90, icon: '📚' }, ...]
   */
  static formatScoreBreakdown(scores: EnhancedScoreResult): FormattedScoreBreakdown[] {
    return [
      {
        label: 'Program Fit',
        score: scores.programFit,
        maxScore: 20,
        percentage: scores.breakdown.programFit.percentage,
        icon: '📚',
      },
      {
        label: 'Financial Fit',
        score: scores.financialFit,
        maxScore: 20,
        percentage: scores.breakdown.financialFit.percentage,
        icon: '💰',
      },
      {
        label: 'Outcomes Fit',
        score: scores.outcomesFit,
        maxScore: 10,
        percentage: scores.breakdown.outcomesFit.percentage,
        icon: '🎯',
      },
      {
        label: 'Diversity Fit',
        score: scores.diversityFit,
        maxScore: 10,
        percentage: scores.breakdown.diversityFit.percentage,
        icon: '🌍',
      },
    ];
  }

  /**
   * Sanitize score - clamp to range and guard against NaN/Infinity
   *
   * @param score - Raw score
   * @param min - Minimum value
   * @param max - Maximum value
   * @returns Sanitized score
   * @private
   */
  private static sanitizeScore(score: number, min: number, max: number): number {
    if (!Number.isFinite(score) || isNaN(score)) {
      return 0; // Default to 0 for invalid values
    }
    return Math.max(min, Math.min(max, score));
  }
}
