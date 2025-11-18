/**
 * TDD Tests for Expanded Word Lists
 *
 * These tests are written FIRST (before implementation)
 * They should FAIL initially, then pass after implementation
 */

import { describe, it, expect } from 'vitest';

// Import the module that doesn't exist yet (will fail)
import {
  ADULT_WORDS,
  TEEN_WORDS,
  REFLECTION_WORDS,
  FILLER_WORDS,
  PASSIVE_INDICATORS,
  PERSONAL_VOICE,
  CONCRETE_DETAILS,
  getWordListStats
} from '../data/expanded-word-lists';

describe('Expanded Word Lists - TDD', () => {

  describe('ADULT_WORDS', () => {
    it('should contain at least 80 words (10x improvement over 8)', () => {
      expect(ADULT_WORDS.length).toBeGreaterThanOrEqual(80);
    });

    it('should include original 8 adult words', () => {
      const originalWords = ['synergy', 'paradigm', 'optimize', 'leverage', 'utilize', 'facilitate', 'implement', 'strategic'];
      originalWords.forEach(word => {
        expect(ADULT_WORDS).toContain(word);
      });
    });

    it('should be all lowercase for case-insensitive matching', () => {
      ADULT_WORDS.forEach(word => {
        expect(word).toBe(word.toLowerCase());
      });
    });

    it('should not have duplicates', () => {
      const uniqueWords = new Set(ADULT_WORDS);
      expect(uniqueWords.size).toBe(ADULT_WORDS.length);
    });

    it('should include business jargon', () => {
      expect(ADULT_WORDS).toContain('stakeholder');
      expect(ADULT_WORDS).toContain('deliverable');
      expect(ADULT_WORDS).toContain('bandwidth');
    });

    it('should include academic jargon', () => {
      expect(ADULT_WORDS).toContain('methodology');
      expect(ADULT_WORDS).toContain('hypothesis');
      expect(ADULT_WORDS).toContain('empirical');
    });
  });

  describe('TEEN_WORDS', () => {
    it('should contain at least 40 words (5x improvement over 8)', () => {
      expect(TEEN_WORDS.length).toBeGreaterThanOrEqual(40);
    });

    it('should include original 8 teen words', () => {
      const originalWords = ['like', 'just', 'really', 'kind of', 'actually', 'basically', 'totally', 'awesome'];
      originalWords.forEach(word => {
        expect(TEEN_WORDS.includes(word) || TEEN_WORDS.includes(word.replace(' ', ''))).toBe(true);
      });
    });

    it('should include modern slang', () => {
      expect(TEEN_WORDS).toContain('lowkey');
      expect(TEEN_WORDS).toContain('literally');
    });

    it('should include conversational markers', () => {
      expect(TEEN_WORDS).toContain('so');
      expect(TEEN_WORDS).toContain('well');
      expect(TEEN_WORDS).toContain('okay');
    });
  });

  describe('REFLECTION_WORDS', () => {
    it('should contain at least 40 words (5x improvement over 8)', () => {
      expect(REFLECTION_WORDS.length).toBeGreaterThanOrEqual(40);
    });

    it('should include original 8 reflection words', () => {
      const originalWords = ['realized', 'learned', 'understood', 'discovered', 'changed', 'grew', 'matured', 'evolved'];
      originalWords.forEach(word => {
        expect(REFLECTION_WORDS).toContain(word);
      });
    });

    it('should include realization words', () => {
      expect(REFLECTION_WORDS).toContain('recognized');
      expect(REFLECTION_WORDS).toContain('noticed');
    });

    it('should include growth words', () => {
      expect(REFLECTION_WORDS).toContain('developed');
      expect(REFLECTION_WORDS).toContain('transformed');
    });
  });

  describe('FILLER_WORDS', () => {
    it('should contain at least 30 weak filler words', () => {
      expect(FILLER_WORDS.length).toBeGreaterThanOrEqual(30);
    });

    it('should include common weak adjectives', () => {
      expect(FILLER_WORDS).toContain('very');
      expect(FILLER_WORDS).toContain('really');
      expect(FILLER_WORDS).toContain('good');
      expect(FILLER_WORDS).toContain('bad');
    });

    it('should include vague nouns', () => {
      expect(FILLER_WORDS).toContain('thing');
      expect(FILLER_WORDS).toContain('stuff');
    });
  });

  describe('PASSIVE_INDICATORS', () => {
    it('should contain at least 20 passive voice patterns', () => {
      expect(PASSIVE_INDICATORS.length).toBeGreaterThanOrEqual(20);
    });

    it('should include "to be" verbs', () => {
      expect(PASSIVE_INDICATORS).toContain('was');
      expect(PASSIVE_INDICATORS).toContain('were');
      expect(PASSIVE_INDICATORS).toContain('been');
    });

    it('should include passive constructions', () => {
      expect(PASSIVE_INDICATORS).toContain('was given');
      expect(PASSIVE_INDICATORS).toContain('were told');
    });
  });

  describe('PERSONAL_VOICE', () => {
    it('should contain at least 15 first-person indicators', () => {
      expect(PERSONAL_VOICE.length).toBeGreaterThanOrEqual(15);
    });

    it('should include first-person pronouns', () => {
      expect(PERSONAL_VOICE).toContain('i');
      expect(PERSONAL_VOICE).toContain('me');
      expect(PERSONAL_VOICE).toContain('my');
    });

    it('should include first-person expressions', () => {
      expect(PERSONAL_VOICE).toContain('i felt');
      expect(PERSONAL_VOICE).toContain('i thought');
    });
  });

  describe('CONCRETE_DETAILS', () => {
    it('should contain at least 20 concrete detail words', () => {
      expect(CONCRETE_DETAILS.length).toBeGreaterThanOrEqual(20);
    });

    it('should include sensory words', () => {
      expect(CONCRETE_DETAILS).toContain('saw');
      expect(CONCRETE_DETAILS).toContain('heard');
      expect(CONCRETE_DETAILS).toContain('felt');
    });

    it('should include specific measurements', () => {
      expect(CONCRETE_DETAILS).toContain('inches');
      expect(CONCRETE_DETAILS).toContain('minutes');
    });
  });

  describe('getWordListStats()', () => {
    it('should return statistics for all word lists', () => {
      const stats = getWordListStats();

      expect(stats).toHaveProperty('adultWords');
      expect(stats).toHaveProperty('teenWords');
      expect(stats).toHaveProperty('reflectionWords');
      expect(stats).toHaveProperty('fillerWords');
      expect(stats).toHaveProperty('passiveIndicators');
      expect(stats).toHaveProperty('personalVoice');
      expect(stats).toHaveProperty('concreteDetails');
      expect(stats).toHaveProperty('total');
    });

    it('should have total of at least 280 words', () => {
      const stats = getWordListStats();
      expect(stats.total).toBeGreaterThanOrEqual(280);
    });

    it('should have 10x more words than original system (24 words)', () => {
      const stats = getWordListStats();
      expect(stats.total).toBeGreaterThanOrEqual(240); // 10x of 24
    });

    it('should calculate total correctly', () => {
      const stats = getWordListStats();
      const calculatedTotal = stats.adultWords + stats.teenWords + stats.reflectionWords +
                              stats.fillerWords + stats.passiveIndicators + stats.personalVoice +
                              stats.concreteDetails;
      expect(stats.total).toBe(calculatedTotal);
    });
  });

  describe('Real-world usage patterns', () => {
    it('should detect adult words in formal essay', () => {
      const formalText = "We must leverage our core competencies to synergize deliverables and optimize stakeholder value propositions.";
      const words = formalText.toLowerCase().split(/\s+/);
      const adultWordCount = words.filter(w => ADULT_WORDS.includes(w as any)).length;

      expect(adultWordCount).toBeGreaterThan(3); // Should catch multiple
    });

    it('should detect teen words in authentic essay', () => {
      const teenText = "I was like, super nervous, but I just knew I had to try. It was literally the hardest thing ever.";
      const words = teenText.toLowerCase().split(/\s+/);
      const teenWordCount = words.filter(w => TEEN_WORDS.includes(w as any)).length;

      expect(teenWordCount).toBeGreaterThan(3);
    });

    it('should detect reflection in growth essay', () => {
      const reflectionText = "I realized that I had changed. I learned so much and matured as a person. This experience transformed me.";
      const words = reflectionText.toLowerCase().split(/\s+/);
      const reflectionCount = words.filter(w => REFLECTION_WORDS.includes(w as any)).length;

      expect(reflectionCount).toBeGreaterThan(3);
    });

    it('should detect filler words in weak writing', () => {
      const weakText = "It was very good and really nice. The thing is that stuff like this is pretty important.";
      const words = weakText.toLowerCase().split(/\s+/);
      const fillerCount = words.filter(w => FILLER_WORDS.includes(w as any)).length;

      expect(fillerCount).toBeGreaterThan(5);
    });
  });

  describe('Type safety', () => {
    it('should be readonly arrays (const assertions)', () => {
      // TypeScript should enforce these are readonly
      // This test ensures type safety
      const adultWords: readonly string[] = ADULT_WORDS;
      const teenWords: readonly string[] = TEEN_WORDS;

      expect(Array.isArray(adultWords)).toBe(true);
      expect(Array.isArray(teenWords)).toBe(true);
    });
  });
});
