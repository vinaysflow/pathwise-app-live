/**
 * Real-Time Validation Hook Tests
 *
 * Tests for useRealTimeValidation hook that provides:
 * - Instant validation as users type
 * - Field-level validation status (valid, invalid, pristine)
 * - Error messages for each field
 * - Debounced validation to avoid excessive checks
 * - Touch tracking (only show errors after user interacts)
 *
 * TDD: RED Phase - These tests will FAIL until we implement the hook
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useRealTimeValidation } from '../../src/hooks/useRealTimeValidation';
import type { ProfileFormData } from '../../src/types/ProfileForm.types';

describe('useRealTimeValidation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('Initial State', () => {
    it('should initialize with no errors', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      expect(result.current.errors).toEqual({});
    });

    it('should initialize with pristine fields', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      expect(result.current.touchedFields).toEqual({});
    });

    it('should provide validation status for each field', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: 'John Doe',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      expect(result.current.getFieldStatus).toBeDefined();
      expect(typeof result.current.getFieldStatus).toBe('function');
    });
  });

  describe('Field Validation', () => {
    it('should validate required field when value is provided', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: 'John Doe',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchField('full_name');
      });

      // Wait for debounce
      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      const status = result.current.getFieldStatus('full_name');
      expect(status).toBe('valid');
    });

    it('should detect invalid required field when empty', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchField('full_name');
      });

      // Wait for debounce
      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      const status = result.current.getFieldStatus('full_name');
      expect(status).toBe('invalid');
      expect(result.current.errors.full_name).toBeDefined();
      expect(result.current.errors.full_name).toContain('full name');
    });

    it('should validate GPA range (0.0 - 4.0)', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          gpa: 5.0,
          testType: 'SAT',
          satScore: 1200,
          full_name: 'John Doe',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 2)
      );

      act(() => {
        result.current.touchField('gpa');
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      const status = result.current.getFieldStatus('gpa');
      expect(status).toBe('invalid');
      expect(result.current.errors.gpa).toMatch(/between|range|GPA/i);
    });

    it('should validate SAT score range (400 - 1600)', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          satScore: 2000,
          testType: 'SAT',
          gpa: 3.5,
          full_name: 'John Doe',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 2)
      );

      act(() => {
        result.current.touchField('satScore');
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      const status = result.current.getFieldStatus('satScore');
      expect(status).toBe('invalid');
      expect(result.current.errors.satScore).toMatch(/400|1600|SAT/i);
    });

    it('should validate ACT score range (1 - 36)', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          actScore: 50,
          testType: 'ACT',
          gpa: 3.5,
          full_name: 'John Doe',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 2)
      );

      act(() => {
        result.current.touchField('actScore');
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      const status = result.current.getFieldStatus('actScore');
      expect(status).toBe('invalid');
      expect(result.current.errors.actScore).toMatch(/1|36|ACT/i);
    });
  });

  describe('Touch Tracking', () => {
    it('should not show errors for untouched fields', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      // Field is invalid but not touched
      const status = result.current.getFieldStatus('full_name');
      expect(status).toBe('pristine');
    });

    it('should mark field as touched when touchField is called', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchField('full_name');
      });

      expect(result.current.touchedFields.full_name).toBe(true);
    });

    it('should show errors only after field is touched', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      // Before touch - pristine
      expect(result.current.getFieldStatus('full_name')).toBe('pristine');

      // Touch the field
      act(() => {
        result.current.touchField('full_name');
      });

      // Wait for debounce
      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      // After touch - invalid
      expect(result.current.getFieldStatus('full_name')).toBe('invalid');
    });
  });

  describe('Debouncing', () => {
    it('should debounce validation by 300ms', async () => {
      const validateSpy = vi.fn();

      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: 'J',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchField('full_name');
      });

      // Immediately after touch - should still be pristine or validating
      expect(result.current.getFieldStatus('full_name')).not.toBe('invalid');

      // After 150ms - still debouncing
      await act(async () => {
        vi.advanceTimersByTime(150);
      });
      expect(result.current.getFieldStatus('full_name')).not.toBe('invalid');

      // After full 300ms - validation complete
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      const status = result.current.getFieldStatus('full_name');
      expect(['valid', 'invalid']).toContain(status);
    });

    it('should cancel previous validation when field changes quickly', async () => {
      let formData = {
        full_name: 'J',
        grade: '',
        graduation_year: null,
        high_school: ''
      } as ProfileFormData;

      const { result, rerender } = renderHook(
        ({ data }) => useRealTimeValidation(data, 1),
        { initialProps: { data: formData } }
      );

      act(() => {
        result.current.touchField('full_name');
      });

      // Advance 100ms
      await act(async () => {
        vi.advanceTimersByTime(100);
      });

      // Update form data (like user typing)
      formData = { ...formData, full_name: 'Jo' };
      rerender({ data: formData });

      // Advance another 100ms (total 200ms, but debounce restarted)
      await act(async () => {
        vi.advanceTimersByTime(100);
      });

      // Should still be debouncing
      const statusDuring = result.current.getFieldStatus('full_name');
      expect(statusDuring).not.toBe('invalid');

      // Complete the debounce (another 200ms)
      await act(async () => {
        vi.advanceTimersByTime(200);
      });

      // Now validation should be complete
      const statusAfter = result.current.getFieldStatus('full_name');
      expect(['valid', 'invalid']).toContain(statusAfter);
    });
  });

  describe('Field Status', () => {
    it('should return "pristine" for untouched fields', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      expect(result.current.getFieldStatus('full_name')).toBe('pristine');
      expect(result.current.getFieldStatus('grade')).toBe('pristine');
    });

    it('should return "valid" for touched valid fields', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: 'John Doe',
          grade: '11',
          graduation_year: 2026,
          high_school: 'Test High School'
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchField('full_name');
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current.getFieldStatus('full_name')).toBe('valid');
    });

    it('should return "invalid" for touched invalid fields', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchField('full_name');
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current.getFieldStatus('full_name')).toBe('invalid');
    });
  });

  describe('Step-Based Validation', () => {
    it('should only validate fields for current step', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',  // Step 1 field - should validate
          gpa: -1,        // Step 2 field - should NOT validate on step 1
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)  // Current step = 1
      );

      act(() => {
        result.current.touchField('full_name');
        result.current.touchField('gpa');
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      // Step 1 field should be validated
      expect(result.current.errors.full_name).toBeDefined();

      // Step 2 field should NOT be validated yet
      expect(result.current.errors.gpa).toBeUndefined();
    });

    it('should validate different fields for step 2', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',  // Step 1 - should not validate
          gpa: -1,        // Step 2 - should validate
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 2)  // Current step = 2
      );

      act(() => {
        result.current.touchField('full_name');
        result.current.touchField('gpa');
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      // Step 1 field should NOT be validated on step 2
      expect(result.current.errors.full_name).toBeUndefined();

      // Step 2 field should be validated
      expect(result.current.errors.gpa).toBeDefined();
    });
  });

  describe('Utility Methods', () => {
    it('should provide touchAllFields method', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      expect(result.current.touchAllFields).toBeDefined();
      expect(typeof result.current.touchAllFields).toBe('function');
    });

    it('should mark all fields as touched when touchAllFields is called', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          high_school: '',
          homeState: '',
          careerPath: '',
          major: []
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchAllFields();
      });

      // Check that step 1 fields are touched
      expect(result.current.touchedFields.full_name).toBe(true);
      expect(result.current.touchedFields.grade).toBe(true);
      expect(result.current.touchedFields.high_school).toBe(true);
      expect(result.current.touchedFields.homeState).toBe(true);
      expect(result.current.touchedFields.careerPath).toBe(true);
      expect(result.current.touchedFields.major).toBe(true);
    });

    it('should provide isStepValid method', () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: 'John Doe',
          grade: '11',
          graduation_year: 2026,
          high_school: 'Test High School'
        } as ProfileFormData, 1)
      );

      expect(result.current.isStepValid).toBeDefined();
      expect(typeof result.current.isStepValid).toBe('function');
    });

    it('should return true when step is valid', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: 'John Doe',
          grade: '11th',
          graduation_year: 2026,
          high_school: 'Test High School',
          homeState: 'CA',
          careerPath: 'engineering',
          major: ['Computer Science']
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchAllFields();
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current.isStepValid()).toBe(true);
    });

    it('should return false when step has errors', async () => {
      const { result } = renderHook(() =>
        useRealTimeValidation({
          full_name: '',
          grade: '',
          graduation_year: null,
          high_school: ''
        } as ProfileFormData, 1)
      );

      act(() => {
        result.current.touchAllFields();
      });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      expect(result.current.isStepValid()).toBe(false);
    });
  });
});
