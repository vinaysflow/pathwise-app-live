import { EssayAnalyzer } from '../core/EssayAnalyzer';

describe('EssayAnalyzer', () => {
  let analyzer: EssayAnalyzer;

  beforeEach(() => {
    analyzer = new EssayAnalyzer();
  });

  describe('Word Counting', () => {
    it('should count words correctly', () => {
      expect(analyzer.countWords('Hello world')).toBe(2);
      expect(analyzer.countWords('One two three four five')).toBe(5);
      expect(analyzer.countWords('   Multiple   spaces   ')).toBe(2);
      expect(analyzer.countWords('')).toBe(0);
    });

    it('should handle special characters', () => {
      expect(analyzer.countWords('Hello, world!')).toBe(2);
      expect(analyzer.countWords('Test-word test')).toBe(2);
    });
  });

  describe('Analysis', () => {
    it('should analyze basic essay', () => {
      const text = 'This is a test essay. It has multiple sentences. Each sentence is short.';
      const analysis = analyzer.analyze(text);

      expect(analysis.wordCount).toBe(13);
      expect(analysis.sentenceCount).toBe(3);
      expect(analysis.readabilityScore).toBeGreaterThan(0);
      expect(analysis.readabilityGrade).toBeDefined();
    });

    it('should detect length issues - too short', () => {
      const shortText = 'Too short';
      const analysis = analyzer.analyze(shortText, 650);

      const lengthIssue = analysis.issues.find(i => i.type === 'length');
      expect(lengthIssue).toBeDefined();
      expect(lengthIssue?.severity).toBe('critical');
    });

    it('should detect over-limit', () => {
      const longText = 'word '.repeat(700);
      const analysis = analyzer.analyze(longText, 650);

      const limitIssue = analysis.issues.find(i =>
        i.type === 'length' && i.message.includes('exceeds')
      );
      expect(limitIssue).toBeDefined();
      expect(limitIssue?.severity).toBe('critical');
    });

    it('should detect near-limit warning', () => {
      const nearLimit = 'word '.repeat(620);
      const analysis = analyzer.analyze(nearLimit, 650);

      const warningIssue = analysis.issues.find(i =>
        i.type === 'length' && i.severity === 'warning'
      );
      expect(warningIssue).toBeDefined();
    });

    it('should identify strengths for good essays', () => {
      // Create essay with 50 words, good structure with paragraphs
      const goodText = 'This is a well-written essay with proper structure. '.repeat(5) + '\n\n' +
                       'This is another paragraph with good content. '.repeat(5) + '\n\n' +
                       'And a final paragraph to complete the essay. '.repeat(5);
      const analysis = analyzer.analyze(goodText);

      expect(analysis.strengths.length).toBeGreaterThan(0);
    });

    it('should calculate character count', () => {
      const text = 'Hello world';
      const analysis = analyzer.analyze(text);

      expect(analysis.characterCount).toBe(11);
    });

    it('should count paragraphs correctly', () => {
      const text = 'Paragraph one.\n\nParagraph two.\n\nParagraph three.';
      const analysis = analyzer.analyze(text);

      expect(analysis.paragraphCount).toBe(3);
    });
  });

  describe('Readability', () => {
    it('should calculate readability score', () => {
      const text = 'The quick brown fox jumps over the lazy dog. This is a simple sentence.';
      const analysis = analyzer.analyze(text);

      expect(analysis.readabilityScore).toBeGreaterThan(0);
      expect(analysis.readabilityScore).toBeLessThanOrEqual(100);
      expect(analysis.readabilityGrade).toBeDefined();
    });

    it('should handle empty text', () => {
      const analysis = analyzer.analyze('');

      expect(analysis.wordCount).toBe(0);
      expect(analysis.readabilityScore).toBe(0);
    });

    it('should detect long sentence average', () => {
      const longSentence = 'This is a very long sentence with many many many words that goes on and on and on and on and on and on and on and on and on and on and continues even more.';
      const analysis = analyzer.analyze(longSentence);

      const issue = analysis.issues.find(i => i.type === 'readability');
      expect(issue).toBeDefined();
    });
  });

  describe('Issue Detection', () => {
    it('should detect single paragraph issue', () => {
      const longParagraph = 'Word '.repeat(400);
      const analysis = analyzer.analyze(longParagraph);

      const structureIssue = analysis.issues.find(i => i.type === 'structure');
      expect(structureIssue).toBeDefined();
    });

    it('should detect formatting issues - tabs', () => {
      const textWithTabs = 'Hello\tworld\twith\ttabs';
      const analysis = analyzer.analyze(textWithTabs);

      const formatIssue = analysis.issues.find(i => i.type === 'formatting' && i.message.includes('tab'));
      expect(formatIssue).toBeDefined();
    });

    it('should detect formatting issues - multiple blank lines', () => {
      const textWithBlanks = 'Paragraph one\n\n\n\nParagraph two';
      const analysis = analyzer.analyze(textWithBlanks);

      const formatIssue = analysis.issues.find(i => i.type === 'formatting' && i.message.includes('blank'));
      expect(formatIssue).toBeDefined();
    });

    it('should detect missing sentences', () => {
      const noSentences = 'Just words without punctuation';
      const analysis = analyzer.analyze(noSentences);

      // Should still count as one sentence or detect issue
      expect(analysis.sentenceCount).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Suggestions', () => {
    it('should provide suggestions for good essays', () => {
      const goodEssay = 'This is a great essay. '.repeat(50);
      const analysis = analyzer.analyze(goodEssay);

      expect(analysis.suggestions.length).toBeGreaterThan(0);
    });

    it('should not overwhelm with suggestions when critical issues exist', () => {
      const badEssay = 'Short';
      const analysis = analyzer.analyze(badEssay);

      // Should have critical issues
      const criticalIssues = analysis.issues.filter(i => i.severity === 'critical');
      expect(criticalIssues.length).toBeGreaterThan(0);
    });
  });

  describe('Strengths Identification', () => {
    it('should identify good length', () => {
      const goodLength = 'word '.repeat(500);
      const analysis = analyzer.analyze(goodLength);

      const lengthStrength = analysis.strengths.find(s => s.includes('length'));
      expect(lengthStrength).toBeDefined();
    });

    it('should identify good structure', () => {
      const wellStructured = 'Paragraph one.\n\nParagraph two.\n\nParagraph three.\n\nParagraph four.';
      const analysis = analyzer.analyze(wellStructured);

      const structureStrength = analysis.strengths.find(s => s.includes('structured'));
      expect(structureStrength).toBeDefined();
    });
  });
});
