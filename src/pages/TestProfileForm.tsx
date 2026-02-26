/**
 * Test Page for Profile Form Components
 *
 * This is a temporary page to test all three profile form steps
 * in a browser without full integration.
 *
 * Access at: http://localhost:5173/test-profile
 */

import React, { useState, useEffect } from 'react';
import Step1BasicInfo from '../components/profile/Step1BasicInfo';
import Step2Academic from '../components/profile/Step2Academic';
import Step3Preferences from '../components/profile/Step3Preferences';
import EnhancedProgressBar from '../components/ui/EnhancedProgressBar';
import FixedBottomNav from '../components/ui/FixedBottomNav';
import SectionHeader from '../components/ui/SectionHeader';
import CareerPathCards from '../components/profile/CareerPathCards';
import MajorSelectionCards from '../components/profile/MajorSelectionCards';
import GPASlider from '../components/profile/GPASlider';
import TestTypeCards from '../components/profile/TestTypeCards';
import RecoveryModal from '../components/profile/RecoveryModal';
import ProfileCompletionMeter from '../components/gamification/ProfileCompletionMeter';
import { initialFormData } from '../types/ProfileForm.types';
import type { ProfileFormData, ValidationErrors } from '../types/ProfileForm.types';
import { validateStep } from '../utils/validation';
import { useAutoSave } from '../hooks/useAutoSave';
import {
  hasProfileDraft,
  loadProfileDraft,
  clearProfileDraft,
  getProfileDraftTimestamp
} from '../utils/profileStorage';

const TestProfileForm: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<ProfileFormData>(initialFormData);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [draftTimestamp, setDraftTimestamp] = useState<number | undefined>();

  // Check for saved draft on mount
  useEffect(() => {
    if (hasProfileDraft()) {
      const timestamp = getProfileDraftTimestamp();
      setDraftTimestamp(timestamp || undefined);
      setShowRecoveryModal(true);
    }
  }, []);

  // Auto-save form data (debounced)
  useAutoSave(formData, {
    delay: 1500, // Save 1.5s after last change
    enabled: true
  });

  // Recover saved draft
  const handleRecover = () => {
    const savedData = loadProfileDraft();
    if (savedData) {
      setFormData(savedData);
    }
    setShowRecoveryModal(false);
  };

  // Discard saved draft
  const handleDiscard = () => {
    clearProfileDraft();
    setShowRecoveryModal(false);
  };

  // Handle field changes
  const handleChange = (field: keyof ProfileFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  // Handle Next button
  const handleNext = () => {
    const stepErrors = validateStep(currentStep, formData);

    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      alert('Please fix validation errors before proceeding');
      return;
    }

    setErrors({});
    setCurrentStep(prev => prev + 1);
    window.scrollTo(0, 0);
  };

  // Handle Back button
  const handleBack = () => {
    setCurrentStep(prev => prev - 1);
    setErrors({});
    window.scrollTo(0, 0);
  };

  // Handle Submit (for final step)
  const handleSubmit = () => {
    const stepErrors = validateStep(currentStep, formData);

    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      alert('Please fix validation errors before submitting');
      return;
    }

    alert('Profile form completed! Check console for data.');
    if (import.meta.env.DEV) console.log('Profile Data:', formData);
  };

  // Check if current step is valid
  const isStepValid = () => {
    const stepErrors = validateStep(currentStep, formData);
    return Object.keys(stepErrors).length === 0;
  };

  return (
    <div className="gradient-bg min-h-screen-dvh flex flex-col items-center justify-start p-4 pb-32 pt-8">
      <div style={{
        maxWidth: '800px',
        width: '100%',
        margin: '0 auto'
      }}>
        <h1 style={{ marginBottom: '10px', color: 'white' }}>Profile Form Test Page</h1>
        <p style={{ color: 'rgba(255, 255, 255, 0.8)', marginBottom: '30px' }}>
          Testing all three profile form steps (Basic Info, Academic, Preferences)
        </p>

      {/* Enhanced Progress Bar */}
      <div style={{ marginBottom: '20px' }}>
        <EnhancedProgressBar currentStep={currentStep} totalSteps={3} />
      </div>

      {/* Profile Completion Meter (Gamification) */}
      <div style={{ marginBottom: '40px' }}>
        <ProfileCompletionMeter data={formData} />
      </div>

      {/* Section Headers with Icons */}
      {currentStep === 1 && (
        <>
          <SectionHeader
            title="Basic Information"
            icon="👤"
            description="Tell us about yourself and your academic interests"
            variant="primary"
            showDivider={true}
          />

          {/* Alpha Pattern Demo: Career Path Cards */}
          <div style={{ marginBottom: '32px' }}>
            <SectionHeader
              title="Career Path (Alpha Pattern)"
              icon="🎯"
              description="Select your career interest using emoji cards"
              variant="secondary"
              size="small"
            />
            <CareerPathCards
              value={formData.careerPath}
              onChange={(value) => handleChange('careerPath', value)}
              error={errors.careerPath}
            />
          </div>

          {/* Alpha Pattern Demo: Major Selection Cards (conditional) */}
          {formData.careerPath && (
            <div style={{ marginBottom: '32px' }}>
              <SectionHeader
                title="Major Selection (Alpha Pattern)"
                icon="📖"
                description="Select one or more majors that interest you"
                variant="secondary"
                size="small"
              />
              <MajorSelectionCards
                value={formData.major || []}
                onChange={(value) => handleChange('major', value)}
                careerPath={formData.careerPath}
                error={errors.major}
              />
            </div>
          )}
        </>
      )}

      {currentStep === 2 && (
        <>
          <SectionHeader
            title="Academic Performance"
            icon="📚"
            description="Share your GPA and test scores"
            variant="secondary"
            showDivider={true}
          />

          {/* Alpha Pattern Demo: GPA Slider */}
          <div style={{ marginBottom: '32px' }}>
            <SectionHeader
              title="GPA Slider (Alpha Pattern)"
              icon="📊"
              description="Visual color-coded GPA input with 4 zones"
              variant="secondary"
              size="small"
            />
            <GPASlider
              value={formData.gpa || 3.5}
              onChange={(value) => handleChange('gpa', value)}
              error={errors.gpa}
              helperText="Move the slider to see color zones change"
            />
          </div>

          {/* Alpha Pattern Demo: Test Type Cards */}
          <div style={{ marginBottom: '32px' }}>
            <SectionHeader
              title="Test Type Cards (Alpha Pattern)"
              icon="📝"
              description="Radio-style card selection for SAT/ACT/Both"
              variant="secondary"
              size="small"
            />
            <TestTypeCards
              value={formData.testType || null}
              onChange={(value) => handleChange('testType', value)}
              error={errors.testType}
            />
          </div>
        </>
      )}

      {currentStep === 3 && (
        <SectionHeader
          title="College Preferences"
          icon="🎓"
          description="What are you looking for in a college?"
          variant="success"
          showDivider={true}
        />
      )}

      {/* Step 1: Basic Info */}
      <Step1BasicInfo
        visible={currentStep === 1}
        data={formData}
        onChange={handleChange}
        onNext={handleNext}
        errors={errors}
        loading={false}
      />

      {/* Step 2: Academic */}
      <Step2Academic
        visible={currentStep === 2}
        data={formData}
        onChange={handleChange}
        onNext={handleNext}
        onBack={handleBack}
        errors={errors}
        loading={false}
      />

      {/* Step 3: Preferences */}
      <Step3Preferences
        visible={currentStep === 3}
        data={formData}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onBack={handleBack}
        errors={errors}
        loading={false}
      />

      {/* Debug Panel */}
      <div style={{
        marginTop: '40px',
        padding: '20px',
        background: 'rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        borderRadius: '8px',
        fontSize: '14px'
      }}>
        <h3 style={{ marginTop: 0, color: 'white' }}>Debug Info</h3>
        <p style={{ color: 'rgba(255, 255, 255, 0.9)' }}><strong>Current Step:</strong> {currentStep}</p>
        <p style={{ color: 'rgba(255, 255, 255, 0.9)' }}><strong>Errors:</strong> {Object.keys(errors).length > 0 ? JSON.stringify(errors, null, 2) : 'None'}</p>
        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: 'white' }}>View Form Data</summary>
          <pre style={{
            marginTop: '10px',
            padding: '10px',
            background: 'rgba(0, 0, 0, 0.3)',
            color: 'rgba(255, 255, 255, 0.95)',
            borderRadius: '4px',
            overflow: 'auto',
            fontSize: '12px'
          }}>
            {JSON.stringify(formData, null, 2)}
          </pre>
        </details>
      </div>
    </div>

      {/* Fixed Bottom Navigation */}
      <FixedBottomNav
        onNext={currentStep === 3 ? handleSubmit : handleNext}
        onBack={handleBack}
        currentStep={currentStep}
        totalSteps={3}
        isValid={isStepValid()}
        showProgress={true}
        submitLabel="Complete Profile"
      />

      {/* Recovery Modal */}
      <RecoveryModal
        isOpen={showRecoveryModal}
        onRecover={handleRecover}
        onDiscard={handleDiscard}
        timestamp={draftTimestamp}
      />
    </div>
  );
};

export default TestProfileForm;
