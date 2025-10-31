/**
 * Truncate Text Tests
 *
 * Tests for truncateText utility
 */

import { describe, it, expect } from 'vitest';
import { truncateText } from '../truncateText';

describe('truncateText', () => {
  describe('basic truncation', () => {
    it('truncates text longer than maxLength', () => {
      expect(truncateText('Hello world test', 10)).toBe('Hello...');
      expect(truncateText('This is a long text', 10)).toBe('This is a...');
    });

    it('returns original text if shorter than maxLength', () => {
      expect(truncateText('Hello', 10)).toBe('Hello');
      expect(truncateText('Short', 20)).toBe('Short');
    });

    it('returns original text if equal to maxLength', () => {
      expect(truncateText('Hello', 5)).toBe('Hello');
    });
  });

  describe('word boundary truncation', () => {
    it('truncates at word boundaries by default', () => {
      expect(truncateText('Hello world test', 15)).toBe('Hello world...');
      expect(truncateText('One two three four', 12)).toBe('One two...');
    });

    it('truncates mid-word when wordBoundary is false', () => {
      expect(truncateText('Hello world test', 10, false)).toBe('Hello worl...');
      expect(truncateText('Testing', 4, false)).toBe('Test...');
    });

    it('handles text with no spaces', () => {
      expect(truncateText('Verylongwordwithoutspaces', 10)).toBe('Verylongwo...');
    });
  });

  describe('edge cases', () => {
    it('handles empty string', () => {
      expect(truncateText('', 10)).toBe('');
    });

    it('handles null/undefined', () => {
      expect(truncateText(null as any, 10)).toBe(null as any);
      expect(truncateText(undefined as any, 10)).toBe(undefined as any);
    });

    it('handles maxLength of 0', () => {
      expect(truncateText('Hello', 0)).toBe('...');
    });

    it('uses default maxLength of 50', () => {
      const longText = 'a'.repeat(60);
      const result = truncateText(longText);
      expect(result.length).toBeLessThanOrEqual(53); // 50 + "..."
    });

    it('handles single word longer than maxLength', () => {
      expect(truncateText('Supercalifragilisticexpialidocious', 10)).toBe('Supercalif...');
    });
  });

  describe('special characters', () => {
    it('handles text with punctuation', () => {
      expect(truncateText('Hello, world! How are you?', 15)).toBe('Hello, world!...');
    });

    it('handles text with multiple spaces', () => {
      expect(truncateText('Hello    world    test', 15)).toBe('Hello    world...');
    });
  });
});
