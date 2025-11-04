/**
 * Step 2: Academic Information Component Tests (TDD)
 *
 * Testing Step 2 which collects:
 * - GPA (required, 0.0-4.0)
 * - Test Type (SAT, ACT, Neither)
 * - SAT Score (conditional - only if testType='SAT', 400-1600)
 * - ACT Score (conditional - only if testType='ACT', 1-36)
 *
 * Key Test Areas:
 * 1. Rendering - All form fields display correctly
 * 2. Initial Values - Props data displayed correctly
 * 3. User Interactions - onChange handlers work
 * 4. Conditional Display - SAT/ACT fields show/hide based on testType
 * 5. Validation - Error messages and field validation
 * 6. Navigation - Back/Next buttons work correctly
 * 7. Accessibility - WCAG 2.1 AA compliance
 * 8. Edge Cases - Boundary values, rapid changes
 *
 * This test suite is written BEFORE implementation (TDD red phase).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { axe } from 'jest-axe';
import Step2Academic from '../../src/components/profile/Step2Academic';
import { initialFormData } from '../../src/types/ProfileForm.types';
import type { StepProps } from '../../src/types/ProfileForm.types';

describe('Step2Academic Component', () => {
  let mockProps: StepProps;

  beforeEach(() => {
    mockProps = {
      visible: true,
      data: { ...initialFormData },
      onChange: vi.fn(),
      onNext: vi.fn(),
      onBack: vi.fn(),
      errors: {},
      loading: false
    };
  });

  describe('Rendering', () => {
    it('should render when visible', () => {
      render(<Step2Academic {...mockProps} />);

      expect(screen.getByText(/academic information/i)).toBeInTheDocument();
    });

    it('should not render when not visible', () => {
      mockProps.visible = false;
      const { container } = render(<Step2Academic {...mockProps} />);

      expect(container.firstChild).toBeNull();
    });

    it('should render step header with description', () => {
      render(<Step2Academic {...mockProps} />);

      expect(screen.getByText(/academic information/i)).toBeInTheDocument();
      expect(screen.getByText(/tell us about your academic performance/i)).toBeInTheDocument();
    });

    it('should render all core form fields', () => {
      render(<Step2Academic {...mockProps} />);

      // Core fields that are always visible
      expect(screen.getByLabelText(/gpa/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/test type/i)).toBeInTheDocument();
    });

    it('should render Back and Next buttons', () => {
      render(<Step2Academic {...mockProps} />);

      const backButton = screen.getByRole('button', { name: /back/i });
      const nextButton = screen.getByRole('button', { name: /next/i });

      expect(backButton).toBeInTheDocument();
      expect(nextButton).toBeInTheDocument();
    });

    it('should show test type options', () => {
      render(<Step2Academic {...mockProps} />);

      const testTypeSelect = screen.getByLabelText(/test type/i);
      const options = testTypeSelect.querySelectorAll('option');

      const optionValues = Array.from(options)
        .map(opt => opt.getAttribute('value'))
        .filter(val => val);

      expect(optionValues).toContain('SAT');
      expect(optionValues).toContain('ACT');
      expect(optionValues).toContain('Neither');
    });
  });

  describe('Form Fields - Initial Values', () => {
    it('should display GPA from props', () => {
      mockProps.data = {
        ...initialFormData,
        gpa: 3.8
      };

      render(<Step2Academic {...mockProps} />);

      const gpaInput = screen.getByLabelText(/gpa/i) as HTMLInputElement;
      expect(gpaInput.value).toBe('3.8');
    });

    it('should display test type from props', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'SAT'
      };

      render(<Step2Academic {...mockProps} />);

      const testTypeSelect = screen.getByLabelText(/test type/i) as HTMLSelectElement;
      expect(testTypeSelect.value).toBe('SAT');
    });

    it('should display SAT score when testType is SAT', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'SAT',
        satScore: 1450
      };

      render(<Step2Academic {...mockProps} />);

      const satInput = screen.getByLabelText(/sat score/i) as HTMLInputElement;
      expect(satInput.value).toBe('1450');
    });

    it('should display ACT score when testType is ACT', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'ACT',
        actScore: 32
      };

      render(<Step2Academic {...mockProps} />);

      const actInput = screen.getByLabelText(/act score/i) as HTMLInputElement;
      expect(actInput.value).toBe('32');
    });
  });

  describe('User Interactions', () => {
    it('should call onChange when GPA is entered', () => {
      render(<Step2Academic {...mockProps} />);

      const gpaInput = screen.getByLabelText(/gpa/i);
      fireEvent.change(gpaInput, { target: { value: '3.5' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('gpa', 3.5);
    });

    it('should call onChange when test type is selected', () => {
      render(<Step2Academic {...mockProps} />);

      const testTypeSelect = screen.getByLabelText(/test type/i);
      fireEvent.change(testTypeSelect, { target: { value: 'SAT' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('testType', 'SAT');
    });

    it('should call onChange when SAT score is entered', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'SAT'
      };

      render(<Step2Academic {...mockProps} />);

      const satInput = screen.getByLabelText(/sat score/i);
      fireEvent.change(satInput, { target: { value: '1400' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('satScore', 1400);
    });

    it('should call onChange when ACT score is entered', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'ACT'
      };

      render(<Step2Academic {...mockProps} />);

      const actInput = screen.getByLabelText(/act score/i);
      fireEvent.change(actInput, { target: { value: '30' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('actScore', 30);
    });

    it('should parse GPA as number', () => {
      render(<Step2Academic {...mockProps} />);

      const gpaInput = screen.getByLabelText(/gpa/i);
      fireEvent.change(gpaInput, { target: { value: '3.75' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('gpa', 3.75);
      expect(typeof mockProps.onChange.mock.calls[0][1]).toBe('number');
    });
  });

  describe('Conditional Field Display - Key Feature', () => {
    it('should NOT show SAT field when testType is empty', () => {
      mockProps.data = {
        ...initialFormData,
        testType: ''
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.queryByLabelText(/sat score/i)).not.toBeInTheDocument();
    });

    it('should show SAT field when testType is SAT', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'SAT'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.getByLabelText(/sat score/i)).toBeInTheDocument();
    });

    it('should NOT show SAT field when testType is ACT', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'ACT'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.queryByLabelText(/sat score/i)).not.toBeInTheDocument();
    });

    it('should NOT show SAT field when testType is Neither', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'Neither'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.queryByLabelText(/sat score/i)).not.toBeInTheDocument();
    });

    it('should show ACT field when testType is ACT', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'ACT'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.getByLabelText(/act score/i)).toBeInTheDocument();
    });

    it('should NOT show ACT field when testType is SAT', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'SAT'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.queryByLabelText(/act score/i)).not.toBeInTheDocument();
    });

    it('should NOT show ACT field when testType is Neither', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'Neither'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.queryByLabelText(/act score/i)).not.toBeInTheDocument();
    });

    it('should dynamically show/hide SAT field when testType changes', () => {
      const { rerender } = render(<Step2Academic {...mockProps} />);

      // Initially no testType - SAT field not shown
      expect(screen.queryByLabelText(/sat score/i)).not.toBeInTheDocument();

      // Change to SAT
      mockProps.data = {
        ...mockProps.data,
        testType: 'SAT'
      };
      rerender(<Step2Academic {...mockProps} />);

      expect(screen.getByLabelText(/sat score/i)).toBeInTheDocument();

      // Change to ACT - SAT field should disappear
      mockProps.data = {
        ...mockProps.data,
        testType: 'ACT'
      };
      rerender(<Step2Academic {...mockProps} />);

      expect(screen.queryByLabelText(/sat score/i)).not.toBeInTheDocument();
    });

    it('should show neither SAT nor ACT when testType is Neither', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'Neither'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.queryByLabelText(/sat score/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/act score/i)).not.toBeInTheDocument();
    });
  });

  describe('Validation & Error Display', () => {
    it('should display error messages from props', () => {
      mockProps.errors = {
        gpa: 'GPA is required',
        testType: 'Please select a test type'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.getByText(/gpa is required/i)).toBeInTheDocument();
      expect(screen.getByText(/please select a test type/i)).toBeInTheDocument();
    });

    it('should show error styling on invalid GPA field', () => {
      mockProps.errors = { gpa: 'Invalid GPA' };

      render(<Step2Academic {...mockProps} />);

      const gpaInput = screen.getByLabelText(/gpa/i);
      expect(gpaInput).toHaveClass('error');
    });

    it('should display SAT score error when testType is SAT', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'SAT'
      };
      mockProps.errors = {
        satScore: 'SAT score is required when SAT is selected'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.getByText(/sat score is required/i)).toBeInTheDocument();
    });

    it('should display ACT score error when testType is ACT', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'ACT'
      };
      mockProps.errors = {
        actScore: 'ACT score is required when ACT is selected'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.getByText(/act score is required/i)).toBeInTheDocument();
    });

    it('should clear errors when field becomes valid', () => {
      mockProps.errors = { gpa: 'Invalid GPA' };
      const { rerender } = render(<Step2Academic {...mockProps} />);

      expect(screen.getByText(/invalid gpa/i)).toBeInTheDocument();

      // Update props with no errors
      mockProps.errors = {};
      rerender(<Step2Academic {...mockProps} />);

      expect(screen.queryByText(/invalid gpa/i)).not.toBeInTheDocument();
    });
  });

  describe('Navigation Buttons', () => {
    it('should call onBack when Back button is clicked', () => {
      render(<Step2Academic {...mockProps} />);

      const backButton = screen.getByRole('button', { name: /back/i });
      fireEvent.click(backButton);

      expect(mockProps.onBack).toHaveBeenCalled();
    });

    it('should call onNext when Next button is clicked and form is valid', () => {
      // Valid data, no errors
      mockProps.data = {
        ...initialFormData,
        gpa: 3.8,
        testType: 'SAT',
        satScore: 1450
      };
      mockProps.errors = {};

      render(<Step2Academic {...mockProps} />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      fireEvent.click(nextButton);

      expect(mockProps.onNext).toHaveBeenCalled();
    });

    it('should disable Next button when step is invalid', () => {
      mockProps.errors = { gpa: 'Invalid' };

      render(<Step2Academic {...mockProps} />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      expect(nextButton).toBeDisabled();
    });

    it('should enable Next button when step is valid', () => {
      mockProps.data = {
        ...initialFormData,
        gpa: 3.8,
        testType: 'SAT',
        satScore: 1450
      };
      mockProps.errors = {};

      render(<Step2Academic {...mockProps} />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      expect(nextButton).not.toBeDisabled();
    });

    it('should show loading state on Next button when processing', () => {
      mockProps.loading = true;

      render(<Step2Academic {...mockProps} />);

      const nextButton = screen.getByRole('button', { name: /loading/i });
      expect(nextButton).toBeDisabled();
      expect(nextButton).toHaveTextContent(/loading/i);
    });

    it('should always enable Back button (no validation needed)', () => {
      mockProps.errors = { gpa: 'Invalid' };

      render(<Step2Academic {...mockProps} />);

      const backButton = screen.getByRole('button', { name: /back/i });
      expect(backButton).not.toBeDisabled();
    });
  });

  describe('Accessibility', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(<Step2Academic {...mockProps} />);
      const results = await axe(container);

      expect(results).toHaveNoViolations();
    });

    it('should have proper labels for all inputs', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'SAT'
      };

      render(<Step2Academic {...mockProps} />);

      expect(screen.getByLabelText(/gpa/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/test type/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/sat score/i)).toBeInTheDocument();
    });

    it('should have proper ARIA attributes for errors', () => {
      mockProps.errors = { gpa: 'Invalid GPA' };

      render(<Step2Academic {...mockProps} />);

      const gpaInput = screen.getByLabelText(/gpa/i);
      expect(gpaInput).toHaveAttribute('aria-invalid', 'true');
      expect(gpaInput).toHaveAttribute('aria-describedby');
    });

    it('should have required field indicators', () => {
      render(<Step2Academic {...mockProps} />);

      const labels = screen.getAllByText('*');
      expect(labels.length).toBeGreaterThan(0);
    });

    it('should announce errors to screen readers', () => {
      mockProps.errors = { gpa: 'GPA is required' };

      render(<Step2Academic {...mockProps} />);

      const errorElement = screen.getByText(/gpa is required/i);
      expect(errorElement).toHaveAttribute('role', 'alert');
    });
  });

  describe('Edge Cases', () => {
    it('should handle rapid GPA changes', () => {
      render(<Step2Academic {...mockProps} />);

      const gpaInput = screen.getByLabelText(/gpa/i);

      fireEvent.change(gpaInput, { target: { value: '3.0' } });
      fireEvent.change(gpaInput, { target: { value: '3.5' } });
      fireEvent.change(gpaInput, { target: { value: '4.0' } });

      expect(mockProps.onChange).toHaveBeenCalledTimes(3);
      expect(mockProps.onChange).toHaveBeenLastCalledWith('gpa', 4.0);
    });

    it('should handle switching between SAT and ACT rapidly', () => {
      const { rerender } = render(<Step2Academic {...mockProps} />);

      // Switch to SAT
      mockProps.data = {
        ...mockProps.data,
        testType: 'SAT'
      };
      rerender(<Step2Academic {...mockProps} />);
      expect(screen.getByLabelText(/sat score/i)).toBeInTheDocument();

      // Switch to ACT
      mockProps.data = {
        ...mockProps.data,
        testType: 'ACT'
      };
      rerender(<Step2Academic {...mockProps} />);
      expect(screen.queryByLabelText(/sat score/i)).not.toBeInTheDocument();
      expect(screen.getByLabelText(/act score/i)).toBeInTheDocument();

      // Switch to Neither
      mockProps.data = {
        ...mockProps.data,
        testType: 'Neither'
      };
      rerender(<Step2Academic {...mockProps} />);
      expect(screen.queryByLabelText(/sat score/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/act score/i)).not.toBeInTheDocument();
    });

    it('should handle decimal GPA values correctly', () => {
      render(<Step2Academic {...mockProps} />);

      const gpaInput = screen.getByLabelText(/gpa/i);
      fireEvent.change(gpaInput, { target: { value: '3.75' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('gpa', 3.75);
    });

    it('should handle component unmount gracefully', () => {
      const { unmount } = render(<Step2Academic {...mockProps} />);

      expect(() => unmount()).not.toThrow();
    });

    it('should handle boundary GPA values', () => {
      render(<Step2Academic {...mockProps} />);

      const gpaInput = screen.getByLabelText(/gpa/i);

      // Minimum
      fireEvent.change(gpaInput, { target: { value: '0.0' } });
      expect(mockProps.onChange).toHaveBeenCalledWith('gpa', 0.0);

      // Maximum
      fireEvent.change(gpaInput, { target: { value: '4.0' } });
      expect(mockProps.onChange).toHaveBeenCalledWith('gpa', 4.0);
    });

    it('should handle boundary SAT values', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'SAT'
      };

      render(<Step2Academic {...mockProps} />);

      const satInput = screen.getByLabelText(/sat score/i);

      // Minimum
      fireEvent.change(satInput, { target: { value: '400' } });
      expect(mockProps.onChange).toHaveBeenCalledWith('satScore', 400);

      // Maximum
      fireEvent.change(satInput, { target: { value: '1600' } });
      expect(mockProps.onChange).toHaveBeenCalledWith('satScore', 1600);
    });

    it('should handle boundary ACT values', () => {
      mockProps.data = {
        ...initialFormData,
        testType: 'ACT'
      };

      render(<Step2Academic {...mockProps} />);

      const actInput = screen.getByLabelText(/act score/i);

      // Minimum
      fireEvent.change(actInput, { target: { value: '1' } });
      expect(mockProps.onChange).toHaveBeenCalledWith('actScore', 1);

      // Maximum
      fireEvent.change(actInput, { target: { value: '36' } });
      expect(mockProps.onChange).toHaveBeenCalledWith('actScore', 36);
    });
  });
});
