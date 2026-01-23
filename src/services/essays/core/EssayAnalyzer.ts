import { EssayAnalysis, EssayIssue, ESSAY_LIMITS } from '../types';
import { detectCliches } from '../data/cliches';
import { showVsTellAnalyzer } from '../analyzers/ShowVsTellAnalyzer';
import { sentenceComplexityAnalyzer } from '../analyzers/SentenceComplexityAnalyzer';
import { logError } from '../../../utils/monitoring';
import { EssayAnalysisCache } from '../cache/EssayAnalysisCache';

// Maximum content length to prevent memory issues
const MAX_CONTENT_LENGTH = 100000; // 100k characters
const MAX_WORD_LIMIT = 10000; // 10k words

/**
 * Analysis options for enhanced features
 */
export interface AnalysisOptions {
  enableClicheDetection?: boolean;
  enableShowVsTell?: boolean;
  enableSentenceComplexity?: boolean;
  enableExpandedWordLists?: boolean;
  forceRefresh?: boolean; // Force refresh, bypass cache
}

/**
 * Extended essay analysis with optional enhanced features
 */
export interface ExtendedEssayAnalysis extends EssayAnalysis {
  clicheCount?: number;
  showVsTellScore?: number;
  sentenceComplexityScore?: number;
}

/**
 * EssayAnalyzer - Basic essay analysis tools
 * Provides word count, readability, and basic issue detection
 *
 * Enhanced with optional features:
 * - Cliché detection
 * - Show vs Tell analysis
 * - Sentence complexity analysis
 */
export class EssayAnalyzer {
  private cache: EssayAnalysisCache;

  constructor() {
    this.cache = new EssayAnalysisCache();
  }

  /**
   * Analyze essay content with optional enhanced features
   * 
   * Production-ready with error handling, input validation, caching, and graceful degradation
   */
  analyze(content: string, wordLimit?: number, options?: AnalysisOptions): ExtendedEssayAnalysis {
    try {
      // Input validation
      if (content === null || content === undefined) {
        return this.getDefaultAnalysis('Content is required');
      }

      if (typeof content !== 'string') {
        logError(new Error('Invalid content type'), {
          component: 'EssayAnalyzer',
          action: 'analyze',
          metadata: { contentType: typeof content }
        });
        return this.getDefaultAnalysis('Content must be a string');
      }

      // Validate content length
      if (content.length > MAX_CONTENT_LENGTH) {
        logError(new Error('Content exceeds maximum length'), {
          component: 'EssayAnalyzer',
          action: 'analyze',
          metadata: { length: content.length, maxLength: MAX_CONTENT_LENGTH }
        });
        // Truncate for analysis but warn user
        content = content.substring(0, MAX_CONTENT_LENGTH);
      }

      // Validate word limit
      if (wordLimit !== undefined && (wordLimit < 0 || wordLimit > MAX_WORD_LIMIT)) {
        logError(new Error('Invalid word limit'), {
          component: 'EssayAnalyzer',
          action: 'analyze',
          metadata: { wordLimit }
        });
        wordLimit = undefined; // Ignore invalid limit
      }

      // Check cache first (unless force refresh is requested)
      if (!options?.forceRefresh) {
        const contentHash = EssayAnalysisCache.hashContent(content);
        const cached = this.cache.get(contentHash);
        if (cached) {
          return cached;
        }
      }

      const wordCount = this.countWords(content);
      const characterCount = content.length;
      const sentences = this.getSentences(content);
      const paragraphs = this.getParagraphs(content);

      const readabilityScore = this.calculateReadability(content, wordCount, sentences.length);
      const issues = this.detectIssues(content, wordCount, sentences.length, wordLimit);
      const suggestions = this.generateSuggestions(content, wordCount, issues);
      const strengths = this.identifyStrengths(content, wordCount, sentences.length);

      // Initialize extended analysis result
      const result: ExtendedEssayAnalysis = {
        essayId: '',
        wordCount,
        characterCount,
        sentenceCount: sentences.length,
        paragraphCount: paragraphs.length,
        averageWordsPerSentence: sentences.length > 0 ? wordCount / sentences.length : 0,
        readabilityScore,
        readabilityGrade: this.getReadabilityGrade(readabilityScore),
        issues,
        suggestions,
        strengths
      };

      // Enhanced Feature 1: Cliché Detection (with error handling)
      if (options?.enableClicheDetection) {
        try {
          const cliches = detectCliches(content);
          result.clicheCount = cliches.length;

          cliches.forEach(cliche => {
            result.issues.push({
              type: 'other',
              severity: cliche.severity === 'high' ? 'critical' : 'warning',
              message: `Cliché detected: "${cliche.phrase}"`,
              suggestion: cliche.alternatives[0]
            });
          });
        } catch (error) {
          logError(error as Error, {
            component: 'EssayAnalyzer',
            action: 'clicheDetection',
            metadata: { contentLength: content.length }
          });
          // Continue without cliché detection
        }
      }

      // Enhanced Feature 2: Show vs Tell Analysis (with error handling)
      if (options?.enableShowVsTell) {
        try {
          const showVsTellIssues = showVsTellAnalyzer.analyze(content);
          result.showVsTellScore = showVsTellAnalyzer.getShowVsTellScore(content);

          showVsTellIssues.forEach(issue => {
            result.issues.push({
              type: 'other',
              severity: issue.severity === 'high' ? 'critical' : 'warning',
              message: issue.reason,
              suggestion: issue.showingExample
            });
          });

          const showVsTellSuggestions = showVsTellAnalyzer.getSuggestions(showVsTellIssues);
          result.suggestions.push(...showVsTellSuggestions);
        } catch (error) {
          logError(error as Error, {
            component: 'EssayAnalyzer',
            action: 'showVsTellAnalysis',
            metadata: { contentLength: content.length }
          });
          // Continue without show vs tell analysis
        }
      }

      // Enhanced Feature 3: Sentence Complexity Analysis (with error handling)
      if (options?.enableSentenceComplexity) {
        try {
          const complexityIssues = sentenceComplexityAnalyzer.analyze(content);
          result.sentenceComplexityScore = sentenceComplexityAnalyzer.getComplexityScore(content);

          complexityIssues.forEach(issue => {
            result.issues.push({
              type: 'structure',
              severity: issue.severity === 'high' ? 'critical' : 'warning',
              message: issue.reason,
              suggestion: issue.reason // Using reason as suggestion for now
            });
          });

          const complexitySuggestions = sentenceComplexityAnalyzer.getSuggestions(complexityIssues);
          result.suggestions.push(...complexitySuggestions);
        } catch (error) {
          logError(error as Error, {
            component: 'EssayAnalyzer',
            action: 'sentenceComplexityAnalysis',
            metadata: { contentLength: content.length }
          });
          // Continue without complexity analysis
        }
      }

      // Cache result
      const contentHash = EssayAnalysisCache.hashContent(content);
      this.cache.set(contentHash, result);

      return result;
    } catch (error) {
      // Graceful degradation: return safe default analysis
      logError(error as Error, {
        component: 'EssayAnalyzer',
        action: 'analyze',
        metadata: {
          contentLength: content?.length || 0,
          hasWordLimit: wordLimit !== undefined,
          hasOptions: options !== undefined
        }
      });
      return this.getDefaultAnalysis('Analysis failed. Please try again.');
    }
  }

  /**
   * Invalidate cache for specific content
   */
  invalidateCache(content: string): void {
    try {
      const contentHash = EssayAnalysisCache.hashContent(content);
      this.cache.invalidate(contentHash);
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalyzer',
        action: 'invalidateCache'
      });
    }
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    try {
      this.cache.clear();
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalyzer',
        action: 'clearCache'
      });
    }
  }

  /**
   * Get default analysis result for error cases
   */
  private getDefaultAnalysis(errorMessage?: string): ExtendedEssayAnalysis {
    const defaultResult: ExtendedEssayAnalysis = {
      essayId: '',
      wordCount: 0,
      characterCount: 0,
      sentenceCount: 0,
      paragraphCount: 0,
      averageWordsPerSentence: 0,
      readabilityScore: 0,
      readabilityGrade: 'Unable to calculate',
      issues: errorMessage ? [{
        type: 'other',
        severity: 'critical',
        message: errorMessage,
        suggestion: 'Please check your essay content and try again'
      }] : [],
      suggestions: ['Please ensure your essay content is valid'],
      strengths: []
    };
    return defaultResult;
  }

  /**
   * Count words in text
   * Production-ready with error handling
   */
  countWords(text: string): number {
    try {
      if (!text || typeof text !== 'string' || text.trim().length === 0) return 0;
      return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalyzer',
        action: 'countWords',
        metadata: { textType: typeof text, textLength: text?.length || 0 }
      });
      return 0; // Safe default
    }
  }

  /**
   * Get sentences from text
   */
  private getSentences(text: string): string[] {
    if (!text) return [];
    return text
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

  /**
   * Get paragraphs from text
   */
  private getParagraphs(text: string): string[] {
    if (!text) return [];
    return text
      .split(/\n\n+/)
      .map(p => p.trim())
      .filter(p => p.length > 0);
  }

  /**
   * Calculate Flesch Reading Ease score
   * Score 0-100: Higher = easier to read
   */
  private calculateReadability(text: string, wordCount: number, sentenceCount: number): number {
    if (wordCount === 0 || sentenceCount === 0) return 0;

    const syllables = this.countSyllables(text);

    // Flesch Reading Ease formula
    const score = 206.835 -
                  1.015 * (wordCount / sentenceCount) -
                  84.6 * (syllables / wordCount);

    // Clamp between 0-100
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Count syllables (simple approximation)
   */
  private countSyllables(text: string): number {
    const words = text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/);
    let totalSyllables = 0;

    words.forEach(word => {
      if (word.length === 0) return;

      // Count vowel groups
      const vowelGroups = word.match(/[aeiou]+/g);
      let syllables = vowelGroups ? vowelGroups.length : 1;

      // Adjust for silent e
      if (word.endsWith('e') && syllables > 1) syllables--;

      // Minimum 1 syllable per word
      totalSyllables += Math.max(1, syllables);
    });

    return totalSyllables;
  }

  /**
   * Get readability grade level
   */
  private getReadabilityGrade(score: number): string {
    if (score >= 90) return 'Very Easy (5th grade)';
    if (score >= 80) return 'Easy (6th grade)';
    if (score >= 70) return 'Fairly Easy (7th grade)';
    if (score >= 60) return 'Standard (8th-9th grade)';
    if (score >= 50) return 'Fairly Difficult (10th-12th grade)';
    if (score >= 30) return 'Difficult (College)';
    return 'Very Difficult (College graduate)';
  }

  /**
   * Detect common issues
   */
  private detectIssues(
    text: string,
    wordCount: number,
    sentenceCount: number,
    wordLimit?: number
  ): EssayIssue[] {
    const issues: EssayIssue[] = [];

    // Check word count
    if (wordLimit) {
      if (wordCount > wordLimit) {
        issues.push({
          type: 'length',
          severity: 'critical',
          message: `Essay exceeds limit: ${wordCount}/${wordLimit} words`,
          suggestion: `Remove ${wordCount - wordLimit} words to meet the limit`
        });
      } else if (wordCount > wordLimit * 0.95) {
        issues.push({
          type: 'length',
          severity: 'warning',
          message: `Essay close to limit: ${wordCount}/${wordLimit} words`,
          suggestion: 'Consider keeping a small buffer for final edits'
        });
      }
    }

    // Check minimum length
    if (wordCount < ESSAY_LIMITS.MINIMUM) {
      issues.push({
        type: 'length',
        severity: 'critical',
        message: `Essay too short: ${wordCount} words (minimum ~100)`,
        suggestion: 'Expand with more details and examples'
      });
    }

    // Check for very short
    if (wordCount > 0 && wordCount < 50) {
      issues.push({
        type: 'length',
        severity: 'critical',
        message: 'Essay is very incomplete',
        suggestion: 'Continue writing to develop your ideas'
      });
    }

    // Check structure
    if (sentenceCount === 0) {
      issues.push({
        type: 'structure',
        severity: 'critical',
        message: 'No complete sentences found',
        suggestion: 'Ensure proper punctuation (.!?)'
      });
    }

    const paragraphs = this.getParagraphs(text);
    if (paragraphs.length === 1 && wordCount > 300) {
      issues.push({
        type: 'structure',
        severity: 'warning',
        message: 'Essay is one long paragraph',
        suggestion: 'Break into multiple paragraphs for better readability'
      });
    }

    // Check sentence length
    const avgWordsPerSentence = sentenceCount > 0 ? wordCount / sentenceCount : 0;
    if (avgWordsPerSentence > 30) {
      issues.push({
        type: 'readability',
        severity: 'warning',
        message: 'Sentences are very long on average',
        suggestion: 'Break up long sentences for clarity'
      });
    }

    // Check for common formatting issues
    if (/\t/.test(text)) {
      issues.push({
        type: 'formatting',
        severity: 'info',
        message: 'Essay contains tab characters',
        suggestion: 'Replace tabs with spaces'
      });
    }

    if (/\n{3,}/.test(text)) {
      issues.push({
        type: 'formatting',
        severity: 'info',
        message: 'Multiple blank lines found',
        suggestion: 'Use single blank lines between paragraphs'
      });
    }

    return issues;
  }

  /**
   * Generate helpful suggestions
   */
  private generateSuggestions(
    text: string,
    wordCount: number,
    issues: EssayIssue[]
  ): string[] {
    const suggestions: string[] = [];

    // If no critical issues, give general advice
    if (!issues.some(i => i.severity === 'critical')) {
      suggestions.push('Read your essay aloud to check flow');
      suggestions.push('Get feedback from teachers or counselors');
      suggestions.push('Proofread for spelling and grammar');

      if (wordCount > 300) {
        suggestions.push('Check for repetitive words or phrases');
      }

      suggestions.push('Ensure your conclusion ties back to your opening');
    }

    return suggestions;
  }

  /**
   * Identify strengths
   */
  private identifyStrengths(
    text: string,
    wordCount: number,
    sentenceCount: number
  ): string[] {
    const strengths: string[] = [];

    // Check length
    if (wordCount >= 400 && wordCount <= 650) {
      strengths.push('Good length for a college essay');
    }

    // Check sentence variety
    const avgWordsPerSentence = sentenceCount > 0 ? wordCount / sentenceCount : 0;
    if (avgWordsPerSentence >= 15 && avgWordsPerSentence <= 25) {
      strengths.push('Good sentence length variety');
    }

    // Check paragraph structure
    const paragraphs = this.getParagraphs(text);
    if (paragraphs.length >= 3 && paragraphs.length <= 6) {
      strengths.push('Well-structured with clear paragraphs');
    }

    return strengths;
  }
}
