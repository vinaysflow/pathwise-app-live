/**
 * Unit Tests for EssayReuseService
 * 
 * Tests essay reuse detection and adaptation suggestions
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EssayReuseService } from '../../reuse/EssayReuseService';
import type { Essay } from '../../types';

describe('EssayReuseService Unit Tests', () => {
  const mockEssays: Essay[] = [
    {
      id: '1',
      schoolId: 'school1',
      prompt: 'Why do you want to attend this college?',
      content: 'I am excited about the opportunity to study computer science at your university.',
      wordCount: 15,
      status: 'complete'
    },
    {
      id: '2',
      schoolId: 'school2',
      prompt: 'Tell us about yourself.',
      content: 'I am a passionate student who loves coding and building projects.',
      wordCount: 12,
      status: 'complete'
    },
    {
      id: '3',
      schoolId: 'school3',
      prompt: 'Why do you want to attend this college?',
      content: 'Your university offers excellent programs in my field of interest.',
      wordCount: 12,
      status: 'complete'
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Happy Path', () => {
    it('should find reusable essays with high similarity', () => {
      const currentPrompt = 'Why do you want to attend this college?';
      const currentContent = 'I am interested in studying at your university because of your strong computer science program.';
      
      const suggestions = EssayReuseService.findReusableEssays(
        currentPrompt,
        currentContent,
        mockEssays
      );

      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
      // Should find essay with same prompt type
      expect(suggestions.length).toBeGreaterThan(0);
    });

    it('should calculate similarity scores', () => {
      const essay1 = 'I love computer science and want to study it in college.';
      const essay2 = 'I am passionate about computer science and hope to study it.';
      
      const similarity = EssayReuseService.calculateSimilarity(essay1, essay2);
      
      expect(similarity).toBeGreaterThan(0);
      expect(similarity).toBeLessThanOrEqual(100);
    });

    it('should generate adaptation suggestions', () => {
      const sourceEssay: Essay = {
        id: '1',
        schoolId: 'school1',
        prompt: 'Why do you want to attend this college?',
        content: 'I want to study computer science.',
        wordCount: 6,
        status: 'complete'
      };
      const targetPrompt = 'Why this major?';
      
      const suggestions = EssayReuseService.generateAdaptationSuggestions(
        sourceEssay,
        targetPrompt
      );

      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
    });
  });

  describe('Unhappy Path', () => {
    it('should handle empty essay list', () => {
      const suggestions = EssayReuseService.findReusableEssays(
        'Test prompt',
        'Test content',
        []
      );

      expect(suggestions).toEqual([]);
    });

    it('should handle no similar essays', () => {
      const currentPrompt = 'Completely different prompt';
      const currentContent = 'Completely different content with no overlap.';
      
      const suggestions = EssayReuseService.findReusableEssays(
        currentPrompt,
        currentContent,
        mockEssays
      );

      expect(suggestions).toBeDefined();
      // May return empty or low-similarity suggestions
    });
  });

  describe('Edge Cases', () => {
    it('should handle similarity score boundaries (0%)', () => {
      const essay1 = 'Completely different content.';
      const essay2 = 'Totally unrelated text here.';
      
      const similarity = EssayReuseService.calculateSimilarity(essay1, essay2);
      
      expect(similarity).toBeGreaterThanOrEqual(0);
    });

    it('should handle similarity score boundaries (100%)', () => {
      const essay1 = 'Identical content here.';
      const essay2 = 'Identical content here.';
      
      const similarity = EssayReuseService.calculateSimilarity(essay1, essay2);
      
      expect(similarity).toBeGreaterThan(90); // Should be very high for identical content
    });

    it('should handle similarity score boundaries (50%)', () => {
      const essay1 = 'I love computer science and programming.';
      const essay2 = 'I enjoy computer science and coding.';
      
      const similarity = EssayReuseService.calculateSimilarity(essay1, essay2);
      
      expect(similarity).toBeGreaterThan(0);
      expect(similarity).toBeLessThanOrEqual(100);
    });

    it('should handle very short essays', () => {
      const essay1 = 'CS.';
      const essay2 = 'CS.';
      
      const similarity = EssayReuseService.calculateSimilarity(essay1, essay2);
      
      expect(similarity).toBeGreaterThanOrEqual(0);
    });

    it('should handle very long essays', () => {
      const essay1 = 'This is a very long essay. '.repeat(100);
      const essay2 = 'This is a very long essay. '.repeat(100);
      
      const similarity = EssayReuseService.calculateSimilarity(essay1, essay2);
      
      expect(similarity).toBeGreaterThan(90); // Should be high for identical long content
    });
  });
});
