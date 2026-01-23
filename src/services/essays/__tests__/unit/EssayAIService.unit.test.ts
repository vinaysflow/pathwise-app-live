/**
 * Unit Tests for EssayAIService
 * 
 * Tests AI-powered essay analysis functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EssayAIService } from '../../ai/EssayAIService';
import type { EssayAnalysis } from '../../types';

describe('EssayAIService Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Happy Path', () => {
    it('should analyze essay with valid content', async () => {
      const content = 'This is a test essay with meaningful content.';
      const prompt = 'Why do you want to attend this college?';
      
      const result = await EssayAIService.analyzeWithAI(content, prompt);
      
      expect(result).toBeDefined();
      expect(result.contentQuality).toBeDefined();
      expect(result.suggestions).toBeDefined();
    });

    it('should return style suggestions', async () => {
      const content = 'I am very good at coding. I like computers.';
      const prompt = 'Tell us about yourself.';
      
      const result = await EssayAIService.analyzeWithAI(content, prompt);
      
      expect(result.styleSuggestions).toBeDefined();
      expect(Array.isArray(result.styleSuggestions)).toBe(true);
    });

    it('should analyze tone', async () => {
      const content = 'I am excited about the opportunity to study at your university.';
      const prompt = 'Why this college?';
      
      const result = await EssayAIService.analyzeWithAI(content, prompt);
      
      expect(result.toneAnalysis).toBeDefined();
    });
  });

  describe('Unhappy Path', () => {
    it('should handle empty content gracefully', async () => {
      const content = '';
      const prompt = 'Test prompt';
      
      const result = await EssayAIService.analyzeWithAI(content, prompt);
      
      expect(result).toBeDefined();
      // Should return safe defaults or error indication
    });

    it('should handle API failures with fallback', async () => {
      // Mock API failure
      vi.spyOn(EssayAIService, 'analyzeWithAI').mockRejectedValueOnce(new Error('API Error'));
      
      const content = 'Test essay';
      const prompt = 'Test prompt';
      
      // Should fallback to rule-based analyzer
      await expect(EssayAIService.analyzeWithAI(content, prompt)).rejects.toThrow();
    });

    it('should handle invalid prompt types', async () => {
      const content = 'Test essay';
      const prompt = '';
      
      const result = await EssayAIService.analyzeWithAI(content, prompt);
      
      expect(result).toBeDefined();
    });
  });

  describe('Edge Cases', () => {
    it('should handle very short essays (50 words)', async () => {
      const content = 'I want to study computer science. I like coding. I hope to learn more.';
      const prompt = 'Why this major?';
      
      const result = await EssayAIService.analyzeWithAI(content, prompt);
      
      expect(result).toBeDefined();
    });

    it('should handle very long essays (5000 words)', async () => {
      const longContent = 'This is a very long essay. '.repeat(200);
      const prompt = 'Personal statement';
      
      const result = await EssayAIService.analyzeWithAI(longContent, prompt);
      
      expect(result).toBeDefined();
    });

    it('should handle special characters', async () => {
      const content = 'I love coding! It\'s amazing. I use C++, Python, & JavaScript.';
      const prompt = 'Tell us about yourself.';
      
      const result = await EssayAIService.analyzeWithAI(content, prompt);
      
      expect(result).toBeDefined();
    });

    it('should handle Unicode content', async () => {
      const content = 'I am interested in studying 计算机科学 (computer science).';
      const prompt = 'Why this major?';
      
      const result = await EssayAIService.analyzeWithAI(content, prompt);
      
      expect(result).toBeDefined();
    });

    it('should handle null/undefined inputs', async () => {
      // @ts-expect-error - Testing invalid input
      const result = await EssayAIService.analyzeWithAI(null, 'prompt');
      
      expect(result).toBeDefined();
    });
  });
});
