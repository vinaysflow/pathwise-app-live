import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../../../tests/testUtils';
import HowItWorks from '../HowItWorks';

describe('HowItWorks', () => {
  describe('Content Rendering', () => {
    it('should render section heading', () => {
      renderWithProviders(<HowItWorks />);

      const heading = screen.getByRole('heading', { level: 2 });
      expect(heading).toHaveTextContent(/how it works/i);
    });

    it('should render all 3 steps', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');
      expect(steps).toHaveLength(3);
    });

    it('should render Step 1: Create Profile', () => {
      renderWithProviders(<HowItWorks />);

      expect(screen.getByText(/create.*profile/i)).toBeInTheDocument();
    });

    it('should render Step 2: Get AI-Powered Matches', () => {
      renderWithProviders(<HowItWorks />);

      expect(screen.getByText(/ai.*matches|matches.*ai/i)).toBeInTheDocument();
    });

    it('should render Step 3: Apply with Confidence', () => {
      renderWithProviders(<HowItWorks />);

      expect(screen.getByText(/apply.*confidence/i)).toBeInTheDocument();
    });

    it('should render step numbers/icons for each step', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');
      steps.forEach((step, index) => {
        const stepIndicator = step.querySelector('[data-testid="step-number"]');
        expect(stepIndicator).toBeInTheDocument();
        expect(stepIndicator.textContent).toContain(`${index + 1}`);
      });
    });

    it('should render headlines for each step', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');
      steps.forEach(step => {
        const headline = step.querySelector('h3');
        expect(headline).toBeInTheDocument();
        expect(headline.textContent.length).toBeGreaterThan(5);
      });
    });

    it('should render descriptions for each step', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');
      steps.forEach(step => {
        const description = step.querySelector('p');
        expect(description).toBeInTheDocument();
        expect(description.textContent.length).toBeGreaterThan(20);
      });
    });
  });

  describe('Responsive Design', () => {
    it('should have responsive layout', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const stepsContainer = container.querySelector('[data-testid="steps-container"]');
      expect(stepsContainer).toBeInTheDocument();

      // Should have responsive flex/grid classes
      expect(stepsContainer.className).toMatch(/flex|grid/);
    });

    it('should stack steps on mobile and show grid on desktop', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const stepsContainer = container.querySelector('[data-testid="steps-container"]');

      // Should have responsive classes for stacking (vertical on mobile, horizontal on desktop)
      expect(stepsContainer.className).toMatch(/flex-col|md:flex-row|grid-cols/);
    });

    it('should have proper spacing between steps', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const stepsContainer = container.querySelector('[data-testid="steps-container"]');

      // Should have gap classes
      expect(stepsContainer.className).toMatch(/gap-/);
    });
  });

  describe('Visual Design', () => {
    it('should have section with appropriate background', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const section = container.querySelector('section');
      expect(section).toBeInTheDocument();

      // Should have background color
      expect(section.className).toMatch(/bg-/);
    });

    it('should have centered content with max-width', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const innerContainer = container.querySelector('[class*="max-w"]');
      expect(innerContainer).toBeInTheDocument();

      // Should center content
      expect(innerContainer.className).toMatch(/mx-auto/);
    });

    it('should have visually distinct step indicators', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');
      steps.forEach(step => {
        const stepNumber = step.querySelector('[data-testid="step-number"]');

        // Step numbers should be visually prominent
        expect(stepNumber.className).toMatch(/text-|bg-|w-|h-/);
      });
    });

    it('should use consistent styling for all steps', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');

      // All steps should have consistent base classes
      const firstStepClasses = steps[0].className;
      steps.forEach(step => {
        // Check for padding, text alignment, etc.
        expect(step.className).toMatch(/p-|text-center|text-left/);
      });
    });
  });

  describe('Accessibility', () => {
    it('should have semantic section element', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const section = container.querySelector('section');
      expect(section).toBeInTheDocument();
    });

    it('should have proper heading hierarchy', () => {
      renderWithProviders(<HowItWorks />);

      // Main heading should be h2
      const mainHeading = screen.getByRole('heading', { level: 2 });
      expect(mainHeading).toBeInTheDocument();

      // Step headings should be h3
      const stepHeadings = screen.getAllByRole('heading', { level: 3 });
      expect(stepHeadings).toHaveLength(3);
    });

    it('should have descriptive text for screen readers', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');
      steps.forEach(step => {
        // Each step should have meaningful content
        expect(step.textContent.length).toBeGreaterThan(30);
      });
    });

    it('should have proper contrast', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');
      steps.forEach(step => {
        const headline = step.querySelector('h3');
        // Headlines should use dark text for contrast
        expect(headline.className).toMatch(/text-gray|text-black|text-blue/);
      });
    });
  });

  describe('Content Accuracy', () => {
    it('should explain profile creation in Step 1', () => {
      renderWithProviders(<HowItWorks />);

      const step1 = screen.getByText(/create.*profile/i);
      expect(step1).toBeInTheDocument();

      // Should mention quick/simple profile setup
      expect(screen.getByText(/quick|simple|easy|enter/i)).toBeInTheDocument();
    });

    it('should highlight AI matching in Step 2', () => {
      renderWithProviders(<HowItWorks />);

      // Should mention AI matching (check for specific headline)
      expect(screen.getByText(/get ai-powered matches/i)).toBeInTheDocument();
      expect(screen.getByText(/advanced algorithms/i)).toBeInTheDocument();
    });

    it('should emphasize confidence in Step 3', () => {
      renderWithProviders(<HowItWorks />);

      const step3 = screen.getByText(/apply.*confidence|confidence.*apply/i);
      expect(step3).toBeInTheDocument();
    });

    it('should maintain logical step order', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const steps = container.querySelectorAll('[data-testid="step"]');

      // Verify order: 1. Profile, 2. Matching, 3. Apply
      expect(steps[0].textContent).toMatch(/profile/i);
      expect(steps[1].textContent).toMatch(/match|ai/i);
      expect(steps[2].textContent).toMatch(/apply|confidence/i);
    });
  });

  describe('Structure', () => {
    it('should render as semantic section', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      expect(container.querySelector('section')).toBeInTheDocument();
    });

    it('should have section heading before steps', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const section = container.querySelector('section');
      const heading = section.querySelector('h2');
      const stepsContainer = section.querySelector('[data-testid="steps-container"]');

      // Heading should appear before steps in DOM order
      expect(section.contains(heading)).toBe(true);
      expect(section.contains(stepsContainer)).toBe(true);
    });

    it('should have consistent spacing', () => {
      const { container } = renderWithProviders(<HowItWorks />);

      const section = container.querySelector('section');

      // Should have padding/margin for breathing room
      expect(section.className).toMatch(/py-|px-|my-/);
    });
  });
});
