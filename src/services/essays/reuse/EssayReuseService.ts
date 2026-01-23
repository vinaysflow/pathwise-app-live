/**
 * Essay Reuse Service
 * 
 * Detects similar essays and suggests reuse opportunities.
 * Uses semantic similarity detection, prompt matching, and adaptation recommendations.
 */

import type { Essay } from '../types/Essay.types';
import { logError } from '../../../utils/monitoring';

export interface ReuseSuggestion {
  essay: Essay;
  similarityScore: number; // 0-100
  reusableSections: string[];
  requiredModifications: string[];
  wordCountAdjustment: number; // Positive = need to add, negative = need to remove
  adaptationSuggestions: string[];
}

export interface AdaptationSuggestion {
  section: string;
  currentText: string;
  suggestedChange: string;
  reason: string;
}

/**
 * Essay Reuse Service
 * 
 * Finds essays that can be reused for new prompts
 */
export class EssayReuseService {
  /**
   * Find similar essays that could be reused
   */
  static findReusableEssays(
    currentPrompt: string,
    currentContent: string,
    allEssays: Essay[]
  ): ReuseSuggestion[] {
    try {
      if (!allEssays || allEssays.length === 0) {
        return [];
      }

      if (!currentPrompt || typeof currentPrompt !== 'string') {
        return [];
      }

      const suggestions: ReuseSuggestion[] = [];

      for (const essay of allEssays) {
        if (!essay.content || essay.content.trim().length === 0) {
          continue;
        }

        // Calculate similarity
        const contentSimilarity = this.calculateSimilarity(currentContent, essay.content);
        const promptSimilarity = this.calculatePromptSimilarity(currentPrompt, essay.prompt);
        
        // Combined similarity score (weighted: 60% content, 40% prompt)
        const combinedScore = (contentSimilarity * 0.6) + (promptSimilarity * 0.4);

        // Only suggest if similarity is above threshold
        if (combinedScore >= 30) {
          const adaptationSuggestions = this.generateAdaptationSuggestions(essay, currentPrompt);
          const reusableSections = this.identifyReusableSections(essay.content, currentContent);
          const wordCountAdjustment = this.calculateWordCountAdjustment(
            essay.content,
            currentContent,
            essay.wordCount || 0
          );

          suggestions.push({
            essay,
            similarityScore: Math.round(combinedScore),
            reusableSections,
            requiredModifications: adaptationSuggestions.map(a => a.reason),
            wordCountAdjustment,
            adaptationSuggestions: adaptationSuggestions.map(a => a.suggestedChange)
          });
        }
      }

      // Sort by similarity score (highest first)
      return suggestions.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 5); // Top 5
    } catch (error) {
      logError(error as Error, {
        component: 'EssayReuseService',
        action: 'findReusableEssays',
        metadata: {
          essaysCount: allEssays?.length || 0,
          hasPrompt: !!currentPrompt
        }
      });
      return [];
    }
  }

  /**
   * Calculate semantic similarity between two essays
   * Uses Jaccard similarity (word overlap) and cosine similarity approximation
   */
  static calculateSimilarity(essay1: string, essay2: string): number {
    try {
      if (!essay1 || !essay2) return 0;

      // Normalize text
      const words1 = this.normalizeText(essay1);
      const words2 = this.normalizeText(essay2);

      if (words1.length === 0 || words2.length === 0) return 0;

      // Jaccard similarity (word overlap)
      const set1 = new Set(words1);
      const set2 = new Set(words2);
      
      const intersection = new Set([...set1].filter(x => set2.has(x)));
      const union = new Set([...set1, ...set2]);
      
      const jaccard = intersection.size / union.size;

      // Word frequency similarity
      const freq1 = this.getWordFrequencies(words1);
      const freq2 = this.getWordFrequencies(words2);
      
      const cosineSimilarity = this.cosineSimilarity(freq1, freq2);

      // Combined similarity (50% Jaccard, 50% cosine)
      return ((jaccard * 0.5) + (cosineSimilarity * 0.5)) * 100;
    } catch (error) {
      logError(error as Error, {
        component: 'EssayReuseService',
        action: 'calculateSimilarity'
      });
      return 0;
    }
  }

  /**
   * Calculate prompt similarity
   */
  static calculatePromptSimilarity(prompt1: string, prompt2: string): number {
    try {
      if (!prompt1 || !prompt2) return 0;

      // Check prompt type matching
      const type1 = this.getPromptType(prompt1);
      const type2 = this.getPromptType(prompt2);
      
      if (type1 === type2 && type1 !== 'other') {
        return 80; // High similarity for same type
      }

      // Calculate word overlap
      const words1 = this.normalizeText(prompt1);
      const words2 = this.normalizeText(prompt2);
      
      const set1 = new Set(words1);
      const set2 = new Set(words2);
      const intersection = new Set([...set1].filter(x => set2.has(x)));
      const union = new Set([...set1, ...set2]);
      
      return (intersection.size / union.size) * 100;
    } catch (error) {
      logError(error as Error, {
        component: 'EssayReuseService',
        action: 'calculatePromptSimilarity'
      });
      return 0;
    }
  }

  /**
   * Generate adaptation suggestions
   */
  static generateAdaptationSuggestions(
    sourceEssay: Essay,
    targetPrompt: string
  ): AdaptationSuggestion[] {
    try {
      const suggestions: AdaptationSuggestion[] = [];

      const sourceType = this.getPromptType(sourceEssay.prompt);
      const targetType = this.getPromptType(targetPrompt);

      // Type-specific adaptations
      if (sourceType === 'why-school' && targetType === 'why-school') {
        // Extract school name from prompts
        const sourceSchool = this.extractSchoolName(sourceEssay.prompt);
        const targetSchool = this.extractSchoolName(targetPrompt);
        
        if (sourceSchool && targetSchool && sourceSchool !== targetSchool) {
          suggestions.push({
            section: 'School-specific content',
            currentText: sourceSchool,
            suggestedChange: `Replace all mentions of "${sourceSchool}" with "${targetSchool}"`,
            reason: 'School name needs to be updated for new prompt'
          });
        }
      }

      if (sourceType === 'why-major' && targetType === 'why-major') {
        suggestions.push({
          section: 'Major-specific content',
          currentText: 'Major references',
          suggestedChange: 'Update major-specific examples and references',
          reason: 'Major may differ between prompts'
        });
      }

      // Word count adjustments
      const wordCountDiff = this.estimateWordCountDifference(sourceEssay.prompt, targetPrompt);
      if (Math.abs(wordCountDiff) > 50) {
        suggestions.push({
          section: 'Overall length',
          currentText: `${sourceEssay.wordCount || 0} words`,
          suggestedChange: wordCountDiff > 0 
            ? `Add approximately ${wordCountDiff} words`
            : `Remove approximately ${Math.abs(wordCountDiff)} words`,
          reason: 'Target prompt has different word count requirements'
        });
      }

      return suggestions;
    } catch (error) {
      logError(error as Error, {
        component: 'EssayReuseService',
        action: 'generateAdaptationSuggestions'
      });
      return [];
    }
  }

  /**
   * Identify reusable sections
   */
  private static identifyReusableSections(sourceContent: string, targetContent: string): string[] {
    try {
      const sections: string[] = [];
      
      // Split into paragraphs
      const sourceParagraphs = sourceContent.split(/\n\n+/).filter(p => p.trim().length > 0);
      
      for (const para of sourceParagraphs) {
        // Check if paragraph is generic enough (doesn't contain school-specific or prompt-specific info)
        if (this.isGenericParagraph(para)) {
          sections.push(para.substring(0, 100) + '...');
        }
      }
      
      return sections.slice(0, 3); // Top 3 reusable sections
    } catch (error) {
      logError(error as Error, {
        component: 'EssayReuseService',
        action: 'identifyReusableSections'
      });
      return [];
    }
  }

  /**
   * Calculate word count adjustment needed
   */
  private static calculateWordCountAdjustment(
    sourceContent: string,
    targetContent: string,
    sourceWordCount: number
  ): number {
    try {
      // Estimate target word count from content length
      const targetWordCount = targetContent.trim().split(/\s+/).length;
      return targetWordCount - sourceWordCount;
    } catch (error) {
      return 0;
    }
  }

  // Helper methods
  private static normalizeText(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2); // Filter out very short words
  }

  private static getWordFrequencies(words: string[]): Map<string, number> {
    const freq = new Map<string, number>();
    for (const word of words) {
      freq.set(word, (freq.get(word) || 0) + 1);
    }
    return freq;
  }

  private static cosineSimilarity(freq1: Map<string, number>, freq2: Map<string, number>): number {
    const allWords = new Set([...freq1.keys(), ...freq2.keys()]);
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (const word of allWords) {
      const val1 = freq1.get(word) || 0;
      const val2 = freq2.get(word) || 0;
      dotProduct += val1 * val2;
      norm1 += val1 * val1;
      norm2 += val2 * val2;
    }

    if (norm1 === 0 || norm2 === 0) return 0;
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  private static getPromptType(prompt: string): 'personal' | 'supplemental' | 'why-school' | 'why-major' | 'other' {
    const lower = prompt.toLowerCase();
    if (lower.includes('why') && (lower.includes('school') || lower.includes('college') || lower.includes('university'))) {
      return 'why-school';
    }
    if (lower.includes('why') && (lower.includes('major') || lower.includes('field') || lower.includes('subject'))) {
      return 'why-major';
    }
    if (lower.includes('personal') || lower.includes('background') || lower.includes('story')) {
      return 'personal';
    }
    if (lower.includes('supplemental') || lower.includes('additional')) {
      return 'supplemental';
    }
    return 'other';
  }

  private static extractSchoolName(prompt: string): string | null {
    // Simple extraction - look for common patterns
    const match = prompt.match(/(?:why|about|attend)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i);
    return match ? match[1] : null;
  }

  private static estimateWordCountDifference(prompt1: string, prompt2: string): number {
    const words1 = prompt1.split(/\s+/).length;
    const words2 = prompt2.split(/\s+/).length;
    return words2 - words1;
  }

  private static isGenericParagraph(paragraph: string): boolean {
    // Check if paragraph contains school-specific or prompt-specific information
    const lower = paragraph.toLowerCase();
    const schoolIndicators = ['university', 'college', 'school', 'campus'];
    const hasSchoolSpecific = schoolIndicators.some(indicator => lower.includes(indicator));
    
    // Generic paragraphs are those without school-specific references
    return !hasSchoolSpecific && paragraph.length > 50;
  }
}
