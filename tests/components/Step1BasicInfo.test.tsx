/**
 * Step1BasicInfo Component Tests (TDD)
 *
 * Tests written BEFORE component implementation.
 * Following strict TDD approach.
 *
 * Component Requirements:
 * - Collect: name, grade, graduation year, school, state, career path, majors
 * - Real-time validation
 * - Show error messages
 * - Next button disabled until valid
 * - Career path changes update available majors
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import Step1BasicInfo from '../../src/components/profile/Step1BasicInfo';
import { initialFormData } from '../../src/types/ProfileForm.types';
import type { StepProps } from '../../src/types/ProfileForm.types';

expect.extend(toHaveNoViolations);

describe('Step1BasicInfo Component', () => {
  let mockProps: StepProps;

  beforeEach(() => {
    mockProps = {
      visible: true,
      data: { ...initialFormData },
      onChange: vi.fn(),
      onNext: vi.fn(),
      errors: {}
    };
  });

  describe('Rendering', () => {
    it('should render when visible', () => {
      render(<Step1BasicInfo {...mockProps} />);

      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/grade/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/high school/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/home state/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/career path/i)).toBeInTheDocument();
    });

    it('should not render when not visible', () => {
      mockProps.visible = false;
      const { container } = render(<Step1BasicInfo {...mockProps} />);

      expect(container.firstChild).toBeNull();
    });

    it('should show step title and description', () => {
      render(<Step1BasicInfo {...mockProps} />);

      expect(screen.getByText(/basic information/i)).toBeInTheDocument();
      expect(screen.getByText(/tell us about yourself/i)).toBeInTheDocument();
    });

    it('should render all form fields', () => {
      render(<Step1BasicInfo {...mockProps} />);

      // Text inputs
      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/high school/i)).toBeInTheDocument();

      // Select dropdowns
      expect(screen.getByLabelText(/grade/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/home state/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/career path/i)).toBeInTheDocument();

      // Major field is conditional - only shown when career path is selected
      // So we don't check for it here in the base rendering test
    });

    it('should render Next button', () => {
      render(<Step1BasicInfo {...mockProps} />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      expect(nextButton).toBeInTheDocument();
    });
  });

  describe('Form Fields - Initial Values', () => {
    it('should display data from props', () => {
      mockProps.data = {
        ...initialFormData,
        full_name: 'John Doe',
        grade: '11th',
        high_school: 'Lincoln High School',
        homeState: 'CA',
        careerPath: 'engineering',
        major: ['Computer Science']
      };

      render(<Step1BasicInfo {...mockProps} />);

      expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Lincoln High School')).toBeInTheDocument();

      const gradeSelect = screen.getByLabelText(/grade/i) as HTMLSelectElement;
      expect(gradeSelect.value).toBe('11th');

      const stateSelect = screen.getByLabelText(/home state/i) as HTMLSelectElement;
      expect(stateSelect.value).toBe('CA');
    });

    it('should show empty fields for initial data', () => {
      render(<Step1BasicInfo {...mockProps} />);

      const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement;
      expect(nameInput.value).toBe('');

      const schoolInput = screen.getByLabelText(/high school/i) as HTMLInputElement;
      expect(schoolInput.value).toBe('');
    });
  });

  describe('User Interactions - Text Inputs', () => {
    it('should call onChange when name is entered', async () => {
      render(<Step1BasicInfo {...mockProps} />);

      const nameInput = screen.getByLabelText(/full name/i);
      fireEvent.change(nameInput, { target: { value: 'Sarah Johnson' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('full_name', 'Sarah Johnson');
    });

    it('should call onChange when high school is entered', async () => {
      render(<Step1BasicInfo {...mockProps} />);

      const schoolInput = screen.getByLabelText(/high school/i);
      fireEvent.change(schoolInput, { target: { value: 'Lincoln High' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('high_school', 'Lincoln High');
    });

    it('should update name field in real-time', async () => {
      const user = userEvent.setup();
      render(<Step1BasicInfo {...mockProps} />);

      const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement;
      await user.clear(nameInput);
      await user.type(nameInput, 'Test User');

      // Since we're mocking onChange, we need to simulate the prop update
      // In real app, parent updates data prop
      expect(mockProps.onChange).toHaveBeenCalled();
    });
  });

  describe('User Interactions - Dropdowns', () => {
    it('should call onChange when grade is selected', async () => {
      render(<Step1BasicInfo {...mockProps} />);

      const gradeSelect = screen.getByLabelText(/grade/i);
      fireEvent.change(gradeSelect, { target: { value: '11th' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('grade', '11th');
    });

    it('should show all grade options (9th-12th)', () => {
      render(<Step1BasicInfo {...mockProps} />);

      const gradeSelect = screen.getByLabelText(/grade/i);
      const options = gradeSelect.querySelectorAll('option');

      const gradeValues = Array.from(options)
        .map(opt => opt.getAttribute('value'))
        .filter(val => val); // Remove empty option

      expect(gradeValues).toContain('9th');
      expect(gradeValues).toContain('10th');
      expect(gradeValues).toContain('11th');
      expect(gradeValues).toContain('12th');
    });

    it('should call onChange when state is selected', async () => {
      render(<Step1BasicInfo {...mockProps} />);

      const stateSelect = screen.getByLabelText(/home state/i);
      fireEvent.change(stateSelect, { target: { value: 'CA' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('homeState', 'CA');
    });

    it('should show all 50 US states', () => {
      render(<Step1BasicInfo {...mockProps} />);

      const stateSelect = screen.getByLabelText(/home state/i);
      const options = stateSelect.querySelectorAll('option');

      const stateValues = Array.from(options)
        .map(opt => opt.getAttribute('value'))
        .filter(val => val); // Remove empty option

      expect(stateValues.length).toBeGreaterThanOrEqual(50);
      expect(stateValues).toContain('CA');
      expect(stateValues).toContain('NY');
      expect(stateValues).toContain('TX');
    });

    it('should call onChange when career path is selected', async () => {
      render(<Step1BasicInfo {...mockProps} />);

      const careerSelect = screen.getByLabelText(/career path/i);
      fireEvent.change(careerSelect, { target: { value: 'engineering' } });

      expect(mockProps.onChange).toHaveBeenCalledWith('careerPath', 'engineering');
    });

    it('should show all career path options', () => {
      render(<Step1BasicInfo {...mockProps} />);

      const careerSelect = screen.getByLabelText(/career path/i);
      const options = careerSelect.querySelectorAll('option');

      const careerValues = Array.from(options)
        .map(opt => opt.getAttribute('value'))
        .filter(val => val);

      expect(careerValues).toContain('pre-med');
      expect(careerValues).toContain('pre-law');
      expect(careerValues).toContain('engineering');
      expect(careerValues).toContain('business');
      expect(careerValues).toContain('liberal-arts');
      expect(careerValues).toContain('undecided');
    });
  });

  describe('Major Selection - Dynamic Behavior', () => {
    it('should show majors when career path is selected', () => {
      const propsWithCareerPath = {
        ...mockProps,
        data: {
          ...mockProps.data,
          careerPath: 'engineering'
        }
      };
      render(<Step1BasicInfo {...propsWithCareerPath} />);

      // Should show engineering majors
      expect(screen.getByText(/computer science/i)).toBeInTheDocument();
      expect(screen.getByText(/mechanical engineering/i)).toBeInTheDocument();
    });

    it('should update majors when career path changes', () => {
      const { rerender } = render(<Step1BasicInfo {...mockProps} />);

      // Initially no career path
      expect(screen.queryByText(/computer science/i)).not.toBeInTheDocument();

      // Select engineering
      mockProps.data.careerPath = 'engineering';
      rerender(<Step1BasicInfo {...mockProps} />);

      expect(screen.getByText(/computer science/i)).toBeInTheDocument();
    });

    it('should show pre-med majors when pre-med selected', () => {
      const propsWithPreMed = {
        ...mockProps,
        data: {
          ...mockProps.data,
          careerPath: 'pre-med'
        }
      };
      render(<Step1BasicInfo {...propsWithPreMed} />);

      expect(screen.getByText(/biology/i)).toBeInTheDocument();
      // Use getAllByText since there might be multiple elements with "Chemistry" (Chemistry and Biochemistry)
      const chemistryElements = screen.getAllByText(/chemistry/i);
      expect(chemistryElements.length).toBeGreaterThan(0);
      expect(screen.getByText(/neuroscience/i)).toBeInTheDocument();
    });

    it('should allow multiple major selection', async () => {
      const propsWithCareerPath = {
        ...mockProps,
        data: {
          ...mockProps.data,
          careerPath: 'engineering'
        }
      };
      render(<Step1BasicInfo {...propsWithCareerPath} />);

      const csCheckbox = screen.getByRole('checkbox', { name: /computer science/i });
      const mechCheckbox = screen.getByRole('checkbox', { name: /mechanical engineering/i });

      fireEvent.click(csCheckbox);
      fireEvent.click(mechCheckbox);

      // Should call onChange with array of majors
      expect(mockProps.onChange).toHaveBeenCalledWith(
        'major',
        expect.arrayContaining(['Computer Science'])
      );
    });

    it('should limit to maximum 5 majors', async () => {
      const propsWithMaxMajors = {
        ...mockProps,
        data: {
          ...mockProps.data,
          careerPath: 'engineering',
          major: ['CS1', 'CS2', 'CS3', 'CS4', 'CS5']
        }
      };
      render(<Step1BasicInfo {...propsWithMaxMajors} />);

      // Try to select 6th major
      const sixthCheckbox = screen.getAllByRole('checkbox')[5];
      expect(sixthCheckbox).toBeDisabled();
    });

    it('should show selected majors as checked', () => {
      const propsWithSelectedMajors = {
        ...mockProps,
        data: {
          ...mockProps.data,
          careerPath: 'engineering',
          major: ['Computer Science', 'Mechanical Engineering']
        }
      };
      render(<Step1BasicInfo {...propsWithSelectedMajors} />);

      const csCheckbox = screen.getByRole('checkbox', { name: /computer science/i }) as HTMLInputElement;
      const mechCheckbox = screen.getByRole('checkbox', { name: /mechanical engineering/i }) as HTMLInputElement;

      expect(csCheckbox.checked).toBe(true);
      expect(mechCheckbox.checked).toBe(true);
    });
  });

  describe('Validation & Error Display', () => {
    it('should display error messages from props', () => {
      mockProps.errors = {
        full_name: 'Please enter your full name',
        grade: 'Please select your grade'
      };
      render(<Step1BasicInfo {...mockProps} />);

      expect(screen.getByText(/please enter your full name/i)).toBeInTheDocument();
      expect(screen.getByText(/please select your grade/i)).toBeInTheDocument();
    });

    it('should show error styling on invalid fields', () => {
      mockProps.errors = { full_name: 'Invalid name' };
      render(<Step1BasicInfo {...mockProps} />);

      const nameInput = screen.getByLabelText(/full name/i);
      expect(nameInput).toHaveClass('error'); // or 'border-red-500' depending on styling
    });

    it('should clear errors when field becomes valid', () => {
      mockProps.errors = { full_name: 'Invalid name' };
      const { rerender } = render(<Step1BasicInfo {...mockProps} />);

      expect(screen.getByText(/invalid name/i)).toBeInTheDocument();

      // Update props with no errors
      mockProps.errors = {};
      rerender(<Step1BasicInfo {...mockProps} />);

      expect(screen.queryByText(/invalid name/i)).not.toBeInTheDocument();
    });

    it('should show required field indicators', () => {
      render(<Step1BasicInfo {...mockProps} />);

      // All fields should show * or "required" indicator
      const labels = screen.getAllByText(/\*/);
      expect(labels.length).toBeGreaterThan(0);
    });
  });

  describe('Next Button Behavior', () => {
    it('should call onNext when Next button is clicked', async () => {
      // Need valid data to enable the button
      const validProps = {
        ...mockProps,
        data: {
          ...initialFormData,
          full_name: 'John Doe',
          grade: '11th',
          high_school: 'Test School',
          homeState: 'CA',
          careerPath: 'engineering',
          major: ['Computer Science']
        },
        errors: {}
      };
      render(<Step1BasicInfo {...validProps} />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      fireEvent.click(nextButton);

      expect(validProps.onNext).toHaveBeenCalled();
    });

    it('should disable Next button when step is invalid', () => {
      mockProps.errors = { full_name: 'Invalid' };
      render(<Step1BasicInfo {...mockProps} />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      expect(nextButton).toBeDisabled();
    });

    it('should enable Next button when step is valid', () => {
      // Valid data, no errors
      mockProps.data = {
        ...initialFormData,
        full_name: 'John Doe',
        grade: '11th',
        high_school: 'Test School',
        homeState: 'CA',
        careerPath: 'engineering',
        major: ['Computer Science']
      };
      mockProps.errors = {};

      render(<Step1BasicInfo {...mockProps} />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      expect(nextButton).not.toBeDisabled();
    });

    it('should show loading state when processing', () => {
      const loadingProps = {
        ...mockProps,
        loading: true
      };
      render(<Step1BasicInfo {...loadingProps} />);

      // When loading, button text is "Loading..." not "Next"
      const nextButton = screen.getByRole('button', { name: /loading/i });
      expect(nextButton).toBeDisabled();
      expect(nextButton).toHaveTextContent(/loading/i);
    });
  });

  describe('Accessibility', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(<Step1BasicInfo {...mockProps} />);
      const results = await axe(container);

      expect(results).toHaveNoViolations();
    });

    it('should have proper labels for all inputs', () => {
      render(<Step1BasicInfo {...mockProps} />);

      // All inputs should have associated labels
      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/grade/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/high school/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/home state/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/career path/i)).toBeInTheDocument();
    });

    it('should have proper ARIA attributes for errors', () => {
      mockProps.errors = { full_name: 'Invalid name' };
      render(<Step1BasicInfo {...mockProps} />);

      const nameInput = screen.getByLabelText(/full name/i);
      expect(nameInput).toHaveAttribute('aria-invalid', 'true');
      expect(nameInput).toHaveAttribute('aria-describedby');
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      render(<Step1BasicInfo {...mockProps} />);

      // Tab through all fields
      await user.tab();
      expect(screen.getByLabelText(/full name/i)).toHaveFocus();

      await user.tab();
      expect(screen.getByLabelText(/grade/i)).toHaveFocus();
    });

    it('should support screen readers', () => {
      mockProps.errors = { full_name: 'This field is required' };
      render(<Step1BasicInfo {...mockProps} />);

      // Error should be announced to screen readers
      const errorElement = screen.getByText(/this field is required/i);
      expect(errorElement).toHaveAttribute('role', 'alert');
    });
  });

  describe('Edge Cases', () => {
    it('should handle rapid input changes', async () => {
      const user = userEvent.setup();
      render(<Step1BasicInfo {...mockProps} />);

      const nameInput = screen.getByLabelText(/full name/i);

      // Rapid typing
      await user.type(nameInput, 'Test', { delay: 1 });

      // Should debounce or handle all calls
      expect(mockProps.onChange).toHaveBeenCalled();
    });

    it('should handle special characters in name', async () => {
      render(<Step1BasicInfo {...mockProps} />);

      const nameInput = screen.getByLabelText(/full name/i);
      fireEvent.change(nameInput, { target: { value: "Mary-Jane O'Connor" } });

      expect(mockProps.onChange).toHaveBeenCalledWith('full_name', "Mary-Jane O'Connor");
    });

    it('should handle component unmount gracefully', () => {
      const { unmount } = render(<Step1BasicInfo {...mockProps} />);

      expect(() => unmount()).not.toThrow();
    });

    it('should handle graduation year auto-calculation', () => {
      const { rerender } = render(<Step1BasicInfo {...mockProps} />);

      const gradeSelect = screen.getByLabelText(/grade/i);
      fireEvent.change(gradeSelect, { target: { value: '11th' } });

      // Should call onChange for grade change
      expect(mockProps.onChange).toHaveBeenCalledWith('grade', '11th');

      // Now simulate the parent component updating the data prop (which would trigger useEffect)
      const updatedProps = {
        ...mockProps,
        data: {
          ...mockProps.data,
          grade: '11th'
        }
      };
      rerender(<Step1BasicInfo {...updatedProps} />);

      // Now useEffect should have calculated graduation year
      expect(mockProps.onChange).toHaveBeenCalledWith('graduation_year', expect.any(Number));

      // Verify the calculation is correct (11th grade = current year + 2)
      const currentYear = new Date().getFullYear();
      expect(mockProps.onChange).toHaveBeenCalledWith('graduation_year', currentYear + 2);
    });
  });
});
