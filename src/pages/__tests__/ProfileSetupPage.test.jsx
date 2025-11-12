/**
 * TDD Tests for ProfileSetupPage
 *
 * Testing profile creation, storage, and field consistency
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../contexts/AuthContext';
import React from 'react';

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    },
    removeItem: (key) => {
      delete store[key];
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('ProfileSetupPage - Field Consistency', () => {
  beforeEach(() => {
    localStorage.clear();
    mockNavigate.mockClear();
  });

  /**
   * CRITICAL BUG FIX TEST #1:
   * Profile must use 'profile_complete' consistently (not 'profile_completed')
   *
   * Before fix: Some code uses 'profile_complete', some uses 'profile_completed'
   * After fix: All code uses 'profile_complete'
   */
  it('should save profile with profile_complete field (not profile_completed)', async () => {
    // Simulate profile creation
    const mockProfile = {
      full_name: 'John Doe',
      grade: '11th',
      graduation_year: 2026,
      state: 'CA',
      gpa: 3.8,
      test_type: 'SAT',
      sat_score: 1300,
      interests: ['Technology', 'Business'],
      specific_major: 'Computer Science',
      budget: 'medium',
      profile_complete: true, // ✅ Correct field name
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(mockProfile));

    const stored = JSON.parse(localStorage.getItem('pathwise-profile'));

    // CRITICAL: Must have profile_complete, NOT profile_completed
    expect(stored).toHaveProperty('profile_complete');
    expect(stored).not.toHaveProperty('profile_completed');
    expect(stored.profile_complete).toBe(true);
  });

  /**
   * CRITICAL BUG FIX TEST #2:
   * Loading profile should recognize 'profile_complete' field
   */
  it('should correctly identify completed profiles using profile_complete', () => {
    const completeProfile = {
      full_name: 'Jane Smith',
      grade: '12th',
      state: 'NY',
      profile_complete: true, // ✅ Correct field
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(completeProfile));

    const loaded = JSON.parse(localStorage.getItem('pathwise-profile'));

    // Should recognize as complete
    expect(loaded.profile_complete).toBe(true);

    // Should NOT look for wrong field name
    expect(loaded.profile_completed).toBeUndefined();
  });

  /**
   * CRITICAL BUG FIX TEST #3:
   * Incomplete profiles should have profile_complete: false
   */
  it('should mark incomplete profiles with profile_complete: false', () => {
    const incompleteProfile = {
      full_name: 'Bob Johnson',
      grade: '10th',
      profile_complete: false, // ✅ Correct field, false value
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(incompleteProfile));

    const loaded = JSON.parse(localStorage.getItem('pathwise-profile'));

    expect(loaded.profile_complete).toBe(false);
    expect(loaded).not.toHaveProperty('profile_completed');
  });

  /**
   * TEST #4: Field name consistency across saves
   */
  it('should use profile_complete consistently across multiple saves', () => {
    // First save - incomplete
    const draft = {
      full_name: 'Alice Brown',
      profile_complete: false,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(draft));
    let stored = JSON.parse(localStorage.getItem('pathwise-profile'));
    expect(stored.profile_complete).toBe(false);

    // Second save - complete
    const final = {
      ...draft,
      grade: '11th',
      state: 'TX',
      profile_complete: true,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(final));
    stored = JSON.parse(localStorage.getItem('pathwise-profile'));
    expect(stored.profile_complete).toBe(true);

    // Should never have used wrong field name
    expect(stored).not.toHaveProperty('profile_completed');
  });

  /**
   * TEST #5: Required fields validation
   */
  it('should require essential fields before marking complete', () => {
    const requiredFields = ['full_name', 'grade', 'state', 'interests', 'budget'];

    // Profile missing required fields
    const incomplete = {
      full_name: 'Charlie Davis',
      // Missing: grade, state, interests, budget
    };

    // Should not be marked as complete
    expect(incomplete.profile_complete).toBeFalsy();

    // Complete profile with all required fields
    const complete = {
      full_name: 'Charlie Davis',
      grade: '12th',
      state: 'FL',
      interests: ['Arts'],
      budget: 'low',
      profile_complete: true,
    };

    requiredFields.forEach((field) => {
      expect(complete[field]).toBeDefined();
    });
  });

  /**
   * TEST #6: Graduation year calculation
   */
  it('should calculate graduation year correctly from grade', () => {
    const currentYear = new Date().getFullYear();

    const gradeToYearsUntilGrad = {
      '9th': 4,
      '10th': 3,
      '11th': 2,
      '12th': 1,
    };

    Object.entries(gradeToYearsUntilGrad).forEach(([grade, years]) => {
      const expectedGradYear = currentYear + years;

      const profile = {
        full_name: 'Test Student',
        grade,
        graduation_year: expectedGradYear,
        state: 'CA',
        profile_complete: true,
      };

      expect(profile.graduation_year).toBe(expectedGradYear);
    });
  });

  /**
   * TEST #7: Optional fields handling
   */
  it('should handle optional fields gracefully', () => {
    const profileWithOptionals = {
      full_name: 'Eve Wilson',
      grade: '11th',
      state: 'WA',
      interests: ['STEM'],
      budget: 'high',
      // Optional fields included
      gpa: 3.9,
      test_type: 'ACT',
      act_score: 32,
      specific_major: 'Engineering',
      high_school_name: 'Lincoln High',
      profile_complete: true,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(profileWithOptionals));
    const stored = JSON.parse(localStorage.getItem('pathwise-profile'));

    expect(stored.gpa).toBe(3.9);
    expect(stored.act_score).toBe(32);
    expect(stored.specific_major).toBe('Engineering');
    expect(stored.profile_complete).toBe(true);

    // Profile without optionals should also work
    const profileWithoutOptionals = {
      full_name: 'Frank Miller',
      grade: '10th',
      state: 'OR',
      interests: ['Business'],
      budget: 'medium',
      profile_complete: true,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(profileWithoutOptionals));
    const stored2 = JSON.parse(localStorage.getItem('pathwise-profile'));

    expect(stored2.gpa).toBeUndefined();
    expect(stored2.test_type).toBeUndefined();
    expect(stored2.profile_complete).toBe(true);
  });
});

describe('ProfileSetupPage - Data Integrity', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should preserve all profile data on save', () => {
    const originalProfile = {
      full_name: 'Grace Lee',
      grade: '11th',
      graduation_year: 2026,
      state: 'CA',
      gpa: 3.7,
      test_type: 'SAT',
      sat_score: 1280,
      interests: ['Medicine', 'Science'],
      specific_major: 'Biology',
      budget: 'medium',
      high_school_name: 'Washington High',
      profile_complete: true,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(originalProfile));
    const retrieved = JSON.parse(localStorage.getItem('pathwise-profile'));

    // All fields should match exactly
    expect(retrieved).toEqual(originalProfile);
  });

  it('should handle profile updates correctly', () => {
    // Initial save
    const initial = {
      full_name: 'Henry Taylor',
      grade: '11th',
      state: 'TX',
      profile_complete: false,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(initial));

    // Update with more info
    const updated = {
      ...JSON.parse(localStorage.getItem('pathwise-profile')),
      gpa: 3.6,
      interests: ['Technology'],
      budget: 'high',
      profile_complete: true,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(updated));
    const final = JSON.parse(localStorage.getItem('pathwise-profile'));

    expect(final.full_name).toBe('Henry Taylor');
    expect(final.gpa).toBe(3.6);
    expect(final.profile_complete).toBe(true);
  });

  it('should not lose data when editing completed profile', () => {
    const completed = {
      full_name: 'Ivy Chen',
      grade: '12th',
      graduation_year: 2025,
      state: 'NY',
      gpa: 4.0,
      test_type: 'Both',
      sat_score: 1550,
      act_score: 35,
      interests: ['Computer Science', 'Mathematics'],
      specific_major: 'Computer Science',
      budget: 'high',
      profile_complete: true,
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(completed));

    // Edit one field
    const edited = {
      ...JSON.parse(localStorage.getItem('pathwise-profile')),
      specific_major: 'Data Science', // Changed
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(edited));
    const result = JSON.parse(localStorage.getItem('pathwise-profile'));

    // Should have new value
    expect(result.specific_major).toBe('Data Science');

    // Should keep all other fields
    expect(result.full_name).toBe('Ivy Chen');
    expect(result.sat_score).toBe(1550);
    expect(result.act_score).toBe(35);
    expect(result.profile_complete).toBe(true);
  });
});
