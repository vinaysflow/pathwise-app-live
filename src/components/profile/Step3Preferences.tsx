/**
 * Step 3: Preferences Component
 *
 * Collects:
 * - Budget (optional, $0-$100,000)
 * - Campus Size (small, medium, large)
 * - Location Preferences (multi-select, max 5 regions)
 * - First Generation (boolean)
 *
 * Features:
 * - Multi-select location preferences with 5-region limit
 * - Real-time validation
 * - Error display
 * - Back/Submit navigation (final step)
 * - Accessibility support
 */

import React from 'react';
import type { StepProps } from '../../types/ProfileForm.types';
import { isStepValid } from '../../utils/validation';
import '../../styles/profile-form.css';

// US Regions for location preferences
const US_REGIONS = [
  'Northeast',
  'Southeast',
  'Midwest',
  'Southwest',
  'West'
];

// Campus size options
const CAMPUS_SIZES = [
  { value: 'small', label: 'Small (< 5,000 students)' },
  { value: 'medium', label: 'Medium (5,000 - 15,000 students)' },
  { value: 'large', label: 'Large (> 15,000 students)' }
];

const Step3Preferences: React.FC<StepProps> = ({
  visible,
  data,
  onChange,
  onSubmit,
  onBack,
  errors,
  loading = false
}) => {
  // Don't render if not visible
  if (!visible) return null;

  // Check if step is valid
  const stepValid = isStepValid(3, data);

  // Handle number input changes (parse as integer)
  const handleNumberChange = (field: keyof typeof data, value: string) => {
    if (value === '') {
      onChange(field, null);
      return;
    }

    const numValue = parseInt(value, 10);
    if (!isNaN(numValue)) {
      onChange(field, numValue);
    }
  };

  // Handle location preference checkbox toggle
  const handleLocationToggle = (region: string) => {
    const currentPreferences = data.locationPreferences || [];

    if (currentPreferences.includes(region)) {
      // Remove region
      onChange('locationPreferences', currentPreferences.filter(r => r !== region));
    } else {
      // Add region (if not at limit)
      if (currentPreferences.length < 5) {
        onChange('locationPreferences', [...currentPreferences, region]);
      }
    }
  };

  // Check if adding more regions is disabled
  const isMaxRegionsReached = (data.locationPreferences || []).length >= 5;

  return (
    <div className="step-container" data-testid="step3-preferences">
      {/* Header */}
      <div className="step-header">
        <h2 className="step-title">College Preferences</h2>
        <p className="step-description">Tell us about your college preferences</p>
      </div>

      {/* Form Fields */}
      <form className="step-form" onSubmit={(e) => e.preventDefault()}>
        {/* Budget */}
        <div className="form-group">
          <label htmlFor="budget" className="form-label">
            Annual Budget
          </label>
          <input
            type="number"
            id="budget"
            name="budget"
            min="0"
            max="100000"
            step="1000"
            value={data.budget === null ? '' : data.budget}
            onChange={(e) => handleNumberChange('budget', e.target.value)}
            className={`form-input ${errors.budget ? 'error' : ''}`}
            placeholder="Enter annual budget (optional)"
            aria-invalid={!!errors.budget}
            aria-describedby={errors.budget ? 'budget-error' : undefined}
          />
          {errors.budget && (
            <p id="budget-error" className="error-message" role="alert">
              {errors.budget}
            </p>
          )}
        </div>

        {/* Campus Size */}
        <div className="form-group">
          <label htmlFor="preferredSize" className="form-label">
            Preferred Campus Size <span className="required">*</span>
          </label>
          <select
            id="preferredSize"
            name="preferredSize"
            value={data.preferredSize}
            onChange={(e) => onChange('preferredSize', e.target.value)}
            className={`form-select ${errors.preferredSize ? 'error' : ''}`}
            aria-invalid={!!errors.preferredSize}
            aria-describedby={errors.preferredSize ? 'preferredSize-error' : undefined}
          >
            <option value="">Select campus size</option>
            {CAMPUS_SIZES.map(size => (
              <option key={size.value} value={size.value}>
                {size.label}
              </option>
            ))}
          </select>
          {errors.preferredSize && (
            <p id="preferredSize-error" className="error-message" role="alert">
              {errors.preferredSize}
            </p>
          )}
        </div>

        {/* Location Preferences (Multi-select) */}
        <div className="form-group">
          <label className="form-label">
            Location Preferences <span className="required">*</span>
            <span className="hint-text"> (Select up to 5 regions)</span>
          </label>
          <div className="checkbox-group" role="group" aria-label="Select preferred regions">
            {US_REGIONS.map((region) => {
              const isChecked = (data.locationPreferences || []).includes(region);
              const isDisabled = !isChecked && isMaxRegionsReached;

              return (
                <label
                  key={region}
                  className={`checkbox-label ${isDisabled ? 'disabled' : ''}`}
                >
                  <input
                    type="checkbox"
                    name="locationPreferences"
                    value={region}
                    checked={isChecked}
                    onChange={() => handleLocationToggle(region)}
                    disabled={isDisabled}
                    className="checkbox-input"
                  />
                  <span className="checkbox-text">{region}</span>
                </label>
              );
            })}
          </div>
          {errors.locationPreferences && (
            <p id="locationPreferences-error" className="error-message" role="alert">
              {errors.locationPreferences}
            </p>
          )}
          <p className="hint-text">
            Selected: {(data.locationPreferences || []).length} / 5 regions
          </p>
        </div>

        {/* First Generation */}
        <div className="form-group">
          <div style={{ display: 'flex', alignItems: 'flex-start' }}>
            <input
              type="checkbox"
              id="firstGeneration"
              name="firstGeneration"
              checked={data.firstGeneration}
              onChange={(e) => onChange('firstGeneration', e.target.checked)}
              className="checkbox-input"
              style={{ marginTop: '4px' }}
            />
            <label htmlFor="firstGeneration" className="checkbox-text" style={{ marginLeft: '8px', cursor: 'pointer' }}>
              I am a first-generation college student
              <span className="hint-text" style={{ display: 'block', marginTop: '4px' }}>
                (Neither parent has completed a four-year college degree)
              </span>
            </label>
          </div>
        </div>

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
            onClick={onSubmit}
            disabled={!stepValid || loading}
            className="btn btn-primary"
          >
            {loading ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Step3Preferences;
