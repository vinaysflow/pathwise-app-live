import { describe, it, expect } from 'vitest';
import { RoundAdvisorService } from '../RoundAdvisorService';
import type { RoundInput } from '../RoundAdvisorService';

describe('RoundAdvisorService', () => {
  // ── Shared base input ──────────────────────────────────────

  const baseInput: RoundInput = {
    grade: 12,
    schoolName: 'Test University',
    classification: 'match',
    fitScore: 70,
    academicDimensionScore: 65,
    demonstratedInterestImportance: 'considered',
    canAffordBinding: true,
    edSlotUsed: false,
    hasNarrativeAlignment: true,
    acceptanceRate: 0.25,
  };

  // ── Test 1: Borderline reach + can afford + no ED slot → ED ─

  it('recommends ED for borderline reach with good finances', () => {
    const input: RoundInput = {
      ...baseInput,
      classification: 'reach',
      academicDimensionScore: 50, // borderline (35-65 range)
      canAffordBinding: true,
      edSlotUsed: false,
      acceptanceRate: 0.12,
      demonstratedInterestImportance: 'very_important',
      hasNarrativeAlignment: true,
    };

    const result = RoundAdvisorService.computeRoundRecommendation(input);

    expect(result.round).toBe('ED');
    expect(result.confidence).toBeGreaterThanOrEqual(50);
    expect(result.reasoning).toBeTruthy();
    expect(result.considerations.length).toBeGreaterThan(0);
  });

  // ── Test 2: No DI importance + match → not ED ─────────────

  it('does not recommend ED for match school with no DI importance', () => {
    const input: RoundInput = {
      ...baseInput,
      classification: 'match',
      demonstratedInterestImportance: 'not_considered',
      academicDimensionScore: 75, // strong academic position
      hasNarrativeAlignment: false,
      acceptanceRate: 0.40,
    };

    const result = RoundAdvisorService.computeRoundRecommendation(input);

    // Should be EA or RD, not ED (match school, no DI, strong academics)
    expect(['EA', 'RD']).toContain(result.round);
  });

  // ── Test 3: Can't afford binding → never ED ───────────────

  it('never recommends ED when student cannot afford binding commitment', () => {
    const input: RoundInput = {
      ...baseInput,
      classification: 'reach',
      academicDimensionScore: 50,
      canAffordBinding: false,
      edSlotUsed: false,
      acceptanceRate: 0.08,
      demonstratedInterestImportance: 'very_important',
    };

    const result = RoundAdvisorService.computeRoundRecommendation(input);

    expect(result.round).not.toBe('ED');
    // Should mention affordability in considerations
    const allText = result.considerations.join(' ').toLowerCase();
    expect(allText).toContain('binding');
  });

  // ── Test 4: ED slot already used → EA or RD ───────────────

  it('recommends EA or RD when ED slot is already used', () => {
    const input: RoundInput = {
      ...baseInput,
      classification: 'reach',
      academicDimensionScore: 50,
      canAffordBinding: true,
      edSlotUsed: true,
      acceptanceRate: 0.10,
    };

    const result = RoundAdvisorService.computeRoundRecommendation(input);

    expect(result.round).not.toBe('ED');
    expect(['EA', 'RD']).toContain(result.round);
    // Should mention ED slot in considerations
    const allText = result.considerations.join(' ').toLowerCase();
    expect(allText).toContain('ed');
  });

  // ── Test 5: Safety school → always RD ─────────────────────

  it('always recommends RD for safety schools', () => {
    const input: RoundInput = {
      ...baseInput,
      classification: 'safety',
      fitScore: 90,
      academicDimensionScore: 95,
      canAffordBinding: true,
      edSlotUsed: false,
    };

    const result = RoundAdvisorService.computeRoundRecommendation(input);

    expect(result.round).toBe('RD');
    expect(result.confidence).toBeGreaterThanOrEqual(90);
    expect(result.reasoning.toLowerCase()).toContain('safety');
  });
});
