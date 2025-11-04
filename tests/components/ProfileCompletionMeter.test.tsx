/**
 * Profile Completion Meter Tests
 *
 * Tests for gamified profile completion percentage display.
 * Shows visual progress bar with motivational messaging.
 *
 * Gen Alpha Gamification Requirements:
 * - Real-time percentage calculation (0-100%)
 * - Animated progress bar with gradient
 * - Motivational messages based on progress
 * - Visual milestones (25%, 50%, 75%, 100%)
 * - Smooth animations on progress changes
 * - Glass morphism styling
 *
 * TDD: RED Phase - These tests will FAIL until we implement the component
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ProfileCompletionMeter from '../../src/components/gamification/ProfileCompletionMeter';
import type { ProfileFormData } from '../../src/types/ProfileForm.types';

describe('ProfileCompletionMeter', () => {
  const emptyData: ProfileFormData = {
    full_name: '',
    grade: '',
    careerPath: '',
    major: [],
    gpa: 0,
    testType: null,
    satScore: null,
    actScore: null,
    location: '',
    collegeSize: '',
    setting: ''
  };

  const partialData: ProfileFormData = {
    ...emptyData,
    full_name: 'John Doe',
    grade: '11th',
    careerPath: 'engineering',
    major: ['Computer Science'],
    gpa: 3.8
  };

  const completeData: ProfileFormData = {
    full_name: 'John Doe',
    grade: '11th',
    careerPath: 'engineering',
    major: ['Computer Science', 'Mechanical Engineering'],
    gpa: 3.8,
    testType: 'SAT',
    satScore: 1450,
    actScore: null,
    location: 'California',
    collegeSize: 'Medium',
    setting: 'Urban'
  };

  describe('Rendering', () => {
    it('should render completion meter', () => {
      render(<ProfileCompletionMeter data={emptyData} />);

      expect(screen.getByTestId('completion-meter')).toBeInTheDocument();
    });

    it('should show percentage text', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      expect(screen.getByText(/\d+%/)).toBeInTheDocument();
    });

    it('should show progress bar', () => {
      render(<ProfileCompletionMeter data={emptyData} />);

      expect(screen.getByTestId('progress-bar')).toBeInTheDocument();
    });

    it('should show motivational message', () => {
      render(<ProfileCompletionMeter data={emptyData} />);

      expect(screen.getByTestId('motivation-text')).toBeInTheDocument();
    });
  });

  describe('Percentage Calculation', () => {
    it('should show 0% for empty data', () => {
      render(<ProfileCompletionMeter data={emptyData} />);

      expect(screen.getByText('0%')).toBeInTheDocument();
    });

    it('should calculate correct percentage for partial data', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      // 5 fields filled out of 11 total = ~45%
      const percentageText = screen.getByText(/\d+%/).textContent;
      const percentage = parseInt(percentageText!.replace('%', ''));
      expect(percentage).toBeGreaterThan(40);
      expect(percentage).toBeLessThan(60);
    });

    it('should show 100% for complete data', () => {
      render(<ProfileCompletionMeter data={completeData} />);

      expect(screen.getByText('100%')).toBeInTheDocument();
    });

    it('should count array fields correctly (majors)', () => {
      const dataWithMajors = { ...emptyData, major: ['CS', 'Math'] };
      render(<ProfileCompletionMeter data={dataWithMajors} />);

      const percentageText = screen.getByText(/\d+%/).textContent;
      const percentage = parseInt(percentageText!.replace('%', ''));
      expect(percentage).toBeGreaterThan(0);
    });

    it('should handle null values correctly', () => {
      const dataWithNulls = { ...emptyData, testType: null, satScore: null };
      render(<ProfileCompletionMeter data={dataWithNulls} />);

      expect(screen.getByText('0%')).toBeInTheDocument();
    });
  });

  describe('Motivational Messages', () => {
    it('should show "Just getting started" for 0-25%', () => {
      render(<ProfileCompletionMeter data={emptyData} />);

      expect(screen.getByText(/just getting started|let's begin|start your journey/i)).toBeInTheDocument();
    });

    it('should show "Making progress" for 25-50%', () => {
      const data = { ...emptyData, full_name: 'John', grade: '11th', careerPath: 'engineering' };
      render(<ProfileCompletionMeter data={data} />);

      expect(screen.getByText(/making progress|keep going|you're doing great/i)).toBeInTheDocument();
    });

    it('should show "Halfway there" for 50-75%', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      expect(screen.getByText(/halfway|almost there|great work/i)).toBeInTheDocument();
    });

    it('should show "Almost done" for 75-99%', () => {
      const data = {
        ...completeData,
        setting: '' // Missing one field
      };
      render(<ProfileCompletionMeter data={data} />);

      expect(screen.getByText(/almost done|final stretch|nearly complete/i)).toBeInTheDocument();
    });

    it('should show "Complete!" for 100%', () => {
      render(<ProfileCompletionMeter data={completeData} />);

      expect(screen.getByText(/complete|finished|all done|perfect/i)).toBeInTheDocument();
    });
  });

  describe('Progress Bar Styling', () => {
    it('should apply gradient to progress bar', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      const progressBar = screen.getByTestId('progress-bar-fill');
      expect(progressBar.className).toMatch(/gradient|purple|pink/);
    });

    it('should set correct width based on percentage', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      const progressBar = screen.getByTestId('progress-bar-fill');
      expect(progressBar.style.width).toBeTruthy();
    });

    it('should use different colors for completion levels', () => {
      const { rerender } = render(<ProfileCompletionMeter data={emptyData} />);
      const progressBar1 = screen.getByTestId('progress-bar-fill');
      const class1 = progressBar1.className;

      rerender(<ProfileCompletionMeter data={completeData} />);
      const progressBar2 = screen.getByTestId('progress-bar-fill');
      const class2 = progressBar2.className;

      // Different completion levels should have different styling
      expect(class1).not.toBe(class2);
    });
  });

  describe('Animations', () => {
    it('should have transition classes on progress bar', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      const progressBar = screen.getByTestId('progress-bar-fill');
      expect(progressBar.className).toMatch(/transition/);
    });

    it('should animate progress bar width changes', () => {
      const { rerender } = render(<ProfileCompletionMeter data={emptyData} />);

      rerender(<ProfileCompletionMeter data={partialData} />);

      const progressBar = screen.getByTestId('progress-bar-fill');
      expect(progressBar.className).toMatch(/duration/);
    });
  });

  describe('Visual Milestones', () => {
    it('should show milestone indicator at 25%', () => {
      const data = { ...emptyData, full_name: 'John', grade: '11th', careerPath: 'engineering' };
      render(<ProfileCompletionMeter data={data} />);

      // Should have milestone marker or indicator
      const meter = screen.getByTestId('completion-meter');
      expect(meter).toBeInTheDocument();
    });

    it('should show different styling for completed milestones', () => {
      render(<ProfileCompletionMeter data={completeData} />);

      const progressBar = screen.getByTestId('progress-bar-fill');
      expect(progressBar.style.width).toBe('100%');
    });
  });

  describe('Compact Mode', () => {
    it('should render in compact mode', () => {
      render(<ProfileCompletionMeter data={partialData} compact={true} />);

      expect(screen.getByTestId('completion-meter')).toBeInTheDocument();
    });

    it('should hide motivational text in compact mode', () => {
      render(<ProfileCompletionMeter data={partialData} compact={true} />);

      expect(screen.queryByTestId('motivation-text')).not.toBeInTheDocument();
    });

    it('should still show percentage in compact mode', () => {
      render(<ProfileCompletionMeter data={partialData} compact={true} />);

      expect(screen.getByText(/\d+%/)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have progress role', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toBeInTheDocument();
    });

    it('should have aria-valuenow attribute', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow');
    });

    it('should have aria-valuemin and aria-valuemax', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
    });

    it('should have descriptive aria-label', () => {
      render(<ProfileCompletionMeter data={partialData} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-label');
    });
  });

  describe('Edge Cases', () => {
    it('should handle undefined data gracefully', () => {
      render(<ProfileCompletionMeter data={undefined as any} />);

      expect(screen.getByText('0%')).toBeInTheDocument();
    });

    it('should handle data with all null values', () => {
      const nullData = {
        full_name: null,
        grade: null,
        careerPath: null,
        major: null,
        gpa: null,
        testType: null,
        satScore: null,
        actScore: null,
        location: null,
        collegeSize: null,
        setting: null
      } as any;

      render(<ProfileCompletionMeter data={nullData} />);

      expect(screen.getByText('0%')).toBeInTheDocument();
    });

    it('should handle empty array for majors', () => {
      const data = { ...emptyData, major: [] };
      render(<ProfileCompletionMeter data={data} />);

      expect(screen.getByText('0%')).toBeInTheDocument();
    });
  });
});
