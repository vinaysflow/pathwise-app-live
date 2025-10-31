/**
 * ProfileForm Test Suite
 *
 * Comprehensive tests for the ProfileForm component including:
 * - Step navigation
 * - Form data updates
 * - Validation
 * - Integration with all step components
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileForm } from '../ProfileForm';
import { FormData } from '../../../types/formData';

describe('ProfileForm', () => {
  const mockFormData: FormData = {
    name: '',
    homeState: '',
    careerPath: '',
    actualMajor: [],
    gpa: '3.0',
    gpaType: 'unweighted',
    apCourseCount: 0,
    testType: '',
    satScore: '1000',
    actScore: '18',
    classRank: '',
    classSize: '',
    schoolType: [],
    competitiveness: 'balanced',
    budget: '',
    familyIncome: '',
    familySize: undefined,
    numInCollege: undefined,
    familyAssets: undefined,
    firstGeneration: false,
    scholarshipPreferences: [],
    demonstratedInterest: undefined,
    preferredSchools: [],
    major: [],
    intendedGraduateSchool: '',
    schoolSize: '',
    location: '',
    interests: [],
    culture: [],
    extracurriculars: [],
    ecDepth: [],
    awards: []
  };

  const mockOnInputChange = vi.fn();
  const mockOnCheckboxChange = vi.fn();
  const mockOnNextStep = vi.fn();
  const mockOnPrevStep = vi.fn();
  const mockOnSubmit = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Step 1: Basic Info', () => {
    it('renders step 1 correctly', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByText('Full Name')).toBeInTheDocument();
      expect(screen.getByText('Home State')).toBeInTheDocument();
      expect(screen.getByText('Career Path')).toBeInTheDocument();
    });

    it('handles name input change', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      const nameInput = screen.getByPlaceholderText('Enter your full name');
      await user.type(nameInput, 'John Doe');

      expect(mockOnInputChange).toHaveBeenCalled();
    });

    it('handles home state selection', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      const stateSelect = screen.getByLabelText('Home State');
      await user.selectOptions(stateSelect, 'CA');

      expect(mockOnInputChange).toHaveBeenCalledWith('homeState', 'CA');
    });

    it('handles career path selection', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      const preMedButton = screen.getByText('Pre-Med');
      await user.click(preMedButton);

      expect(mockOnInputChange).toHaveBeenCalledWith('careerPath', 'pre-med');
    });

    it('shows major selection when career path is selected', () => {
      const formDataWithCareer = { ...mockFormData, careerPath: 'pre-med' as const };
      render(
        <ProfileForm
          formData={formDataWithCareer}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByText('Intended Major')).toBeInTheDocument();
      expect(screen.getByText('Biology')).toBeInTheDocument();
      expect(screen.getByText('Chemistry')).toBeInTheDocument();
    });

    it('does not show back button on step 1', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.queryByText('← Back')).not.toBeInTheDocument();
    });

    it('shows next button on step 1', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByText('Next →')).toBeInTheDocument();
    });

    it('calls onNextStep when next button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      const nextButton = screen.getByText('Next →');
      await user.click(nextButton);

      expect(mockOnNextStep).toHaveBeenCalledTimes(1);
    });
  });

  describe('Step 2: Academics', () => {
    it('renders step 2 correctly', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={2}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByText('GPA')).toBeInTheDocument();
      expect(screen.getByText('GPA Type')).toBeInTheDocument();
      expect(screen.getByText('Which test did you take?')).toBeInTheDocument();
    });

    it('handles GPA type selection', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={2}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      const weightedButton = screen.getByText('Weighted');
      await user.click(weightedButton);

      expect(mockOnInputChange).toHaveBeenCalledWith('gpaType', 'weighted');
    });

    it('shows SAT score slider when SAT is selected', () => {
      const formDataWithSAT = { ...mockFormData, testType: 'SAT' as const };
      render(
        <ProfileForm
          formData={formDataWithSAT}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={2}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByText('SAT Score')).toBeInTheDocument();
    });

    it('shows ACT score slider when ACT is selected', () => {
      const formDataWithACT = { ...mockFormData, testType: 'ACT' as const };
      render(
        <ProfileForm
          formData={formDataWithACT}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={2}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByText('ACT Score')).toBeInTheDocument();
    });

    it('shows both test scores when Both is selected', () => {
      const formDataWithBoth = { ...mockFormData, testType: 'Both' as const };
      render(
        <ProfileForm
          formData={formDataWithBoth}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={2}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByText('SAT Score')).toBeInTheDocument();
      expect(screen.getByText('ACT Score')).toBeInTheDocument();
    });

    it('shows back button on step 2', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={2}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByText('← Back')).toBeInTheDocument();
    });

    it('calls onPrevStep when back button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={2}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      const backButton = screen.getByText('← Back');
      await user.click(backButton);

      expect(mockOnPrevStep).toHaveBeenCalledTimes(1);
    });
  });

  describe('Step 3: Financial Preferences', () => {
    it('renders step 3 correctly', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={3}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          userRole="student"
        />
      );

      expect(screen.getByText('💰 Annual Budget (Tuition)')).toBeInTheDocument();
      expect(screen.getByText('💳 Financial Profile (for scholarship matching)')).toBeInTheDocument();
    });

    it('handles family income selection', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={3}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          userRole="student"
        />
      );

      const income30kButton = screen.getAllByText('$30k - $48k')[0];
      await user.click(income30kButton);

      expect(mockOnInputChange).toHaveBeenCalledWith('familyIncome', '30k-48k');
    });

    it('handles first generation selection', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={3}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          userRole="student"
        />
      );

      const yesButton = screen.getAllByText('Yes')[0];
      await user.click(yesButton);

      expect(mockOnInputChange).toHaveBeenCalledWith('firstGeneration', true);
    });
  });

  describe('Step Navigation', () => {
    it('renders progress bar for students', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          userRole="student"
        />
      );

      expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
    });

    it('shows submit button on last step', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={3}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          userRole="student"
        />
      );

      expect(screen.getByText('🎯 Find My Matches')).toBeInTheDocument();
    });

    it('calls onSubmit when submit button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={3}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          userRole="student"
        />
      );

      const submitButton = screen.getByText('🎯 Find My Matches');
      await user.click(submitButton);

      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
    });

    it('disables submit button when loading', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={3}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          loading={true}
          userRole="student"
        />
      );

      const submitButton = screen.getByText('Finding Matches...');
      expect(submitButton).toBeDisabled();
    });
  });

  describe('Feature Flags', () => {
    it('shows 4 steps when preferredSchools feature is enabled', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          userRole="student"
          featureFlags={{ preferredSchools: true }}
        />
      );

      expect(screen.getByText('Step 1 of 4')).toBeInTheDocument();
    });

    it('renders preferred schools step when feature is enabled', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={4}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
          userRole="student"
          featureFlags={{ preferredSchools: true }}
        />
      );

      expect(screen.getByText('🎯 Schools You\'re Interested In')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper form structure', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      const form = screen.getByTestId('profile-form');
      expect(form).toBeInTheDocument();
      expect(form.tagName).toBe('FORM');
    });

    it('has proper label associations', () => {
      render(
        <ProfileForm
          formData={mockFormData}
          onInputChange={mockOnInputChange}
          onCheckboxChange={mockOnCheckboxChange}
          profileStep={1}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          onSubmit={mockOnSubmit}
        />
      );

      const nameInput = screen.getByPlaceholderText('Enter your full name');
      expect(nameInput).toHaveAttribute('type', 'text');
    });
  });
});
