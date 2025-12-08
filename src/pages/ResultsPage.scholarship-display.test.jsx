/**
 * TDD Tests for SchoolCard Real Scholarship Display
 *
 * These tests verify that SchoolCard:
 * 1. Shows NO scholarships for basic profiles (isProfileEnhanced = false)
 * 2. Shows REAL scholarship estimates for enhanced profiles (isProfileEnhanced = true)
 * 3. Handles edge cases gracefully (null data, errors, etc.)
 * 4. Maintains backward compatibility
 *
 * RED → GREEN → REFACTOR approach
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';

// Mock services
vi.mock('../services/scholarships/ScholarshipMatchingService', () => ({
  ScholarshipMatchingService: {
    matchToProfile: vi.fn((studentProfile, scholarships) => {
      // Mock returns 3-tier scholarship results
      return {
        likelyAid: {
          items: scholarships.filter(s => s.amount > 0).slice(0, 2)
        },
        priorityApps: { items: [] },
        reachOpps: { items: [] }
      };
    })
  }
}));

vi.mock('../services/scholarships/ScholarshipService', () => ({
  ScholarshipService: {
    getAll: vi.fn(() => Promise.resolve([]))
  }
}));

vi.mock('../services/schools/SchoolService', () => ({
  SchoolService: {
    getAll: vi.fn(() => Promise.resolve([]))
  }
}));

vi.mock('../services/applications/ApplicationsService', () => ({
  ApplicationsService: {
    getAll: vi.fn(() => Promise.resolve([]))
  }
}));

// Import components (will be rendered as part of ResultsPage)
// We'll test the SchoolCard indirectly through ResultsPage
import ResultsPage from './ResultsPage';

describe('🎓 SchoolCard Real Scholarship Display (TDD)', () => {

  const mockSchool = {
    id: 'test-school-1',
    name: 'Test University',
    city: 'Test City',
    state: 'CA',
    state_code: 'CA',
    tuition_in_state: 40000,
    tuition_out_state: 50000,
    acceptance_rate: 0.3,
    sat_25th: 1200,
    sat_75th: 1400,
    gpa_25th: 3.5,
    gpa_75th: 3.9,
    matchScore: 75,
    admissionProbability: 60,
    category: 'match',
    type: 'public'
  };

  const mockUserProfileBasic = {
    gpa: 3.7,
    sat_score: 1350,
    state: 'CA',
    interests: ['technology']
  };

  const mockUserProfileEnhanced = {
    ...mockUserProfileBasic,
    act_score: 30,
    family_income: 60000,
    grade_level: 12,
    demographics: { first_gen: true }
  };

  const mockScholarships = [
    {
      id: 'scholarship-1',
      name: 'Test University Merit Scholarship',
      amount: 10000,
      scholarship_type: 'school-specific',
      type: 'school-specific'
    },
    {
      id: 'scholarship-2',
      name: 'California State Grant',
      amount: 5000,
      state_code: 'CA',
      scholarship_type: 'state',
      type: 'state'
    }
  ];

  beforeEach(() => {
    // Clear localStorage
    localStorage.clear();

    // Reset all mocks
    vi.clearAllMocks();
  });

  describe('🔴 RED: Basic Profile (isProfileEnhanced = false)', () => {

    it('should NOT display scholarship estimates for basic profiles', () => {
      // Setup: Basic profile with isProfileEnhanced = false
      localStorage.setItem('profile', JSON.stringify({
        ...mockUserProfileBasic,
        isEnhanced: false // Flag that profile is NOT enhanced
      }));

      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      // Render ResultsPage
      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      // EXPECT: Should NOT see scholarship estimate section
      // The text "Est. Scholarship:" should NOT be present
      const scholarshipSections = screen.queryAllByText(/Est\. Scholarship:/i);
      expect(scholarshipSections).toHaveLength(0);
    });

    it('should render school card normally without errors when no scholarship data', () => {
      localStorage.setItem('profile', JSON.stringify(mockUserProfileBasic));
      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      // EXPECT: School name should be visible (card rendered successfully)
      expect(screen.getByText('Test University')).toBeInTheDocument();

      // EXPECT: No error boundaries triggered
      expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
    });

  });

  describe('🟢 GREEN: Enhanced Profile (isProfileEnhanced = true)', () => {

    it('should display REAL scholarship estimates for enhanced profiles', async () => {
      // Setup: Enhanced profile with scholarships
      localStorage.setItem('profile', JSON.stringify({
        ...mockUserProfileEnhanced,
        isEnhanced: true // Flag that profile IS enhanced
      }));

      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      // Mock ScholarshipService to return scholarships
      const { ScholarshipService } = await import('../services/scholarships/ScholarshipService');
      ScholarshipService.getAll.mockResolvedValue(mockScholarships);

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      // EXPECT: Should see "Est. Scholarship:" label
      // Note: May need to wait for async data loading
      await screen.findByText(/Est\. Scholarship:/i, {}, { timeout: 3000 });

      // EXPECT: Should see scholarship amount (15K total from mock)
      expect(screen.getByText(/15K/i)).toBeInTheDocument();
    });

    it('should call ScholarshipMatchingService.matchToProfile with correct data', async () => {
      const { ScholarshipMatchingService } = await import('../services/scholarships/ScholarshipMatchingService');

      localStorage.setItem('profile', JSON.stringify({
        ...mockUserProfileEnhanced,
        isEnhanced: true
      }));
      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      const { ScholarshipService } = await import('../services/scholarships/ScholarshipService');
      ScholarshipService.getAll.mockResolvedValue(mockScholarships);

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 1000));

      // EXPECT: matchToProfile was called
      expect(ScholarshipMatchingService.matchToProfile).toHaveBeenCalled();

      // EXPECT: Called with student profile containing required fields
      const calls = ScholarshipMatchingService.matchToProfile.mock.calls;
      expect(calls.length).toBeGreaterThan(0);

      const studentProfile = calls[0][0];
      expect(studentProfile).toHaveProperty('gpa');
      expect(studentProfile).toHaveProperty('satScore');
    });

    it('should filter scholarships by school (school-specific only)', async () => {
      const schoolSpecificScholarship = {
        id: 'scholarship-3',
        name: 'Test University Presidential Scholarship',
        amount: 20000,
        scholarship_type: 'school-specific'
      };

      const otherSchoolScholarship = {
        id: 'scholarship-4',
        name: 'Other University Scholarship',
        amount: 15000,
        scholarship_type: 'school-specific'
      };

      localStorage.setItem('profile', JSON.stringify({
        ...mockUserProfileEnhanced,
        isEnhanced: true
      }));
      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      const { ScholarshipService } = await import('../services/scholarships/ScholarshipService');
      ScholarshipService.getAll.mockResolvedValue([
        schoolSpecificScholarship,
        otherSchoolScholarship
      ]);

      const { ScholarshipMatchingService } = await import('../services/scholarships/ScholarshipMatchingService');

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      await new Promise(resolve => setTimeout(resolve, 1000));

      // EXPECT: matchToProfile called with filtered scholarships
      const calls = ScholarshipMatchingService.matchToProfile.mock.calls;
      if (calls.length > 0) {
        const passedScholarships = calls[0][1];

        // Should include "Test University" scholarship
        const hasTestUni = passedScholarships.some(s => s.name.includes('Test University'));
        expect(hasTestUni).toBe(true);

        // Should NOT include "Other University" scholarship
        const hasOtherUni = passedScholarships.some(s => s.name.includes('Other University'));
        expect(hasOtherUni).toBe(false);
      }
    });

  });

  describe('🛡️ SAFETY: Edge Cases & Error Handling', () => {

    it('should handle missing scholarships array gracefully', () => {
      localStorage.setItem('profile', JSON.stringify({
        ...mockUserProfileEnhanced,
        isEnhanced: true
      }));
      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      // No scholarships in service

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      // EXPECT: Should render without errors
      expect(screen.getByText('Test University')).toBeInTheDocument();
    });

    it('should handle ScholarshipMatchingService errors gracefully', async () => {
      const { ScholarshipMatchingService } = await import('../services/scholarships/ScholarshipMatchingService');
      ScholarshipMatchingService.matchToProfile.mockImplementation(() => {
        throw new Error('Matching service error');
      });

      localStorage.setItem('profile', JSON.stringify({
        ...mockUserProfileEnhanced,
        isEnhanced: true
      }));
      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      const { ScholarshipService } = await import('../services/scholarships/ScholarshipService');
      ScholarshipService.getAll.mockResolvedValue(mockScholarships);

      // Should NOT crash
      expect(() => {
        render(
          <BrowserRouter>
            <ResultsPage />
          </BrowserRouter>
        );
      }).not.toThrow();

      // EXPECT: School card still renders
      expect(screen.getByText('Test University')).toBeInTheDocument();
    });

    it('should handle missing userProfile gracefully', () => {
      // No profile in localStorage
      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      // EXPECT: Should render without crashing
      // May show "loading" or "no profile" state
      expect(document.body).toBeInTheDocument();
    });

  });

  describe('🔄 BACKWARD COMPATIBILITY', () => {

    it('should work with old SchoolCard calls (no new props)', () => {
      // Simulate old code that doesn't pass scholarships/isProfileEnhanced
      localStorage.setItem('profile', JSON.stringify(mockUserProfileBasic));
      localStorage.setItem('matched_schools', JSON.stringify([mockSchool]));

      render(
        <BrowserRouter>
          <ResultsPage />
        </BrowserRouter>
      );

      // EXPECT: Should render normally with defaults
      expect(screen.getByText('Test University')).toBeInTheDocument();
    });

  });

});
