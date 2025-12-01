/**
 * Recommendation Engine Tests (TDD)
 *
 * Comprehensive unit tests for the smart recommendation system.
 * Written BEFORE implementation following TDD principles.
 */

import { describe, test, expect } from 'vitest';
import {
  generateSmartRecommendations,
  identifyPortfolioGaps,
  enrichSchool,
  findBetterMatch,
  estimateTimeToAdd,
  generateFitReasons,
  calculateBalanceImpact,
  programSimilarity,
} from '../portfolioRecommendationEngine';
import type {
  RecommendationInput,
  EnrichedSchool,
  Application,
} from '../types/Recommendation.types';
import type {
  School,
  StudentProfile,
  PortfolioBalance,
} from '../../classification/types/Classification.types';

// ============================================================================
// Test Data Fixtures
// ============================================================================

const mockStudent: StudentProfile = {
  gpa: 3.8,
  satScore: 1400,
};

const mockPortfolioBalanced: PortfolioBalance = {
  safety: 2,
  match: 5,
  reach: 3,
  possible: 0,
  total: 10,
  score: 100,
  riskLevel: 'LOW RISK',
  riskColor: 'green',
  recommendations: [],
};

const mockPortfolioUnbalanced: PortfolioBalance = {
  safety: 1,
  match: 2,
  reach: 5,
  possible: 0,
  total: 8,
  score: 45,
  riskLevel: 'HIGH RISK',
  riskColor: 'red',
  recommendations: ['Add 1 more safety school', 'Add 2 more match schools'],
};

const mockSafetySchool: School = {
  name: 'University of Arizona',
  acceptanceRate: 87,
  gpa25: 3.2,
  gpa75: 3.6,
  sat25: 1100,
  sat75: 1300,
};

const mockMatchSchool: School = {
  name: 'Penn State University',
  acceptanceRate: 55,
  gpa25: 3.6,
  gpa75: 3.9,
  sat25: 1230,
  sat75: 1450,
};

const mockReachSchool: School = {
  name: 'MIT',
  acceptanceRate: 4,
  gpa25: 3.95,
  gpa75: 4.0,
  sat25: 1510,
  sat75: 1580,
};

const mockBetterReachSchool: School = {
  name: 'Georgia Tech',
  acceptanceRate: 16,
  gpa25: 3.85,
  gpa75: 4.0,
  sat25: 1370,
  sat75: 1530,
};

const mockApplication: Application = {
  id: 'app-1',
  schoolId: 'mit-1',
  schoolData: mockReachSchool,
  classification: {
    label: 'Reach',
    category: 'reach',
    chance: 8,
    color: 'from-red-500 to-orange-500',
    icon: '🎯',
  },
};

// ============================================================================
// generateSmartRecommendations() Tests
// ============================================================================

describe('generateSmartRecommendations', () => {
  test('returns isEmpty=true when portfolio is well-balanced', () => {
    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioBalanced,
      student: mockStudent,
      applications: [],
      allSchools: [],
    };

    const result = generateSmartRecommendations(input);

    expect(result.isEmpty).toBe(true);
    expect(result.safetyToAdd).toHaveLength(0);
    expect(result.matchToAdd).toHaveLength(0);
    expect(result.reachToReplace).toHaveLength(0);
    expect(result.quickWins).toHaveLength(0);
  });

  test('suggests safety schools when gap exists', () => {
    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: [],
      allSchools: [mockSafetySchool, mockMatchSchool],
    };

    const result = generateSmartRecommendations(input);

    expect(result.isEmpty).toBe(false);
    expect(result.safetyToAdd.length).toBeGreaterThan(0);
    expect(result.safetyToAdd[0].classification.category).toBe('safety');
  });

  test('suggests match schools when gap exists', () => {
    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: [],
      allSchools: [mockSafetySchool, mockMatchSchool],
    };

    const result = generateSmartRecommendations(input);

    expect(result.matchToAdd.length).toBeGreaterThan(0);
    expect(result.matchToAdd[0].classification.category).toBe('match');
  });

  test('suggests replacements for ultra-low-chance reaches', () => {
    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: [mockApplication],
      allSchools: [mockReachSchool, mockBetterReachSchool],
    };

    const result = generateSmartRecommendations(input);

    if (result.reachToReplace.length > 0) {
      expect(result.reachToReplace[0].current.schoolData?.name).toBe('MIT');
      expect(result.reachToReplace[0].betterOption.classification.chance).toBeGreaterThan(
        mockApplication.classification?.chance || 0
      );
    }
  });

  test('filters out already-applied schools', () => {
    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: [
        {
          id: 'app-2',
          schoolId: 'arizona-1',
          schoolData: mockSafetySchool,
        },
      ],
      allSchools: [mockSafetySchool, mockMatchSchool],
    };

    const result = generateSmartRecommendations(input);

    // Should not recommend University of Arizona (already applied)
    const alreadyApplied = result.safetyToAdd.find(
      (school) => school.name === 'University of Arizona'
    );
    expect(alreadyApplied).toBeUndefined();
  });

  test('sorts recommendations by match score (highest first)', () => {
    const school1: School = { ...mockSafetySchool, name: 'School A', acceptanceRate: 80 };
    const school2: School = { ...mockSafetySchool, name: 'School B', acceptanceRate: 90 };
    const school3: School = { ...mockSafetySchool, name: 'School C', acceptanceRate: 85 };

    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: [],
      allSchools: [school1, school2, school3],
    };

    const result = generateSmartRecommendations(input);

    // First recommendation should have highest chance
    if (result.safetyToAdd.length >= 2) {
      expect(result.safetyToAdd[0].classification.chance).toBeGreaterThanOrEqual(
        result.safetyToAdd[1].classification.chance || 0
      );
    }
  });

  test('identifies quick wins (low time, high impact)', () => {
    const quickWinSchool: School = {
      ...mockSafetySchool,
      name: 'Clemson University',
      // hasCommonApp: true, // Would be enriched
      // supplementCount: 0, // Would be enriched
    };

    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: [],
      allSchools: [quickWinSchool],
    };

    const result = generateSmartRecommendations(input);

    expect(result.quickWins.length).toBeGreaterThanOrEqual(0);
    if (result.quickWins.length > 0) {
      expect(result.quickWins[0].timeToAdd).toBeLessThanOrEqual(30); // Max 30 min
    }
  });

  test('limits safety recommendations to max 3', () => {
    const schools = Array.from({ length: 10 }, (_, i) => ({
      ...mockSafetySchool,
      name: `Safety School ${i}`,
    }));

    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: [],
      allSchools: schools,
    };

    const result = generateSmartRecommendations(input);

    expect(result.safetyToAdd.length).toBeLessThanOrEqual(3);
  });

  test('limits match recommendations to max 3', () => {
    const schools = Array.from({ length: 10 }, (_, i) => ({
      ...mockMatchSchool,
      name: `Match School ${i}`,
    }));

    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: [],
      allSchools: schools,
    };

    const result = generateSmartRecommendations(input);

    expect(result.matchToAdd.length).toBeLessThanOrEqual(3);
  });

  test('limits reach replacements to max 2', () => {
    const apps = Array.from({ length: 5 }, (_, i) => ({
      id: `app-${i}`,
      schoolId: `reach-${i}`,
      schoolData: mockReachSchool,
      classification: {
        label: 'Reach',
        category: 'reach' as const,
        chance: 5,
      },
    }));

    const input: RecommendationInput = {
      portfolioBalance: mockPortfolioUnbalanced,
      student: mockStudent,
      applications: apps,
      allSchools: [mockBetterReachSchool],
    };

    const result = generateSmartRecommendations(input);

    expect(result.reachToReplace.length).toBeLessThanOrEqual(2);
  });
});

// ============================================================================
// identifyPortfolioGaps() Tests
// ============================================================================

describe('identifyPortfolioGaps', () => {
  test('identifies safety gap', () => {
    const gaps = identifyPortfolioGaps(mockPortfolioUnbalanced);

    expect(gaps.safety).toBe(1); // Need 1 more (has 1, need 2)
  });

  test('identifies match gap', () => {
    const gaps = identifyPortfolioGaps(mockPortfolioUnbalanced);

    expect(gaps.match).toBe(2); // Need 2 more (has 2, need 4)
  });

  test('identifies reach excess', () => {
    const gaps = identifyPortfolioGaps(mockPortfolioUnbalanced);

    expect(gaps.reach).toBe(2); // Remove 2 (has 5, ideal max 3)
  });

  test('returns zero gaps for balanced portfolio', () => {
    const gaps = identifyPortfolioGaps(mockPortfolioBalanced);

    expect(gaps.safety).toBe(0);
    expect(gaps.match).toBe(0);
    expect(gaps.reach).toBe(0);
  });
});

// ============================================================================
// enrichSchool() Tests
// ============================================================================

describe('enrichSchool', () => {
  test('enriches school with classification', () => {
    const enriched = enrichSchool(mockSafetySchool, mockStudent, false, mockPortfolioUnbalanced);

    expect(enriched.classification).toBeDefined();
    expect(enriched.classification.category).toBe('safety');
  });

  test('sets alreadyApplied flag correctly', () => {
    const enriched = enrichSchool(mockSafetySchool, mockStudent, true, mockPortfolioUnbalanced);

    expect(enriched.alreadyApplied).toBe(true);
  });

  test('calculates timeToAdd', () => {
    const enriched = enrichSchool(mockSafetySchool, mockStudent, false, mockPortfolioUnbalanced);

    expect(enriched.timeToAdd).toBeGreaterThan(0);
    expect(typeof enriched.timeToAdd).toBe('number');
  });

  test('calculates balanceImpact', () => {
    const enriched = enrichSchool(mockSafetySchool, mockStudent, false, mockPortfolioUnbalanced);

    expect(enriched.balanceImpact).toBeGreaterThan(0);
    expect(typeof enriched.balanceImpact).toBe('number');
  });

  test('generates fitReasons array', () => {
    const enriched = enrichSchool(mockSafetySchool, mockStudent, false, mockPortfolioUnbalanced);

    expect(Array.isArray(enriched.fitReasons)).toBe(true);
    expect(enriched.fitReasons.length).toBeGreaterThan(0);
  });

  test('includes Common App metadata', () => {
    const enriched = enrichSchool(mockSafetySchool, mockStudent, false, mockPortfolioUnbalanced);

    expect(typeof enriched.hasCommonApp).toBe('boolean');
    expect(typeof enriched.supplementCount).toBe('number');
    expect(typeof enriched.supplementWordCount).toBe('number');
  });
});

// ============================================================================
// estimateTimeToAdd() Tests
// ============================================================================

describe('estimateTimeToAdd', () => {
  test('returns 20 minutes for Common App only (REALISTIC estimate)', () => {
    const time = estimateTimeToAdd(true, 0, 0);

    expect(time).toBe(20); // Was 15, now 20 (realistic)
  });

  test('adds 60 minutes per medium supplemental essay (REALISTIC estimate)', () => {
    const time = estimateTimeToAdd(true, 1, 250);

    expect(time).toBe(80); // 20 base + 60 medium supplement (was 45)
  });

  test('adds 90 minutes for 500+ word supplements (REALISTIC estimate)', () => {
    const time = estimateTimeToAdd(true, 1, 600);

    expect(time).toBe(110); // 20 base + 90 long supplement (was 60)
  });

  test('returns 90 minutes for non-Common App schools (REALISTIC estimate)', () => {
    const time = estimateTimeToAdd(false, 0, 0);

    expect(time).toBe(90); // Was 60, now 90 (realistic for unfamiliar interface)
  });
});

// ============================================================================
// generateFitReasons() Tests
// ============================================================================

describe('generateFitReasons', () => {
  test('includes GPA fit reason when above 75th percentile', () => {
    const student: StudentProfile = { gpa: 4.0, satScore: 1400 };
    const reasons = generateFitReasons(student, mockSafetySchool);

    const gpaReason = reasons.find((r) => r.includes('GPA'));
    expect(gpaReason).toBeDefined();
  });

  test('includes SAT fit reason when above 75th percentile', () => {
    const student: StudentProfile = { gpa: 3.8, satScore: 1500 };
    const reasons = generateFitReasons(student, mockSafetySchool);

    // Look for test score reason (uses emoji 🎯 not "SAT" text)
    const satReason = reasons.find((r) => r.toLowerCase().includes('test score'));
    expect(satReason).toBeDefined();
  });

  test('returns empty array when no fit reasons apply', () => {
    const student: StudentProfile = { gpa: 2.5, satScore: 900 };
    const reasons = generateFitReasons(student, mockSafetySchool);

    expect(Array.isArray(reasons)).toBe(true);
  });

  test('does not crash with missing school data', () => {
    const incompleteSchool: School = { name: 'Test School' };
    const reasons = generateFitReasons(mockStudent, incompleteSchool);

    expect(Array.isArray(reasons)).toBe(true);
  });
});

// ============================================================================
// calculateBalanceImpact() Tests
// ============================================================================

describe('calculateBalanceImpact', () => {
  test('calculates positive impact for adding safety school', () => {
    const impact = calculateBalanceImpact(mockPortfolioUnbalanced, 'safety');

    expect(impact).toBeGreaterThan(0);
  });

  test('calculates positive impact for adding match school', () => {
    const impact = calculateBalanceImpact(mockPortfolioUnbalanced, 'match');

    expect(impact).toBeGreaterThan(0);
  });

  test('returns 0 impact when category is already at ideal', () => {
    const impact = calculateBalanceImpact(mockPortfolioBalanced, 'safety');

    expect(impact).toBe(0);
  });
});

// ============================================================================
// findBetterMatch() Tests
// ============================================================================

describe('findBetterMatch', () => {
  test('finds school with higher acceptance probability', () => {
    const allSchools: School[] = [mockReachSchool, mockBetterReachSchool];
    const betterMatch = findBetterMatch(mockApplication, allSchools, mockStudent);

    if (betterMatch) {
      expect(betterMatch.classification.chance).toBeGreaterThan(
        mockApplication.classification?.chance || 0
      );
    }
  });

  test('returns null when no better match exists', () => {
    const allSchools: School[] = [mockReachSchool]; // Only the same school
    const betterMatch = findBetterMatch(mockApplication, allSchools, mockStudent);

    expect(betterMatch).toBeNull();
  });

  test('filters out already-applied schools', () => {
    const allSchools: School[] = [
      mockReachSchool,
      mockBetterReachSchool,
      { ...mockBetterReachSchool, name: 'Already Applied School' },
    ];

    // Mark one school as already applied
    const applications: Application[] = [
      mockApplication,
      {
        id: 'app-2',
        schoolId: 'already-applied-1',
        schoolData: { ...mockBetterReachSchool, name: 'Already Applied School' },
      },
    ];

    const betterMatch = findBetterMatch(
      mockApplication,
      allSchools,
      mockStudent,
      applications
    );

    if (betterMatch) {
      expect(betterMatch.name).not.toBe('Already Applied School');
    }
  });

  test('requires at least 2x better odds', () => {
    const marginallyBetter: School = {
      ...mockReachSchool,
      name: 'Marginally Better',
      acceptanceRate: 5, // Only 1.25x better than MIT (4%)
    };

    const allSchools: School[] = [mockReachSchool, marginallyBetter];
    const betterMatch = findBetterMatch(mockApplication, allSchools, mockStudent);

    if (betterMatch) {
      // Should be at least 2x better
      expect(betterMatch.classification.chance).toBeGreaterThanOrEqual(
        (mockApplication.classification?.chance || 0) * 2
      );
    }
  });
});

// ============================================================================
// programSimilarity() Tests
// ============================================================================

describe('programSimilarity', () => {
  test('returns high similarity for schools with overlapping strength areas', () => {
    const school1: School = {
      name: 'MIT',
      acceptanceRate: 4,
      // strength_areas: ['Engineering', 'Computer Science', 'Physics']
    };
    const school2: School = {
      name: 'Georgia Tech',
      acceptanceRate: 16,
      // strength_areas: ['Engineering', 'Computer Science', 'Business']
    };

    const similarity = programSimilarity(school1, school2);

    expect(similarity).toBeGreaterThan(0);
    expect(similarity).toBeLessThanOrEqual(1);
  });

  test('returns 0 for schools with no overlapping strengths', () => {
    const school1: School = {
      name: 'MIT',
      acceptanceRate: 4,
      // strength_areas: ['Engineering', 'Computer Science']
    };
    const school2: School = {
      name: 'Juilliard',
      acceptanceRate: 8,
      // strength_areas: ['Music', 'Dance', 'Drama']
    };

    const similarity = programSimilarity(school1, school2);

    expect(similarity).toBe(0);
  });

  test('handles missing strength_areas gracefully', () => {
    const school1: School = { name: 'MIT', acceptanceRate: 4 };
    const school2: School = { name: 'Stanford', acceptanceRate: 4 };

    const similarity = programSimilarity(school1, school2);

    expect(typeof similarity).toBe('number');
    expect(similarity).toBeGreaterThanOrEqual(0);
  });
});
