/**
 * Sentence Complexity Analyzer
 *
 * Analyzes sentence structure, length, variety, and complexity
 * for better essay flow and readability
 */

export interface SentenceComplexityIssue {
  type: 'short_sentences' | 'long_sentence' | 'repetitive_structure' | 'excessive_conjunctions' | 'poor_variety';
  text: string;
  position: number;
  reason: string;
  severity: 'high' | 'medium' | 'low';
}

export interface SentenceStarter {
  sentence: string;
  starter: string;
  startsWithPronoun: boolean;
}

/**
 * Analyze sentence complexity and structure
 */
export class SentenceComplexityAnalyzer {
  /**
   * Split text into sentences
   */
  private getSentences(text: string): string[] {
    if (!text || text.trim().length === 0) return [];

    // Split on sentence-ending punctuation
    const sentences = text
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    return sentences;
  }

  /**
   * Count words in a sentence
   */
  private countWords(text: string): number {
    return text.split(/\s+/).filter(w => w.length > 0).length;
  }

  /**
   * Get average sentence length
   */
  getAverageSentenceLength(text: string): number {
    const sentences = this.getSentences(text);
    if (sentences.length === 0) return 0;

    const totalWords = sentences.reduce((sum, s) => sum + this.countWords(s), 0);
    return totalWords / sentences.length;
  }

  /**
   * Analyze sentence length issues
   */
  analyzeSentenceLength(text: string): SentenceComplexityIssue[] {
    const issues: SentenceComplexityIssue[] = [];
    const sentences = this.getSentences(text);

    if (sentences.length === 0) return issues;

    // Check for choppy short sentences (3+ consecutive sentences < 7 words)
    // Lowered threshold to avoid false positives for 7-8 word sentences
    let shortCount = 0;
    let shortStart = -1;

    sentences.forEach((sentence, index) => {
      const wordCount = this.countWords(sentence);

      if (wordCount < 7) {
        if (shortCount === 0) shortStart = index;
        shortCount++;

        if (shortCount >= 3) {
          issues.push({
            type: 'short_sentences',
            text: sentences.slice(shortStart, index + 1).join('. '),
            position: 0,
            reason: 'Multiple short, choppy sentences. Consider combining some for better flow.',
            severity: 'medium'
          });
          shortCount = 0; // Reset to avoid duplicate detections
        }
      } else {
        shortCount = 0;
      }

      // Check for excessively long sentences (40+ words)
      // Raised threshold to avoid flagging well-written complex sentences
      if (wordCount > 40) {
        issues.push({
          type: 'long_sentence',
          text: sentence,
          position: 0,
          reason: `Very long sentence (${wordCount} words). Consider breaking into shorter sentences.`,
          severity: 'high'
        });
      }
    });

    return issues;
  }

  /**
   * Analyze sentence variety and structure
   */
  analyzeSentenceVariety(text: string): SentenceComplexityIssue[] {
    const issues: SentenceComplexityIssue[] = [];
    const sentences = this.getSentences(text);

    if (sentences.length < 3) return issues;

    // Check for repetitive sentence starters
    const starters = sentences.map(s => {
      const words = s.split(/\s+/);
      return words[0]?.toLowerCase() || '';
    });

    // Count starter frequency
    const starterCounts = new Map<string, number>();
    starters.forEach(starter => {
      starterCounts.set(starter, (starterCounts.get(starter) || 0) + 1);
    });

    // Flag if same starter used 3+ times
    starterCounts.forEach((count, starter) => {
      if (count >= 3) {
        issues.push({
          type: 'repetitive_structure',
          text: `"${starter}" used ${count} times`,
          position: 0,
          reason: `Repetitive sentence structure: "${starter}" starts ${count} sentences. Vary your sentence beginnings.`,
          severity: 'medium'
        });
      }
    });

    // Check for lack of variety (>50% same starter)
    const maxStarterCount = Math.max(...Array.from(starterCounts.values()));
    if (maxStarterCount / sentences.length > 0.5) {
      issues.push({
        type: 'poor_variety',
        text: `${Math.round((maxStarterCount / sentences.length) * 100)}% sentences start similarly`,
        position: 0,
        reason: 'Over half your sentences start the same way. Add variety to sentence structure.',
        severity: 'medium'
      });
    }

    return issues;
  }

  /**
   * Calculate sentence variety score (0-100)
   */
  getSentenceVarietyScore(text: string): number {
    const sentences = this.getSentences(text);
    if (sentences.length < 2) return 100;

    const starters = sentences.map(s => {
      const words = s.split(/\s+/);
      return words[0]?.toLowerCase() || '';
    });

    const uniqueStarters = new Set(starters).size;
    const varietyRatio = uniqueStarters / sentences.length;

    return Math.round(varietyRatio * 100);
  }

  /**
   * Analyze conjunction usage (run-on detection)
   */
  analyzeConjunctionUsage(text: string): SentenceComplexityIssue[] {
    const issues: SentenceComplexityIssue[] = [];
    const sentences = this.getSentences(text);

    sentences.forEach(sentence => {
      const lowerSentence = sentence.toLowerCase();

      // Count "and" occurrences (lowered threshold from 3 to 2)
      const andCount = (lowerSentence.match(/\band\b/g) || []).length;
      if (andCount >= 2) {
        issues.push({
          type: 'excessive_conjunctions',
          text: sentence,
          position: 0,
          reason: `Overuse of "and" (${andCount} times). This creates a run-on sentence. Break into separate sentences.`,
          severity: 'high'
        });
      }

      // Count "but" occurrences
      const butCount = (lowerSentence.match(/\bbut\b/g) || []).length;
      if (butCount >= 2) {
        issues.push({
          type: 'excessive_conjunctions',
          text: sentence,
          position: 0,
          reason: `Overuse of "but" (${butCount} times). Consider restructuring into separate sentences.`,
          severity: 'medium'
        });
      }
    });

    return issues;
  }

  /**
   * Analyze sentence starters
   */
  analyzeSentenceStarters(text: string): SentenceStarter[] {
    const sentences = this.getSentences(text);
    const pronouns = ['i', 'he', 'she', 'it', 'we', 'they', 'you'];

    return sentences.map(sentence => {
      const words = sentence.split(/\s+/);
      const starter = words[0]?.toLowerCase() || '';

      return {
        sentence,
        starter,
        startsWithPronoun: pronouns.includes(starter)
      };
    });
  }

  /**
   * Calculate sentence starter variety percentage
   */
  getSentenceStarterVariety(text: string): number {
    const starters = this.analyzeSentenceStarters(text);
    if (starters.length === 0) return 100;

    const uniqueStarters = new Set(starters.map(s => s.starter)).size;
    return Math.round((uniqueStarters / starters.length) * 100);
  }

  /**
   * Get overall complexity score (0-100)
   * Higher = better sentence complexity
   */
  getComplexityScore(text: string): number {
    const sentences = this.getSentences(text);
    if (sentences.length === 0) return 0;

    let score = 100;

    // Pre-check for run-on issues (affects bonuses)
    const conjunctionIssues = this.analyzeConjunctionUsage(text);
    const hasRunOns = conjunctionIssues.length > 0;

    // Factor 1: Sentence length variety (ideal: 12-20 words avg)
    const avgLength = this.getAverageSentenceLength(text);
    if (avgLength < 8) {
      score -= 30; // Too choppy
    } else if (avgLength > 25) {
      score -= 20; // Too long
    } else if (avgLength >= 12 && avgLength <= 20) {
      // Only give bonus if no run-ons
      score += hasRunOns ? 0 : 5;
    } else {
      score -= 10; // Slightly off
    }

    // Factor 2: Sentence variety
    const varietyScore = this.getSentenceVarietyScore(text);
    if (varietyScore < 50) {
      score -= 25; // Poor variety
    } else if (varietyScore < 70) {
      score -= 10; // Fair variety
    } else if (varietyScore >= 75) {
      // Only give bonus if no run-ons
      score += hasRunOns ? 0 : 5;
    }

    // Factor 3: Run-on issues (heavy penalty)
    score -= conjunctionIssues.length * 35; // Very heavy penalty for run-ons

    // Factor 4: Length issues
    const lengthIssues = this.analyzeSentenceLength(text);
    score -= lengthIssues.filter(i => i.type === 'long_sentence').length * 10;
    score -= lengthIssues.filter(i => i.type === 'short_sentences').length * 15;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Generate suggestions based on issues
   */
  getSuggestions(issues: SentenceComplexityIssue[]): string[] {
    if (issues.length === 0) return [];

    const suggestions: string[] = [];
    const types = new Set(issues.map(i => i.type));

    if (types.has('short_sentences')) {
      suggestions.push('📝 Vary sentence length: Combine some short sentences using transitions or subordinate clauses');
    }

    if (types.has('long_sentence')) {
      suggestions.push('✂️ Break up long sentences: Split complex thoughts into 2-3 clearer sentences');
    }

    if (types.has('repetitive_structure') || types.has('poor_variety')) {
      suggestions.push('🎨 Vary sentence structure: Start sentences in different ways (with phrases, dependent clauses, or different subjects)');
    }

    if (types.has('excessive_conjunctions')) {
      suggestions.push('🔗 Reduce conjunctions: Replace "and" chains with periods or semicolons');
      // Also add break up suggestion if not already present
      if (!types.has('long_sentence')) {
        suggestions.push('✂️ Break up run-on sentences: Split into shorter, clearer sentences');
      }
    }

    return suggestions;
  }

  /**
   * Main analysis method - returns all issues
   */
  analyze(text: string): SentenceComplexityIssue[] {
    if (!text || text.trim().length === 0) return [];

    const allIssues: SentenceComplexityIssue[] = [
      ...this.analyzeSentenceLength(text),
      ...this.analyzeSentenceVariety(text),
      ...this.analyzeConjunctionUsage(text)
    ];

    return allIssues;
  }
}

/**
 * Singleton instance
 */
export const sentenceComplexityAnalyzer = new SentenceComplexityAnalyzer();
