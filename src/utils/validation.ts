/**
 * Profile Form Validation Utilities
 *
 * Provides field-level, step-level, and form-level validation
 * for the 3-step profile setup wizard.
 *
 * Validation Rules:
 * - Step 1: Basic Info (name, grade, school, state, career path, major)
 * - Step 2: Academic (GPA, test type, test scores)
 * - Step 3: Preferences (budget, school size, location, first gen)
 */

import type { ProfileFormData, ValidationErrors } from '../types/ProfileForm.types';

/**
 * Validation rules for each form field
 */
export const PROFILE_VALIDATION_RULES = {
  // Step 1: Basic Info
  full_name: {
    required: true,
    minLength: 2,
    maxLength: 100,
    pattern: /^[a-zA-Z\s'-]+$/,
    message: 'Please enter your full name (2-100 characters, letters only)'
  },

  grade: {
    required: true,
    options: ['9th', '10th', '11th', '12th'],
    message: 'Please select your current grade'
  },

  graduation_year: {
    required: true,
    min: new Date().getFullYear(),
    max: new Date().getFullYear() + 10,
    message: 'Graduation year must be valid'
  },

  high_school: {
    required: true,
    minLength: 2,
    maxLength: 200,
    message: 'Please enter your high school name (2-200 characters)'
  },

  homeState: {
    required: true,
    pattern: /^[A-Z]{2}$/,
    message: 'Please select your home state'
  },

  careerPath: {
    required: true,
    options: ['pre-med', 'pre-law', 'engineering', 'business', 'liberal-arts', 'undecided'],
    message: 'Please select a career path'
  },

  major: {
    required: true,
    minItems: 1,
    maxItems: 5,
    message: 'Please select at least one major (maximum 5)'
  },

  // Step 2: Academic
  gpa: {
    required: true,
    min: 0.0,
    max: 4.0,
    message: 'GPA must be between 0.0 and 4.0'
  },

  testType: {
    required: true,
    options: ['SAT', 'ACT', 'Neither'],
    message: 'Please select your test type'
  },

  satScore: {
    required: false, // Conditionally required based on testType
    min: 400,
    max: 1600,
    message: 'SAT score must be between 400 and 1600'
  },

  actScore: {
    required: false, // Conditionally required based on testType
    min: 1,
    max: 36,
    message: 'ACT score must be between 1 and 36'
  },

  // Step 3: Preferences
  budget: {
    required: true,
    min: 0,
    max: 100000,
    message: 'Budget must be between $0 and $100,000'
  },

  preferredSize: {
    required: true,
    options: ['small', 'medium', 'large'],
    message: 'Please select your preferred school size'
  },

  locationPreferences: {
    required: false, // Optional - empty array is valid
    maxItems: 5,
    message: 'You can select up to 5 location preferences'
  },

  firstGeneration: {
    required: false, // Boolean, no validation needed
    message: ''
  }
};

/**
 * Validate a single field
 *
 * @param field - Field name to validate
 * @param value - Field value
 * @param formData - Full form data (for conditional validation)
 * @returns Error message or empty string if valid
 */
export const validateField = (
  field: keyof ProfileFormData,
  value: any,
  formData: ProfileFormData
): string => {
  const rules = PROFILE_VALIDATION_RULES[field];
  if (!rules) return '';

  // Conditional validation FIRST: SAT score required if testType is 'SAT'
  if (field === 'satScore' && formData.testType === 'SAT') {
    if (value === null || value === undefined) {
      return 'SAT score is required when SAT is selected';
    }
  }

  // Conditional validation FIRST: ACT score required if testType is 'ACT'
  if (field === 'actScore' && formData.testType === 'ACT') {
    if (value === null || value === undefined) {
      return 'ACT score is required when ACT is selected';
    }
  }

  // Required field check
  if (rules.required) {
    // Handle different value types
    if (value === null || value === undefined || value === '') {
      return rules.message;
    }
    // Array fields (major, locationPreferences)
    if (Array.isArray(value) && value.length === 0) {
      return rules.message;
    }
  }

  // Skip further validation if field is empty and not required
  if (!rules.required && (value === null || value === undefined || value === '')) {
    return '';
  }

  // String length validation
  if (typeof value === 'string') {
    if (rules.minLength && value.length < rules.minLength) {
      return rules.message;
    }
    if (rules.maxLength && value.length > rules.maxLength) {
      return rules.message;
    }
  }

  // Pattern validation (regex)
  if (rules.pattern && typeof value === 'string') {
    if (!rules.pattern.test(value)) {
      return rules.message;
    }
  }

  // Number range validation
  if (typeof value === 'number') {
    if (rules.min !== undefined && value < rules.min) {
      return rules.message;
    }
    if (rules.max !== undefined && value > rules.max) {
      return rules.message;
    }
  }

  // Options validation (enum)
  if (rules.options && !rules.options.includes(value)) {
    return rules.message;
  }

  // Array validation
  if (Array.isArray(value)) {
    if (rules.minItems && value.length < rules.minItems) {
      return rules.message;
    }
    if (rules.maxItems && value.length > rules.maxItems) {
      return rules.message;
    }
  }

  return ''; // Valid
};

/**
 * Validate all fields in a specific step
 *
 * @param step - Step number (1, 2, or 3)
 * @param formData - Current form data
 * @returns Object with field errors
 */
export const validateStep = (
  step: number,
  formData: ProfileFormData
): ValidationErrors => {
  const errors: ValidationErrors = {};

  // Step 1: Basic Info
  if (step === 1) {
    const step1Fields: (keyof ProfileFormData)[] = [
      'full_name',
      'grade',
      'high_school',
      'homeState',
      'careerPath',
      'major'
    ];

    step1Fields.forEach((field) => {
      const error = validateField(field, formData[field], formData);
      if (error) {
        errors[field] = error;
      }
    });
  }

  // Step 2: Academic
  if (step === 2) {
    const step2Fields: (keyof ProfileFormData)[] = [
      'gpa',
      'testType',
      'satScore',
      'actScore'
    ];

    step2Fields.forEach((field) => {
      const error = validateField(field, formData[field], formData);
      if (error) {
        errors[field] = error;
      }
    });
  }

  // Step 3: Preferences
  if (step === 3) {
    const step3Fields: (keyof ProfileFormData)[] = [
      'budget',
      'preferredSize',
      'locationPreferences'
    ];

    step3Fields.forEach((field) => {
      const error = validateField(field, formData[field], formData);
      if (error) {
        errors[field] = error;
      }
    });
  }

  return errors;
};

/**
 * Validate entire form (all steps)
 *
 * @param formData - Complete form data
 * @returns Object with all validation errors
 */
export const validateForm = (formData: ProfileFormData): ValidationErrors => {
  const errors: ValidationErrors = {};

  // Validate all steps
  const step1Errors = validateStep(1, formData);
  const step2Errors = validateStep(2, formData);
  const step3Errors = validateStep(3, formData);

  // Merge all errors
  Object.assign(errors, step1Errors, step2Errors, step3Errors);

  return errors;
};

/**
 * Check if a step is valid (has no errors)
 *
 * @param step - Step number (1, 2, or 3)
 * @param formData - Current form data
 * @returns True if step has no validation errors
 */
export const isStepValid = (step: number, formData: ProfileFormData): boolean => {
  const errors = validateStep(step, formData);
  return Object.keys(errors).length === 0;
};

/**
 * Check if entire form is valid
 *
 * @param formData - Complete form data
 * @returns True if form has no validation errors
 */
export const isFormValid = (formData: ProfileFormData): boolean => {
  const errors = validateForm(formData);
  return Object.keys(errors).length === 0;
};

/**
 * Get user-friendly error message for a field
 *
 * @param field - Field name
 * @param value - Current value
 * @param formData - Full form data
 * @returns User-friendly error message
 */
export const getFieldError = (
  field: keyof ProfileFormData,
  value: any,
  formData: ProfileFormData
): string => {
  return validateField(field, value, formData);
};
