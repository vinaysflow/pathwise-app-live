/**
 * @vitest-environment jsdom
 */

import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import ValidationStep from '../ValidationStep';
import type { ValidationResult } from '../../../types/ValidationResult.types';
import type { School } from '../../../types/School.types';

const mockSchool = {
  id: '166027',
  name: 'MIT',
  location: 'Cambridge, MA',
} as School;

const mockAlternative = {
  id: '139959',
  name: 'Georgia Tech',
  location: 'Atlanta, GA',
} as School;

const mockReachResult: ValidationResult = {
  school: mockSchool,
  major: 'Computer Science',
  classification: 'reach',
  message: {
    headline: 'MIT is a REACH',
    subtext: 'Competitive admission',
    tone: 'strategic',
    showAlternatives: true,
    emphasizeTimeline: false,
  },
  gaps: {
    academic: { gpaGap: 0.3, satGap: 150, targetGpa: 3.9, targetSat: 1500 },
    overall: { readiness: 45, confidence: 'medium' },
  },
  alternatives: [mockAlternative],
  firstAction: {
    id: 'action-1',
    title: 'Boost GPA',
    description: 'Focus on core classes to raise GPA',
    category: 'academic',
    priority: 'high',
  },
};

describe('ValidationStep', () => {
  it('should display REACH badge for reach schools', () => {
    render(
      <ValidationStep
        results={[mockReachResult]}
        grade="11th"
        country="US"
        loading={false}
        onContinue={() => {}}
        onChangeGoal={() => {}}
      />
    );
    expect(screen.getByText('REACH')).toBeInTheDocument();
  });

  it('should display alternatives for reach schools', () => {
    render(
      <ValidationStep
        results={[mockReachResult]}
        grade="11th"
        country="US"
        loading={false}
        onContinue={() => {}}
        onChangeGoal={() => {}}
      />
    );
    expect(screen.getByText('Georgia Tech')).toBeInTheDocument();
  });

  it('should display gap analysis', () => {
    render(
      <ValidationStep
        results={[mockReachResult]}
        grade="11th"
        country="US"
        loading={false}
        onContinue={() => {}}
        onChangeGoal={() => {}}
      />
    );
    const gapsHeading = screen.getByText(/Your Profile vs\. Requirements/i);
    const gapsSection = gapsHeading.closest('div');
    expect(gapsSection).toBeTruthy();
    if (gapsSection) {
      expect(within(gapsSection).getByText('GPA')).toBeInTheDocument();
      expect(within(gapsSection).getByText('SAT')).toBeInTheDocument();
    }
  });

  describe('India student', () => {
    const indiaResult: ValidationResult = {
      ...mockReachResult,
      india: {
        boardSystem: 'CBSE',
        gpaConversionConfidence: 'medium',
        convertedGPA: 3.6,
        originalPercentage: 85,
        toeflRequired: true,
        toeflMinimum: 100,
        currentToeflScore: 90,
        toeflGap: 10,
        estimatedTotalCost: 240000,
        estimatedYearlyCost: 60000,
        financialAidAvailable: false,
        needBlindForInternational: false,
        meetsFullNeed: false,
        documentsNeeded: ['WES credential evaluation'],
        documentsCompleted: [],
        internationalAcceptanceRate: 0.05,
        internationalStudentPercent: 0.12,
        requiresCredentialEvaluation: true,
        acceptedCredentialServices: ['WES', 'ECE'],
        internationalFriendlyScore: 6,
        visaTimelineCompatible: true,
        recommendedApplicationRound: 'regular',
        interviewRequired: false,
        additionalEssaysRequired: false,
        cssProfileRequired: false,
      },
    };

    it('should display TOEFL requirements', () => {
      render(
        <ValidationStep
          results={[indiaResult]}
          grade="11th"
          country="India"
          loading={false}
          onContinue={() => {}}
          onChangeGoal={() => {}}
        />
      );
      expect(screen.getByText(/TOEFL/i)).toBeInTheDocument();
    });

    it('should display required documents', () => {
      render(
        <ValidationStep
          results={[indiaResult]}
          grade="11th"
          country="India"
          loading={false}
          onContinue={() => {}}
          onChangeGoal={() => {}}
        />
      );
      expect(screen.getByText(/credential evaluation/i)).toBeInTheDocument();
    });
  });
});
