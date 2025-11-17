/**
 * SchoolRecommendationCard Tests (TDD)
 *
 * Comprehensive unit tests for school recommendation card component.
 * Written BEFORE implementation following TDD principles.
 */

import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SchoolRecommendationCard from '../SchoolRecommendationCard';

// ============================================================================
// Test Data Fixtures
// ============================================================================

const mockSafetySchool = {
  id: 'school-1',
  name: 'University of Arizona',
  location: 'Tucson, AZ',
  acceptanceRate: 87,
  classification: {
    label: 'Safety',
    category: 'safety',
    chance: 94,
    color: 'from-green-500 to-emerald-500',
    icon: '',
  },
  timeToAdd: 15,
  balanceImpact: 20,
  fitReasons: [
    'Your GPA (3.80) is above their 75th percentile',
    'Your SAT (1400) is in their top 25%',
  ],
  hasCommonApp: true,
  supplementCount: 0,
  supplementWordCount: 0,
  alreadyApplied: false,
};

const mockMatchSchool = {
  id: 'school-2',
  name: 'Penn State University',
  location: 'University Park, PA',
  acceptanceRate: 55,
  classification: {
    label: 'Match',
    category: 'match',
    chance: 72,
    color: 'from-blue-500 to-cyan-500',
    icon: '<�',
  },
  timeToAdd: 45,
  balanceImpact: 10,
  fitReasons: [
    'Your GPA matches their typical admitted student',
    'Strong Engineering program',
  ],
  hasCommonApp: true,
  supplementCount: 1,
  supplementWordCount: 250,
  alreadyApplied: false,
};

// ============================================================================
// Rendering Tests
// ============================================================================

describe('SchoolRecommendationCard - Rendering', () => {
  test('renders school name', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText('University of Arizona')).toBeInTheDocument();
  });

  test('renders school location', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText('Tucson, AZ')).toBeInTheDocument();
  });

  test('renders classification icon', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText('')).toBeInTheDocument();
  });

  test('renders admission chance percentage', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText(/94% match/i)).toBeInTheDocument();
  });

  test('renders time to add', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText(/15 min to add/i)).toBeInTheDocument();
  });

  test('renders balance impact points', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText(/\+20 points/i)).toBeInTheDocument();
  });

  test('renders fit reasons', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText(/Your GPA.*is above their 75th percentile/i)).toBeInTheDocument();
    expect(screen.getByText(/Your SAT.*is in their top 25%/i)).toBeInTheDocument();
  });

  test('renders Add to Applications button', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText(/add to applications/i)).toBeInTheDocument();
  });
});

// ============================================================================
// Category-Specific Styling Tests
// ============================================================================

describe('SchoolRecommendationCard - Styling', () => {
  test('applies safety category border color', () => {
    const { container } = render(<SchoolRecommendationCard school={mockSafetySchool} category="safety" />);
    const card = container.firstChild;
    expect(card).toHaveClass('border-green-500/30');
  });

  test('applies match category border color', () => {
    const { container } = render(<SchoolRecommendationCard school={mockMatchSchool} category="match" />);
    const card = container.firstChild;
    expect(card).toHaveClass('border-blue-500/30');
  });

  test('applies glass morphism styling', () => {
    const { container } = render(<SchoolRecommendationCard school={mockSafetySchool} />);
    const card = container.firstChild;
    expect(card).toHaveClass('glass');
  });

  test('uses rounded corners', () => {
    const { container } = render(<SchoolRecommendationCard school={mockSafetySchool} />);
    const card = container.firstChild;
    expect(card).toHaveClass('rounded-lg');
  });
});

// ============================================================================
// Fit Reasons Display Tests
// ============================================================================

describe('SchoolRecommendationCard - Fit Reasons', () => {
  test('displays all fit reasons when available', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getAllByText(//i).length).toBeGreaterThanOrEqual(2);
  });

  test('limits fit reasons to 2 when more are available', () => {
    const schoolWithManyReasons = {
      ...mockSafetySchool,
      fitReasons: [
        'Reason 1',
        'Reason 2',
        'Reason 3',
        'Reason 4',
      ],
    };
    const { container } = render(<SchoolRecommendationCard school={schoolWithManyReasons} />);
    const reasons = container.querySelectorAll('.fit-reason, [class*="reason"]');
    expect(reasons.length).toBeLessThanOrEqual(2);
  });

  test('handles empty fit reasons gracefully', () => {
    const schoolNoReasons = { ...mockSafetySchool, fitReasons: [] };
    render(<SchoolRecommendationCard school={schoolNoReasons} />);
    expect(screen.getByText('University of Arizona')).toBeInTheDocument();
  });
});

// ============================================================================
// Application Supplement Info Tests
// ============================================================================

describe('SchoolRecommendationCard - Supplement Info', () => {
  test('shows Common App only message when no supplement', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByText(/common app only/i)).toBeInTheDocument();
  });

  test('shows supplement info when supplement exists', () => {
    render(<SchoolRecommendationCard school={mockMatchSchool} />);
    expect(screen.getByText(/1.*supplement/i)).toBeInTheDocument();
  });

  test('displays supplement word count', () => {
    render(<SchoolRecommendationCard school={mockMatchSchool} />);
    expect(screen.getByText(/250.*word/i)).toBeInTheDocument();
  });

  test('handles non-Common App schools', () => {
    const nonCommonApp = { ...mockSafetySchool, hasCommonApp: false };
    render(<SchoolRecommendationCard school={nonCommonApp} />);
    expect(screen.getByText(/separate application/i)).toBeInTheDocument();
  });
});

// ============================================================================
// Interaction Tests
// ============================================================================

describe('SchoolRecommendationCard - Interactions', () => {
  test('calls onAdd when button clicked', () => {
    const mockOnAdd = vi.fn();
    render(<SchoolRecommendationCard school={mockSafetySchool} onAdd={mockOnAdd} />);

    const button = screen.getByText(/add to applications/i);
    fireEvent.click(button);

    expect(mockOnAdd).toHaveBeenCalledTimes(1);
    expect(mockOnAdd).toHaveBeenCalledWith(mockSafetySchool);
  });

  test('button hover effect works', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    const button = screen.getByText(/add to applications/i);
    expect(button).toHaveClass('hover:bg-white/20');
  });

  test('entire card is not clickable by default', () => {
    const { container } = render(<SchoolRecommendationCard school={mockSafetySchool} />);
    const card = container.firstChild;
    expect(card.tagName).not.toBe('BUTTON');
  });
});

// ============================================================================
// Edge Cases Tests
// ============================================================================

describe('SchoolRecommendationCard - Edge Cases', () => {
  test('handles missing location gracefully', () => {
    const schoolNoLocation = { ...mockSafetySchool, location: undefined };
    render(<SchoolRecommendationCard school={schoolNoLocation} />);
    expect(screen.getByText('University of Arizona')).toBeInTheDocument();
  });

  test('handles 0 balance impact', () => {
    const schoolNoImpact = { ...mockSafetySchool, balanceImpact: 0 };
    render(<SchoolRecommendationCard school={schoolNoImpact} />);
    expect(screen.getByText(/\+0 points/i)).toBeInTheDocument();
  });

  test('handles very long school names', () => {
    const longName = { ...mockSafetySchool, name: 'University of Arizona College of Engineering and Applied Sciences' };
    render(<SchoolRecommendationCard school={longName} />);
    expect(screen.getByText(/University of Arizona/i)).toBeInTheDocument();
  });

  test('handles missing classification icon', () => {
    const noIcon = {
      ...mockSafetySchool,
      classification: { ...mockSafetySchool.classification, icon: undefined }
    };
    render(<SchoolRecommendationCard school={noIcon} />);
    expect(screen.getByText('University of Arizona')).toBeInTheDocument();
  });
});

// ============================================================================
// Accessibility Tests
// ============================================================================

describe('SchoolRecommendationCard - Accessibility', () => {
  test('button has accessible name', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    const button = screen.getByText(/add to applications/i);
    expect(button).toBeInTheDocument();
    expect(button.tagName).toBe('BUTTON');
  });

  test('school name is in heading', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(screen.getByRole('heading', { name: /university of arizona/i })).toBeInTheDocument();
  });

  test('has proper semantic structure', () => {
    const { container } = render(<SchoolRecommendationCard school={mockSafetySchool} />);
    expect(container.querySelector('h4')).toBeInTheDocument();
  });

  test('color is not sole indicator of category', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} />);
    // Icon + text label provide non-color indicators
    expect(screen.getByText('')).toBeInTheDocument();
  });
});

// ============================================================================
// PropTypes/Validation Tests
// ============================================================================

describe('SchoolRecommendationCard - Props Validation', () => {
  test('renders with minimal required props', () => {
    const minimalSchool = {
      id: 'test',
      name: 'Test School',
      classification: {
        category: 'safety',
        chance: 90,
      },
      timeToAdd: 15,
      balanceImpact: 10,
      fitReasons: [],
    };
    render(<SchoolRecommendationCard school={minimalSchool} />);
    expect(screen.getByText('Test School')).toBeInTheDocument();
  });

  test('does not crash with null onAdd', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} onAdd={null} />);
    const button = screen.getByText(/add to applications/i);
    fireEvent.click(button); // Should not crash
  });
});

// ============================================================================
// Integration Tests
// ============================================================================

describe('SchoolRecommendationCard - Integration', () => {
  test('displays complete recommendation card', () => {
    render(<SchoolRecommendationCard school={mockSafetySchool} category="safety" />);

    // Check all major elements are present
    expect(screen.getByText('University of Arizona')).toBeInTheDocument();
    expect(screen.getByText('Tucson, AZ')).toBeInTheDocument();
    expect(screen.getByText(/94% match/i)).toBeInTheDocument();
    expect(screen.getByText(/15 min to add/i)).toBeInTheDocument();
    expect(screen.getByText(/\+20 points/i)).toBeInTheDocument();
    expect(screen.getByText(/add to applications/i)).toBeInTheDocument();
  });

  test('works with different category types', () => {
    const { rerender } = render(<SchoolRecommendationCard school={mockSafetySchool} category="safety" />);
    expect(screen.getByText('University of Arizona')).toBeInTheDocument();

    rerender(<SchoolRecommendationCard school={mockMatchSchool} category="match" />);
    expect(screen.getByText('Penn State University')).toBeInTheDocument();
  });
});
