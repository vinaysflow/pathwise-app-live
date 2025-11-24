/**
 * Keyword Matcher Tests
 *
 * Tests for Module 2: Precision Keyword Matching
 * CORE BUG FIX: Prevents "Fashion Technology" matching "Computer Science"
 *
 * Philosophy: Exact matching with word boundaries, not substring matching
 */

import { describe, it, expect } from 'vitest';
import { matchMajorToStrength, type KeywordMatch, type MatchType } from './keywordMatcher';

describe('KeywordMatcher - Module 2', () => {
  describe('CRITICAL BUG FIX: Prevent False Positives', () => {
    it('should NOT match "Computer Science" to "Fashion Technology"', () => {
      const result = matchMajorToStrength('Computer Science', 'Fashion Technology');

      expect(result.type).toBe('none');
      expect(result.confidence).toBe(0);
      expect(result.points).toBe(0);
      expect(result.reason.toLowerCase()).toContain('no match');
    });

    it('should NOT match "Tech" substring to "Fashion Technology"', () => {
      // This was the original bug: "tech" substring matched "Technology"
      const result = matchMajorToStrength('Technology', 'Fashion Technology');

      expect(result.type).toBe('none');
      expect(result.confidence).toBe(0);
      expect(result.reason).toContain('no match');
    });

    it('should NOT match "Engineering" to "Fashion Institute"', () => {
      const result = matchMajorToStrength('Engineering', 'Fashion Institute');

      expect(result.type).toBe('none');
      expect(result.confidence).toBe(0);
    });

    it('should NOT match "Science" to "Fashion Technology" ', () => {
      const result = matchMajorToStrength('Science', 'Fashion Technology');

      expect(result.type).toBe('none');
      expect(result.confidence).toBe(0);
    });
  });

  describe('Exact Match Detection', () => {
    it('should EXACT match "Computer Science" to "Computer Science"', () => {
      const result = matchMajorToStrength('Computer Science', 'Computer Science');

      expect(result.type).toBe('exact');
      expect(result.confidence).toBe(1.0);
      expect(result.points).toBe(10);
      expect(result.matchedStrength).toBe('Computer Science');
      expect(result.reason).toContain('exact match');
    });

    it('should handle case-insensitive exact matches', () => {
      const result = matchMajorToStrength('computer science', 'Computer Science');

      expect(result.type).toBe('exact');
      expect(result.confidence).toBe(1.0);
    });

    it('should exact match with extra whitespace normalized', () => {
      const result = matchMajorToStrength('Computer  Science', 'Computer Science');

      expect(result.type).toBe('exact');
      expect(result.confidence).toBe(1.0);
    });

    it('should exact match "Engineering" to "Engineering"', () => {
      const result = matchMajorToStrength('Engineering', 'Engineering');

      expect(result.type).toBe('exact');
      expect(result.confidence).toBe(1.0);
      expect(result.points).toBe(10);
    });

    it('should exact match compound fields', () => {
      const result = matchMajorToStrength(
        'Electrical Engineering',
        'Electrical Engineering'
      );

      expect(result.type).toBe('exact');
      expect(result.confidence).toBe(1.0);
    });
  });

  describe('Related Field Matching', () => {
    it('should match "Computer Science" to "Engineering" as related', () => {
      const relatedFields = ['Engineering', 'Mathematics', 'Information Technology'];
      const result = matchMajorToStrength('Computer Science', 'Engineering', relatedFields);

      expect(result.type).toBe('related');
      expect(result.confidence).toBeGreaterThan(0.5);
      expect(result.confidence).toBeLessThan(1.0);
      expect(result.points).toBeGreaterThan(0);
      expect(result.points).toBeLessThan(10);
      expect(result.reason.toLowerCase()).toContain('related field');
    });

    it('should match "Biology" to "Pre-Med" as related', () => {
      const relatedFields = ['Pre-Med', 'Chemistry', 'Health Sciences'];
      const result = matchMajorToStrength('Biology', 'Pre-Med', relatedFields);

      expect(result.type).toBe('related');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should match "Economics" to "Business" as related', () => {
      const relatedFields = ['Business', 'Finance', 'Management'];
      const result = matchMajorToStrength('Economics', 'Business', relatedFields);

      expect(result.type).toBe('related');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should give lower confidence for weaker relationships', () => {
      const relatedFields = ['Physics', 'Chemistry']; // Weaker relationship
      const result = matchMajorToStrength('Computer Science', 'Physics', relatedFields);

      expect(result.type).toBe('related');
      expect(result.confidence).toBeLessThan(0.8);
    });
  });

  describe('Partial Match Detection (Abbreviations/Synonyms)', () => {
    it('should partial match "CS" to "Computer Science"', () => {
      const result = matchMajorToStrength('CS', 'Computer Science');

      expect(result.type).toBe('partial');
      expect(result.confidence).toBeGreaterThan(0.5);
      expect(result.reason.toLowerCase()).toContain('abbreviation');
    });

    it('should partial match "Econ" to "Economics"', () => {
      const result = matchMajorToStrength('Econ', 'Economics');

      expect(result.type).toBe('partial');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should partial match "Poly Sci" to "Political Science"', () => {
      const result = matchMajorToStrength('Poly Sci', 'Political Science');

      expect(result.type).toBe('partial');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should partial match "Pre-Med" to "Pre-Medical"', () => {
      const result = matchMajorToStrength('Pre-Med', 'Pre-Medical');

      expect(result.type).toBe('partial');
      expect(result.confidence).toBeGreaterThan(0.5);
    });
  });

  describe('No Match Detection', () => {
    it('should return none for completely unrelated fields', () => {
      const result = matchMajorToStrength('Computer Science', 'Fashion Design');

      expect(result.type).toBe('none');
      expect(result.confidence).toBe(0);
      expect(result.points).toBe(0);
    });

    it('should return none for "Engineering" vs "Art History"', () => {
      const result = matchMajorToStrength('Engineering', 'Art History');

      expect(result.type).toBe('none');
      expect(result.confidence).toBe(0);
    });

    it('should return none for substring matches without semantic meaning', () => {
      // "Art" is substring of "Computer Science", but no semantic relationship
      const result = matchMajorToStrength('Art', 'Computer Science');

      expect(result.type).toBe('none');
      expect(result.confidence).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty strings gracefully', () => {
      const result = matchMajorToStrength('', 'Computer Science');

      expect(result.type).toBe('none');
      expect(result.confidence).toBe(0);
    });

    it('should handle null/undefined gracefully', () => {
      const result1 = matchMajorToStrength(null as any, 'Computer Science');
      const result2 = matchMajorToStrength('Computer Science', null as any);

      expect(result1.type).toBe('none');
      expect(result2.type).toBe('none');
    });

    it('should handle special characters', () => {
      const result = matchMajorToStrength('Computer Science (BS)', 'Computer Science');

      expect(result.type).toBe('exact');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should handle accented characters', () => {
      const result = matchMajorToStrength('Español', 'Spanish');

      expect(result.type).not.toBe('none');
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle very long field names', () => {
      const longField =
        'Bachelor of Science in Computer Science and Engineering with a Focus on Artificial Intelligence';
      const result = matchMajorToStrength('Computer Science', longField);

      expect(result.type).not.toBe('none');
      expect(result.confidence).toBeGreaterThan(0);
    });
  });

  describe('Points Assignment', () => {
    it('should assign 10 points for exact matches', () => {
      const result = matchMajorToStrength('Computer Science', 'Computer Science');
      expect(result.points).toBe(10);
    });

    it('should assign 5-7 points for related field matches', () => {
      const relatedFields = ['Engineering'];
      const result = matchMajorToStrength('Computer Science', 'Engineering', relatedFields);

      expect(result.points).toBeGreaterThanOrEqual(5);
      expect(result.points).toBeLessThanOrEqual(7);
    });

    it('should assign 3-5 points for partial matches', () => {
      const result = matchMajorToStrength('CS', 'Computer Science');

      expect(result.points).toBeGreaterThanOrEqual(3);
      expect(result.points).toBeLessThanOrEqual(5);
    });

    it('should assign 0 points for no match', () => {
      const result = matchMajorToStrength('Computer Science', 'Fashion Design');
      expect(result.points).toBe(0);
    });
  });

  describe('Real-World STEM Major Scenarios', () => {
    it('should correctly match Computer Science majors', () => {
      const testCases = [
        { major: 'Computer Science', strength: 'Computer Science', expected: 'exact' },
        { major: 'Computer Science', strength: 'Engineering', expected: 'related' },
        { major: 'Computer Science', strength: 'Mathematics', expected: 'related' },
        { major: 'Computer Science', strength: 'Information Technology', expected: 'related' },
        { major: 'Computer Science', strength: 'Fashion Technology', expected: 'none' },
        { major: 'Computer Science', strength: 'Liberal Arts', expected: 'none' },
      ];

      testCases.forEach(({ major, strength, expected }) => {
        const result = matchMajorToStrength(major, strength, [
          'Engineering',
          'Mathematics',
          'Information Technology',
        ]);
        expect(result.type).toBe(expected);
      });
    });

    it('should correctly match Engineering majors', () => {
      const testCases = [
        { major: 'Engineering', strength: 'Engineering', expected: 'exact' },
        { major: 'Engineering', strength: 'Computer Science', expected: 'related' },
        { major: 'Engineering', strength: 'Mathematics', expected: 'related' },
        { major: 'Engineering', strength: 'Physics', expected: 'related' },
        { major: 'Engineering', strength: 'Fashion Institute', expected: 'none' },
      ];

      testCases.forEach(({ major, strength, expected }) => {
        const result = matchMajorToStrength(major, strength, [
          'Computer Science',
          'Mathematics',
          'Physics',
        ]);
        expect(result.type).toBe(expected);
      });
    });
  });

  describe('Real-World Non-STEM Major Scenarios', () => {
    it('should correctly match Business majors', () => {
      const testCases = [
        { major: 'Business', strength: 'Business', expected: 'exact' },
        { major: 'Business', strength: 'Economics', expected: 'related' },
        { major: 'Business', strength: 'Finance', expected: 'related' },
        { major: 'Business', strength: 'Engineering', expected: 'none' },
      ];

      testCases.forEach(({ major, strength, expected }) => {
        const result = matchMajorToStrength(major, strength, ['Economics', 'Finance', 'Management']);
        expect(result.type).toBe(expected);
      });
    });

    it('should correctly match Fashion Design majors', () => {
      const testCases = [
        { major: 'Fashion Design', strength: 'Fashion Design', expected: 'exact' },
        { major: 'Fashion Design', strength: 'Fashion Technology', expected: 'related' },
        { major: 'Fashion Design', strength: 'Art & Design', expected: 'related' },
        { major: 'Fashion Design', strength: 'Computer Science', expected: 'none' },
      ];

      testCases.forEach(({ major, strength, expected }) => {
        const result = matchMajorToStrength(major, strength, [
          'Fashion Technology',
          'Art & Design',
          'Textile Design',
        ]);
        expect(result.type).toBe(expected);
      });
    });
  });

  describe('Word Boundary Testing (Critical)', () => {
    it('should use word boundaries for matching', () => {
      // "tech" should NOT match "Technology" as substring
      // Only full words should match
      const testCases = [
        { major: 'tech', strength: 'Technology', shouldMatch: false },
        { major: 'science', strength: 'Computer Science', shouldMatch: false },
        { major: 'art', strength: 'Computer Science', shouldMatch: false },
        { major: 'Computer', strength: 'Computer Science', shouldMatch: false },
      ];

      testCases.forEach(({ major, strength, shouldMatch }) => {
        const result = matchMajorToStrength(major, strength);
        if (shouldMatch) {
          expect(result.type).not.toBe('none');
        } else {
          expect(result.type).toBe('none');
        }
      });
    });
  });
});
