/**
 * TDD TESTS: Hybrid Tiered Program Data Strategy
 *
 * Tests MUST pass before implementation is considered complete.
 *
 * Test Coverage:
 * 1. Tier Detection - identify which tier a school belongs to
 * 2. Program Similarity Scoring - neutral score for schools without data
 * 3. UI Rendering Logic - conditional program section display
 * 4. Badge Display - correct badges for each tier
 * 5. Algorithm Behavior - recommendations don't penalize Tier 3 schools
 * 6. Edge Cases - empty strengths, null strengths, malformed data
 */

import { describe, test, expect } from 'vitest';
import {
  detectProgramDataTier,
  calculateProgramSimilarity,
  shouldShowProgramSection,
  getProgramBadgeText,
  ProgramDataTier,
  type School,
  type ProgramTier,
  type SchoolStrengths
} from '../../src/utils/tieredProgramData';

// ============================================================================
// TEST SUITE 1: TIER DETECTION
// ============================================================================

describe('Tier Detection', () => {
  test('detectProgramDataTier - Tier 1: College Scorecard data (has tiers)', () => {
    const school: School = {
      id: '1',
      name: 'Stanford',
      strengths: {
        'Computer Science': 'Top-Tier',
        'Engineering': 'Top-Tier',
        'Business': 'Strong'
      }
    };

    const tier = detectProgramDataTier(school);
    expect(tier).toBe(ProgramDataTier.TIER_1_SCORECARD);
  });

  test('detectProgramDataTier - Tier 2: Web scraped data (no tiers, just program names)', () => {
    const school: School = {
      id: '2',
      name: 'Amherst College',
      strengths: {
        'Computer Science': 'Solid', // All programs same tier = scraped
        'Economics': 'Solid',
        'Psychology': 'Solid'
      }
    };

    const tier = detectProgramDataTier(school);
    expect(tier).toBe(ProgramDataTier.TIER_2_SCRAPED);
  });

  test('detectProgramDataTier - Tier 3: No program data (null)', () => {
    const school: School = {
      id: '3',
      name: 'Regional State U',
      strengths: null
    };

    const tier = detectProgramDataTier(school);
    expect(tier).toBe(ProgramDataTier.TIER_3_NO_DATA);
  });

  test('detectProgramDataTier - Tier 3: No program data (undefined)', () => {
    const school: School = {
      id: '4',
      name: 'Another School',
      strengths: undefined
    };

    const tier = detectProgramDataTier(school);
    expect(tier).toBe(ProgramDataTier.TIER_3_NO_DATA);
  });

  test('detectProgramDataTier - Tier 3: No program data (empty object)', () => {
    const school: School = {
      id: '5',
      name: 'Empty Programs School',
      strengths: {}
    };

    const tier = detectProgramDataTier(school);
    expect(tier).toBe(ProgramDataTier.TIER_3_NO_DATA);
  });

  test('detectProgramDataTier - Tier 1: Mixed tiers indicate College Scorecard', () => {
    const school: School = {
      id: '6',
      name: 'MIT',
      strengths: {
        'Computer Science': 'Top-Tier',
        'Physics': 'Top-Tier',
        'History': 'Strong',
        'Art': 'Solid'
      }
    };

    const tier = detectProgramDataTier(school);
    expect(tier).toBe(ProgramDataTier.TIER_1_SCORECARD);
  });
});

// ============================================================================
// TEST SUITE 2: PROGRAM SIMILARITY SCORING
// ============================================================================

describe('Program Similarity Scoring', () => {
  test('calculateProgramSimilarity - Tier 1: Uses tiered matching algorithm', () => {
    const school: School = {
      id: '1',
      name: 'Stanford',
      strengths: {
        'Computer Science': 'Top-Tier',
        'Engineering': 'Strong',
        'Biology': 'Solid'
      }
    };
    const userInterests = ['Computer Science', 'Engineering'];

    const score = calculateProgramSimilarity(school, userInterests);

    // Should use full algorithm with tier weighting
    expect(score).toBeGreaterThan(50); // Higher than neutral
    expect(score).toBeLessThanOrEqual(100);
  });

  test('calculateProgramSimilarity - Tier 2: Uses simple matching (no tiers)', () => {
    const school: School = {
      id: '2',
      name: 'Amherst',
      strengths: {
        'Computer Science': 'Solid',
        'Economics': 'Solid',
        'Psychology': 'Solid'
      }
    };
    const userInterests = ['Computer Science'];

    const score = calculateProgramSimilarity(school, userInterests);

    // Should use simple matching without tier bonuses
    expect(score).toBeGreaterThan(50);
    expect(score).toBeLessThanOrEqual(100);
  });

  test('calculateProgramSimilarity - Tier 3: Returns neutral score (50)', () => {
    const school: School = {
      id: '3',
      name: 'Regional State U',
      strengths: null
    };
    const userInterests = ['Computer Science', 'Engineering'];

    const score = calculateProgramSimilarity(school, userInterests);

    // CRITICAL: Must return neutral score, not 0
    expect(score).toBe(50);
  });

  test('calculateProgramSimilarity - Tier 3 with empty object: Returns neutral score', () => {
    const school: School = {
      id: '4',
      name: 'Empty School',
      strengths: {}
    };
    const userInterests = ['Biology'];

    const score = calculateProgramSimilarity(school, userInterests);
    expect(score).toBe(50);
  });

  test('calculateProgramSimilarity - Tier 1 with no matching programs: Lower score', () => {
    const school: School = {
      id: '5',
      name: 'Art School',
      strengths: {
        'Fine Arts': 'Top-Tier',
        'Graphic Design': 'Strong'
      }
    };
    const userInterests = ['Computer Science', 'Engineering'];

    const score = calculateProgramSimilarity(school, userInterests);

    // Should score lower than neutral since we know it doesn't match
    expect(score).toBeLessThan(50);
  });

  test('calculateProgramSimilarity - Empty user interests: Returns neutral', () => {
    const school: School = {
      id: '6',
      name: 'Stanford',
      strengths: {
        'Computer Science': 'Top-Tier'
      }
    };
    const userInterests: string[] = [];

    const score = calculateProgramSimilarity(school, userInterests);
    expect(score).toBe(50); // Can't match if user has no interests
  });
});

// ============================================================================
// TEST SUITE 3: UI RENDERING LOGIC
// ============================================================================

describe('UI Rendering Logic', () => {
  test('shouldShowProgramSection - Tier 1: Show program section', () => {
    const school: School = {
      id: '1',
      name: 'Stanford',
      strengths: {
        'Computer Science': 'Top-Tier',
        'Engineering': 'Strong'
      }
    };

    const show = shouldShowProgramSection(school);
    expect(show).toBe(true);
  });

  test('shouldShowProgramSection - Tier 2: Show program section', () => {
    const school: School = {
      id: '2',
      name: 'Amherst',
      strengths: {
        'Economics': 'Solid',
        'History': 'Solid'
      }
    };

    const show = shouldShowProgramSection(school);
    expect(show).toBe(true);
  });

  test('shouldShowProgramSection - Tier 3: Hide program section (null)', () => {
    const school: School = {
      id: '3',
      name: 'Regional State U',
      strengths: null
    };

    const show = shouldShowProgramSection(school);
    expect(show).toBe(false);
  });

  test('shouldShowProgramSection - Tier 3: Hide program section (empty)', () => {
    const school: School = {
      id: '4',
      name: 'Empty School',
      strengths: {}
    };

    const show = shouldShowProgramSection(school);
    expect(show).toBe(false);
  });
});

// ============================================================================
// TEST SUITE 4: BADGE DISPLAY
// ============================================================================

describe('Badge Display', () => {
  test('getProgramBadgeText - Tier 1: "Strong programs in your interests"', () => {
    const school: School = {
      id: '1',
      name: 'Stanford',
      strengths: {
        'Computer Science': 'Top-Tier',
        'Engineering': 'Strong'
      }
    };

    const badge = getProgramBadgeText(school);
    expect(badge).toBe('Strong programs in your interests');
  });

  test('getProgramBadgeText - Tier 2: "Offers programs in your interests"', () => {
    const school: School = {
      id: '2',
      name: 'Amherst',
      strengths: {
        'Economics': 'Solid',
        'History': 'Solid'
      }
    };

    const badge = getProgramBadgeText(school);
    expect(badge).toBe('Offers programs in your interests');
  });

  test('getProgramBadgeText - Tier 3: null (no badge)', () => {
    const school: School = {
      id: '3',
      name: 'Regional State U',
      strengths: null
    };

    const badge = getProgramBadgeText(school);
    expect(badge).toBeNull();
  });

  test('getProgramBadgeText - Tier 3 empty object: null (no badge)', () => {
    const school: School = {
      id: '4',
      name: 'Empty School',
      strengths: {}
    };

    const badge = getProgramBadgeText(school);
    expect(badge).toBeNull();
  });
});

// ============================================================================
// TEST SUITE 5: ALGORITHM BEHAVIOR (Integration)
// ============================================================================

describe('Algorithm Behavior - Recommendations', () => {
  test('Tier 3 schools should not be penalized in recommendations', () => {
    const schools: School[] = [
      {
        id: '1',
        name: 'Art School with No Data',
        strengths: null,
        acceptance_rate: 30
      },
      {
        id: '2',
        name: 'Tech School with CS',
        strengths: {
          'Computer Science': 'Solid' // Doesn't match user interest
        },
        acceptance_rate: 30
      }
    ];

    const userInterests = ['Biology']; // Neither school matches

    const scores = schools.map(s => calculateProgramSimilarity(s, userInterests));

    // School 1 (no data) should get neutral score (50)
    expect(scores[0]).toBe(50);

    // School 2 (has data but no match) should get lower score
    expect(scores[1]).toBeLessThan(50);

    // School with no data should actually score HIGHER than school with non-matching data
    expect(scores[0]).toBeGreaterThan(scores[1]);
  });

  test('Tier 1 schools with matching programs score highest', () => {
    const schools: School[] = [
      {
        id: '1',
        name: 'No Data School',
        strengths: null,
        acceptance_rate: 10
      },
      {
        id: '2',
        name: 'Matching School',
        strengths: {
          'Computer Science': 'Top-Tier',
          'Engineering': 'Strong'
        },
        acceptance_rate: 10
      }
    ];

    const userInterests = ['Computer Science'];

    const scores = schools.map(s => calculateProgramSimilarity(s, userInterests));

    // School with matching Top-Tier program should score highest
    expect(scores[1]).toBeGreaterThan(scores[0]);
    expect(scores[1]).toBeGreaterThan(80); // High score for Top-Tier match
  });
});

// ============================================================================
// TEST SUITE 6: EDGE CASES
// ============================================================================

describe('Edge Cases', () => {
  test('EDGE: Malformed strengths object with non-tier values', () => {
    const school: School = {
      id: '1',
      name: 'Malformed School',
      strengths: {
        'Computer Science': 'Invalid-Tier' as ProgramTier
      }
    };

    // Should not crash, should handle gracefully
    expect(() => detectProgramDataTier(school)).not.toThrow();
    expect(() => calculateProgramSimilarity(school, ['CS'])).not.toThrow();
  });

  test('EDGE: Very long program names', () => {
    const school: School = {
      id: '1',
      name: 'School',
      strengths: {
        'Bachelor of Science in Computer Science and Information Technology with Concentration in Artificial Intelligence': 'Top-Tier'
      }
    };

    const tier = detectProgramDataTier(school);
    expect(tier).toBe(ProgramDataTier.TIER_1_SCORECARD);
  });

  test('EDGE: Special characters in program names', () => {
    const school: School = {
      id: '1',
      name: 'School',
      strengths: {
        'Art & Design': 'Strong',
        'English/Creative Writing': 'Solid',
        'Pre-Med (Biology)': 'Top-Tier'
      }
    };

    const score = calculateProgramSimilarity(school, ['Art & Design']);
    expect(score).toBeGreaterThan(50);
  });

  test('EDGE: Case sensitivity in program matching', () => {
    const school: School = {
      id: '1',
      name: 'School',
      strengths: {
        'Computer Science': 'Top-Tier'
      }
    };

    const score1 = calculateProgramSimilarity(school, ['Computer Science']);
    const score2 = calculateProgramSimilarity(school, ['computer science']);
    const score3 = calculateProgramSimilarity(school, ['COMPUTER SCIENCE']);

    // Should all match (case-insensitive)
    expect(score1).toBe(score2);
    expect(score2).toBe(score3);
  });

  test('EDGE: Single program only', () => {
    const school: School = {
      id: '1',
      name: 'Specialized School',
      strengths: {
        'Marine Biology': 'Top-Tier'
      }
    };

    const tier = detectProgramDataTier(school);
    expect(tier).toBe(ProgramDataTier.TIER_1_SCORECARD);

    const score = calculateProgramSimilarity(school, ['Marine Biology']);
    expect(score).toBeGreaterThan(80);
  });
});
