import { describe, it, expect } from 'vitest';
import { ActivityRecommenderService } from '../ActivityRecommenderService';
import type { ActivityInput } from '../ActivityRecommenderService';

describe('ActivityRecommenderService', () => {
  // ── Test 1: Grade 10 + STEM → competitions + exploration ──

  it('includes science competitions and exploration for grade 10 STEM student', () => {
    const input: ActivityInput = {
      grade: 10,
      majorInterests: ['Computer Science', 'Robotics', 'Mathematics'],
      currentActivities: ['Robotics club', 'Math team'],
      goals: ['Explore STEM fields'],
      schools: [
        { name: 'MIT', classification: 'reach' },
        { name: 'Georgia Tech', classification: 'match' },
      ],
    };

    const recs = ActivityRecommenderService.recommendActivities(input);

    // Should have competition recommendation
    const compRec = recs.find(r => r.category === 'competitions');
    expect(compRec).toBeDefined();
    const compText = compRec!.activity.toLowerCase();
    expect(
      compText.includes('olympiad') ||
      compText.includes('amc') ||
      compText.includes('hackathon') ||
      compText.includes('mathcounts') ||
      compText.includes('competition'),
    ).toBe(true);

    // Should also have exploration/breadth activities (profile balancing)
    const balanceRec = recs.find(r => r.category === 'profile_balancing');
    expect(balanceRec).toBeDefined();
  });

  // ── Test 2: Grade 11 + no leadership → leadership suggestion ─

  it('suggests leadership activities for grade 11 with no leadership', () => {
    const input: ActivityInput = {
      grade: 11,
      majorInterests: ['Biology', 'Chemistry'],
      currentActivities: ['Science club member', 'Hospital volunteer'],
      goals: ['Major in Biology', 'Get into a research university'],
      schools: [
        { name: 'Johns Hopkins', classification: 'reach' },
        { name: 'UMD', classification: 'match' },
      ],
    };

    const recs = ActivityRecommenderService.recommendActivities(input);

    // Should suggest leadership since current activities have no leadership keywords
    const leadershipRec = recs.find(r => {
      const text = `${r.activity} ${r.whyNow}`.toLowerCase();
      return text.includes('leadership') || text.includes('leader');
    });
    expect(leadershipRec).toBeDefined();
  });

  // ── Test 3: Grade 12 → minimal suggestions ────────────────

  it('returns minimal suggestions for grade 12 (no new major commitments)', () => {
    const input: ActivityInput = {
      grade: 12,
      majorInterests: ['Environmental Science'],
      currentActivities: ['Climate club president', 'Research intern'],
      goals: ['Get into top environmental science program'],
      schools: [
        { name: 'Stanford', classification: 'reach' },
        { name: 'UC Davis', classification: 'safety' },
      ],
      positioningStatement: 'Dedicated to environmental stewardship through research and advocacy.',
      themes: ['environmental stewardship', 'research & inquiry'],
    };

    const recs = ActivityRecommenderService.recommendActivities(input);

    // Grade 12 should get 2-3 max
    expect(recs.length).toBeGreaterThanOrEqual(2);
    expect(recs.length).toBeLessThanOrEqual(3);

    // Should NOT suggest starting new activities
    for (const r of recs) {
      const text = `${r.activity} ${r.whyNow}`.toLowerCase();
      expect(text).not.toContain('start competing');
      expect(text).not.toContain('join a new');
    }
  });

  // ── Test 4: No narrative context → balanced recommendations ─

  it('returns balanced recommendations without narrative context', () => {
    const input: ActivityInput = {
      grade: 11,
      majorInterests: ['History'],
      currentActivities: ['Debate team'],
      goals: ['Study history at a good liberal arts college'],
      schools: [
        { name: 'Williams College', classification: 'reach' },
        { name: 'Oberlin', classification: 'match' },
      ],
      // No positioningStatement, no themes
    };

    const recs = ActivityRecommenderService.recommendActivities(input);

    expect(recs.length).toBeGreaterThanOrEqual(5);

    // Should have at least 3 different categories represented
    const categories = new Set(recs.map(r => r.category));
    expect(categories.size).toBeGreaterThanOrEqual(3);
  });

  // ── Test 5: Output length always correct ──────────────────

  it('returns 5-8 items for grades 9-11 and 2-3 for grade 12', () => {
    const baseInput: ActivityInput = {
      grade: 10,
      majorInterests: ['Art', 'Design'],
      currentActivities: ['Art club'],
      goals: ['Build a portfolio'],
      schools: [{ name: 'RISD', classification: 'reach' }],
    };

    // Grade 9
    const g9 = ActivityRecommenderService.recommendActivities({ ...baseInput, grade: 9 });
    expect(g9.length).toBeGreaterThanOrEqual(5);
    expect(g9.length).toBeLessThanOrEqual(8);

    // Grade 10
    const g10 = ActivityRecommenderService.recommendActivities({ ...baseInput, grade: 10 });
    expect(g10.length).toBeGreaterThanOrEqual(5);
    expect(g10.length).toBeLessThanOrEqual(8);

    // Grade 11
    const g11 = ActivityRecommenderService.recommendActivities({ ...baseInput, grade: 11 });
    expect(g11.length).toBeGreaterThanOrEqual(5);
    expect(g11.length).toBeLessThanOrEqual(8);

    // Grade 12
    const g12 = ActivityRecommenderService.recommendActivities({ ...baseInput, grade: 12 });
    expect(g12.length).toBeGreaterThanOrEqual(2);
    expect(g12.length).toBeLessThanOrEqual(3);

    // All items have valid shapes
    for (const recs of [g9, g10, g11, g12]) {
      for (const r of recs) {
        expect(typeof r.activity).toBe('string');
        expect(typeof r.category).toBe('string');
        expect(typeof r.whyNow).toBe('string');
        expect(Array.isArray(r.schools)).toBe(true);
        expect(Array.isArray(r.impactAreas)).toBe(true);
        expect(typeof r.timeCommitment).toBe('string');
      }
    }
  });
});
