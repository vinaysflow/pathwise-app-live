/**
 * Real-Time Validation Hook
 *
 * Provides instant validation feedback as users type, essential for Gen Alpha UX.
 *
 * Features:
 * - Field-level validation status (pristine, valid, invalid)
 * - Touch tracking (only show errors after user interacts)
 * - Debounced validation (300ms delay to avoid excessive checks)
 * - Step-based validation (only validate fields for current step)
 * - Error messages for each field
 *
 * Usage:
 * const { errors, getFieldStatus, touchField, isStepValid } = useRealTimeValidation(formData, currentStep);
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { validateStep } from '../utils/validation';
import type { ProfileFormData, ValidationErrors } from '../types/ProfileForm.types';

export type FieldStatus = 'pristine' | 'valid' | 'invalid';

interface TouchedFields {
  [key: string]: boolean;
}

export interface UseRealTimeValidationReturn {
  errors: ValidationErrors;
  touchedFields: TouchedFields;
  getFieldStatus: (fieldName: string) => FieldStatus;
  touchField: (fieldName: string) => void;
  touchAllFields: () => void;
  isStepValid: () => boolean;
}

const DEBOUNCE_DELAY = 300; // ms

/**
 * Hook for real-time form validation
 */
export const useRealTimeValidation = (
  formData: ProfileFormData,
  currentStep: number
): UseRealTimeValidationReturn => {
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touchedFields, setTouchedFields] = useState<TouchedFields>({});
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Validate form data for current step (debounced)
   */
  const validateFormDebounced = useCallback(() => {
    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new timer
    debounceTimerRef.current = setTimeout(() => {
      const stepErrors = validateStep(currentStep, formData);
      setErrors(stepErrors);
    }, DEBOUNCE_DELAY);
  }, [formData, currentStep]);

  /**
   * Run validation whenever form data changes
   */
  useEffect(() => {
    validateFormDebounced();

    // Cleanup timer on unmount
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [validateFormDebounced]);

  /**
   * Mark a field as touched (user has interacted with it)
   */
  const touchField = useCallback((fieldName: string) => {
    setTouchedFields(prev => ({
      ...prev,
      [fieldName]: true
    }));
  }, []);

  /**
   * Mark all fields for current step as touched
   */
  const touchAllFields = useCallback(() => {
    const fieldsForStep = getFieldsForStep(currentStep);
    const allTouched: TouchedFields = {};

    fieldsForStep.forEach(field => {
      allTouched[field] = true;
    });

    setTouchedFields(prev => ({
      ...prev,
      ...allTouched
    }));
  }, [currentStep]);

  /**
   * Get validation status for a specific field
   * - pristine: Not touched yet
   * - valid: Touched and no errors
   * - invalid: Touched and has errors
   */
  const getFieldStatus = useCallback((fieldName: string): FieldStatus => {
    // If field hasn't been touched, it's pristine
    if (!touchedFields[fieldName]) {
      return 'pristine';
    }

    // If field has been touched, check for errors
    if (errors[fieldName]) {
      return 'invalid';
    }

    return 'valid';
  }, [errors, touchedFields]);

  /**
   * Check if current step is valid (no errors)
   */
  const isStepValid = useCallback((): boolean => {
    return Object.keys(errors).length === 0;
  }, [errors]);

  return {
    errors,
    touchedFields,
    getFieldStatus,
    touchField,
    touchAllFields,
    isStepValid
  };
};

/**
 * Get list of field names for a specific step
 * Must match validation.ts step field definitions
 */
function getFieldsForStep(step: number): string[] {
  switch (step) {
    case 1:
      return ['full_name', 'grade', 'high_school', 'homeState', 'careerPath', 'major'];
    case 2:
      return ['gpa', 'testType', 'satScore', 'actScore'];
    case 3:
      return ['budget', 'preferredSize', 'locationPreferences'];
    default:
      return [];
  }
}
