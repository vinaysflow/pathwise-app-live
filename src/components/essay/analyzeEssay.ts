/**
 * Essay Analysis Utility
 *
 * Pure function for analyzing college essay text and providing scores/feedback
 */

import type { EssayAnalysis } from './EssayAnalyzer.types';
import { WORD_LISTS, SCORING_WEIGHTS, WORD_COUNT, STRUCTURE } from './EssayAnalyzer.types';

/**
 * Analyzes essay text and returns comprehensive feedback
 *
 * @param essayText - The essay text to analyze
 * @returns Analysis results with scores and feedback
 */
export function analyzeEssay(essayText: string): EssayAnalysis {
  try {
    // Validate input
    if (!essayText || typeof essayText !== 'string') {
      throw new Error('Invalid essay text');
    }

    // Calculate word count
    const words = essayText.trim().split(/\s+/);
    const wordCount = words.filter(w => w.length > 0).length;
    const sentences = essayText.split(/[.!?]+/).filter(s => s.trim());

    // Authenticity indicators
    const lowerWords = words.map(w => w.toLowerCase());

    const adultWordCount = lowerWords.filter(w =>
      WORD_LISTS.adultWords.includes(w)
    ).length;

    const teenWordCount = lowerWords.filter(w =>
      WORD_LISTS.teenWords.includes(w)
    ).length;

    const reflectionWordCount = lowerWords.filter(w =>
      WORD_LISTS.reflectionWords.includes(w)
    ).length;

    // Calculate authenticity score (0-100)
    // Penalize adult words, reward teen words
    const authenticityScore = Math.max(
      0,
      Math.min(100, 100 - (adultWordCount * 10) + (teenWordCount * 5))
    );

    // Calculate insight score (0-100)
    // Reward reflection words
    const insightScore = Math.min(100, reflectionWordCount * 20);

    // Structure analysis
    const paragraphs = essayText.split('\n\n').filter(p => p.trim());
    const hasStrongOpening =
      paragraphs.length > 0 && paragraphs[0].length > STRUCTURE.minParagraphLength;
    const hasStrongClosing =
      paragraphs.length > 0 &&
      paragraphs[paragraphs.length - 1].length > STRUCTURE.minParagraphLength;
    const structureScore = (hasStrongOpening ? 50 : 0) + (hasStrongClosing ? 50 : 0);

    // Overall score (weighted average)
    const overallScore = Math.round(
      authenticityScore * SCORING_WEIGHTS.authenticity +
        insightScore * SCORING_WEIGHTS.insight +
        structureScore * SCORING_WEIGHTS.structure
    );

    // Generate suggestions
    const suggestions: string[] = [];

    if (authenticityScore < 70) {
      suggestions.push(
        '💡 Use more personal, authentic language. Avoid overly formal or adult-sounding words.'
      );
    }

    if (insightScore < 60) {
      suggestions.push(
        '💡 Add more reflection and personal growth. What did you learn? How did you change?'
      );
    }

    if (structureScore < 80) {
      suggestions.push(
        '💡 Strengthen your opening and closing paragraphs. Make them memorable and impactful.'
      );
    }

    if (wordCount < WORD_COUNT.min) {
      suggestions.push('💡 Expand your essay. Most successful essays are 300-650 words.');
    } else if (wordCount > WORD_COUNT.max) {
      suggestions.push('💡 Consider trimming your essay. Most prompts have word limits.');
    }

    // Identify strengths
    const strengths: (string | null)[] = [
      authenticityScore > 80 ? 'Authentic voice' : null,
      insightScore > 80 ? 'Strong reflection' : null,
      structureScore > 80 ? 'Good structure' : null,
      wordCount >= WORD_COUNT.ideal.min && wordCount <= WORD_COUNT.ideal.max
        ? 'Good length'
        : null
    ];

    return {
      wordCount,
      authenticityScore: Math.round(authenticityScore),
      insightScore: Math.round(insightScore),
      structureScore: Math.round(structureScore),
      overallScore: Math.round(overallScore),
      suggestions,
      strengths: strengths.filter((s): s is string => s !== null)
    };
  } catch (error) {
    console.error('Error analyzing essay:', error);
    return {
      wordCount: 0,
      authenticityScore: 0,
      insightScore: 0,
      structureScore: 0,
      overallScore: 0,
      suggestions: ['Error analyzing essay. Please try again.'],
      strengths: []
    };
  }
}
