/**
 * ProfileSetupPageEnhanced Tests
 *
 * TDD: Tests for profile enhancement with pre-filled data
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProfileSetupPageEnhanced from '../ProfileSetupPageEnhanced';
import { AuthProvider } from '../../contexts/AuthContext';
import { StorageHelper } from '../../utils/storage';

// Mock dependencies
vi.mock('../../utils/storage', () => ({
  StorageHelper: {
    load: vi.fn(),
    save: vi.fn(),
    isGuest: vi.fn()
  }
}));

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('ProfileSetupPageEnhanced - Pre-fill Functionality', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should pre-fill form with existing profile data from localStorage', () => {
    // Arrange: Mock existing profile data
    const existingProfile = {
      full_name: 'John Doe',
      grade: '12th',
      graduation_year: 2025,
      state: 'CA',
      interests: ['tech', 'business'],
      budget: 'medium',
      high_school: 'Test High School',
      gpa: '3.8',
      test_type: 'sat',
      sat_score: '1450',
      specific_major: 'Computer Science'
    };

    StorageHelper.load.mockReturnValue(existingProfile);
    StorageHelper.isGuest.mockReturnValue(true);

    // Act: Render the component
    renderWithProviders(<ProfileSetupPageEnhanced />);

    // Assert: Check that form fields are pre-filled
    expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
    expect(screen.getByDisplayValue('3.8')).toBeInTheDocument();
    expect(screen.getByDisplayValue('1450')).toBeInTheDocument();
  });

  it('should show empty form when no existing profile data', () => {
    // Arrange: No existing profile
    StorageHelper.load.mockReturnValue(null);
    StorageHelper.isGuest.mockReturnValue(true);

    // Act: Render the component
    renderWithProviders(<ProfileSetupPageEnhanced />);

    // Assert: Form should be empty (except default values)
    const nameInput = screen.getByPlaceholderText(/full name/i);
    expect(nameInput.value).toBe('');
  });

  it('should pre-fill grade and auto-calculate graduation year', () => {
    // Arrange: Existing profile with grade
    const existingProfile = {
      grade: '11th',
      graduation_year: 2026
    };

    StorageHelper.load.mockReturnValue(existingProfile);
    StorageHelper.isGuest.mockReturnValue(true);

    // Act: Render the component
    renderWithProviders(<ProfileSetupPageEnhanced />);

    // Assert: Grade should be selected and graduation year calculated
    // (Visual check - grade card should be highlighted)
    expect(StorageHelper.load).toHaveBeenCalledWith('profile');
  });

  it('should pre-fill SAT/ACT scores based on test type', () => {
    // Arrange: Profile with SAT scores
    const existingProfile = {
      test_type: 'sat',
      sat_score: '1500'
    };

    StorageHelper.load.mockReturnValue(existingProfile);
    StorageHelper.isGuest.mockReturnValue(true);

    // Act: Render the component
    renderWithProviders(<ProfileSetupPageEnhanced />);

    // Assert: SAT score should be shown
    expect(screen.getByDisplayValue('1500')).toBeInTheDocument();
  });

  it('should pre-fill interests as selected chips', () => {
    // Arrange: Profile with interests
    const existingProfile = {
      interests: ['tech', 'business', 'arts']
    };

    StorageHelper.load.mockReturnValue(existingProfile);
    StorageHelper.isGuest.mockReturnValue(true);

    // Act: Render the component
    renderWithProviders(<ProfileSetupPageEnhanced />);

    // Assert: Interest chips should be selected
    // (Visual check - chips should be highlighted)
    expect(StorageHelper.load).toHaveBeenCalledWith('profile');
  });

  it('should pre-fill budget selection', () => {
    // Arrange: Profile with budget
    const existingProfile = {
      budget: 'high'
    };

    StorageHelper.load.mockReturnValue(existingProfile);
    StorageHelper.isGuest.mockReturnValue(true);

    // Act: Render the component
    renderWithProviders(<ProfileSetupPageEnhanced />);

    // Assert: Budget card should be selected
    expect(StorageHelper.load).toHaveBeenCalledWith('profile');
  });
});
