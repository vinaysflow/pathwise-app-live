/**
 * Validation Utilities Test Suite (TDD)
 *
 * Tests for profile form validation functions:
 * - validateField() - Single field validation
 * - validateStep() - Step-level validation
 * - validateForm() - Form-level validation
 * - Conditional validation (SAT/ACT based on testType)
 * - Helper functions (isStepValid, isFormValid)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  validateField,
  validateStep,
  validateForm,
  isStepValid,
  isFormValid,
  getFieldError,
  PROFILE_VALIDATION_RULES
} from '../../src/utils/validation';
import { initialFormData, type ProfileFormData } from '../../src/types/ProfileForm.types';

describe('Validation Utilities', () => {
  let formData: ProfileFormData;

  beforeEach(() => {
    formData = { ...initialFormData };
  });

  describe('validateField() - Step 1 Fields', () => {
    describe('full_name validation', () => {
      it('should pass for valid name', () => {
        const error = validateField('full_name', 'John Doe', formData);
        expect(error).toBe('');
      });

      it('should fail for empty name', () => {
        const error = validateField('full_name', '', formData);
        expect(error).toBeTruthy();
        expect(error).toMatch(/name/i);
      });

      it('should fail for name too short (< 2 chars)', () => {
        const error = validateField('full_name', 'J', formData);
        expect(error).toBeTruthy();
      });

      it('should fail for name with invalid characters', () => {
        const error = validateField('full_name', 'John123', formData);
        expect(error).toBeTruthy();
      });

      it('should pass for names with hyphens and apostrophes', () => {
        expect(validateField('full_name', "Mary-Jane O'Connor", formData)).toBe('');
      });

      it('should fail for name too long (> 100 chars)', () => {
        const longName = 'A'.repeat(101);
        const error = validateField('full_name', longName, formData);
        expect(error).toBeTruthy();
      });
    });

    describe('grade validation', () => {
      it('should pass for valid grade', () => {
        expect(validateField('grade', '11th', formData)).toBe('');
      });

      it('should fail for empty grade', () => {
        const error = validateField('grade', '', formData);
        expect(error).toBeTruthy();
      });

      it('should fail for invalid grade', () => {
        const error = validateField('grade', '13th', formData);
        expect(error).toBeTruthy();
      });

      it('should pass for all valid grades', () => {
        expect(validateField('grade', '9th', formData)).toBe('');
        expect(validateField('grade', '10th', formData)).toBe('');
        expect(validateField('grade', '11th', formData)).toBe('');
        expect(validateField('grade', '12th', formData)).toBe('');
      });
    });

    describe('graduation_year validation', () => {
      it('should pass for future year', () => {
        const futureYear = new Date().getFullYear() + 2;
        expect(validateField('graduation_year', futureYear, formData)).toBe('');
      });

      it('should fail for past year', () => {
        const pastYear = new Date().getFullYear() - 1;
        const error = validateField('graduation_year', pastYear, formData);
        expect(error).toBeTruthy();
      });

      it('should fail for year too far in future (> 10 years)', () => {
        const farYear = new Date().getFullYear() + 11;
        const error = validateField('graduation_year', farYear, formData);
        expect(error).toBeTruthy();
      });
    });

    describe('high_school validation', () => {
      it('should pass for valid school name', () => {
        expect(validateField('high_school', 'Lincoln High School', formData)).toBe('');
      });

      it('should fail for empty school', () => {
        const error = validateField('high_school', '', formData);
        expect(error).toBeTruthy();
      });

      it('should fail for school name too short', () => {
        const error = validateField('high_school', 'A', formData);
        expect(error).toBeTruthy();
      });
    });

    describe('homeState validation', () => {
      it('should pass for valid state code', () => {
        expect(validateField('homeState', 'CA', formData)).toBe('');
      });

      it('should fail for empty state', () => {
        const error = validateField('homeState', '', formData);
        expect(error).toBeTruthy();
      });

      it('should fail for invalid state code format', () => {
        expect(validateField('homeState', 'California', formData)).toBeTruthy();
        expect(validateField('homeState', 'C', formData)).toBeTruthy();
        expect(validateField('homeState', 'ca', formData)).toBeTruthy();
      });

      it('should pass for all valid state codes', () => {
        expect(validateField('homeState', 'NY', formData)).toBe('');
        expect(validateField('homeState', 'TX', formData)).toBe('');
        expect(validateField('homeState', 'FL', formData)).toBe('');
      });
    });

    describe('careerPath validation', () => {
      it('should pass for valid career path', () => {
        expect(validateField('careerPath', 'engineering', formData)).toBe('');
      });

      it('should fail for empty career path', () => {
        const error = validateField('careerPath', '', formData);
        expect(error).toBeTruthy();
      });

      it('should fail for invalid career path', () => {
        const error = validateField('careerPath', 'invalid-path', formData);
        expect(error).toBeTruthy();
      });

      it('should pass for all valid career paths', () => {
        expect(validateField('careerPath', 'pre-med', formData)).toBe('');
        expect(validateField('careerPath', 'pre-law', formData)).toBe('');
        expect(validateField('careerPath', 'engineering', formData)).toBe('');
        expect(validateField('careerPath', 'business', formData)).toBe('');
        expect(validateField('careerPath', 'liberal-arts', formData)).toBe('');
        expect(validateField('careerPath', 'undecided', formData)).toBe('');
      });
    });

    describe('major validation', () => {
      it('should pass for single major', () => {
        expect(validateField('major', ['Computer Science'], formData)).toBe('');
      });

      it('should pass for multiple majors', () => {
        expect(validateField('major', ['Computer Science', 'Mathematics'], formData)).toBe('');
      });

      it('should fail for empty array', () => {
        const error = validateField('major', [], formData);
        expect(error).toBeTruthy();
      });

      it('should fail for too many majors (> 5)', () => {
        const tooMany = ['Major1', 'Major2', 'Major3', 'Major4', 'Major5', 'Major6'];
        const error = validateField('major', tooMany, formData);
        expect(error).toBeTruthy();
      });

      it('should pass for maximum allowed majors (5)', () => {
        const maxMajors = ['Major1', 'Major2', 'Major3', 'Major4', 'Major5'];
        expect(validateField('major', maxMajors, formData)).toBe('');
      });
    });
  });

  describe('validateField() - Step 2 Fields', () => {
    describe('gpa validation', () => {
      it('should pass for valid GPA', () => {
        expect(validateField('gpa', 3.5, formData)).toBe('');
      });

      it('should fail for null GPA', () => {
        const error = validateField('gpa', null, formData);
        expect(error).toBeTruthy();
      });

      it('should fail for GPA < 0', () => {
        const error = validateField('gpa', -0.1, formData);
        expect(error).toBeTruthy();
      });

      it('should fail for GPA > 4.0', () => {
        const error = validateField('gpa', 4.1, formData);
        expect(error).toBeTruthy();
      });

      it('should pass for edge values', () => {
        expect(validateField('gpa', 0.0, formData)).toBe('');
        expect(validateField('gpa', 4.0, formData)).toBe('');
      });
    });

    describe('testType validation', () => {
      it('should pass for valid test types', () => {
        expect(validateField('testType', 'SAT', formData)).toBe('');
        expect(validateField('testType', 'ACT', formData)).toBe('');
        expect(validateField('testType', 'Neither', formData)).toBe('');
      });

      it('should fail for empty test type', () => {
        const error = validateField('testType', '', formData);
        expect(error).toBeTruthy();
      });

      it('should fail for invalid test type', () => {
        const error = validateField('testType', 'GRE', formData);
        expect(error).toBeTruthy();
      });
    });

    describe('satScore validation', () => {
      it('should pass for valid SAT score when testType is SAT', () => {
        formData.testType = 'SAT';
        expect(validateField('satScore', 1400, formData)).toBe('');
      });

      it('should fail for null SAT score when testType is SAT', () => {
        formData.testType = 'SAT';
        const error = validateField('satScore', null, formData);
        expect(error).toBeTruthy();
        expect(error).toMatch(/SAT/i);
      });

      it('should pass for null SAT score when testType is not SAT', () => {
        formData.testType = 'ACT';
        expect(validateField('satScore', null, formData)).toBe('');
      });

      it('should fail for SAT score < 400', () => {
        formData.testType = 'SAT';
        const error = validateField('satScore', 399, formData);
        expect(error).toBeTruthy();
      });

      it('should fail for SAT score > 1600', () => {
        formData.testType = 'SAT';
        const error = validateField('satScore', 1601, formData);
        expect(error).toBeTruthy();
      });

      it('should pass for edge values', () => {
        formData.testType = 'SAT';
        expect(validateField('satScore', 400, formData)).toBe('');
        expect(validateField('satScore', 1600, formData)).toBe('');
      });
    });

    describe('actScore validation', () => {
      it('should pass for valid ACT score when testType is ACT', () => {
        formData.testType = 'ACT';
        expect(validateField('actScore', 32, formData)).toBe('');
      });

      it('should fail for null ACT score when testType is ACT', () => {
        formData.testType = 'ACT';
        const error = validateField('actScore', null, formData);
        expect(error).toBeTruthy();
        expect(error).toMatch(/ACT/i);
      });

      it('should pass for null ACT score when testType is not ACT', () => {
        formData.testType = 'SAT';
        expect(validateField('actScore', null, formData)).toBe('');
      });

      it('should fail for ACT score < 1', () => {
        formData.testType = 'ACT';
        const error = validateField('actScore', 0, formData);
        expect(error).toBeTruthy();
      });

      it('should fail for ACT score > 36', () => {
        formData.testType = 'ACT';
        const error = validateField('actScore', 37, formData);
        expect(error).toBeTruthy();
      });

      it('should pass for edge values', () => {
        formData.testType = 'ACT';
        expect(validateField('actScore', 1, formData)).toBe('');
        expect(validateField('actScore', 36, formData)).toBe('');
      });
    });
  });

  describe('validateField() - Step 3 Fields', () => {
    describe('budget validation', () => {
      it('should pass for valid budget', () => {
        expect(validateField('budget', 50000, formData)).toBe('');
      });

      it('should fail for budget < 0', () => {
        const error = validateField('budget', -1, formData);
        expect(error).toBeTruthy();
      });

      it('should fail for budget > 100000', () => {
        const error = validateField('budget', 100001, formData);
        expect(error).toBeTruthy();
      });

      it('should pass for edge values', () => {
        expect(validateField('budget', 0, formData)).toBe('');
        expect(validateField('budget', 100000, formData)).toBe('');
      });
    });

    describe('preferredSize validation', () => {
      it('should pass for valid sizes', () => {
        expect(validateField('preferredSize', 'small', formData)).toBe('');
        expect(validateField('preferredSize', 'medium', formData)).toBe('');
        expect(validateField('preferredSize', 'large', formData)).toBe('');
      });

      it('should fail for empty size', () => {
        const error = validateField('preferredSize', '', formData);
        expect(error).toBeTruthy();
      });

      it('should fail for invalid size', () => {
        const error = validateField('preferredSize', 'extra-large', formData);
        expect(error).toBeTruthy();
      });
    });

    describe('locationPreferences validation', () => {
      it('should pass for empty array (optional)', () => {
        expect(validateField('locationPreferences', [], formData)).toBe('');
      });

      it('should pass for single region', () => {
        expect(validateField('locationPreferences', ['Northeast'], formData)).toBe('');
      });

      it('should pass for multiple regions', () => {
        expect(validateField('locationPreferences', ['Northeast', 'West'], formData)).toBe('');
      });

      it('should fail for too many regions (> 5)', () => {
        const tooMany = ['Northeast', 'Southeast', 'Midwest', 'Southwest', 'West', 'Extra'];
        const error = validateField('locationPreferences', tooMany, formData);
        expect(error).toBeTruthy();
      });

      it('should pass for maximum allowed (5)', () => {
        const maxRegions = ['Northeast', 'Southeast', 'Midwest', 'Southwest', 'West'];
        expect(validateField('locationPreferences', maxRegions, formData)).toBe('');
      });
    });

    describe('firstGeneration validation', () => {
      it('should pass for boolean values', () => {
        expect(validateField('firstGeneration', true, formData)).toBe('');
        expect(validateField('firstGeneration', false, formData)).toBe('');
      });
    });
  });

  describe('validateStep()', () => {
    describe('Step 1 validation', () => {
      it('should pass for valid Step 1 data', () => {
        formData.full_name = 'John Doe';
        formData.grade = '11th';
        formData.high_school = 'Lincoln High School';
        formData.homeState = 'CA';
        formData.careerPath = 'engineering';
        formData.major = ['Computer Science'];

        const errors = validateStep(1, formData);
        expect(Object.keys(errors).length).toBe(0);
      });

      it('should return errors for missing Step 1 fields', () => {
        const errors = validateStep(1, formData);
        expect(Object.keys(errors).length).toBeGreaterThan(0);
        expect(errors).toHaveProperty('full_name');
        expect(errors).toHaveProperty('grade');
        expect(errors).toHaveProperty('high_school');
        expect(errors).toHaveProperty('homeState');
        expect(errors).toHaveProperty('careerPath');
        expect(errors).toHaveProperty('major');
      });

      it('should only validate Step 1 fields', () => {
        formData.gpa = null; // Step 2 field

        const errors = validateStep(1, formData);
        expect(errors).not.toHaveProperty('gpa');
      });
    });

    describe('Step 2 validation', () => {
      it('should pass for valid Step 2 data', () => {
        formData.gpa = 3.5;
        formData.testType = 'SAT';
        formData.satScore = 1400;

        const errors = validateStep(2, formData);
        expect(Object.keys(errors).length).toBe(0);
      });

      it('should return errors for missing Step 2 fields', () => {
        const errors = validateStep(2, formData);
        expect(Object.keys(errors).length).toBeGreaterThan(0);
        expect(errors).toHaveProperty('gpa');
        expect(errors).toHaveProperty('testType');
      });

      it('should validate conditional SAT score', () => {
        formData.gpa = 3.5;
        formData.testType = 'SAT';
        formData.satScore = null; // Missing required SAT score

        const errors = validateStep(2, formData);
        expect(errors).toHaveProperty('satScore');
      });

      it('should validate conditional ACT score', () => {
        formData.gpa = 3.5;
        formData.testType = 'ACT';
        formData.actScore = null; // Missing required ACT score

        const errors = validateStep(2, formData);
        expect(errors).toHaveProperty('actScore');
      });

      it('should not require scores when testType is Neither', () => {
        formData.gpa = 3.5;
        formData.testType = 'Neither';
        formData.satScore = null;
        formData.actScore = null;

        const errors = validateStep(2, formData);
        expect(errors).not.toHaveProperty('satScore');
        expect(errors).not.toHaveProperty('actScore');
      });
    });

    describe('Step 3 validation', () => {
      it('should pass for valid Step 3 data', () => {
        formData.budget = 50000;
        formData.preferredSize = 'medium';
        formData.locationPreferences = ['West'];
        formData.firstGeneration = false;

        const errors = validateStep(3, formData);
        expect(Object.keys(errors).length).toBe(0);
      });

      it('should return errors for missing Step 3 fields', () => {
        formData.preferredSize = ''; // Required but empty

        const errors = validateStep(3, formData);
        expect(errors).toHaveProperty('preferredSize');
      });

      it('should allow empty locationPreferences (optional)', () => {
        formData.budget = 50000;
        formData.preferredSize = 'medium';
        formData.locationPreferences = [];

        const errors = validateStep(3, formData);
        expect(errors).not.toHaveProperty('locationPreferences');
      });
    });
  });

  describe('validateForm()', () => {
    it('should return errors for completely empty form', () => {
      const errors = validateForm(formData);
      expect(Object.keys(errors).length).toBeGreaterThan(0);
    });

    it('should pass for completely valid form', () => {
      formData.full_name = 'John Doe';
      formData.grade = '11th';
      formData.graduation_year = new Date().getFullYear() + 2;
      formData.high_school = 'Lincoln High School';
      formData.homeState = 'CA';
      formData.careerPath = 'engineering';
      formData.major = ['Computer Science'];
      formData.gpa = 3.8;
      formData.testType = 'SAT';
      formData.satScore = 1450;
      formData.budget = 60000;
      formData.preferredSize = 'medium';
      formData.locationPreferences = ['West'];
      formData.firstGeneration = false;

      const errors = validateForm(formData);
      expect(Object.keys(errors).length).toBe(0);
    });

    it('should validate all steps together', () => {
      // Step 1 valid
      formData.full_name = 'John Doe';
      formData.grade = '11th';
      formData.high_school = 'Test School';
      formData.homeState = 'CA';
      formData.careerPath = 'engineering';
      formData.major = ['CS'];

      // Step 2 invalid
      formData.gpa = null;
      formData.testType = '';

      // Step 3 valid
      formData.budget = 50000;
      formData.preferredSize = 'medium';

      const errors = validateForm(formData);
      expect(errors).toHaveProperty('gpa');
      expect(errors).toHaveProperty('testType');
    });
  });

  describe('isStepValid()', () => {
    it('should return false for invalid step', () => {
      expect(isStepValid(1, formData)).toBe(false);
    });

    it('should return true for valid step', () => {
      formData.full_name = 'John Doe';
      formData.grade = '11th';
      formData.high_school = 'Test School';
      formData.homeState = 'CA';
      formData.careerPath = 'engineering';
      formData.major = ['CS'];

      expect(isStepValid(1, formData)).toBe(true);
    });
  });

  describe('isFormValid()', () => {
    it('should return false for invalid form', () => {
      expect(isFormValid(formData)).toBe(false);
    });

    it('should return true for valid form', () => {
      formData.full_name = 'John Doe';
      formData.grade = '11th';
      formData.graduation_year = new Date().getFullYear() + 2;
      formData.high_school = 'Test School';
      formData.homeState = 'CA';
      formData.careerPath = 'engineering';
      formData.major = ['CS'];
      formData.gpa = 3.5;
      formData.testType = 'SAT';
      formData.satScore = 1400;
      formData.budget = 50000;
      formData.preferredSize = 'medium';
      formData.locationPreferences = [];
      formData.firstGeneration = false;

      expect(isFormValid(formData)).toBe(true);
    });
  });

  describe('getFieldError()', () => {
    it('should return error message for invalid field', () => {
      const error = getFieldError('full_name', '', formData);
      expect(error).toBeTruthy();
    });

    it('should return empty string for valid field', () => {
      const error = getFieldError('full_name', 'John Doe', formData);
      expect(error).toBe('');
    });
  });

  describe('PROFILE_VALIDATION_RULES', () => {
    it('should export validation rules', () => {
      expect(PROFILE_VALIDATION_RULES).toBeDefined();
      expect(PROFILE_VALIDATION_RULES).toHaveProperty('full_name');
      expect(PROFILE_VALIDATION_RULES).toHaveProperty('gpa');
      expect(PROFILE_VALIDATION_RULES).toHaveProperty('budget');
    });

    it('should have required field for all validated fields', () => {
      const rules = PROFILE_VALIDATION_RULES;
      expect(rules.full_name.required).toBeDefined();
      expect(rules.gpa.required).toBeDefined();
      expect(rules.testType.required).toBeDefined();
    });

    it('should have error messages for all fields', () => {
      const rules = PROFILE_VALIDATION_RULES;
      expect(rules.full_name.message).toBeTruthy();
      expect(rules.gpa.message).toBeTruthy();
      expect(rules.testType.message).toBeTruthy();
    });
  });
});
