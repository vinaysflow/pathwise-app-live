import { describe, it, expect } from 'vitest';
import { countProfileSignals, calculateDepthScore, identifyStrengths, identifyGrowthAreas, analyzeProfileDepth } from '../profileDepth';

/**
 * LEGO 2.1: Signal Counter Tests
 *
 * Purpose: Count profile completeness signals to calculate depth score
 *
 * Business Logic:
 * - Each completed profile field = 1 signal
 * - Signals: SAT/ACT score, GPA, activities (count), essay completion, intended major, state
 * - More signals = higher confidence in matching accuracy
 * - Helps identify profile gaps for students
 *
 * Zero-Breakage Guarantee:
 * - Default to 0 signals for empty/invalid profiles
 * - Pure function: No side effects
 * - Handles missing fields gracefully
 */

describe('Lego 2.1: countProfileSignals', () => {
  describe('Individual signal detection', () => {
    it('should count SAT score as 1 signal', () => {
      const profile = {
        sat: 1400,
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(1);
    });

    it('should count ACT score as 1 signal', () => {
      const profile = {
        act: 32,
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(1);
    });

    it('should count GPA as 1 signal', () => {
      const profile = {
        gpa: 3.8,
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(1);
    });

    it('should count activities as signals (1 per activity)', () => {
      const profile = {
        activities: [
          { name: 'Debate Team', role: 'Captain' },
          { name: 'Robotics Club', role: 'Member' },
          { name: 'Volunteer Work', role: 'Volunteer' },
        ],
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(3); // 3 activities = 3 signals
    });

    it('should count intended major as 1 signal', () => {
      const profile = {
        intendedMajor: 'Computer Science',
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(1);
    });

    it('should count state as 1 signal', () => {
      const profile = {
        state: 'CA',
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(1);
    });
  });

  describe('Combined signals', () => {
    it('should count all signals in a complete profile', () => {
      const profile = {
        sat: 1400,
        gpa: 3.8,
        activities: [
          { name: 'Debate Team', role: 'Captain' },
          { name: 'Robotics Club', role: 'Member' },
        ],
        intendedMajor: 'Computer Science',
        state: 'CA',
      };
      const signals = countProfileSignals(profile);
      // SAT(1) + GPA(1) + Activities(2) + Major(1) + State(1) = 6
      expect(signals).toBe(6);
    });

    it('should count SAT and ACT as 1 signal total (not both)', () => {
      const profile = {
        sat: 1400,
        act: 32, // Should be ignored if SAT exists
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(1); // Only count one standardized test
    });
  });

  describe('Edge cases and invalid inputs', () => {
    it('should return 0 for empty profile', () => {
      const profile = {};
      const signals = countProfileSignals(profile);
      expect(signals).toBe(0);
    });

    it('should return 0 for null profile', () => {
      const signals = countProfileSignals(null as any);
      expect(signals).toBe(0);
    });

    it('should return 0 for undefined profile', () => {
      const signals = countProfileSignals(undefined as any);
      expect(signals).toBe(0);
    });

    it('should ignore empty activities array', () => {
      const profile = {
        sat: 1400,
        activities: [], // Empty array should not contribute signals
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(1); // Only SAT
    });

    it('should ignore invalid SAT scores (< 400 or > 1600)', () => {
      const profile = {
        sat: 200, // Invalid (too low)
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(0);
    });

    it('should ignore invalid ACT scores (< 1 or > 36)', () => {
      const profile = {
        act: 40, // Invalid (too high)
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(0);
    });

    it('should ignore invalid GPA (< 0 or > 5.0)', () => {
      const profile = {
        gpa: 6.0, // Invalid (too high)
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(0);
    });
  });

  describe('Partial profiles', () => {
    it('should count signals for profile with only test scores', () => {
      const profile = {
        sat: 1400,
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(1);
    });

    it('should count signals for profile with only GPA and state', () => {
      const profile = {
        gpa: 3.5,
        state: 'NY',
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(2);
    });

    it('should count signals for profile with many activities but no test scores', () => {
      const profile = {
        activities: [
          { name: 'Activity 1' },
          { name: 'Activity 2' },
          { name: 'Activity 3' },
          { name: 'Activity 4' },
          { name: 'Activity 5' },
        ],
      };
      const signals = countProfileSignals(profile);
      expect(signals).toBe(5); // 5 activities
    });
  });
});

/**
 * LEGO 2.2: Depth Score Calculator Tests
 *
 * Purpose: Convert signal count to depth score (0-100)
 *
 * Business Logic:
 * - Calculate percentage of profile completion
 * - Maximum possible signals: 10 (test, GPA, 5 activities, major, state)
 * - Score = (signalCount / maxSignals) * 100
 * - Helps students understand profile completeness
 *
 * Zero-Breakage Guarantee:
 * - Return 0 for invalid inputs
 * - Cap at 100 (no scores > 100)
 */

describe('Lego 2.2: calculateDepthScore', () => {
  describe('Valid depth score calculations', () => {
    it('should return 0 for 0 signals', () => {
      const score = calculateDepthScore(0);
      expect(score).toBe(0);
    });

    it('should return 50 for half completion (5 of 10 signals)', () => {
      const score = calculateDepthScore(5);
      expect(score).toBe(50);
    });

    it('should return 100 for full completion (10 signals)', () => {
      const score = calculateDepthScore(10);
      expect(score).toBe(100);
    });

    it('should calculate percentage correctly (6 of 10 = 60%)', () => {
      const score = calculateDepthScore(6);
      expect(score).toBe(60);
    });

    it('should handle 3 signals (30%)', () => {
      const score = calculateDepthScore(3);
      expect(score).toBe(30);
    });
  });

  describe('Edge cases', () => {
    it('should cap at 100 even if signals exceed max (15 signals)', () => {
      const score = calculateDepthScore(15);
      expect(score).toBe(100);
    });

    it('should return 0 for negative signals', () => {
      const score = calculateDepthScore(-5);
      expect(score).toBe(0);
    });

    it('should return 0 for NaN', () => {
      const score = calculateDepthScore(NaN);
      expect(score).toBe(0);
    });
  });
});

/**
 * LEGO 2.3: Strength Identifier Tests
 *
 * Purpose: Identify profile strengths for student feedback
 *
 * Business Logic:
 * - Analyze profile signals to identify strong areas
 * - Return array of strength labels (e.g., "High GPA", "Strong Test Scores")
 * - Help students understand their competitive advantages
 * - Guide students on what to emphasize in applications
 *
 * Strength Criteria:
 * - High GPA: >= 3.5
 * - Strong Test Scores: SAT >= 1300 or ACT >= 28
 * - Rich Activities: 3+ activities
 * - Clear Major Direction: Has intended major
 *
 * Zero-Breakage Guarantee:
 * - Return empty array for profiles with no clear strengths
 * - Handle null/undefined profiles gracefully
 * - Pure function: No side effects
 */

describe('Lego 2.3: identifyStrengths', () => {
  describe('Individual strength detection', () => {
    it('should identify high GPA as a strength (GPA >= 3.5)', () => {
      const profile = {
        gpa: 3.8,
      };
      const strengths = identifyStrengths(profile);
      expect(strengths).toContain('High GPA');
    });

    it('should identify strong SAT score as a strength (SAT >= 1300)', () => {
      const profile = {
        sat: 1400,
      };
      const strengths = identifyStrengths(profile);
      expect(strengths).toContain('Strong Test Scores');
    });

    it('should identify rich activities as a strength (3+ activities)', () => {
      const profile = {
        activities: [
          { name: 'Debate Team', role: 'Captain' },
          { name: 'Robotics Club', role: 'Member' },
          { name: 'Volunteer Work', role: 'Volunteer' },
        ],
      };
      const strengths = identifyStrengths(profile);
      expect(strengths).toContain('Rich Extracurriculars');
    });

    it('should identify clear major direction as a strength', () => {
      const profile = {
        intendedMajor: 'Computer Science',
      };
      const strengths = identifyStrengths(profile);
      expect(strengths).toContain('Clear Academic Direction');
    });
  });

  describe('Multiple strengths', () => {
    it('should identify multiple strengths in a strong profile', () => {
      const profile = {
        sat: 1500,
        gpa: 3.9,
        activities: [
          { name: 'Debate Team' },
          { name: 'Robotics Club' },
          { name: 'Volunteer Work' },
        ],
        intendedMajor: 'Engineering',
      };
      const strengths = identifyStrengths(profile);
      expect(strengths.length).toBe(4); // All 4 strengths present
      expect(strengths).toContain('High GPA');
      expect(strengths).toContain('Strong Test Scores');
      expect(strengths).toContain('Rich Extracurriculars');
      expect(strengths).toContain('Clear Academic Direction');
    });
  });

  describe('Edge cases', () => {
    it('should return empty array for profile with no clear strengths', () => {
      const profile = {
        gpa: 2.5,
        sat: 900,
        activities: [{ name: 'Club' }], // Only 1 activity
      };
      const strengths = identifyStrengths(profile);
      expect(strengths).toEqual([]);
    });

    it('should return empty array for empty profile', () => {
      const profile = {};
      const strengths = identifyStrengths(profile);
      expect(strengths).toEqual([]);
    });

    it('should return empty array for null profile', () => {
      const strengths = identifyStrengths(null as any);
      expect(strengths).toEqual([]);
    });
  });
});

/**
 * LEGO 2.4: Growth Area Identifier Tests
 *
 * Purpose: Identify profile gaps for student improvement
 *
 * Business Logic:
 * - Identify missing or weak areas in student profile
 * - Return array of actionable improvement suggestions
 * - Help students strengthen their college applications
 * - Guide students on what to prioritize
 *
 * Growth Area Criteria (inverse of strengths):
 * - Low GPA: < 3.5 (needs improvement)
 * - Weak Test Scores: No test score, or SAT < 1300 / ACT < 28
 * - Limited Activities: < 3 activities
 * - No Major Direction: Missing intended major
 *
 * Zero-Breakage Guarantee:
 * - Return empty array for strong profiles (no growth areas)
 * - Handle null/undefined profiles gracefully
 * - Pure function: No side effects
 */

describe('Lego 2.4: identifyGrowthAreas', () => {
  describe('Individual growth area detection', () => {
    it('should identify low GPA as a growth area (GPA < 3.5)', () => {
      const profile = {
        gpa: 3.0,
      };
      const growthAreas = identifyGrowthAreas(profile);
      expect(growthAreas).toContain('Improve GPA');
    });

    it('should identify weak test scores as a growth area', () => {
      const profile = {
        sat: 1100,
      };
      const growthAreas = identifyGrowthAreas(profile);
      expect(growthAreas).toContain('Improve Test Scores');
    });

    it('should identify limited activities as a growth area (< 3 activities)', () => {
      const profile = {
        activities: [
          { name: 'Club' },
        ],
      };
      const growthAreas = identifyGrowthAreas(profile);
      expect(growthAreas).toContain('Add More Activities');
    });

    it('should identify missing major as a growth area', () => {
      const profile = {
        gpa: 3.8,
        sat: 1400,
      };
      const growthAreas = identifyGrowthAreas(profile);
      expect(growthAreas).toContain('Choose Intended Major');
    });
  });

  describe('Strong profiles with no growth areas', () => {
    it('should return empty array for strong profile with no gaps', () => {
      const profile = {
        sat: 1500,
        gpa: 3.9,
        activities: [
          { name: 'Debate Team' },
          { name: 'Robotics Club' },
          { name: 'Volunteer Work' },
        ],
        intendedMajor: 'Engineering',
      };
      const growthAreas = identifyGrowthAreas(profile);
      expect(growthAreas).toEqual([]);
    });
  });

  describe('Edge cases', () => {
    it('should return empty array for empty profile (no data to assess)', () => {
      const profile = {};
      const growthAreas = identifyGrowthAreas(profile);
      expect(growthAreas).toEqual([]);
    });

    it('should return empty array for null profile', () => {
      const growthAreas = identifyGrowthAreas(null as any);
      expect(growthAreas).toEqual([]);
    });
  });
});

/**
 * LEGO 2.5: Main Profile Depth Calculator (Orchestrator)
 *
 * Purpose: Unified entry point for complete profile depth analysis
 *
 * Business Logic:
 * - Combines all profile depth utilities into single function call
 * - Returns comprehensive analysis object with all metrics
 * - Simplifies integration for UI components
 * - Provides consistent data shape for frontend consumption
 *
 * What It Does:
 * 1. Counts profile signals (SAT/ACT, GPA, activities, major, state)
 * 2. Calculates depth score as percentage (0-100)
 * 3. Identifies profile strengths (positive feedback)
 * 4. Identifies growth areas (improvement suggestions)
 *
 * Zero-Breakage Guarantee:
 * - Handle null/undefined profiles gracefully
 * - Return valid data structure even for empty profiles
 * - Pure function: No side effects
 * - Consistent return type for all inputs
 */

describe('Lego 2.5: analyzeProfileDepth (Main Orchestrator)', () => {
  describe('Complete profile analysis', () => {
    it('should return comprehensive analysis for complete profile', () => {
      const profile = {
        sat: 1500,
        gpa: 3.9,
        activities: [
          { name: 'Debate Team', role: 'Captain' },
          { name: 'Robotics Club', role: 'Member' },
          { name: 'Volunteer Work', role: 'Volunteer' },
        ],
        intendedMajor: 'Engineering',
        state: 'CA',
      };

      const analysis = analyzeProfileDepth(profile);

      // Should calculate all metrics correctly
      expect(analysis.signalCount).toBe(7); // SAT(1) + GPA(1) + Activities(3) + Major(1) + State(1) = 7
      expect(analysis.depthScore).toBe(70); // 7/10 = 70%
      expect(analysis.strengths).toEqual([
        'High GPA',
        'Strong Test Scores',
        'Rich Extracurriculars',
        'Clear Academic Direction',
      ]);
      expect(analysis.growthAreas).toEqual([]); // No growth areas for strong profile
    });
  });

  describe('Empty profile handling', () => {
    it('should return zeros and empty arrays for empty profile', () => {
      const profile = {};

      const analysis = analyzeProfileDepth(profile);

      expect(analysis.signalCount).toBe(0);
      expect(analysis.depthScore).toBe(0);
      expect(analysis.strengths).toEqual([]);
      expect(analysis.growthAreas).toEqual([]); // No suggestions for empty profile
    });
  });

  describe('Partial profile analysis', () => {
    it('should return appropriate analysis for weak profile with growth areas', () => {
      const profile = {
        sat: 1100,
        gpa: 3.2,
      };

      const analysis = analyzeProfileDepth(profile);

      expect(analysis.signalCount).toBe(2); // SAT(1) + GPA(1)
      expect(analysis.depthScore).toBe(20); // 2/10 = 20%
      expect(analysis.strengths).toEqual([]); // No strengths (scores below thresholds)
      expect(analysis.growthAreas).toContain('Improve GPA'); // GPA < 3.5
      expect(analysis.growthAreas).toContain('Improve Test Scores'); // SAT < 1300
      expect(analysis.growthAreas).toContain('Choose Intended Major'); // Missing major
    });
  });
});
