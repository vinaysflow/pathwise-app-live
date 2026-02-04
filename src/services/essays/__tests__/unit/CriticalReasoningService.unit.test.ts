/**
 * Unit Tests for CriticalReasoningService
 * 
 * Tests critical reasoning intervention functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CriticalReasoningService } from '../../reasoning/CriticalReasoningService';
import type { Essay, EssayAnalysis } from '../../types';

describe('CriticalReasoningService Unit Tests', () => {
  const mockEssay: Essay = {
    id: '1',
    schoolId: 'school1',
    prompt: 'Why do you want to attend this college?',
    content: 'I want to study computer science because I like coding.',
    wordCount: 10,
    status: 'drafting'
  };

  const mockAnalysis: EssayAnalysis = {
    essayId: '1',
    wordCount: 10,
    characterCount: 50,
    sentenceCount: 1,
    paragraphCount: 1,
    averageWordsPerSentence: 10,
    readabilityScore: 70,
    readabilityGrade: 'Standard',
    issues: [],
    suggestions: [],
    strengths: []
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Happy Path', () => {
    it('should generate critical reasoning questions', () => {
      const questions = CriticalReasoningService.generateQuestions(mockEssay, mockAnalysis);

      expect(questions).toBeDefined();
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
    });

    it('should analyze argument structure', () => {
      const content = 'I believe computer science is important. Here is why: coding is useful. Therefore, I want to study it.';
      
      const analysis = CriticalReasoningService.analyzeArgumentStructure(content);

      expect(analysis).toBeDefined();
      expect(analysis.hasThesis).toBeTypeOf('boolean');
      if (analysis.hasThesis) {
        expect(analysis.thesisStatement).toBeDefined();
      }
      expect(analysis.hasEvidence).toBeTypeOf('boolean');
      expect(analysis.hasReasoning).toBeTypeOf('boolean');
      expect(analysis.hasConclusion).toBeTypeOf('boolean');
    });

    it('should evaluate evidence quality', () => {
      const content = 'I am good at coding. I built an app that helps people.';
      
      const evaluation = CriticalReasoningService.evaluateEvidence(content);

      expect(evaluation).toBeDefined();
      expect(evaluation.hasSpecificExamples).toBeTypeOf('boolean');
      expect(evaluation.evidenceQuality).toBeDefined();
    });

    it('should generate reflection prompts', () => {
      const prompt = 'Why do you want to attend this college?';
      const content = 'I want to study computer science.';
      
      const reflectionPrompts = CriticalReasoningService.generateReflectionPrompts(prompt, content);

      expect(reflectionPrompts).toBeDefined();
      expect(Array.isArray(reflectionPrompts)).toBe(true);
      expect(reflectionPrompts.length).toBeGreaterThan(0);
    });
  });

  describe('Unhappy Path', () => {
    it('should handle empty essay content', () => {
      const emptyEssay: Essay = {
        ...mockEssay,
        content: ''
      };

      const questions = CriticalReasoningService.generateQuestions(emptyEssay, mockAnalysis);

      expect(questions).toBeDefined();
      // Should still generate questions or return empty array
    });

    it('should handle missing analysis data', () => {
      const incompleteAnalysis: EssayAnalysis = {
        ...mockAnalysis,
        wordCount: 0
      };

      const questions = CriticalReasoningService.generateQuestions(mockEssay, incompleteAnalysis);

      expect(questions).toBeDefined();
    });
  });

  describe('Edge Cases', () => {
    it('should handle very short essays', () => {
      const shortEssay: Essay = {
        ...mockEssay,
        content: 'I like CS.'
      };

      const questions = CriticalReasoningService.generateQuestions(shortEssay, mockAnalysis);

      expect(questions).toBeDefined();
    });

    it('should handle very long essays', () => {
      const longEssay: Essay = {
        ...mockEssay,
        content: 'This is a very long essay. '.repeat(100)
      };

      const questions = CriticalReasoningService.generateQuestions(longEssay, mockAnalysis);

      expect(questions).toBeDefined();
    });

    it('should handle essays with no clear argument', () => {
      const vagueContent = 'Things are good. Stuff happens. Life is interesting.';
      
      const analysis = CriticalReasoningService.analyzeArgumentStructure(vagueContent);

      expect(analysis).toBeDefined();
      // Should identify lack of clear argument
    });

    it('should handle essays with weak evidence', () => {
      const weakContent = 'I am good at many things. I do stuff. People like me.';
      
      const evaluation = CriticalReasoningService.evaluateEvidence(weakContent);

      expect(evaluation).toBeDefined();
      expect(evaluation.hasSpecificExamples).toBe(false);
    });
  });
});
