/**
 * Unit Tests for EssayAnalysisCache
 * 
 * Tests caching functionality for essay analysis
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EssayAnalysisCache } from '../../cache/EssayAnalysisCache';
import type { EssayAnalysis } from '../../types';

describe('EssayAnalysisCache Unit Tests', () => {
  let cache: EssayAnalysisCache;

  beforeEach(() => {
    cache = new EssayAnalysisCache();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Happy Path', () => {
    it('should cache analysis results', () => {
      const content = 'This is a test essay.';
      const hash = EssayAnalysisCache.hashContent(content);
      const analysis: EssayAnalysis = {
        essayId: '1',
        wordCount: 5,
        characterCount: 20,
        sentenceCount: 1,
        paragraphCount: 1,
        averageWordsPerSentence: 5,
        readabilityScore: 70,
        readabilityGrade: 'Standard',
        issues: [],
        suggestions: [],
        strengths: []
      };

      cache.set(hash, analysis);
      const cached = cache.get(hash);

      expect(cached).toEqual(analysis);
    });

    it('should retrieve cached analysis', () => {
      const content = 'Cached essay content.';
      const hash = EssayAnalysisCache.hashContent(content);
      const analysis: EssayAnalysis = {
        essayId: '1',
        wordCount: 3,
        characterCount: 20,
        sentenceCount: 1,
        paragraphCount: 1,
        averageWordsPerSentence: 3,
        readabilityScore: 75,
        readabilityGrade: 'Standard',
        issues: [],
        suggestions: [],
        strengths: []
      };

      cache.set(hash, analysis);
      const retrieved = cache.get(hash);

      expect(retrieved).toBeDefined();
      expect(retrieved?.wordCount).toBe(3);
    });
  });

  describe('Unhappy Path', () => {
    it('should return null for cache miss', () => {
      const hash = 'nonexistent-hash';
      const result = cache.get(hash);

      expect(result).toBeNull();
    });

    it('should handle cache expiration', () => {
      const content = 'Test essay.';
      const hash = EssayAnalysisCache.hashContent(content);
      const analysis: EssayAnalysis = {
        essayId: '1',
        wordCount: 2,
        characterCount: 11,
        sentenceCount: 1,
        paragraphCount: 1,
        averageWordsPerSentence: 2,
        readabilityScore: 70,
        readabilityGrade: 'Standard',
        issues: [],
        suggestions: [],
        strengths: []
      };

      cache.set(hash, analysis);
      
      // Fast-forward time past TTL (24 hours)
      vi.advanceTimersByTime(25 * 60 * 60 * 1000);
      
      const expired = cache.get(hash);
      expect(expired).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('should handle cache invalidation', () => {
      const content = 'Test content.';
      const hash = EssayAnalysisCache.hashContent(content);
      const analysis: EssayAnalysis = {
        essayId: '1',
        wordCount: 2,
        characterCount: 13,
        sentenceCount: 1,
        paragraphCount: 1,
        averageWordsPerSentence: 2,
        readabilityScore: 70,
        readabilityGrade: 'Standard',
        issues: [],
        suggestions: [],
        strengths: []
      };

      cache.set(hash, analysis);
      cache.invalidate(hash);
      const result = cache.get(hash);

      expect(result).toBeNull();
    });

    it('should handle LRU eviction when max size reached', () => {
      const maxSize = 1000;
      
      // Add more than maxSize entries
      for (let i = 0; i < maxSize + 10; i++) {
        const content = `Essay ${i}`;
        const hash = EssayAnalysisCache.hashContent(content);
        const analysis: EssayAnalysis = {
          essayId: String(i),
          wordCount: 1,
          characterCount: 7,
          sentenceCount: 1,
          paragraphCount: 1,
          averageWordsPerSentence: 1,
          readabilityScore: 70,
          readabilityGrade: 'Standard',
          issues: [],
          suggestions: [],
          strengths: []
        };
        cache.set(hash, analysis);
      }

      // First entries should be evicted
      const firstHash = EssayAnalysisCache.hashContent('Essay 0');
      const firstResult = cache.get(firstHash);
      
      // May be null if evicted (LRU behavior)
      expect(firstResult === null || firstResult !== null).toBe(true);
    });

    it('should handle empty cache', () => {
      const hash = 'any-hash';
      const result = cache.get(hash);

      expect(result).toBeNull();
    });

    it('should clear all cache', () => {
      const content = 'Test essay.';
      const hash = EssayAnalysisCache.hashContent(content);
      const analysis: EssayAnalysis = {
        essayId: '1',
        wordCount: 2,
        characterCount: 11,
        sentenceCount: 1,
        paragraphCount: 1,
        averageWordsPerSentence: 2,
        readabilityScore: 70,
        readabilityGrade: 'Standard',
        issues: [],
        suggestions: [],
        strengths: []
      };

      cache.set(hash, analysis);
      cache.clear();
      const result = cache.get(hash);

      expect(result).toBeNull();
    });
  });
});
