/**
 * TDD Tests for Sentence Complexity Analyzer
 *
 * These tests are written FIRST (before implementation)
 * They should FAIL initially, then pass after implementation
 */

import { describe, it, expect } from 'vitest';
import { SentenceComplexityAnalyzer } from '../analyzers/SentenceComplexityAnalyzer';

describe('Sentence Complexity Analyzer - TDD', () => {
  const analyzer = new SentenceComplexityAnalyzer();

  describe('analyzeSentenceLength()', () => {
    it('should detect short choppy sentences', () => {
      const text = 'I went to school. I saw my friend. We talked. It was fun.';
      const issues = analyzer.analyzeSentenceLength(text);

      expect(issues.length).toBeGreaterThan(0);
      expect(issues[0].type).toBe('short_sentences');
      expect(issues[0].severity).toBe('medium');
    });

    it('should detect excessively long sentences', () => {
      const text = 'I went to school and I saw my friend and we talked about the project that we had been working on for several weeks and it was really interesting because we had discovered so many new things that could help us improve our approach to the problem that we had been trying to solve.';
      const issues = analyzer.analyzeSentenceLength(text);

      expect(issues.length).toBeGreaterThan(0);
      expect(issues[0].type).toBe('long_sentence');
      expect(issues[0].severity).toBe('high');
    });

    it('should not flag well-balanced sentences', () => {
      const text = 'I have always been fascinated by robotics. When I joined the robotics club in ninth grade, I discovered a community of students who shared my passion. Together, we built a robot that competed in the state championship.';
      const issues = analyzer.analyzeSentenceLength(text);

      expect(issues.length).toBe(0);
    });

    it('should calculate average sentence length', () => {
      const text = 'Short one. This is a medium length sentence. This is a somewhat longer sentence with more words.';
      const avgLength = analyzer.getAverageSentenceLength(text);

      expect(avgLength).toBeGreaterThan(5);
      expect(avgLength).toBeLessThan(15);
    });
  });

  describe('analyzeSentenceVariety()', () => {
    it('should detect repetitive sentence structure', () => {
      const text = 'I went to the store. I bought some food. I came back home. I cooked dinner.';
      const issues = analyzer.analyzeSentenceVariety(text);

      expect(issues.length).toBeGreaterThan(0);
      expect(issues[0].type).toBe('repetitive_structure');
      expect(issues[0].reason).toContain('sentence structure');
    });

    it('should detect lack of varied sentence starters', () => {
      const text = 'The day started early. The sun rose at six. The birds began singing. The world woke up.';
      const issues = analyzer.analyzeSentenceVariety(text);

      expect(issues.length).toBeGreaterThan(0);
    });

    it('should not flag varied sentence structures', () => {
      const text = 'I love coding. When I started programming, everything changed. Building apps has become my passion. Sometimes, late at night, I lose track of time.';
      const issues = analyzer.analyzeSentenceVariety(text);

      expect(issues.length).toBe(0);
    });

    it('should calculate variety score (0-100)', () => {
      const text = 'I went home. I ate dinner. I did homework. I went to bed.';
      const score = analyzer.getSentenceVarietyScore(text);

      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
      expect(score).toBeLessThan(50); // Low variety
    });
  });

  describe('analyzeConjunctionUsage()', () => {
    it('should detect run-on sentences with excessive "and"', () => {
      const text = 'I went to school and I saw my friend and we went to class.';
      const issues = analyzer.analyzeConjunctionUsage(text);

      expect(issues.length).toBeGreaterThan(0);
      expect(issues[0].type).toBe('excessive_conjunctions');
      expect(issues[0].text).toContain('and');
    });

    it('should detect overuse of "but"', () => {
      const text = 'I like math but I also like science but sometimes I prefer English but history is interesting too.';
      const issues = analyzer.analyzeConjunctionUsage(text);

      expect(issues.length).toBeGreaterThan(0);
    });

    it('should not flag appropriate conjunction use', () => {
      const text = 'I enjoy math and science. However, I also appreciate literature. While STEM is my focus, I value the humanities.';
      const issues = analyzer.analyzeConjunctionUsage(text);

      expect(issues.length).toBe(0);
    });
  });

  describe('analyzeSentenceStarters()', () => {
    it('should detect varied sentence starters', () => {
      const text = 'I love coding. When I started, everything changed. Building apps is my passion. Through this experience, I grew.';
      const starters = analyzer.analyzeSentenceStarters(text);

      expect(starters.length).toBe(4);
      expect(starters.filter(s => s.startsWithPronoun).length).toBeLessThan(4);
    });

    it('should flag all sentences starting with "I"', () => {
      const text = 'I went to school. I saw my friend. I had lunch. I went home.';
      const starters = analyzer.analyzeSentenceStarters(text);

      expect(starters.length).toBe(4);
      expect(starters.every(s => s.startsWithPronoun)).toBe(true);
    });

    it('should calculate starter variety percentage', () => {
      const text = 'I went home. When I arrived, I was tired. Through the door, I saw my family.';
      const variety = analyzer.getSentenceStarterVariety(text);

      expect(variety).toBeGreaterThanOrEqual(0);
      expect(variety).toBeLessThanOrEqual(100);
      expect(variety).toBeGreaterThan(25); // Some variety present
    });
  });

  describe('getComplexityScore()', () => {
    it('should return a score between 0-100', () => {
      const text = 'I went to school. I saw my friend.';
      const score = analyzer.getComplexityScore(text);

      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should give low score to simple choppy writing', () => {
      const text = 'I went home. I ate food. I did work. I went to bed.';
      const score = analyzer.getComplexityScore(text);

      expect(score).toBeLessThan(50);
    });

    it('should give high score to well-varied complex writing', () => {
      const text = 'I have always been fascinated by artificial intelligence. When I joined the AI club, I discovered machine learning. Building neural networks challenged me. Through these experiences, my passion deepened.';
      const score = analyzer.getComplexityScore(text);

      expect(score).toBeGreaterThan(70);
    });

    it('should give medium score to run-on sentences', () => {
      const text = 'I went to school and I saw my friend and we talked about homework and it was really interesting.';
      const score = analyzer.getComplexityScore(text);

      expect(score).toBeGreaterThan(30);
      expect(score).toBeLessThan(70);
    });
  });

  describe('getSuggestions()', () => {
    it('should provide suggestions for short choppy sentences', () => {
      const text = 'I went home. I ate dinner. I did homework.';
      const issues = analyzer.analyze(text);
      const suggestions = analyzer.getSuggestions(issues);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.includes('Vary') || s.includes('Combine'))).toBe(true);
    });

    it('should provide suggestions for long sentences', () => {
      const text = 'I went to school and I saw my friend and we talked about the project that we had been working on for several weeks and it was really interesting because we had discovered so many new things.';
      const issues = analyzer.analyze(text);
      const suggestions = analyzer.getSuggestions(issues);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.includes('Break') || s.includes('Split'))).toBe(true);
    });

    it('should provide suggestions for repetitive structure', () => {
      const text = 'I went to the store. I bought some food. I came back home.';
      const issues = analyzer.analyze(text);
      const suggestions = analyzer.getSuggestions(issues);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.includes('sentence structure') || s.includes('starters'))).toBe(true);
    });

    it('should return empty array for well-written text', () => {
      const text = 'I have always been fascinated by robotics. When I joined the club, everything changed. Building robots has become my passion.';
      const issues = analyzer.analyze(text);
      const suggestions = analyzer.getSuggestions(issues);

      expect(suggestions.length).toBe(0);
    });
  });

  describe('analyze() - Main analysis method', () => {
    it('should return all issue types', () => {
      const text = 'I went home. I ate food. I did work and I watched TV and I went to bed.';
      const issues = analyzer.analyze(text);

      expect(Array.isArray(issues)).toBe(true);
      expect(issues.length).toBeGreaterThan(0);
    });

    it('should detect multiple issue types in one text', () => {
      const text = 'I went to school. I saw my friend. I talked to him and I told him about my project and I showed him my work and he said it was good.';
      const issues = analyzer.analyze(text);

      const issueTypes = new Set(issues.map(i => i.type));
      expect(issueTypes.size).toBeGreaterThan(1); // Multiple types
    });

    it('should return empty array for excellent writing', () => {
      const text = 'I have always been fascinated by artificial intelligence. When I first encountered machine learning in my sophomore year, I was captivated by its potential. Building neural networks became my obsession. Through countless late nights debugging code, I discovered not just algorithms, but my own resilience.';
      const issues = analyzer.analyze(text);

      expect(issues.length).toBe(0);
    });

    it('should include severity in all issues', () => {
      const text = 'I went home. I ate food.';
      const issues = analyzer.analyze(text);

      issues.forEach(issue => {
        expect(['high', 'medium', 'low']).toContain(issue.severity);
      });
    });

    it('should include reason in all issues', () => {
      const text = 'I went home. I ate food.';
      const issues = analyzer.analyze(text);

      issues.forEach(issue => {
        expect(issue.reason).toBeDefined();
        expect(issue.reason.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle empty string', () => {
      const text = '';
      const issues = analyzer.analyze(text);

      expect(issues).toEqual([]);
    });

    it('should handle single sentence', () => {
      const text = 'I love coding.';
      const issues = analyzer.analyze(text);

      expect(Array.isArray(issues)).toBe(true);
    });

    it('should handle text with no periods (single long text)', () => {
      const text = 'I went to school and saw my friend and we talked';
      const issues = analyzer.analyze(text);

      expect(Array.isArray(issues)).toBe(true);
    });

    it('should handle text with multiple punctuation types', () => {
      const text = 'I love coding! Do you? Yes, I do. It\'s amazing.';
      const issues = analyzer.analyze(text);

      expect(Array.isArray(issues)).toBe(true);
    });
  });

  describe('Integration with word lists', () => {
    it('should work independently of word lists', () => {
      const text = 'Short. Another short. One more.';
      const issues = analyzer.analyze(text);

      expect(issues.length).toBeGreaterThan(0);
    });

    it('should analyze structure, not just vocabulary', () => {
      const text = 'Leverage synergy. Optimize paradigm. Facilitate implementation.'; // Adult words but choppy
      const issues = analyzer.analyze(text);

      expect(issues.length).toBeGreaterThan(0); // Structure issues despite vocabulary
    });
  });

  describe('Type safety and exports', () => {
    it('should be instantiable', () => {
      const newAnalyzer = new SentenceComplexityAnalyzer();
      expect(newAnalyzer).toBeInstanceOf(SentenceComplexityAnalyzer);
    });

    it('should have all required methods', () => {
      expect(typeof analyzer.analyze).toBe('function');
      expect(typeof analyzer.analyzeSentenceLength).toBe('function');
      expect(typeof analyzer.analyzeSentenceVariety).toBe('function');
      expect(typeof analyzer.analyzeConjunctionUsage).toBe('function');
      expect(typeof analyzer.analyzeSentenceStarters).toBe('function');
      expect(typeof analyzer.getComplexityScore).toBe('function');
      expect(typeof analyzer.getSuggestions).toBe('function');
    });
  });
});
