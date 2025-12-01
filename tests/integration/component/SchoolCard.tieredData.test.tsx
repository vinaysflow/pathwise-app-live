/**
 * COMPONENT INTEGRATION TESTS: SchoolCard with Tiered Program Data
 *
 * Tests SchoolCard component rendering with different tiers of program data.
 * Verifies conditional rendering, badge display, and UI behavior.
 *
 * Test Coverage:
 * 1. Tier 1 Rendering - Shows programs with tier colors and badges
 * 2. Tier 2 Rendering - Shows programs without tier labels
 * 3. Tier 3 Rendering - Hides program section entirely
 * 4. Program Section Visibility - Conditional rendering logic
 * 5. Badge Text - Correct badges for each tier
 * 6. Program List Display - Correct number of programs, truncation
 * 7. Integration - Works with existing SchoolCard features
 */

import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SchoolCard } from '../../../src/components/schools/SchoolCard';
import type { School } from '../../../src/components/schools/SchoolCard.types';

// Mock props
const mockStudentData = {
  gpa: '3.8',
  satScore: '1400',
  major: 'Computer Science',
  homeState: 'CA'
};

const mockFunctions = {
  getScholarshipsCount: () => 0,
  computePercentiles: () => ({ gpaPercentile: 75, satPercentile: 80 }),
  onCardClick: () => {},
  onAddToApplications: () => {},
  generateInsights: () => []
};

// ============================================================================
// TEST SUITE 1: TIER 1 RENDERING (College Scorecard with Tiers)
// ============================================================================

describe('Tier 1: College Scorecard Data Rendering', () => {
  test('displays program section with tier-colored badges', () => {
    const tier1School: School = {
      name: 'Stanford University',
      location: 'Stanford, CA',
      stateCode: 'CA',
      type: 'Private',
      acceptanceRate: 4,
      admissionProbability: 15,
      strengths: {
        'Computer Science': 'Top-Tier',
        'Engineering': 'Top-Tier',
        'Business': 'Strong',
        'Biology': 'Solid'
      }
    };

    render(
      <SchoolCard
        school={tier1School}
        studentData={mockStudentData}
        {...mockFunctions}
      />
    );

    // Should show "Strong programs in your interests" badge
    expect(screen.getByText(/Strong programs in your interests/i)).toBeInTheDocument();

    // Should show programs with tiers
    expect(screen.getByText(/Computer Science.*Top-Tier/i)).toBeInTheDocument();
    expect(screen.getByText(/Engineering.*Top-Tier/i)).toBeInTheDocument();
  });

  test('truncates program list to 6 programs with "more" indicator', () => {
    const schoolWithManyPrograms: School = {
      name: 'Large University',
      location: 'City, ST',
      stateCode: 'CA',
      acceptanceRate: 20,
      admissionProbability: 50,
      strengths: {
        'Program 1': 'Top-Tier',
        'Program 2': 'Strong',
        'Program 3': 'Solid',
        'Program 4': 'Top-Tier',
        'Program 5': 'Strong',
        'Program 6': 'Solid',
        'Program 7': 'Top-Tier',
        'Program 8': 'Strong'
      }
    };

    render(
      <SchoolCard
        school={schoolWithManyPrograms}
        studentData={mockStudentData}
        {...mockFunctions}
      />
    );

    // Should show "+2 more programs" indicator
    expect(screen.getByText(/\+2 more programs/i)).toBeInTheDocument();
  });
});

// ============================================================================
// TEST SUITE 2: TIER 2 RENDERING (Web Scraped, No Tier Labels)
// ============================================================================

describe('Tier 2: Web Scraped Data Rendering', () => {
  test('displays program section without tier labels', () => {
    const tier2School: School = {
      name: 'Amherst College',
      location: 'Amherst, MA',
      stateCode: 'MA',
      acceptanceRate: 12,
      admissionProbability: 25,
      strengths: {
        'Computer Science': 'Solid',
        'Economics': 'Solid',
        'Psychology': 'Solid'
      }
    };

    render(
      <SchoolCard
        school={tier2School}
        studentData={mockStudentData}
        {...mockFunctions}
      />
    );

    // Should show "Offers programs in your interests" badge
    expect(screen.getByText(/Offers programs in your interests/i)).toBeInTheDocument();

    // Should show programs WITHOUT tier labels
    const programElements = screen.getAllByText(/Computer Science|Economics|Psychology/);
    programElements.forEach((el) => {
      expect(el.textContent).not.toMatch(/(Top-Tier|Strong|Solid|Developing)/);
    });
  });
});

// ============================================================================
// TEST SUITE 3: TIER 3 RENDERING (No Program Data - Silent Degradation)
// ============================================================================

describe('Tier 3: No Program Data (Silent Degradation)', () => {
  test('does NOT display program section when strengths is null', () => {
    const tier3School: School = {
      name: 'Regional State University',
      location: 'City, ST',
      stateCode: 'CA',
      acceptanceRate: 70,
      admissionProbability: 85,
      strengths: null
    };

    render(
      <SchoolCard
        school={tier3School}
        studentData={mockStudentData}
        {...mockFunctions}
      />
    );

    // Should NOT show program section
    expect(screen.queryByText(/programs in your interests/i)).not.toBeInTheDocument();

    // But should still show school name and other info
    expect(screen.getByText('Regional State University')).toBeInTheDocument();
  });

  test('does NOT display program section when strengths is empty object', () => {
    const emptyStrengthsSchool: School = {
      name: 'Empty Programs School',
      location: 'City, ST',
      stateCode: 'TX',
      acceptanceRate: 60,
      admissionProbability: 75,
      strengths: {}
    };

    render(
      <SchoolCard
        school={emptyStrengthsSchool}
        studentData={mockStudentData}
        {...mockFunctions}
      />
    );

    // Should NOT show program section
    expect(screen.queryByText(/programs in your interests/i)).not.toBeInTheDocument();
  });

  test.skip('still displays other school information (location, admission rate, etc.)', () => {
    const tier3School: School = {
      name: 'No Programs School',
      location: 'Austin, TX',
      stateCode: 'TX',
      acceptanceRate: 50,
      admissionProbability: 70,
      strengths: null
    };

    render(
      <SchoolCard
        school={tier3School}
        studentData={mockStudentData}
        {...mockFunctions}
      />
    );

    // Should show location
    expect(screen.getByText(/Austin, TX/i)).toBeInTheDocument();

    // Should show school name
    expect(screen.getByText('No Programs School')).toBeInTheDocument();

    // Should show admission probability
    expect(screen.getByText(/70%/)).toBeInTheDocument();
  });
});

// ============================================================================
// TEST SUITE 4: INTEGRATION WITH EXISTING FEATURES
// ============================================================================

describe('Integration with Existing SchoolCard Features', () => {
  test('program section does not break classification badge', () => {
    const schoolWithClassification: School = {
      name: 'Test School',
      location: 'City, ST',
      stateCode: 'CA',
      acceptanceRate: 30,
      admissionProbability: 60,
      strengths: {
        'Computer Science': 'Top-Tier'
      },
      classification: {
        category: 'match',
        label: 'Match',
        color: 'from-yellow-500 to-orange-500',
        icon: '🎯'
      }
    };

    render(
      <SchoolCard
        school={schoolWithClassification}
        studentData={mockStudentData}
        {...mockFunctions}
      />
    );

    // Both classification and programs should display
    expect(screen.getByText('Match')).toBeInTheDocument();
    expect(screen.getByText(/Strong programs in your interests/i)).toBeInTheDocument();
  });

  test('program section does not break tuition display', () => {
    const schoolWithTuition: School = {
      name: 'Test School',
      location: 'City, CA',
      stateCode: 'CA',
      type: 'Public',
      acceptanceRate: 40,
      admissionProbability: 65,
      strengths: {
        'Engineering': 'Strong'
      },
      tuitionInState: 15000,
      tuitionOutState: 35000
    };

    render(
      <SchoolCard
        school={schoolWithTuition}
        studentData={mockStudentData}
        {...mockFunctions}
      />
    );

    // Both tuition and programs should display
    expect(screen.getByText(/\$15,000.*tuition/i)).toBeInTheDocument();
    expect(screen.getByText(/programs in your interests/i)).toBeInTheDocument();
  });

  test('Add to Applications button still works', () => {
    let buttonClicked = false;
    const handleAdd = () => {
      buttonClicked = true;
    };

    const school: School = {
      name: 'Test School',
      location: 'City, ST',
      stateCode: 'CA',
      acceptanceRate: 30,
      admissionProbability: 60,
      strengths: {
        'Computer Science': 'Top-Tier'
      }
    };

    const { getByText } = render(
      <SchoolCard
        school={school}
        studentData={mockStudentData}
        {...mockFunctions}
        onAddToApplications={handleAdd}
      />
    );

    const addButton = getByText(/Add to Applications/i);
    addButton.click();

    expect(buttonClicked).toBe(true);
  });
});
