/**
 * TDD Tests for Essay Analyzer Integration
 *
 * Tests integration of:
 * - Expanded word lists
 * - Cliché detection
 * - Show vs Tell analysis
 * - Sentence complexity analysis
 */

import { describe, it, expect } from 'vitest';
import { EssayAnalyzer } from '../core/EssayAnalyzer';

describe('Essay Analyzer Integration - TDD', () => {
  const analyzer = new EssayAnalyzer();

  describe('Feature flags and options', () => {
    it('should accept analysis options', () => {
      const text = 'I have always been fascinated by science.';
      const options = {
        enableClicheDetection: true,
        enableShowVsTell: true,
        enableSentenceComplexity: true,
        enableExpandedWordLists: true
      };

      const result = analyzer.analyze(text, undefined, options);

      expect(result).toBeDefined();
      expect(result.wordCount).toBeGreaterThan(0);
    });

    it('should work without options (backward compatibility)', () => {
      const text = 'I have always been fascinated by science.';
      const result = analyzer.analyze(text);

      expect(result).toBeDefined();
      expect(result.wordCount).toBeGreaterThan(0);
      expect(result.issues).toBeDefined();
      expect(result.suggestions).toBeDefined();
    });

    it('should work with partial options', () => {
      const text = 'I have always been fascinated by science.';
      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: true
      });

      expect(result).toBeDefined();
      expect(result.wordCount).toBeGreaterThan(0);
    });
  });

  describe('Cliché detection integration', () => {
    it('should detect clichés when enabled', () => {
      const text = 'Ever since I was a child, I have been fascinated by science.';
      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: true
      });

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some(issue =>
        issue.message.toLowerCase().includes('cliché')
      )).toBe(true);
    });

    it('should not detect clichés when disabled', () => {
      const text = 'Ever since I was a child, I have been fascinated by science.';
      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: false
      });

      // Might have other issues, but not cliché
      const clicheIssues = result.issues.filter(issue =>
        issue.message.toLowerCase().includes('cliché')
      );
      expect(clicheIssues.length).toBe(0);
    });

    it('should include cliché count in extended results', () => {
      const text = 'Ever since I was a child, I have been fascinated by science. Webster\'s Dictionary defines science as knowledge.';
      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: true
      });

      // Should have clicheCount property
      expect(result).toHaveProperty('clicheCount');
      if ('clicheCount' in result) {
        expect(result.clicheCount).toBeGreaterThan(0);
      }
    });
  });

  describe('Show vs Tell integration', () => {
    it('should detect telling when enabled', () => {
      const text = 'I was very nervous before the presentation. It was amazing.';
      const result = analyzer.analyze(text, undefined, {
        enableShowVsTell: true
      });

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some(issue =>
        issue.message.toLowerCase().includes('telling') ||
        issue.message.toLowerCase().includes('show')
      )).toBe(true);
    });

    it('should not detect show/tell when disabled', () => {
      const text = 'I was very nervous before the presentation.';
      const result = analyzer.analyze(text, undefined, {
        enableShowVsTell: false
      });

      const showTellIssues = result.issues.filter(issue =>
        issue.message.toLowerCase().includes('telling') ||
        issue.message.toLowerCase().includes('show')
      );
      expect(showTellIssues.length).toBe(0);
    });

    it('should include show vs tell score in extended results', () => {
      const text = 'I walked across the stage. My hands trembled. The audience clapped.';
      const result = analyzer.analyze(text, undefined, {
        enableShowVsTell: true
      });

      expect(result).toHaveProperty('showVsTellScore');
      if ('showVsTellScore' in result) {
        expect(result.showVsTellScore).toBeGreaterThanOrEqual(0);
        expect(result.showVsTellScore).toBeLessThanOrEqual(100);
      }
    });
  });

  describe('Sentence complexity integration', () => {
    it('should detect choppy sentences when enabled', () => {
      const text = 'I went home. I ate food. I did homework.';
      const result = analyzer.analyze(text, undefined, {
        enableSentenceComplexity: true
      });

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some(issue =>
        issue.message.toLowerCase().includes('short') ||
        issue.message.toLowerCase().includes('choppy')
      )).toBe(true);
    });

    it('should detect run-on sentences when enabled', () => {
      const text = 'I went to school and I saw my friend and we talked about homework and it was interesting.';
      const result = analyzer.analyze(text, undefined, {
        enableSentenceComplexity: true
      });

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some(issue =>
        issue.message.toLowerCase().includes('and') ||
        issue.message.toLowerCase().includes('run-on')
      )).toBe(true);
    });

    it('should not detect sentence complexity when disabled', () => {
      // Use longer text to avoid base "too short" issues
      const text = 'I went home after school. I ate dinner with my family. I did my homework quickly. We watched TV together. It was a normal day. '.repeat(15);
      const result = analyzer.analyze(text, undefined, {
        enableSentenceComplexity: false
      });

      const complexityIssues = result.issues.filter(issue =>
        issue.message.toLowerCase().includes('short') ||
        issue.message.toLowerCase().includes('choppy')
      );
      expect(complexityIssues.length).toBe(0);
    });

    it('should include complexity score in extended results', () => {
      const text = 'I have always been fascinated by science. When I was young, everything changed. Building robots became my passion.';
      const result = analyzer.analyze(text, undefined, {
        enableSentenceComplexity: true
      });

      expect(result).toHaveProperty('sentenceComplexityScore');
      if ('sentenceComplexityScore' in result) {
        expect(result.sentenceComplexityScore).toBeGreaterThanOrEqual(0);
        expect(result.sentenceComplexityScore).toBeLessThanOrEqual(100);
      }
    });
  });

  describe('Combined analysis', () => {
    it('should detect multiple issues when all features enabled', () => {
      const text = 'Ever since I was a child, I went home. I ate food. I was very nervous.';
      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: true,
        enableShowVsTell: true,
        enableSentenceComplexity: true
      });

      // Should have multiple types of issues
      expect(result.issues.length).toBeGreaterThan(2);

      const issueTypes = new Set(result.issues.map(i => {
        if (i.message.includes('cliché')) return 'cliche';
        if (i.message.includes('telling') || i.message.includes('show')) return 'show_tell';
        if (i.message.includes('short') || i.message.includes('choppy')) return 'complexity';
        return 'other';
      }));

      expect(issueTypes.size).toBeGreaterThanOrEqual(2);
    });

    it('should provide comprehensive suggestions', () => {
      const text = 'Ever since I was a child. I was very nervous. I went home.';
      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: true,
        enableShowVsTell: true,
        enableSentenceComplexity: true
      });

      expect(result.suggestions.length).toBeGreaterThan(2);
    });

    it('should not slow down analysis significantly', () => {
      const text = 'I have always been fascinated by science. When I was young, everything changed. Building robots became my passion. Through countless experiments, I learned perseverance.';

      const startTime = Date.now();
      analyzer.analyze(text, undefined, {
        enableClicheDetection: true,
        enableShowVsTell: true,
        enableSentenceComplexity: true
      });
      const duration = Date.now() - startTime;

      // Should complete in less than 100ms
      expect(duration).toBeLessThan(100);
    });
  });

  describe('Extended results structure', () => {
    it('should return base analysis fields', () => {
      const text = 'I love coding.';
      const result = analyzer.analyze(text);

      expect(result).toHaveProperty('wordCount');
      expect(result).toHaveProperty('characterCount');
      expect(result).toHaveProperty('sentenceCount');
      expect(result).toHaveProperty('paragraphCount');
      expect(result).toHaveProperty('averageWordsPerSentence');
      expect(result).toHaveProperty('readabilityScore');
      expect(result).toHaveProperty('readabilityGrade');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('suggestions');
      expect(result).toHaveProperty('strengths');
    });

    it('should add extended fields when features enabled', () => {
      const text = 'I love coding.';
      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: true,
        enableShowVsTell: true,
        enableSentenceComplexity: true
      });

      // Check for extended fields
      if ('clicheCount' in result) {
        expect(typeof result.clicheCount).toBe('number');
      }
      if ('showVsTellScore' in result) {
        expect(typeof result.showVsTellScore).toBe('number');
      }
      if ('sentenceComplexityScore' in result) {
        expect(typeof result.sentenceComplexityScore).toBe('number');
      }
    });

    it('should not add extended fields when features disabled', () => {
      const text = 'I love coding.';
      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: false,
        enableShowVsTell: false,
        enableSentenceComplexity: false
      });

      expect('clicheCount' in result).toBe(false);
      expect('showVsTellScore' in result).toBe(false);
      expect('sentenceComplexityScore' in result).toBe(false);
    });
  });

  describe('Real-world essay scenarios', () => {
    it('should analyze well-written essay with minimal issues', () => {
      // Need 400+ words to trigger "good length" strength
      // Need paragraphs (separated by \n\n) to trigger "well-structured" strength
      const paragraph = `I have always been fascinated by artificial intelligence. When I first encountered machine learning in my sophomore year, I was captivated by its potential. Building neural networks became my obsession. Through countless late nights debugging code, I discovered not just algorithms, but my own resilience.`;
      const text = `${paragraph}\n\n${paragraph}\n\n${paragraph}\n\n${paragraph}`; // ~232 words in 4 paragraphs

      // Pad to 400+ words
      const fullText = text + '\n\n' + paragraph.repeat(3); // ~464 words in 5 paragraphs

      const result = analyzer.analyze(fullText, undefined, {
        enableClicheDetection: true,
        enableShowVsTell: true,
        enableSentenceComplexity: true
      });

      // Good essay should have few issues (allowing for repetition from repeated text)
      expect(result.issues.length).toBeLessThan(10);
      expect(result.strengths.length).toBeGreaterThan(0);
    });

    it('should analyze poorly written essay with many issues', () => {
      const text = 'Ever since I was a child. I was very nervous. I went home. Webster\'s Dictionary defines success as achievement.';

      const result = analyzer.analyze(text, undefined, {
        enableClicheDetection: true,
        enableShowVsTell: true,
        enableSentenceComplexity: true
      });

      // Poor essay should have multiple issues
      expect(result.issues.length).toBeGreaterThan(3);
      expect(result.suggestions.length).toBeGreaterThan(2);
    });

    it('should handle common app essay length (650 words)', () => {
      const longText = 'I love coding. '.repeat(100);

      const result = analyzer.analyze(longText, 650, {
        enableClicheDetection: true,
        enableShowVsTell: true,
        enableSentenceComplexity: true
      });

      expect(result.wordCount).toBeGreaterThan(200);
      expect(result).toBeDefined();
    });
  });

  describe('Backward compatibility', () => {
    it('should not break existing code without options', () => {
      const text = 'I have always been fascinated by science.';
      const result = analyzer.analyze(text);

      // All original fields should be present
      expect(result.wordCount).toBeDefined();
      expect(result.issues).toBeDefined();
      expect(result.suggestions).toBeDefined();
      expect(result.strengths).toBeDefined();
    });

    it('should handle empty text', () => {
      const result = analyzer.analyze('');

      expect(result.wordCount).toBe(0);
      expect(result.issues).toBeDefined();
      expect(result.suggestions).toBeDefined();
    });

    it('should handle very short text', () => {
      const result = analyzer.analyze('Hi.');

      expect(result.wordCount).toBe(1);
      expect(result.sentenceCount).toBe(1);
    });
  });
});
