/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import GradeAwareRoadmap from '../GradeAwareRoadmap';
import type { ValidationResult } from '../../../types/ValidationResult.types';
import type { School } from '../../../types/School.types';

const mockResults: ValidationResult[] = [
  {
    school: { name: 'Stanford', location: 'Stanford, CA' } as School,
    major: 'Engineering',
    classification: 'match',
    message: {
      headline: 'Stanford is a MATCH',
      subtext: 'You are on track',
      tone: 'strategic',
      showAlternatives: false,
      emphasizeTimeline: false,
    },
    gaps: { overall: { readiness: 70, confidence: 'high' } },
    alternatives: [],
    firstAction: {
      id: 'action-1',
      title: 'Focus on academics',
      description: 'Keep up your GPA',
      category: 'academic',
      priority: 'high',
    },
    actionPlan: {
      milestones: [],
      timeline: { start: '2026-01-01', end: '2026-12-31' },
    },
  },
];

describe('GradeAwareRoadmap', () => {
  const mockOnSave = vi.fn();
  const mockOnBack = vi.fn();

  describe('9th grade', () => {
    it('should render FourYearJourney view', () => {
      render(
        <GradeAwareRoadmap
          results={mockResults}
          grade="9th"
          country="US"
          onSave={mockOnSave}
          onBack={mockOnBack}
        />
      );

      expect(screen.getByText(/4-Year Journey/i)).toBeInTheDocument();
      expect(screen.getByText(/Freshman Year/i)).toBeInTheDocument();
      expect(screen.getByText(/Sophomore Year/i)).toBeInTheDocument();
    });
  });

  describe('10th grade', () => {
    it('should render BuildingFoundation view', () => {
      render(
        <GradeAwareRoadmap
          results={mockResults}
          grade="10th"
          country="US"
          onSave={mockOnSave}
          onBack={mockOnBack}
        />
      );

      expect(screen.getByText(/Building Your Foundation/i)).toBeInTheDocument();
      expect(screen.getByText(/This Year's Priority Actions/i)).toBeInTheDocument();
    });
  });

  describe('11th grade', () => {
    it('should render ApplicationRoadmap view', () => {
      render(
        <GradeAwareRoadmap
          results={mockResults}
          grade="11th"
          country="US"
          onSave={mockOnSave}
          onBack={mockOnBack}
        />
      );

      expect(screen.getByRole('heading', { name: /Roadmap/i })).toBeInTheDocument();
      expect(screen.getByText(/Key Deadlines/i)).toBeInTheDocument();
    });

    it('should show India-specific timeline for Indian students', () => {
      render(
        <GradeAwareRoadmap
          results={mockResults}
          grade="11th"
          country="India"
          onSave={mockOnSave}
          onBack={mockOnBack}
        />
      );

      expect(screen.getByText(/India-Specific Timeline/i)).toBeInTheDocument();
      expect(screen.getByText(/TOEFL/i)).toBeInTheDocument();
      expect(screen.getByText(/credential evaluation/i)).toBeInTheDocument();
    });
  });
});
