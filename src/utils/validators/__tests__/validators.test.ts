/**
 * Validators Utilities Tests
 *
 * Comprehensive tests for validateGPA, validateSAT, and validateEmail
 * Target: 100% code coverage
 */

import { describe, it, expect } from 'vitest';
import {
  validateGPA,
  validateSAT,
  validateEmail,
  SAT_MIN,
  SAT_MAX,
  EMAIL_REGEX
} from '../index';

describe('validateGPA', () => {
  describe('4.0 scale validation', () => {
    it('validates valid GPAs on 4.0 scale', () => {
      expect(validateGPA(3.7, '4.0')).toEqual({ valid: true, message: '' });
      expect(validateGPA(4.0, '4.0')).toEqual({ valid: true, message: '' });
      expect(validateGPA(0.0, '4.0')).toEqual({ valid: true, message: '' });
      expect(validateGPA(2.5, '4.0')).toEqual({ valid: true, message: '' });
    });

    it('validates weighted GPAs above 4.0', () => {
      expect(validateGPA(4.5, '4.0', true)).toEqual({ valid: true, message: '' });
      expect(validateGPA(5.0, '4.0', true)).toEqual({ valid: true, message: '' });
      expect(validateGPA(4.8, '4.0', true)).toEqual({ valid: true, message: '' });
    });

    it('rejects GPAs above 5.0 for weighted scale', () => {
      const result = validateGPA(5.5, '4.0', true);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('cannot exceed 5.0');
    });

    it('rejects GPAs above 4.0 for unweighted scale', () => {
      const result = validateGPA(4.5, '4.0', false);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('cannot exceed 4.0');
    });

    it('handles string inputs', () => {
      expect(validateGPA('3.7', '4.0')).toEqual({ valid: true, message: '' });
      expect(validateGPA('4.5', '4.0', true)).toEqual({ valid: true, message: '' });
    });

    it('rejects negative GPAs', () => {
      const result = validateGPA(-1.0, '4.0');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('cannot be negative');
    });

    it('rejects invalid number inputs', () => {
      const result = validateGPA('invalid', '4.0');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('valid GPA number');
    });
  });

  describe('100-point scale validation', () => {
    it('validates valid GPAs on 100-point scale', () => {
      expect(validateGPA(95, '100')).toEqual({ valid: true, message: '' });
      expect(validateGPA(100, '100')).toEqual({ valid: true, message: '' });
      expect(validateGPA(0, '100')).toEqual({ valid: true, message: '' });
      expect(validateGPA(75, '100')).toEqual({ valid: true, message: '' });
    });

    it('rejects GPAs above 100', () => {
      const result = validateGPA(105, '100');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('cannot exceed 100');
    });

    it('handles string inputs', () => {
      expect(validateGPA('85', '100')).toEqual({ valid: true, message: '' });
      expect(validateGPA('100', '100')).toEqual({ valid: true, message: '' });
    });

    it('rejects negative GPAs', () => {
      const result = validateGPA(-10, '100');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('cannot be negative');
    });
  });

  describe('empty and null values', () => {
    it('rejects empty string', () => {
      const result = validateGPA('', '4.0');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('GPA is required');
    });

    it('rejects null', () => {
      const result = validateGPA(null as any, '4.0');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('GPA is required');
    });

    it('rejects undefined', () => {
      const result = validateGPA(undefined as any, '4.0');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('GPA is required');
    });
  });

  describe('edge cases', () => {
    it('uses default scale of 4.0', () => {
      expect(validateGPA(3.5)).toEqual({ valid: true, message: '' });
    });

    it('uses default allowWeighted of true', () => {
      expect(validateGPA(4.5, '4.0')).toEqual({ valid: true, message: '' });
    });

    it('rejects invalid scale', () => {
      const result = validateGPA(3.5, 'invalid' as any);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Invalid GPA scale');
    });
  });
});

describe('validateSAT', () => {
  describe('valid SAT scores', () => {
    it('validates scores in valid range', () => {
      expect(validateSAT(1200)).toEqual({ valid: true, message: '' });
      expect(validateSAT(1600)).toEqual({ valid: true, message: '' });
      expect(validateSAT(400)).toEqual({ valid: true, message: '' });
      expect(validateSAT(1000)).toEqual({ valid: true, message: '' });
    });

    it('handles string inputs', () => {
      expect(validateSAT('1200')).toEqual({ valid: true, message: '' });
      expect(validateSAT('1400')).toEqual({ valid: true, message: '' });
    });
  });

  describe('invalid SAT scores', () => {
    it('rejects scores below minimum', () => {
      const result = validateSAT(300);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('too low');
    });

    it('rejects scores above maximum', () => {
      const result = validateSAT(2000);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('cannot exceed 1600');
    });

    it('rejects negative scores', () => {
      const result = validateSAT(-100);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('cannot be negative');
    });

    it('rejects invalid number inputs', () => {
      const result = validateSAT('invalid');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('valid SAT score');
    });
  });

  describe('required vs optional', () => {
    it('rejects empty values when required', () => {
      const result = validateSAT('', true);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Please enter your SAT score');
    });

    it('accepts empty values when optional', () => {
      expect(validateSAT('', false)).toEqual({ valid: true, message: '' });
      expect(validateSAT(null as any, false)).toEqual({ valid: true, message: '' });
      expect(validateSAT(undefined as any, false)).toEqual({ valid: true, message: '' });
    });

    it('uses default required of true', () => {
      const result = validateSAT('');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Please enter your SAT score');
    });
  });

  describe('constants', () => {
    it('exports SAT_MIN constant', () => {
      expect(SAT_MIN).toBe(400);
    });

    it('exports SAT_MAX constant', () => {
      expect(SAT_MAX).toBe(1600);
    });
  });
});

describe('validateEmail', () => {
  describe('valid emails', () => {
    it('validates standard email formats', () => {
      expect(validateEmail('user@example.com')).toEqual({ valid: true, message: '' });
      expect(validateEmail('test.user@domain.com')).toEqual({ valid: true, message: '' });
      expect(validateEmail('name+tag@sub.domain.com')).toEqual({ valid: true, message: '' });
      expect(validateEmail('user123@test123.org')).toEqual({ valid: true, message: '' });
    });

    it('trims whitespace', () => {
      expect(validateEmail('  user@example.com  ')).toEqual({ valid: true, message: '' });
    });
  });

  describe('invalid email formats', () => {
    it('rejects emails without @', () => {
      const result = validateEmail('invalidemail.com');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('exactly one @ symbol');
    });

    it('rejects emails with multiple @', () => {
      const result = validateEmail('user@@example.com');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('exactly one @ symbol');
    });

    it('rejects emails without domain', () => {
      const result = validateEmail('user@');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('valid email address');
    });

    it('rejects emails without TLD', () => {
      const result = validateEmail('user@domain');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('valid email address');
    });

    it('rejects emails that are too long', () => {
      const longEmail = 'a'.repeat(250) + '@example.com';
      const result = validateEmail(longEmail);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('too long');
    });
  });

  describe('required vs optional', () => {
    it('accepts empty values when optional', () => {
      expect(validateEmail('', false)).toEqual({ valid: true, message: '' });
      expect(validateEmail('   ', false)).toEqual({ valid: true, message: '' });
    });

    it('rejects empty values when required', () => {
      const result = validateEmail('', true);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Email is required');
    });

    it('uses default required of false', () => {
      expect(validateEmail('')).toEqual({ valid: true, message: '' });
    });
  });

  describe('suspicious domain detection', () => {
    it('allows suspicious domains when check disabled', () => {
      expect(validateEmail('test@test.com', false, false)).toEqual({ valid: true, message: '' });
      expect(validateEmail('user@example.com', false, false)).toEqual({ valid: true, message: '' });
    });

    it('flags suspicious domains when check enabled', () => {
      const result1 = validateEmail('test@test.com', true, true);
      expect(result1.valid).toBe(false);
      expect(result1.message).toContain('test/temporary');

      const result2 = validateEmail('user@example.com', true, true);
      expect(result2.valid).toBe(false);
      expect(result2.message).toContain('test/temporary');

      const result3 = validateEmail('user@fake.com', true, true);
      expect(result3.valid).toBe(false);
      expect(result3.message).toContain('test/temporary');
    });

    it('allows real domains when check enabled', () => {
      expect(validateEmail('user@gmail.com', true, true)).toEqual({ valid: true, message: '' });
      expect(validateEmail('test@university.edu', true, true)).toEqual({ valid: true, message: '' });
    });
  });

  describe('edge cases', () => {
    it('handles emails with special characters', () => {
      expect(validateEmail('user+tag@example.com')).toEqual({ valid: true, message: '' });
      expect(validateEmail('user.name@example.com')).toEqual({ valid: true, message: '' });
    });

    it('is case-insensitive for domain checks', () => {
      const result = validateEmail('user@TEST.COM', true, true);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('test/temporary');
    });

    it('handles email with no domain after @', () => {
      const result = validateEmail('user@.com');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('valid email address');
    });

    it('handles edge case where domain extraction might fail', () => {
      // This tests the line: if (!domain) return error
      // Using an email that passes basic regex but has domain extraction issues
      const result = validateEmail('a@', false, false);
      expect(result.valid).toBe(false);
    });
  });

  describe('constants', () => {
    it('exports EMAIL_REGEX constant', () => {
      expect(EMAIL_REGEX).toBeInstanceOf(RegExp);
      expect(EMAIL_REGEX.test('user@example.com')).toBe(true);
      expect(EMAIL_REGEX.test('invalid')).toBe(false);
    });
  });
});
