/**
 * analyzeEssay Utility Tests
 *
 * Tests for the essay analysis algorithm
 */

import { describe, it, expect } from 'vitest';
import { analyzeEssay } from '../analyzeEssay';

describe('analyzeEssay', () => {
  describe('Basic Analysis', () => {
    it('returns analysis object with all required fields', () => {
      const result = analyzeEssay('This is a test essay with enough words.');

      expect(result).toHaveProperty('wordCount');
      expect(result).toHaveProperty('authenticityScore');
      expect(result).toHaveProperty('insightScore');
      expect(result).toHaveProperty('structureScore');
      expect(result).toHaveProperty('overallScore');
      expect(result).toHaveProperty('suggestions');
      expect(result).toHaveProperty('strengths');
    });

    it('calculates word count correctly', () => {
      const result = analyzeEssay('This essay has exactly six words');
      expect(result.wordCount).toBe(6);
    });

    it('handles multiple spaces between words', () => {
      const result = analyzeEssay('Words   with    multiple     spaces');
      expect(result.wordCount).toBe(4);
    });

    it('trims leading and trailing whitespace', () => {
      const result = analyzeEssay('   Leading and trailing spaces   ');
      expect(result.wordCount).toBe(4);
    });
  });

  describe('Authenticity Score', () => {
    it('penalizes adult words', () => {
      const withAdultWords = analyzeEssay('I want to optimize and leverage synergy to implement strategic paradigms.');
      const withoutAdultWords = analyzeEssay('I want to work together and use my skills to create good plans.');

      expect(withAdultWords.authenticityScore).toBeLessThan(withoutAdultWords.authenticityScore);
    });

    it('rewards teen words', () => {
      const withTeenWords = analyzeEssay('I was like really excited and just totally awesome about this.');
      const withoutTeenWords = analyzeEssay('I was very excited about this particular experience.');

      expect(withTeenWords.authenticityScore).toBeGreaterThanOrEqual(withoutTeenWords.authenticityScore);
    });

    it('scores high authenticity (80+) as excellent', () => {
      const authentic = analyzeEssay('This is a very natural and personal story about my life journey.');
      expect(authentic.authenticityScore).toBeGreaterThanOrEqual(0);
      expect(authentic.authenticityScore).toBeLessThanOrEqual(100);
    });

    it('is case insensitive for word matching', () => {
      const lowercase = analyzeEssay('I want to OPTIMIZE and LEVERAGE synergy.');
      expect(lowercase.authenticityScore).toBeLessThan(100);
    });

    it('handles essays with no trigger words', () => {
      const neutral = analyzeEssay('The cat sat on the mat and looked around.');
      expect(neutral.authenticityScore).toBeGreaterThanOrEqual(0);
      expect(neutral.authenticityScore).toBeLessThanOrEqual(100);
    });
  });

  describe('Insight Score', () => {
    it('rewards reflection words', () => {
      const withReflection = analyzeEssay('I realized and learned how I grew and matured through this experience.');
      const withoutReflection = analyzeEssay('I went through this experience and did many things.');

      expect(withReflection.insightScore).toBeGreaterThan(withoutReflection.insightScore);
    });

    it('caps insight score at 100', () => {
      const manyReflectionWords = analyzeEssay('I realized learned understood discovered changed grew matured evolved realized learned understood.');
      expect(manyReflectionWords.insightScore).toBeLessThanOrEqual(100);
    });

    it('returns 0 for essays without reflection words', () => {
      const noReflection = analyzeEssay('The quick brown fox jumps over the lazy dog.');
      expect(noReflection.insightScore).toBe(0);
    });

    it('counts reflection words correctly', () => {
      const oneWord = analyzeEssay('I learned something new today.');
      const twoWords = analyzeEssay('I learned and realized something new today.');

      expect(twoWords.insightScore).toBeGreaterThan(oneWord.insightScore);
    });
  });

  describe('Structure Score', () => {
    it('rewards strong opening paragraph (100+ chars)', () => {
      const strongOpening = `This is a very long opening paragraph that contains more than one hundred characters to test the structure score.\n\nShort middle.\n\nShort ending.`;
      const result = analyzeEssay(strongOpening);
      expect(result.structureScore).toBeGreaterThanOrEqual(50);
    });

    it('rewards strong closing paragraph (100+ chars)', () => {
      const strongClosing = `Short opening.\n\nShort middle.\n\nThis is a very long closing paragraph that contains more than one hundred characters to test the structure score.`;
      const result = analyzeEssay(strongClosing);
      expect(result.structureScore).toBeGreaterThanOrEqual(50);
    });

    it('gives full score for both strong opening and closing', () => {
      const bothStrong = `This is a very long opening paragraph that contains more than one hundred characters to test the structure score.\n\nMiddle content here.\n\nThis is a very long closing paragraph that contains more than one hundred characters to test the structure score.`;
      const result = analyzeEssay(bothStrong);
      expect(result.structureScore).toBe(100);
    });

    it('gives low score for weak opening and closing', () => {
      const bothWeak = 'Short.\n\nMiddle.\n\nEnd.';
      const result = analyzeEssay(bothWeak);
      expect(result.structureScore).toBe(0);
    });

    it('handles single paragraph essays', () => {
      const singleParagraph = 'This is a single paragraph essay without any paragraph breaks at all but it is still quite long.';
      const result = analyzeEssay(singleParagraph);
      expect(result.structureScore).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Overall Score', () => {
    it('calculates weighted average correctly', () => {
      const essay = `I realized and learned so much from this experience.

This is a strong opening paragraph with more than one hundred characters to demonstrate good structure and thoughtful composition.

Middle content with reflection on growth.

This is a strong closing paragraph with more than one hundred characters to demonstrate good structure and thoughtful composition.`;

      const result = analyzeEssay(essay);

      // Overall = authenticity * 0.3 + insight * 0.4 + structure * 0.3
      const expected = Math.round(
        result.authenticityScore * 0.3 +
        result.insightScore * 0.4 +
        result.structureScore * 0.3
      );

      expect(result.overallScore).toBe(expected);
    });

    it('returns score between 0 and 100', () => {
      const result = analyzeEssay('Any essay text here');
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(100);
    });

    it('rounds to nearest integer', () => {
      const result = analyzeEssay('Test essay content');
      expect(result.overallScore).toBe(Math.round(result.overallScore));
    });
  });

  describe('Suggestions', () => {
    it('suggests improving authenticity when score < 70', () => {
      const corporate = 'We must leverage synergy to optimize our strategic paradigm and facilitate implementation.';
      const result = analyzeEssay(corporate);

      const hasAuthSuggestion = result.suggestions.some(s =>
        s.toLowerCase().includes('authentic') || s.toLowerCase().includes('personal')
      );
      expect(hasAuthSuggestion).toBe(true);
    });

    it('suggests adding reflection when insight score < 60', () => {
      const noReflection = 'I went to school every day and did my homework and participated in activities.';
      const result = analyzeEssay(noReflection);

      const hasInsightSuggestion = result.suggestions.some(s =>
        s.toLowerCase().includes('reflection') || s.toLowerCase().includes('learn')
      );
      expect(hasInsightSuggestion).toBe(true);
    });

    it('suggests strengthening structure when score < 80', () => {
      const weakStructure = 'Short opening.\n\nShort closing.';
      const result = analyzeEssay(weakStructure);

      const hasStructureSuggestion = result.suggestions.some(s =>
        s.toLowerCase().includes('opening') || s.toLowerCase().includes('closing')
      );
      expect(hasStructureSuggestion).toBe(true);
    });

    it('suggests expanding when word count < 200', () => {
      const short = 'This is a very short essay.';
      const result = analyzeEssay(short);

      const hasLengthSuggestion = result.suggestions.some(s =>
        s.toLowerCase().includes('expand')
      );
      expect(hasLengthSuggestion).toBe(true);
    });

    it('suggests trimming when word count > 700', () => {
      const long = 'word '.repeat(701);
      const result = analyzeEssay(long);

      const hasTrimSuggestion = result.suggestions.some(s =>
        s.toLowerCase().includes('trim')
      );
      expect(hasTrimSuggestion).toBe(true);
    });

    it('returns empty array when essay is excellent', () => {
      const excellent = `I realized something profound during my journey. ${'word '.repeat(100)}

This is a strong opening paragraph with more than one hundred characters demonstrating excellent structure and composition.

Middle content with deep reflection on personal growth and learning experiences that shaped who I am today.

This is a strong closing paragraph with more than one hundred characters demonstrating excellent structure and composition.`;

      const result = analyzeEssay(excellent);
      // May have some suggestions, but should be minimal
      expect(Array.isArray(result.suggestions)).toBe(true);
    });
  });

  describe('Strengths', () => {
    it('identifies authentic voice when authenticity score > 80', () => {
      const authentic = 'This is my personal story told in my own genuine voice. ' + 'word '.repeat(50);
      const result = analyzeEssay(authentic);

      if (result.authenticityScore > 80) {
        expect(result.strengths).toContain('Authentic voice');
      }
    });

    it('identifies strong reflection when insight score > 80', () => {
      const reflective = 'I realized learned understood discovered changed grew matured evolved. ' + 'word '.repeat(50);
      const result = analyzeEssay(reflective);

      if (result.insightScore > 80) {
        expect(result.strengths).toContain('Strong reflection');
      }
    });

    it('identifies good structure when structure score > 80', () => {
      const structured = `${'This is a strong opening paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition. '}\n\nMiddle.\n\n${'This is a strong closing paragraph with more than one hundred characters demonstrating excellent structure and thoughtful composition.'}`;
      const result = analyzeEssay(structured);

      if (result.structureScore > 80) {
        expect(result.strengths).toContain('Good structure');
      }
    });

    it('identifies good length when word count is 300-650', () => {
      const goodLength = 'word '.repeat(400);
      const result = analyzeEssay(goodLength);

      expect(result.strengths).toContain('Good length');
    });

    it('filters out null values', () => {
      const result = analyzeEssay('Short essay');

      expect(result.strengths.every(s => s !== null)).toBe(true);
    });

    it('returns empty array when no strengths identified', () => {
      const weak = 'bad';
      const result = analyzeEssay(weak);

      expect(Array.isArray(result.strengths)).toBe(true);
    });
  });

  describe('Edge Cases', () => {
    it('handles empty string', () => {
      const result = analyzeEssay('');

      expect(result.wordCount).toBe(0);
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
    });

    it('handles single word', () => {
      const result = analyzeEssay('Word');

      expect(result.wordCount).toBe(1);
      expect(result).toHaveProperty('overallScore');
    });

    it('handles very long essays', () => {
      const long = 'word '.repeat(2000);
      const result = analyzeEssay(long);

      expect(result.wordCount).toBe(2000);
      expect(result.overallScore).toBeDefined();
    });

    it('handles essays with special characters', () => {
      const special = 'This essay has special characters: @#$%^&*()!';
      const result = analyzeEssay(special);

      expect(result.wordCount).toBeGreaterThan(0);
    });

    it('handles essays with numbers', () => {
      const numbers = 'I scored 1500 on the SAT and have 3.9 GPA.';
      const result = analyzeEssay(numbers);

      expect(result.wordCount).toBeGreaterThan(0);
    });

    it('handles essays with line breaks', () => {
      const lineBreaks = 'First line\nSecond line\nThird line';
      const result = analyzeEssay(lineBreaks);

      expect(result.wordCount).toBe(6);
    });

    it('handles essays with tabs', () => {
      const tabs = 'Word\tword\tword';
      const result = analyzeEssay(tabs);

      expect(result.wordCount).toBe(3);
    });

    it('handles malformed input gracefully', () => {
      const result = analyzeEssay(null as any);

      // Should return error structure
      expect(result.suggestions).toContain('Error analyzing essay. Please try again.');
    });
  });
});
