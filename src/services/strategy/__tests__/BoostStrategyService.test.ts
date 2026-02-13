import { describe, it, expect } from 'vitest';
import { BoostStrategyService } from '../BoostStrategyService';
import type { BoostInput } from '../BoostStrategyService';

describe('BoostStrategyService', () => {
  // ── Shared base input ──────────────────────────────────────

  const baseInput: BoostInput = {
    grade: 11,
    schoolName: 'Test University',
    fitScore: 70,
    classification: 'match',
    dimensions: {
      academic: 65,
      financial: 60,
      culture: 55,
      outcomes: 70,
      geographic: 80,
    },
    demonstratedInterestImportance: 'unknown',
  };

  // ── Test 1: School that values demonstrated interest ───────

  it('includes demonstrated interest strategy when school values DI', () => {
    const input: BoostInput = {
      ...baseInput,
      grade: 11,
      demonstratedInterestImportance: 'very_important',
    };

    const strategies = BoostStrategyService.computeBoostStrategies(input);

    const diStrategy = strategies.find(s => s.category === 'demonstrated_interest');
    expect(diStrategy).toBeDefined();
    expect(diStrategy!.impactEstimate).toBe('high');
    expect(diStrategy!.actionItems.length).toBeGreaterThanOrEqual(3);
    // Should mention visit/contact type actions
    const allActions = diStrategy!.actionItems.join(' ').toLowerCase();
    expect(
      allActions.includes('visit') ||
      allActions.includes('info session') ||
      allActions.includes('mailing list'),
    ).toBe(true);
  });

  // ── Test 2: Borderline reach → ED consideration ───────────

  it('includes ED/EA strategy for reach schools with grade >= 11', () => {
    const input: BoostInput = {
      ...baseInput,
      grade: 12,
      classification: 'reach',
      fitScore: 45,
      acceptanceRate: 0.12,
    };

    const strategies = BoostStrategyService.computeBoostStrategies(input);

    const edStrategy = strategies.find(
      s => s.strategy.toLowerCase().includes('early decision') ||
           s.strategy.toLowerCase().includes('early action'),
    );
    expect(edStrategy).toBeDefined();
    expect(edStrategy!.impactEstimate).toBe('high');
    // Should reference acceptance rate context
    expect(edStrategy!.explanation).toContain('12%');
  });

  // ── Test 3: Strong match → essay differentiation ──────────

  it('focuses on essay differentiation for strong match schools', () => {
    const input: BoostInput = {
      ...baseInput,
      grade: 11,
      classification: 'match',
      fitScore: 82,
      dimensions: {
        academic: 85,
        financial: 75,
        culture: 80,
        outcomes: 78,
        geographic: 90,
      },
      positioningStatement: 'A student passionate about environmental science and community advocacy.',
    };

    const strategies = BoostStrategyService.computeBoostStrategies(input);

    const essayStrategy = strategies.find(s => s.category === 'essay');
    expect(essayStrategy).toBeDefined();
    // With positioning statement provided, should reference using it
    const allActions = essayStrategy!.actionItems.join(' ').toLowerCase();
    expect(allActions).toContain('positioning statement');
  });

  // ── Test 4: Grade 10 → no ED strategy ─────────────────────

  it('does not suggest ED/EA for grade 10 students', () => {
    const input: BoostInput = {
      ...baseInput,
      grade: 10,
      classification: 'reach',
    };

    const strategies = BoostStrategyService.computeBoostStrategies(input);

    // No strategy should mention Early Decision / Early Action
    for (const s of strategies) {
      const text = `${s.strategy} ${s.explanation} ${s.actionItems.join(' ')}`.toLowerCase();
      expect(text).not.toContain('early decision');
      expect(text).not.toContain('early action');
    }

    // Also no demonstrated interest strategy for grade 10
    const diStrategy = strategies.find(s => s.category === 'demonstrated_interest' && s.strategy.toLowerCase().includes('demonstrated interest'));
    expect(diStrategy).toBeUndefined();
  });

  // ── Test 5: Missing dimensions → general strategies ───────

  it('returns general strategies without crashing when dimensions are empty', () => {
    const input: BoostInput = {
      ...baseInput,
      dimensions: {},
    };

    const strategies = BoostStrategyService.computeBoostStrategies(input);

    expect(strategies.length).toBeGreaterThanOrEqual(1);
    // Should not crash, should return valid strategy objects
    for (const s of strategies) {
      expect(typeof s.strategy).toBe('string');
      expect(typeof s.explanation).toBe('string');
      expect(['high', 'medium', 'low']).toContain(s.impactEstimate);
      expect(Array.isArray(s.actionItems)).toBe(true);
      expect(s.actionItems.length).toBeGreaterThan(0);
    }
  });
});
