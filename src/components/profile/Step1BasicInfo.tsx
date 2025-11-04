/**
 * Step 1: Basic Information Component
 *
 * Collects:
 * - Full name
 * - Grade (9th-12th)
 * - Graduation year (auto-calculated)
 * - High school
 * - Home state
 * - Career path
 * - Majors (multiple selection, max 5)
 *
 * Features:
 * - Real-time validation
 * - Dynamic major list based on career path
 * - Error display
 * - Accessibility support
 */

import React, { useEffect } from 'react';
import type { StepProps } from '../../types/ProfileForm.types';
import { US_STATES } from '../../utils/constants/states';
import { isStepValid } from '../../utils/validation';
import CareerPathCards from './CareerPathCards';
import MajorSelectionCards from './MajorSelectionCards';
import '../../styles/profile-form.css';

const Step1BasicInfo: React.FC<StepProps> = ({
  visible,
  data,
  onChange,
  onNext,
  errors,
  loading = false
}) => {
  // Don't render if not visible
  if (!visible) return null;

  // Auto-calculate graduation year when grade changes
  useEffect(() => {
    if (data.grade) {
      const currentYear = new Date().getFullYear();
      const gradeNumber = parseInt(data.grade.replace(/\D/g, ''));
      const yearsUntilGraduation = 12 - gradeNumber + 1;
      const graduationYear = currentYear + yearsUntilGraduation;

      if (data.graduation_year !== graduationYear) {
        onChange('graduation_year', graduationYear);
      }
    }
  }, [data.grade, data.graduation_year, onChange]);

  // Check if step is valid
  const stepValid = isStepValid(1, data);

  return (
    <div className="step-container" data-testid="step1-basic-info">
      {/* Header */}
      <div className="step-header">
        <h2 className="step-title">Basic Information</h2>
        <p className="step-description">Tell us about yourself and your academic interests</p>
      </div>

      {/* Form Fields */}
      <form className="step-form" onSubmit={(e) => e.preventDefault()}>
        {/* Full Name */}
        <div className="form-group">
          <label htmlFor="full_name" className="form-label">
            Full Name <span className="required">*</span>
          </label>
          <input
            type="text"
            id="full_name"
            name="full_name"
            value={data.full_name}
            onChange={(e) => onChange('full_name', e.target.value)}
            className={`form-input ${errors.full_name ? 'error' : ''}`}
            placeholder="Enter your full name"
            aria-invalid={!!errors.full_name}
            aria-describedby={errors.full_name ? 'full_name-error' : undefined}
          />
          {errors.full_name && (
            <p id="full_name-error" className="error-message" role="alert">
              {errors.full_name}
            </p>
          )}
        </div>

        {/* Grade */}
        <div className="form-group">
          <label htmlFor="grade" className="form-label">
            Current Grade <span className="required">*</span>
          </label>
          <select
            id="grade"
            name="grade"
            value={data.grade}
            onChange={(e) => onChange('grade', e.target.value)}
            className={`form-select ${errors.grade ? 'error' : ''}`}
            aria-invalid={!!errors.grade}
            aria-describedby={errors.grade ? 'grade-error' : undefined}
          >
            <option value="">Select your grade</option>
            <option value="9th">9th Grade</option>
            <option value="10th">10th Grade</option>
            <option value="11th">11th Grade</option>
            <option value="12th">12th Grade</option>
          </select>
          {errors.grade && (
            <p id="grade-error" className="error-message" role="alert">
              {errors.grade}
            </p>
          )}
        </div>

        {/* High School */}
        <div className="form-group">
          <label htmlFor="high_school" className="form-label">
            High School <span className="required">*</span>
          </label>
          <input
            type="text"
            id="high_school"
            name="high_school"
            value={data.high_school}
            onChange={(e) => onChange('high_school', e.target.value)}
            className={`form-input ${errors.high_school ? 'error' : ''}`}
            placeholder="Enter your high school name"
            aria-invalid={!!errors.high_school}
            aria-describedby={errors.high_school ? 'high_school-error' : undefined}
          />
          {errors.high_school && (
            <p id="high_school-error" className="error-message" role="alert">
              {errors.high_school}
            </p>
          )}
        </div>

        {/* Home State */}
        <div className="form-group">
          <label htmlFor="homeState" className="form-label">
            Home State <span className="required">*</span>
          </label>
          <select
            id="homeState"
            name="homeState"
            value={data.homeState}
            onChange={(e) => onChange('homeState', e.target.value)}
            className={`form-select ${errors.homeState ? 'error' : ''}`}
            aria-invalid={!!errors.homeState}
            aria-describedby={errors.homeState ? 'homeState-error' : undefined}
          >
            <option value="">Select your state</option>
            {US_STATES.map(state => (
              <option key={state.code} value={state.code}>
                {state.name}
              </option>
            ))}
          </select>
          {errors.homeState && (
            <p id="homeState-error" className="error-message" role="alert">
              {errors.homeState}
            </p>
          )}
        </div>

        {/* Career Path - Alpha Pattern */}
        <div className="form-group">
          <label className="form-label">
            Career Path <span className="required">*</span>
          </label>
          <CareerPathCards
            value={data.careerPath}
            onChange={(value) => onChange('careerPath', value)}
            error={errors.careerPath}
          />
        </div>

        {/* Majors - Alpha Pattern (shown only when career path is selected) */}
        {data.careerPath && (
          <div className="form-group">
            <label className="form-label">
              Major(s) <span className="required">*</span>
              <span className="hint-text"> (Select up to 5)</span>
            </label>
            <MajorSelectionCards
              value={data.major || []}
              onChange={(value) => onChange('major', value)}
              careerPath={data.careerPath}
              error={errors.major}
              maxSelections={5}
            />
          </div>
        )}

        {/* Next Button */}
        <div className="form-actions">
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

export default Step1BasicInfo;
