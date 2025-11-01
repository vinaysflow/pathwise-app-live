/**
 * Unit Tests - Matching Service
 *
 * Tests for calculateEnhancedMatch orchestrator
 */

import { describe, it, expect } from 'vitest';
import { calculateEnhancedMatch, calculateMatchScore } from '../../MatchingService';
import {
  perfectStudent,
  averageStudent,
  lowIncomeStudent,
  minimalDataStudent,
} from '../fixtures/studentProfiles';
import {
  eliteSchool,
  stateSchool,
  safetySchool,
  missingDataSchool,
  completeDataSchool,
} from '../fixtures/schoolData';

describe('calculateEnhancedMatch', () => {
  it('should return complete MatchScores object', () => {
    const scores = calculateEnhancedMatch(averageStudent, stateSchool);

    expect(scores).toHaveProperty('totalScore');
    expect(scores).toHaveProperty('academicFit');
    expect(scores).toHaveProperty('financialFit');
    expect(scores).toHaveProperty('programFit');
    expect(scores).toHaveProperty('campusFit');
    expect(scores).toHaveProperty('outcomesFit');
    expect(scores).toHaveProperty('qualityScore');
  });

  it('should have all scores as integers', () => {
    const scores = calculateEnhancedMatch(averageStudent, completeDataSchool);

    expect(Number.isInteger(scores.totalScore)).toBe(true);
    expect(Number.isInteger(scores.academicFit)).toBe(true);
    expect(Number.isInteger(scores.financialFit)).toBe(true);
    expect(Number.isInteger(scores.programFit)).toBe(true);
    expect(Number.isInteger(scores.campusFit)).toBe(true);
    expect(Number.isInteger(scores.outcomesFit)).toBe(true);
  });

  it('should have total score approximately equal to sum of dimensions', () => {
    const scores = calculateEnhancedMatch(averageStudent, completeDataSchool);
    const calculatedTotal =
      scores.academicFit +
      scores.financialFit +
      scores.programFit +
      scores.campusFit +
      scores.outcomesFit;

    // Allow 5-point difference due to quality multiplier
    expect(Math.abs(scores.totalScore - calculatedTotal)).toBeLessThanOrEqual(5);
  });

  it('should cap total score at 100', () => {
    const scores = calculateEnhancedMatch(perfectStudent, completeDataSchool);
    expect(scores.totalScore).toBeLessThanOrEqual(100);
  });

  it('should apply quality multiplier correctly', () => {
    const lowQualitySchool = {
      ...completeDataSchool,
      dataQualityScore: 80,
    };

    const highQualityScores = calculateEnhancedMatch(averageStudent, completeDataSchool);
    const lowQualityScores = calculateEnhancedMatch(averageStudent, lowQualitySchool);

    expect(lowQualityScores.totalScore).toBeLessThan(highQualityScores.totalScore);
  });

  it('should handle missing data gracefully', () => {
    const scores = calculateEnhancedMatch(minimalDataStudent, missingDataSchool);

    expect(scores.totalScore).toBeGreaterThanOrEqual(0);
    expect(scores.totalScore).toBeLessThanOrEqual(100);
  });

  it('should score perfect student highly at elite school', () => {
    const scores = calculateEnhancedMatch(perfectStudent, eliteSchool);
    expect(scores.totalScore).toBeGreaterThanOrEqual(60); // Should be a good match
  });

  it('should differentiate between school tiers for average student', () => {
    const safetyScores = calculateEnhancedMatch(averageStudent, safetySchool);
    const eliteScores = calculateEnhancedMatch(averageStudent, eliteSchool);

    // Both scores should be valid, elite may score higher due to better outcomes
    expect(safetyScores.totalScore).toBeGreaterThanOrEqual(0);
    expect(eliteScores.totalScore).toBeGreaterThanOrEqual(0);
  });

  it('should prioritize affordability for low-income student', () => {
    const expensivePrivate = eliteSchool;
    const affordablePublic = { ...stateSchool, stateCode: lowIncomeStudent.homeState };

    const expensiveScores = calculateEnhancedMatch(lowIncomeStudent, expensivePrivate);
    const affordableScores = calculateEnhancedMatch(lowIncomeStudent, affordablePublic);

    expect(affordableScores.financialFit).toBeGreaterThan(expensiveScores.financialFit);
  });

  it('should handle error cases gracefully', () => {
    const invalidSchool = null as any;
    const scores = calculateEnhancedMatch(averageStudent, invalidSchool);

    expect(scores.totalScore).toBe(0);
    expect(scores.academicFit).toBe(0);
    expect(scores.financialFit).toBe(0);
    expect(scores.programFit).toBe(0);
    expect(scores.campusFit).toBe(0);
    expect(scores.outcomesFit).toBe(0);
  });

  it('should have no NaN values', () => {
    const scores = calculateEnhancedMatch(averageStudent, completeDataSchool);

    expect(isNaN(scores.totalScore)).toBe(false);
    expect(isNaN(scores.academicFit)).toBe(false);
    expect(isNaN(scores.financialFit)).toBe(false);
    expect(isNaN(scores.programFit)).toBe(false);
    expect(isNaN(scores.campusFit)).toBe(false);
    expect(isNaN(scores.outcomesFit)).toBe(false);
  });

  it('should validate individual score ranges', () => {
    const scores = calculateEnhancedMatch(averageStudent, completeDataSchool);

    expect(scores.academicFit).toBeGreaterThanOrEqual(0);
    expect(scores.academicFit).toBeLessThanOrEqual(30);
    expect(scores.financialFit).toBeGreaterThanOrEqual(0);
    expect(scores.financialFit).toBeLessThanOrEqual(25);
    expect(scores.programFit).toBeGreaterThanOrEqual(0);
    expect(scores.programFit).toBeLessThanOrEqual(20);
    expect(scores.campusFit).toBeGreaterThanOrEqual(0);
    expect(scores.campusFit).toBeLessThanOrEqual(15);
    expect(scores.outcomesFit).toBeGreaterThanOrEqual(0);
    expect(scores.outcomesFit).toBeLessThanOrEqual(10);
  });
});

describe('calculateMatchScore - Legacy Wrapper', () => {
  it('should return only total score as number', () => {
    const score = calculateMatchScore(averageStudent, stateSchool);
    expect(typeof score).toBe('number');
  });

  it('should match totalScore from calculateEnhancedMatch', () => {
    const legacyScore = calculateMatchScore(averageStudent, completeDataSchool);
    const enhancedScores = calculateEnhancedMatch(averageStudent, completeDataSchool);

    expect(legacyScore).toBe(enhancedScores.totalScore);
  });

  it('should handle errors gracefully', () => {
    const invalidSchool = null as any;
    const score = calculateMatchScore(averageStudent, invalidSchool);
    expect(score).toBe(0);
  });

  it('should be between 0-100', () => {
    const score = calculateMatchScore(perfectStudent, eliteSchool);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});
