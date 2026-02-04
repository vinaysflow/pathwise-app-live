/**
 * Critical Reasoning Service
 * 
 * Guides students through critical thinking about their essays using Socratic questioning,
 * argument structure analysis, evidence evaluation, and reflection prompts.
 */

import type { Essay } from '../types/Essay.types';
import type { ExtendedEssayAnalysis } from '../core/EssayAnalyzer';
import { logError } from '../../../utils/monitoring';

export interface ReasoningQuestion {
  type: 'clarity' | 'evidence' | 'depth' | 'connection' | 'personal';
  question: string;
  context?: string;
  hint?: string;
}

export interface ArgumentAnalysis {
  hasThesis: boolean;
  thesisStatement?: string;
  hasEvidence: boolean;
  evidenceCount: number;
  hasReasoning: boolean;
  hasConclusion: boolean;
  conclusionStatement?: string;
  logicalFlow: 'strong' | 'moderate' | 'weak';
  gaps: string[];
}

export interface EvidenceEvaluation {
  hasSpecificExamples: boolean;
  exampleCount: number;
  vagueStatements: string[];
  unsupportedClaims: string[];
  evidenceQuality: 'strong' | 'moderate' | 'weak';
}

export interface ReflectionPrompt {
  question: string;
  category: 'learning' | 'growth' | 'impact' | 'uniqueness';
  suggestedLength: number; // words
}

/**
 * Critical Reasoning Service
 * 
 * Provides Socratic questioning and critical thinking guidance
 */
export class CriticalReasoningService {
  /**
   * Generate critical reasoning questions based on essay content
   */
  static generateQuestions(
    essay: Essay,
    analysis: ExtendedEssayAnalysis
  ): ReasoningQuestion[] {
    try {
      const questions: ReasoningQuestion[] = [];

      if (!essay.content || essay.content.trim().length === 0) {
        return questions;
      }

      // Clarity Questions
      questions.push(...this.generateClarityQuestions(essay.content, analysis));

      // Evidence Questions
      questions.push(...this.generateEvidenceQuestions(essay.content, analysis));

      // Depth Questions
      questions.push(...this.generateDepthQuestions(essay.content, essay.prompt));

      // Connection Questions
      questions.push(...this.generateConnectionQuestions(essay.content, essay.prompt));

      // Personal Questions
      questions.push(...this.generatePersonalQuestions(essay.content));

      return questions.slice(0, 10); // Limit to top 10 questions
    } catch (error) {
      logError(error as Error, {
        component: 'CriticalReasoningService',
        action: 'generateQuestions'
      });
      return [];
    }
  }

  /**
   * Analyze argument structure
   */
  static analyzeArgumentStructure(content: string): ArgumentAnalysis {
    try {
      const paragraphs = content.split(/\n\n+/).filter(p => p.trim().length > 0);
      const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);

      // Identify thesis (usually in first paragraph)
      const firstParagraph = paragraphs[0] || '';
      const thesisStatement = this.extractThesis(firstParagraph);
      const hasThesis = !!thesisStatement;

      // Identify evidence (look for examples, statistics, quotes)
      const evidenceCount = this.countEvidence(sentences);
      const hasEvidence = evidenceCount > 0;

      // Identify reasoning (look for "because", "therefore", "as a result")
      const hasReasoning = this.hasReasoning(sentences);

      // Identify conclusion (usually in last paragraph)
      const lastParagraph = paragraphs[paragraphs.length - 1] || '';
      const conclusionStatement = this.extractConclusion(lastParagraph);
      const hasConclusion = !!conclusionStatement;

      // Assess logical flow
      const logicalFlow = this.assessLogicalFlow(paragraphs, hasThesis, hasEvidence, hasConclusion);

      // Identify gaps
      const gaps = this.identifyGaps(hasThesis, hasEvidence, hasReasoning, hasConclusion);

      return {
        hasThesis,
        thesisStatement,
        hasEvidence,
        evidenceCount,
        hasReasoning,
        hasConclusion,
        conclusionStatement,
        logicalFlow,
        gaps
      };
    } catch (error) {
      logError(error as Error, {
        component: 'CriticalReasoningService',
        action: 'analyzeArgumentStructure'
      });
      return {
        hasThesis: false,
        hasEvidence: false,
        evidenceCount: 0,
        hasReasoning: false,
        hasConclusion: false,
        logicalFlow: 'weak',
        gaps: ['Unable to analyze argument structure']
      };
    }
  }

  /**
   * Evaluate evidence quality
   */
  static evaluateEvidence(content: string): EvidenceEvaluation {
    try {
      const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
      
      // Count specific examples
      const exampleCount = this.countSpecificExamples(sentences);
      const hasSpecificExamples = exampleCount > 0;

      // Find vague statements
      const vagueStatements = this.findVagueStatements(sentences);

      // Find unsupported claims
      const unsupportedClaims = this.findUnsupportedClaims(sentences);

      // Assess evidence quality
      const evidenceQuality = this.assessEvidenceQuality(exampleCount, vagueStatements.length, unsupportedClaims.length);

      return {
        hasSpecificExamples,
        exampleCount,
        vagueStatements,
        unsupportedClaims,
        evidenceQuality
      };
    } catch (error) {
      logError(error as Error, {
        component: 'CriticalReasoningService',
        action: 'evaluateEvidence'
      });
      return {
        hasSpecificExamples: false,
        exampleCount: 0,
        vagueStatements: [],
        unsupportedClaims: [],
        evidenceQuality: 'weak'
      };
    }
  }

  /**
   * Generate reflection prompts
   */
  static generateReflectionPrompts(
    prompt: string,
    content: string
  ): ReflectionPrompt[] {
    try {
      const prompts: ReflectionPrompt[] = [];

      // Learning prompts
      prompts.push({
        question: 'What did you learn from this experience?',
        category: 'learning',
        suggestedLength: 50
      });

      prompts.push({
        question: 'How did this experience change your perspective?',
        category: 'learning',
        suggestedLength: 50
      });

      // Growth prompts
      prompts.push({
        question: 'How did this experience help you grow as a person?',
        category: 'growth',
        suggestedLength: 75
      });

      prompts.push({
        question: 'What skills or qualities did you develop through this experience?',
        category: 'growth',
        suggestedLength: 75
      });

      // Impact prompts
      prompts.push({
        question: 'What impact did this experience have on others?',
        category: 'impact',
        suggestedLength: 50
      });

      // Uniqueness prompts
      prompts.push({
        question: 'What makes this story uniquely yours?',
        category: 'uniqueness',
        suggestedLength: 50
      });

      prompts.push({
        question: 'What would someone else not know about this experience?',
        category: 'uniqueness',
        suggestedLength: 75
      });

      return prompts;
    } catch (error) {
      logError(error as Error, {
        component: 'CriticalReasoningService',
        action: 'generateReflectionPrompts'
      });
      return [];
    }
  }

  // Private helper methods
  private static generateClarityQuestions(content: string, analysis: ExtendedEssayAnalysis): ReasoningQuestion[] {
    const questions: ReasoningQuestion[] = [];
    const paragraphs = content.split(/\n\n+/);

    // Check for vague statements
    if (analysis.issues.some(i => i.type === 'readability' && i.severity === 'warning')) {
      questions.push({
        type: 'clarity',
        question: 'What is your main point in this essay?',
        hint: 'Try to summarize your essay in one sentence'
      });
    }

    // Check for long sentences
    if (analysis.averageWordsPerSentence > 25) {
      questions.push({
        type: 'clarity',
        question: 'Can you break down any complex sentences into simpler ones?',
        hint: 'Aim for 15-20 words per sentence on average'
      });
    }

    return questions;
  }

  private static generateEvidenceQuestions(content: string, analysis: ExtendedEssayAnalysis): ReasoningQuestion[] {
    const questions: ReasoningQuestion[] = [];
    const evidenceEval = this.evaluateEvidence(content);

    if (evidenceEval.exampleCount === 0) {
      questions.push({
        type: 'evidence',
        question: 'What specific example can you add to support your main point?',
        hint: 'Think of a concrete moment, event, or experience'
      });
    }

    if (evidenceEval.vagueStatements.length > 0) {
      questions.push({
        type: 'evidence',
        question: 'Can you be more specific about one of your claims?',
        hint: 'Replace general statements with concrete details'
      });
    }

    return questions;
  }

  private static generateDepthQuestions(content: string, prompt: string): ReasoningQuestion[] {
    const questions: ReasoningQuestion[] = [];

    questions.push({
      type: 'depth',
      question: 'What did you learn from this experience?',
      hint: 'Go beyond what happened - what did it teach you?'
    });

    questions.push({
      type: 'depth',
      question: 'How did this experience change you?',
      hint: 'Think about personal growth and development'
    });

    return questions;
  }

  private static generateConnectionQuestions(content: string, prompt: string): ReasoningQuestion[] {
    const questions: ReasoningQuestion[] = [];

    questions.push({
      type: 'connection',
      question: 'How does this connect to your overall narrative?',
      hint: 'Think about how this essay fits with your other application materials'
    });

    questions.push({
      type: 'connection',
      question: 'Why does this matter to admissions officers?',
      hint: 'What does this reveal about who you are?'
    });

    return questions;
  }

  private static generatePersonalQuestions(content: string): ReasoningQuestion[] {
    const questions: ReasoningQuestion[] = [];

    questions.push({
      type: 'personal',
      question: 'What makes this story uniquely yours?',
      hint: 'What details would only you know?'
    });

    questions.push({
      type: 'personal',
      question: 'What would someone else not know about this?',
      hint: 'Include personal insights and internal thoughts'
    });

    return questions;
  }

  private static extractThesis(paragraph: string): string | undefined {
    // Look for thesis indicators
    const thesisPatterns = [
      /(?:my|the|this)\s+(?:main|primary|key)\s+(?:point|argument|thesis)/i,
      /(?:i|we)\s+(?:believe|argue|contend|assert)/i
    ];

    for (const pattern of thesisPatterns) {
      const match = paragraph.match(pattern);
      if (match) {
        // Extract sentence containing thesis
        const sentences = paragraph.split(/[.!?]+/);
        for (const sentence of sentences) {
          if (pattern.test(sentence)) {
            return sentence.trim();
          }
        }
      }
    }

    // Fallback: first sentence of first paragraph
    const firstSentence = paragraph.split(/[.!?]+/)[0];
    return firstSentence && firstSentence.length > 20 ? firstSentence.trim() : undefined;
  }

  private static countEvidence(sentences: string[]): number {
    let count = 0;
    const evidenceIndicators = [
      /for example/i,
      /for instance/i,
      /specifically/i,
      /in particular/i,
      /\d+/, // Numbers (statistics)
      /"[^"]+"/, // Quotes
      /when/i,
      /during/i
    ];

    for (const sentence of sentences) {
      for (const indicator of evidenceIndicators) {
        if (indicator.test(sentence)) {
          count++;
          break;
        }
      }
    }

    return count;
  }

  private static hasReasoning(sentences: string[]): boolean {
    const reasoningIndicators = [
      /because/i,
      /therefore/i,
      /as a result/i,
      /consequently/i,
      /thus/i,
      /which is why/i
    ];

    for (const sentence of sentences) {
      for (const indicator of reasoningIndicators) {
        if (indicator.test(sentence)) {
          return true;
        }
      }
    }

    return false;
  }

  private static extractConclusion(paragraph: string): string | undefined {
    const conclusionPatterns = [
      /(?:in conclusion|to conclude|in summary|ultimately|finally)/i
    ];

    for (const pattern of conclusionPatterns) {
      const match = paragraph.match(pattern);
      if (match) {
        const sentences = paragraph.split(/[.!?]+/);
        for (const sentence of sentences) {
          if (pattern.test(sentence)) {
            return sentence.trim();
          }
        }
      }
    }

    // Fallback: last sentence
    const sentences = paragraph.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const lastSentence = sentences[sentences.length - 1];
    return lastSentence && lastSentence.length > 20 ? lastSentence.trim() : undefined;
  }

  private static assessLogicalFlow(
    paragraphs: string[],
    hasThesis: boolean,
    hasEvidence: boolean,
    hasConclusion: boolean
  ): 'strong' | 'moderate' | 'weak' {
    let score = 0;
    if (hasThesis) score += 2;
    if (hasEvidence) score += 2;
    if (hasConclusion) score += 2;
    if (paragraphs.length >= 3) score += 1;

    if (score >= 6) return 'strong';
    if (score >= 4) return 'moderate';
    return 'weak';
  }

  private static identifyGaps(
    hasThesis: boolean,
    hasEvidence: boolean,
    hasReasoning: boolean,
    hasConclusion: boolean
  ): string[] {
    const gaps: string[] = [];
    if (!hasThesis) gaps.push('Missing clear thesis statement');
    if (!hasEvidence) gaps.push('Lacks specific examples or evidence');
    if (!hasReasoning) gaps.push('Missing reasoning connecting evidence to thesis');
    if (!hasConclusion) gaps.push('Missing conclusion that ties everything together');
    return gaps;
  }

  private static countSpecificExamples(sentences: string[]): number {
    let count = 0;
    const specificIndicators = [
      /when i/i,
      /during my/i,
      /in \d{4}/, // Years
      /at [A-Z][a-z]+/, // Place names
      /\d+/, // Numbers
    ];

    for (const sentence of sentences) {
      let hasSpecific = false;
      for (const indicator of specificIndicators) {
        if (indicator.test(sentence)) {
          hasSpecific = true;
          break;
        }
      }
      if (hasSpecific && sentence.length > 30) {
        count++;
      }
    }

    return count;
  }

  private static findVagueStatements(sentences: string[]): string[] {
    const vague: string[] = [];
    const vaguePatterns = [
      /^it (?:was|is|seems)/i,
      /^things (?:were|are)/i,
      /^stuff (?:was|is)/i,
      /(?:very|really|quite|pretty)\s+(?:good|bad|nice|great)/i,
      /(?:a lot|many|some|several)/i
    ];

    for (const sentence of sentences) {
      for (const pattern of vaguePatterns) {
        if (pattern.test(sentence.trim())) {
          vague.push(sentence.trim().substring(0, 100));
          break;
        }
      }
    }

    return vague.slice(0, 5); // Top 5 vague statements
  }

  private static findUnsupportedClaims(sentences: string[]): string[] {
    const unsupported: string[] = [];
    const claimPatterns = [
      /^i (?:am|was|will be)/i,
      /^i (?:can|will|should)/i,
      /^this (?:is|was|will be)/i,
      /^i (?:believe|think|feel)/i
    ];

    for (const sentence of sentences) {
      for (const pattern of claimPatterns) {
        if (pattern.test(sentence.trim())) {
          // Check if followed by evidence
          const nextSentence = sentences[sentences.indexOf(sentence) + 1];
          if (!nextSentence || !this.countEvidence([nextSentence])) {
            unsupported.push(sentence.trim().substring(0, 100));
            break;
          }
        }
      }
    }

    return unsupported.slice(0, 5); // Top 5 unsupported claims
  }

  private static assessEvidenceQuality(
    exampleCount: number,
    vagueCount: number,
    unsupportedCount: number
  ): 'strong' | 'moderate' | 'weak' {
    let score = exampleCount * 2;
    score -= vagueCount;
    score -= unsupportedCount;

    if (score >= 4) return 'strong';
    if (score >= 1) return 'moderate';
    return 'weak';
  }
}
