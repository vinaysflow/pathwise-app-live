/**
 * ProfileForm Component
 *
 * Main profile form component that orchestrates all form steps.
 * Manages step navigation and renders the appropriate step component.
 */

import React from 'react';
import { ProfileFormProps } from '../../types/formData';
import { BasicInfoStep } from './BasicInfoStep';
import { AcademicsStep } from './AcademicsStep';
import { FinancialPreferencesStep } from './FinancialPreferencesStep';
import { PreferredSchoolsStep } from './PreferredSchoolsStep';
import { ProgressBar } from './ProgressBar';

interface School {
  name: string;
  location?: string;
  acceptanceRate?: string | number;
}

interface ProfileFormExtendedProps extends ProfileFormProps {
  schools?: School[];
  featureFlags?: {
    preferredSchools?: boolean;
  };
}

export const ProfileForm: React.FC<ProfileFormExtendedProps> = ({
  formData,
  onInputChange,
  onCheckboxChange,
  profileStep,
  onNextStep,
  onPrevStep,
  onSubmit,
  loading = false,
  userRole = 'student',
  schools = [],
  featureFlags = {}
}) => {
  const maxSteps = featureFlags.preferredSchools ? 4 : 3;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Progress Bar - Only for students */}
      {userRole === 'student' && <ProgressBar currentStep={profileStep} totalSteps={maxSteps} />}

      {/* Form Container */}
      <div className="bg-white/5 rounded-2xl p-8 backdrop-blur-xl border border-white/30 shadow-2xl shadow-black/20">
        <form className="grid md:grid-cols-2 gap-6" data-testid="profile-form">
          {/* Step 1: Basic Info + Major */}
          {profileStep === 1 && (
            <BasicInfoStep
              formData={formData}
              onInputChange={onInputChange}
              onCheckboxChange={onCheckboxChange}
            />
          )}

          {/* Step 2: Academic Profile */}
          {profileStep === 2 && (
            <AcademicsStep
              formData={formData}
              onInputChange={onInputChange}
              onCheckboxChange={onCheckboxChange}
            />
          )}

          {/* Step 3: Financial & Preferences */}
          {profileStep === 3 && userRole === 'student' && (
            <FinancialPreferencesStep
              formData={formData}
              onInputChange={onInputChange}
              onCheckboxChange={onCheckboxChange}
            />
          )}

          {/* Step 4: Preferred Schools (BETA) */}
          {featureFlags.preferredSchools && profileStep === 4 && (
            <PreferredSchoolsStep
              formData={formData}
              onInputChange={onInputChange}
              onCheckboxChange={onCheckboxChange}
              schools={schools}
            />
          )}
        </form>

        {/* Navigation Buttons */}
        <div className="mt-8 flex justify-between items-center">
          {profileStep > 1 && (
            <button
              onClick={onPrevStep}
              className="px-6 py-3 rounded-lg font-semibold transition-all duration-200 bg-white/20 text-white hover:bg-white/30"
            >
              ← Back
            </button>
          )}

          {profileStep < maxSteps ? (
            <button
              onClick={onNextStep}
              className="ml-auto px-8 py-3 rounded-lg font-semibold transition-all duration-200 bg-white text-purple-600 hover:bg-white/90"
            >
              Next →
            </button>
          ) : (
            <button
              onClick={onSubmit}
              disabled={loading}
              className="ml-auto px-8 py-3 rounded-lg font-semibold transition-all duration-200 bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 calculate-matches-button"
            >
              {loading ? 'Finding Matches...' : '🎯 Find My Matches'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
