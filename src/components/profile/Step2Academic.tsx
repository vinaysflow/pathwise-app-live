/**
 * Step 2: Academic Information Component
 *
 * Collects:
 * - GPA (required, 0.0-4.0)
 * - Test Type (SAT, ACT, Neither)
 * - SAT Score (conditional - only if testType='SAT', 400-1600)
 * - ACT Score (conditional - only if testType='ACT', 1-36)
 *
 * Features:
 * - Conditional field display (SAT/ACT based on test type)
 * - Real-time validation
 * - Error display
 * - Back/Next navigation
 * - Accessibility support
 */

import React from 'react';
import type { StepProps } from '../../types/ProfileForm.types';
import { isStepValid } from '../../utils/validation';
import GPASlider from './GPASlider';
import TestTypeCards from './TestTypeCards';
import '../../styles/profile-form.css';

const Step2Academic: React.FC<StepProps> = ({
  visible,
  data,
  onChange,
  onNext,
  onBack,
  errors,
  loading = false
}) => {
  // Don't render if not visible
  if (!visible) return null;

  // Check if step is valid
  const stepValid = isStepValid(2, data);

  // Handle number input changes (parse as float)
  const handleNumberChange = (field: keyof typeof data, value: string) => {
    if (value === '') {
      onChange(field, null);
      return;
    }

    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      onChange(field, numValue);
    }
  };

  return (
    <div className="step-container" data-testid="step2-academic">
      {/* Header */}
      <div className="step-header">
        <h2 className="step-title">Academic Information</h2>
        <p className="step-description">Tell us about your academic performance</p>
      </div>

      {/* Form Fields */}
      <form className="step-form" onSubmit={(e) => e.preventDefault()}>
        {/* GPA - Alpha Pattern */}
        <div className="form-group">
          <label className="form-label">
            GPA <span className="required">*</span>
          </label>
          <GPASlider
            value={data.gpa || 0}
            onChange={(value) => onChange('gpa', value)}
            error={errors.gpa}
          />
        </div>

        {/* Test Type - Alpha Pattern */}
        <div className="form-group">
          <label className="form-label">
            Test Type <span className="required">*</span>
          </label>
          <TestTypeCards
            value={data.testType}
            onChange={(value) => onChange('testType', value)}
            error={errors.testType}
          />
        </div>

        {/* SAT Score (conditional - shown when testType='SAT' or 'Both') */}
        {(data.testType === 'SAT' || data.testType === 'Both') && (
          <div className="form-group">
            <label htmlFor="satScore" className="form-label">
              SAT Score <span className="required">*</span>
            </label>
            <input
              type="number"
              id="satScore"
              name="satScore"
              min="400"
              max="1600"
              step="10"
              value={data.satScore === null ? '' : data.satScore}
              onChange={(e) => handleNumberChange('satScore', e.target.value)}
              className={`form-input ${errors.satScore ? 'error' : ''}`}
              placeholder="Enter SAT score (400 - 1600)"
              aria-invalid={!!errors.satScore}
              aria-describedby={errors.satScore ? 'satScore-error' : undefined}
            />
            {errors.satScore && (
              <p id="satScore-error" className="error-message" role="alert">
                {errors.satScore}
              </p>
            )}
          </div>
        )}

        {/* ACT Score (conditional - shown when testType='ACT' or 'Both') */}
        {(data.testType === 'ACT' || data.testType === 'Both') && (
          <div className="form-group">
            <label htmlFor="actScore" className="form-label">
              ACT Score <span className="required">*</span>
            </label>
            <input
              type="number"
              id="actScore"
              name="actScore"
              min="1"
              max="36"
              step="1"
              value={data.actScore === null ? '' : data.actScore}
              onChange={(e) => handleNumberChange('actScore', e.target.value)}
              className={`form-input ${errors.actScore ? 'error' : ''}`}
              placeholder="Enter ACT score (1 - 36)"
              aria-invalid={!!errors.actScore}
              aria-describedby={errors.actScore ? 'actScore-error' : undefined}
            />
            {errors.actScore && (
              <p id="actScore-error" className="error-message" role="alert">
                {errors.actScore}
              </p>
            )}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="form-actions">
          <button
            type="button"
            onClick={onBack}
            className="btn btn-secondary"
          >
            ← Back
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!stepValid || loading}
            className="btn btn-primary"
          >
            {loading ? 'Loading...' : 'Next →'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Step2Academic;
