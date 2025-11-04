/**
 * Section Header Tests
 *
 * Tests for visual hierarchy component that adds icons and structure
 * to form sections, making them easier to scan (Gen Alpha requirement).
 *
 * Features:
 * - Icon support (emoji or custom)
 * - Optional description text
 * - Visual separation between sections
 * - Color-coded by section type
 * - Responsive sizing
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SectionHeader from '../../src/components/ui/SectionHeader';

describe('SectionHeader', () => {
  describe('Basic Rendering', () => {
    it('should render section title', () => {
      render(<SectionHeader title="Personal Information" />);
      expect(screen.getByText('Personal Information')).toBeInTheDocument();
    });

    it('should render with icon when provided', () => {
      render(<SectionHeader title="Academic Info" icon="📚" />);
      expect(screen.getByText('📚')).toBeInTheDocument();
    });

    it('should render description when provided', () => {
      render(
        <SectionHeader
          title="Test Scores"
          description="Enter your SAT or ACT scores"
        />
      );
      expect(screen.getByText('Enter your SAT or ACT scores')).toBeInTheDocument();
    });

    it('should have proper heading level', () => {
      render(<SectionHeader title="Academic Info" />);
      const heading = screen.getByRole('heading', { level: 3 });
      expect(heading).toBeInTheDocument();
    });
  });

  describe('Visual Styling', () => {
    it('should have section header container', () => {
      const { container } = render(<SectionHeader title="Test" />);
      const header = container.querySelector('[data-testid="section-header"]');
      expect(header).toBeInTheDocument();
    });

    it('should have bottom margin for spacing', () => {
      const { container } = render(<SectionHeader title="Test" />);
      const header = container.querySelector('[data-testid="section-header"]');
      expect(header!.className).toMatch(/mb-/);
    });

    it('should display icon with proper size', () => {
      const { container } = render(<SectionHeader title="Test" icon="🎓" />);
      const icon = container.querySelector('[data-testid="section-icon"]');
      expect(icon).toBeInTheDocument();
      expect(icon!.className).toMatch(/text-(2xl|3xl|4xl)/);
    });

    it('should have divider line when showDivider is true', () => {
      const { container } = render(
        <SectionHeader title="Test" showDivider={true} />
      );
      const divider = container.querySelector('[data-testid="section-divider"]');
      expect(divider).toBeInTheDocument();
    });

    it('should not have divider when showDivider is false', () => {
      const { container } = render(
        <SectionHeader title="Test" showDivider={false} />
      );
      const divider = container.querySelector('[data-testid="section-divider"]');
      expect(divider).not.toBeInTheDocument();
    });
  });

  describe('Color Variants', () => {
    it('should apply default variant styling', () => {
      const { container } = render(<SectionHeader title="Test" />);
      const title = screen.getByRole('heading', { level: 3 });
      // Default is neutral/white
      expect(title.className).toMatch(/text-white/);
    });

    it('should apply primary variant styling', () => {
      const { container } = render(
        <SectionHeader title="Test" variant="primary" />
      );
      const title = screen.getByRole('heading', { level: 3 });
      expect(title.className).toMatch(/purple/);
    });

    it('should apply secondary variant styling', () => {
      const { container } = render(
        <SectionHeader title="Test" variant="secondary" />
      );
      const title = screen.getByRole('heading', { level: 3 });
      expect(title.className).toMatch(/blue/);
    });

    it('should apply success variant styling', () => {
      const { container } = render(
        <SectionHeader title="Test" variant="success" />
      );
      const title = screen.getByRole('heading', { level: 3 });
      expect(title.className).toMatch(/green/);
    });
  });

  describe('Size Variants', () => {
    it('should apply small size styling', () => {
      const { container } = render(
        <SectionHeader title="Test" size="small" />
      );
      const title = screen.getByRole('heading', { level: 3 });
      expect(title.className).toMatch(/text-(base|lg)/);
    });

    it('should apply medium size styling (default)', () => {
      const { container } = render(<SectionHeader title="Test" />);
      const title = screen.getByRole('heading', { level: 3 });
      expect(title.className).toMatch(/text-(xl|2xl)/);
    });

    it('should apply large size styling', () => {
      const { container } = render(
        <SectionHeader title="Test" size="large" />
      );
      const title = screen.getByRole('heading', { level: 3 });
      expect(title.className).toMatch(/text-(2xl|3xl)/);
    });
  });

  describe('Accessibility', () => {
    it('should have semantic heading element', () => {
      render(<SectionHeader title="Personal Information" />);
      const heading = screen.getByRole('heading', { level: 3 });
      expect(heading.textContent).toContain('Personal Information');
    });

    it('should support custom aria-label', () => {
      const { container } = render(
        <SectionHeader title="Test" ariaLabel="Section: Test Information" />
      );
      const header = container.querySelector('[data-testid="section-header"]');
      expect(header).toHaveAttribute('aria-label', 'Section: Test Information');
    });

    it('should have proper contrast for readability', () => {
      const { container } = render(<SectionHeader title="Test" />);
      const title = screen.getByRole('heading', { level: 3 });
      // Should have white or high-contrast color
      expect(title.className).toMatch(/text-white/);
    });
  });

  describe('Layout Integration', () => {
    it('should work with icon and title side-by-side', () => {
      const { container } = render(
        <SectionHeader title="Academic Info" icon="📚" />
      );
      // Check for flex container inside header (title and icon container)
      const flexContainer = container.querySelector('[data-testid="section-header"] > div');
      expect(flexContainer!.className).toMatch(/flex/);
    });

    it('should work with icon, title, and description stacked', () => {
      const { container } = render(
        <SectionHeader
          title="Test Scores"
          icon="📊"
          description="Enter your standardized test results"
        />
      );
      const description = screen.getByText('Enter your standardized test results');
      expect(description).toBeInTheDocument();
    });

    it('should have proper spacing between elements', () => {
      const { container } = render(
        <SectionHeader
          title="Test"
          icon="🎓"
          description="Description text"
        />
      );
      const icon = container.querySelector('[data-testid="section-icon"]');
      expect(icon!.className).toMatch(/mr-/); // Right margin for spacing
    });
  });

  describe('Custom Styling', () => {
    it('should accept custom className', () => {
      const { container } = render(
        <SectionHeader title="Test" className="custom-class" />
      );
      const header = container.querySelector('[data-testid="section-header"]');
      expect(header!.className).toContain('custom-class');
    });

    it('should merge custom className with default styles', () => {
      const { container } = render(
        <SectionHeader title="Test" className="mt-8" />
      );
      const header = container.querySelector('[data-testid="section-header"]');
      expect(header!.className).toContain('mt-8');
      expect(header!.className).toMatch(/mb-/); // Still has default margin
    });
  });
});
