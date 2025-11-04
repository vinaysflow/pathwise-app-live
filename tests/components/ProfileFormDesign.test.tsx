/**
 * Profile Form Design System Tests
 *
 * Tests the visual styling and design consistency of profile form components.
 * Ensures glass morphism design matches the rest of the app.
 *
 * TDD: RED Phase - These tests will FAIL until we fix the CSS
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import Step1BasicInfo from '../../src/components/profile/Step1BasicInfo';
import Step2Academic from '../../src/components/profile/Step2Academic';
import Step3Preferences from '../../src/components/profile/Step3Preferences';
import { initialFormData } from '../../src/types/ProfileForm.types';
import type { StepProps } from '../../src/types/ProfileForm.types';

describe('Profile Form Design System', () => {
  const mockProps: StepProps = {
    visible: true,
    data: initialFormData,
    onChange: () => {},
    onNext: () => {},
    onBack: () => {},
    onSubmit: () => {},
    errors: {},
    loading: false
  };

  describe('Glass Morphism Styling', () => {
    it('Step1BasicInfo should have glass morphism container', () => {
      const { container } = render(<Step1BasicInfo {...mockProps} />);
      const stepContainer = container.querySelector('[data-testid="step1-basic-info"]');

      expect(stepContainer).toBeInTheDocument();

      // Check for glass morphism classes or styles
      const styles = window.getComputedStyle(stepContainer!);

      // Should have semi-transparent background (not solid white)
      const bgColor = styles.backgroundColor;
      expect(bgColor).not.toBe('rgb(255, 255, 255)'); // Not solid white

      // Should have backdrop filter blur (if supported by environment)
      const backdropFilter = styles.backdropFilter || styles.webkitBackdropFilter;
      if (backdropFilter && backdropFilter !== 'none') {
        expect(backdropFilter).toContain('blur');
      }
      // Note: JSDOM may not support backdrop-filter, so we skip this check in test env
    });

    it('Step2Academic should have glass morphism container', () => {
      const { container } = render(<Step2Academic {...mockProps} />);
      const stepContainer = container.querySelector('[data-testid="step2-academic"]');

      expect(stepContainer).toBeInTheDocument();

      const styles = window.getComputedStyle(stepContainer!);
      const bgColor = styles.backgroundColor;

      // Should not be solid white
      expect(bgColor).not.toBe('rgb(255, 255, 255)');

      // Should have backdrop blur (if supported by environment)
      const backdropFilter = styles.backdropFilter || styles.webkitBackdropFilter;
      if (backdropFilter && backdropFilter !== 'none') {
        expect(backdropFilter).toContain('blur');
      }
    });

    it('Step3Preferences should have glass morphism container', () => {
      const { container } = render(<Step3Preferences {...mockProps} />);
      const stepContainer = container.querySelector('[data-testid="step3-preferences"]');

      expect(stepContainer).toBeInTheDocument();

      const styles = window.getComputedStyle(stepContainer!);
      const bgColor = styles.backgroundColor;

      // Should not be solid white
      expect(bgColor).not.toBe('rgb(255, 255, 255)');

      // Should have backdrop blur (if supported by environment)
      const backdropFilter = styles.backdropFilter || styles.webkitBackdropFilter;
      if (backdropFilter && backdropFilter !== 'none') {
        expect(backdropFilter).toContain('blur');
      }
    });
  });

  describe('Text Color for Dark Backgrounds', () => {
    it('Step1 title should have light text color', () => {
      const { container } = render(<Step1BasicInfo {...mockProps} />);
      const title = container.querySelector('.step-title');

      expect(title).toBeInTheDocument();

      const styles = window.getComputedStyle(title!);
      const color = styles.color;

      // Should be light color (not dark gray #111827)
      // RGB values should be closer to white (255,255,255) than black (0,0,0)
      const rgb = color.match(/\d+/g)?.map(Number) || [0, 0, 0];
      const avg = (rgb[0] + rgb[1] + rgb[2]) / 3;

      // Average should be > 200 for light text
      expect(avg).toBeGreaterThan(200);
    });

    it('Step2 description should have light text color', () => {
      const { container } = render(<Step2Academic {...mockProps} />);
      const description = container.querySelector('.step-description');

      expect(description).toBeInTheDocument();

      const styles = window.getComputedStyle(description!);
      const color = styles.color;

      // Should be light color with some transparency
      const rgb = color.match(/\d+/g)?.map(Number) || [0, 0, 0];
      const avg = (rgb[0] + rgb[1] + rgb[2]) / 3;

      // Average should be > 180 for light text
      expect(avg).toBeGreaterThan(180);
    });

    it('Step3 form labels should have light text color', () => {
      const { container } = render(<Step3Preferences {...mockProps} />);
      const labels = container.querySelectorAll('.form-label');

      expect(labels.length).toBeGreaterThan(0);

      const firstLabel = labels[0];
      const styles = window.getComputedStyle(firstLabel);
      const color = styles.color;

      // Should be light color
      const rgb = color.match(/\d+/g)?.map(Number) || [0, 0, 0];
      const avg = (rgb[0] + rgb[1] + rgb[2]) / 3;

      // Average should be > 200 for light text
      expect(avg).toBeGreaterThan(200);
    });
  });

  describe('Form Input Styling', () => {
    it('inputs should have glass-style transparent backgrounds', () => {
      const { container } = render(<Step1BasicInfo {...mockProps} />);
      const input = container.querySelector('input[name="full_name"]');

      expect(input).toBeInTheDocument();

      const styles = window.getComputedStyle(input!);
      const bgColor = styles.backgroundColor;

      // Should not be solid white
      expect(bgColor).not.toBe('rgb(255, 255, 255)');

      // Should have some transparency (rgba format)
      expect(bgColor).toMatch(/rgba?/);
    });

    it('inputs should have light-colored text', () => {
      const { container } = render(<Step2Academic {...mockProps} />);
      const input = container.querySelector('input[name="gpa"]');

      expect(input).toBeInTheDocument();

      const styles = window.getComputedStyle(input!);
      const color = styles.color;

      // Should be light color
      const rgb = color.match(/\d+/g)?.map(Number) || [0, 0, 0];
      const avg = (rgb[0] + rgb[1] + rgb[2]) / 3;

      // Average should be > 200 for light text
      expect(avg).toBeGreaterThan(200);
    });

    it('select elements should have glass styling', () => {
      const { container } = render(<Step3Preferences {...mockProps} />);
      const select = container.querySelector('select[name="preferredSize"]');

      expect(select).toBeInTheDocument();

      const styles = window.getComputedStyle(select!);
      const bgColor = styles.backgroundColor;

      // Should not be solid white
      expect(bgColor).not.toBe('rgb(255, 255, 255)');
    });
  });

  describe('Border and Shadow Styling', () => {
    it('containers should have subtle light borders', () => {
      const { container } = render(<Step1BasicInfo {...mockProps} />);
      const stepContainer = container.querySelector('[data-testid="step1-basic-info"]');

      expect(stepContainer).toBeInTheDocument();

      const styles = window.getComputedStyle(stepContainer!);
      const borderColor = styles.borderColor;

      // Should have a light border, not dark
      const rgb = borderColor.match(/\d+/g)?.map(Number) || [0, 0, 0];
      const avg = (rgb[0] + rgb[1] + rgb[2]) / 3;

      // Border should be light colored
      expect(avg).toBeGreaterThan(150);
    });

    it('containers should have shadow for depth', () => {
      const { container } = render(<Step2Academic {...mockProps} />);
      const stepContainer = container.querySelector('[data-testid="step2-academic"]');

      expect(stepContainer).toBeInTheDocument();

      const styles = window.getComputedStyle(stepContainer!);
      const boxShadow = styles.boxShadow;

      // Should have a box shadow
      expect(boxShadow).not.toBe('none');
      expect(boxShadow.length).toBeGreaterThan(0);
    });
  });

  describe('Responsive Design', () => {
    it('should have proper padding on mobile', () => {
      const { container } = render(<Step1BasicInfo {...mockProps} />);
      const stepContainer = container.querySelector('[data-testid="step1-basic-info"]');

      expect(stepContainer).toBeInTheDocument();

      const styles = window.getComputedStyle(stepContainer!);
      const padding = styles.padding;

      // Should have padding (not 0px)
      expect(padding).not.toBe('0px');
    });

    it('should have rounded corners', () => {
      const { container } = render(<Step2Academic {...mockProps} />);
      const stepContainer = container.querySelector('[data-testid="step2-academic"]');

      expect(stepContainer).toBeInTheDocument();

      const styles = window.getComputedStyle(stepContainer!);
      const borderRadius = styles.borderRadius;

      // Should have border radius
      expect(borderRadius).not.toBe('0px');

      // Parse the radius value (e.g., "8px" -> 8)
      const radiusValue = parseInt(borderRadius);

      // Should have at least 8px radius for modern look
      expect(radiusValue).toBeGreaterThanOrEqual(8);
    });
  });

  describe('Accessibility - Color Contrast', () => {
    it('Step1 text should have sufficient contrast', () => {
      const { container } = render(<Step1BasicInfo {...mockProps} />);
      const title = container.querySelector('.step-title');

      expect(title).toBeInTheDocument();

      const styles = window.getComputedStyle(title!);
      const color = styles.color;

      // Light text on dark background should have good contrast
      // For WCAG AA, we need at least 4.5:1 ratio
      // Light text (RGB > 200) on dark background satisfies this
      const rgb = color.match(/\d+/g)?.map(Number) || [0, 0, 0];
      const avg = (rgb[0] + rgb[1] + rgb[2]) / 3;

      // Should be light enough for contrast
      expect(avg).toBeGreaterThan(200);
    });

    it('form inputs should have visible placeholders', () => {
      const { container } = render(<Step2Academic {...mockProps} />);
      const input = container.querySelector('input[name="gpa"]');

      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('placeholder');

      // Placeholder should be visible (not empty)
      const placeholder = input!.getAttribute('placeholder');
      expect(placeholder).toBeTruthy();
      expect(placeholder!.length).toBeGreaterThan(0);
    });
  });

  describe('Button Styling', () => {
    it('primary buttons should have gradient backgrounds', () => {
      const { container } = render(<Step1BasicInfo {...mockProps} />);
      const nextButton = container.querySelector('.btn-primary');

      expect(nextButton).toBeInTheDocument();

      const styles = window.getComputedStyle(nextButton!);
      const background = styles.background;

      // Should have a gradient (contains 'linear-gradient' or multiple colors)
      const hasGradient = background.includes('gradient') || background.split(',').length > 3;
      expect(hasGradient).toBe(true);
    });

    it('secondary buttons should have transparent backgrounds', () => {
      const { container } = render(<Step2Academic {...mockProps} />);
      const backButton = container.querySelector('.btn-secondary');

      expect(backButton).toBeInTheDocument();

      const styles = window.getComputedStyle(backButton!);
      const bgColor = styles.backgroundColor;

      // Should not be a solid bright color
      expect(bgColor).not.toBe('rgb(255, 255, 255)');
    });
  });
});
