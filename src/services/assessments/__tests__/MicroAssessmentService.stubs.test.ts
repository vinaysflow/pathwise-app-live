import { describe, it, expect } from 'vitest';
import { MicroAssessmentService } from '../MicroAssessmentService';

// Access private static methods via bracket notation
const svc = MicroAssessmentService as any;

// ─── countAPIB ──────────────────────────────────────────────────────────────
describe('countAPIB', () => {
  it('returns 0 for null/undefined profile', () => {
    expect(svc.countAPIB(null)).toBe(0);
    expect(svc.countAPIB(undefined)).toBe(0);
  });

  it('counts apCourses array', () => {
    expect(svc.countAPIB({ apCourses: ['AP Calc', 'AP Physics'] })).toBe(2);
  });

  it('filters currentCourses by AP/IB regex', () => {
    expect(
      svc.countAPIB({
        currentCourses: ['AP Chemistry', 'English 101', 'IB History'],
      })
    ).toBe(2);
  });

  it('falls back to apIBCount numeric field', () => {
    expect(svc.countAPIB({ apIBCount: 5 })).toBe(5);
  });

  it('falls back to hasHonorsAP flag', () => {
    expect(svc.countAPIB({ hasHonorsAP: true })).toBe(1);
    expect(svc.countAPIB({ hasHonorsAP: false })).toBe(0);
  });
});

// ─── identifySubjectStrengths ───────────────────────────────────────────────
describe('identifySubjectStrengths', () => {
  it('returns [] for null/empty profile', () => {
    expect(svc.identifySubjectStrengths(null)).toEqual([]);
    expect(svc.identifySubjectStrengths({})).toEqual([]);
  });

  it('maps AP courses to subjects', () => {
    const result = svc.identifySubjectStrengths({
      apCourses: ['AP Calculus BC', 'AP Physics C'],
    });
    expect(result).toContain('Mathematics');
    expect(result).toContain('Physics');
  });

  it('caps results at 5 subjects', () => {
    const result = svc.identifySubjectStrengths({
      interests: [
        'math', 'physics', 'chemistry', 'biology',
        'english', 'history', 'computer science', 'economics',
      ],
    });
    expect(result.length).toBeLessThanOrEqual(5);
  });
});

// ─── identifySubjectWeaknesses ──────────────────────────────────────────────
describe('identifySubjectWeaknesses', () => {
  it('returns defaults for null/empty profile', () => {
    expect(svc.identifySubjectWeaknesses(null)).toEqual([]);
    // empty profile with no major → defaults to Math + English gap check
    const result = svc.identifySubjectWeaknesses({});
    expect(result).toContain('Mathematics');
    expect(result).toContain('English');
  });

  it('identifies gaps based on intended major', () => {
    const result = svc.identifySubjectWeaknesses({
      intendedMajor: 'Engineering',
      apCourses: ['AP English'], // has English → strength
    });
    // Engineering requires Math + Physics; English not required
    expect(result).toContain('Physics');
  });

  it('caps at 3 weaknesses', () => {
    const result = svc.identifySubjectWeaknesses({
      intendedMajor: 'science',
    });
    expect(result.length).toBeLessThanOrEqual(3);
  });
});

// ─── calculateTargetScore ───────────────────────────────────────────────────
describe('calculateTargetScore', () => {
  it('returns grade defaults for null profile', () => {
    expect(svc.calculateTargetScore(9, null)).toBe(1200);
    expect(svc.calculateTargetScore(10, null)).toBe(1300);
    expect(svc.calculateTargetScore(11, null)).toBe(1400);
  });

  it('derives score from goal school SAT medians', () => {
    const profile = {
      goals: [
        { satMedian: 1500 },
        { satMedian: 1400 },
      ],
    };
    expect(svc.calculateTargetScore(11, profile)).toBe(1450);
  });

  it('adjusts by GPA when no school data', () => {
    expect(svc.calculateTargetScore(10, { gpa: 3.9 })).toBe(1400); // 1300 + 100
    expect(svc.calculateTargetScore(10, { gpa: 2.0 })).toBe(1200); // 1300 - 100
  });

  it('clamps between 1000 and 1600', () => {
    expect(svc.calculateTargetScore(9, { gpa: 1.0 })).toBe(1100); // 1200 - 100 = 1100, above 1000
    expect(svc.calculateTargetScore(11, { gpa: 4.0 })).toBe(1500); // 1400 + 100 = 1500, below 1600
  });
});

// ─── assessTimelineAwareness ────────────────────────────────────────────────
describe('assessTimelineAwareness', () => {
  it('returns poor for null profile', () => {
    expect(svc.assessTimelineAwareness(11, null)).toBe('poor');
  });

  it('returns excellent for grade 11 with 3+ signals', () => {
    expect(
      svc.assessTimelineAwareness(11, {
        goals: true,
        testScores: true,
        selectedSchools: true,
        deadlineAwareness: true,
      })
    ).toBe('excellent');
  });

  it('returns fair for grade 9 with 0 signals', () => {
    expect(svc.assessTimelineAwareness(9, {})).toBe('fair');
  });

  it('returns good for grade 10 with 2+ signals', () => {
    expect(
      svc.assessTimelineAwareness(10, {
        goals: true,
        testScores: true,
      })
    ).toBe('good');
  });
});

// ─── assessSupportSystem ────────────────────────────────────────────────────
describe('assessSupportSystem', () => {
  it('returns weak for null profile', () => {
    expect(svc.assessSupportSystem(null)).toBe('weak');
  });

  it('returns strong with 3+ signals', () => {
    expect(
      svc.assessSupportSystem({
        counselorAccess: true,
        parentInvolvement: true,
        mentorAccess: true,
      })
    ).toBe('strong');
  });

  it('returns weak for first-gen with no support', () => {
    expect(
      svc.assessSupportSystem({ firstGeneration: true })
    ).toBe('weak');
  });

  it('returns moderate for first-gen with some support', () => {
    expect(
      svc.assessSupportSystem({
        firstGeneration: true,
        counselorAccess: true,
      })
    ).toBe('moderate');
  });
});
