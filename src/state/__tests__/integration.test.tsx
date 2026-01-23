/**
 * Integration Tests
 *
 * Tests for the complete state management system including
 * Provider, hooks, and real-world usage scenarios.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { StateProvider } from '../store/StateProvider';
import {
  useStudent,
  useSchools,
  useUser,
  useFlow,
  useData,
  useUI,
} from '../hooks';
import type { StudentProfile } from '../../types/StudentProfile.types';

// Wrapper component for testing hooks
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <StateProvider enablePersistence={false} enableHistory={true}>
    {children}
  </StateProvider>
);

describe('Integration: Student Hook', () => {
  it('should manage student profile', () => {
    const { result } = renderHook(() => useStudent(), { wrapper });

    expect(result.current.profile).toBeNull();
    expect(result.current.hasProfile).toBe(false);

    const profile: StudentProfile = {
      gpa: 3.8,
      satScore: 1400,
      actScore: null,
      homeState: 'CA',
      major: 'Computer Science',
      careerPath: 'Software Engineering',
    };

    act(() => {
      result.current.setProfile(profile);
    });

    expect(result.current.profile).toEqual(profile);
    expect(result.current.hasProfile).toBe(true);
  });

  it('should update individual fields', () => {
    const { result } = renderHook(() => useStudent(), { wrapper });

    const profile: StudentProfile = {
      gpa: 3.5,
      satScore: 1300,
      actScore: null,
      homeState: 'NY',
      major: 'Biology',
      careerPath: 'Medicine',
    };

    act(() => {
      result.current.setProfile(profile);
    });

    act(() => {
      result.current.updateField('gpa', 3.9);
    });

    expect(result.current.profile?.gpa).toBe(3.9);
    expect(result.current.profile?.major).toBe('Biology');
  });

  it('should manage validation errors', () => {
    const { result } = renderHook(() => useStudent(), { wrapper });

    expect(result.current.hasValidationErrors).toBe(false);

    act(() => {
      result.current.setValidationError('gpa', 'Invalid GPA');
    });

    expect(result.current.hasValidationErrors).toBe(true);
    expect(result.current.validationErrors['gpa']).toBe('Invalid GPA');

    act(() => {
      result.current.clearValidationErrors();
    });

    expect(result.current.hasValidationErrors).toBe(false);
  });
});

describe('Integration: Schools Hook', () => {
  it('should manage matched schools', () => {
    const { result } = renderHook(() => useSchools(), { wrapper });

    expect(result.current.hasMatches).toBe(false);
    expect(result.current.totalMatches).toBe(0);

    act(() => {
      result.current.setMatchedSchools({
        preferred: [{ id: '1', name: 'Stanford' }] as any,
        match: [{ id: '2', name: 'UCLA' }] as any,
        reach: [] as any,
        safety: [] as any,
      });
    });

    expect(result.current.hasMatches).toBe(true);
    expect(result.current.totalMatches).toBe(2);
  });

  it('should manage school selection', () => {
    const { result } = renderHook(() => useSchools(), { wrapper });

    expect(result.current.hasSelection).toBe(false);

    const school = { id: '1', name: 'MIT' } as any;

    act(() => {
      result.current.setSelectedSchool(school);
    });

    expect(result.current.hasSelection).toBe(true);
    expect(result.current.selectedSchool).toEqual(school);
  });

  it('should toggle show more states', () => {
    const { result } = renderHook(() => useSchools(), { wrapper });

    expect(result.current.showMorePreferred).toBe(false);

    act(() => {
      result.current.toggleShowMore('preferred');
    });

    expect(result.current.showMorePreferred).toBe(true);

    act(() => {
      result.current.toggleShowMore('preferred');
    });

    expect(result.current.showMorePreferred).toBe(false);
  });
});

describe('Integration: User Hook', () => {
  it('should manage authentication', () => {
    const { result } = renderHook(() => useUser(), { wrapper });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.hasUser).toBe(false);

    act(() => {
      result.current.setAuthenticated(true);
    });

    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should manage user role', () => {
    const { result } = renderHook(() => useUser(), { wrapper });

    expect(result.current.hasRole).toBe(false);

    act(() => {
      result.current.setUserRole('student');
    });

    expect(result.current.hasRole).toBe(true);
    expect(result.current.userRole).toBe('student');
  });

  it('should handle logout', () => {
    const { result } = renderHook(() => useUser(), { wrapper });

    act(() => {
      result.current.setAuthenticated(true);
      result.current.setUserRole('student');
    });

    expect(result.current.isAuthenticated).toBe(true);

    act(() => {
      result.current.logout();
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.currentUser).toBeNull();
  });
});

describe('Integration: Flow Hook', () => {
  it('should manage navigation flow', () => {
    const { result } = renderHook(() => useFlow(), { wrapper });

    expect(result.current.currentStep).toBe('role-selector');
    expect(result.current.canGoBack).toBe(false);

    act(() => {
      result.current.setCurrentStep('profile');
    });

    expect(result.current.currentStep).toBe('profile');
    expect(result.current.canGoBack).toBe(true);

    act(() => {
      result.current.goBack();
    });

    expect(result.current.currentStep).toBe('role-selector');
  });

  it('should manage tutorial flow', () => {
    const { result } = renderHook(() => useFlow(), { wrapper });

    expect(result.current.showTutorial).toBe(false);
    expect(result.current.tutorialStep).toBe(0);

    act(() => {
      result.current.setShowTutorial(true);
    });

    expect(result.current.showTutorial).toBe(true);

    act(() => {
      result.current.nextTutorialStep();
    });

    expect(result.current.tutorialStep).toBe(1);

    act(() => {
      result.current.prevTutorialStep();
    });

    expect(result.current.tutorialStep).toBe(0);
  });
});

describe('Integration: Data Hook', () => {
  it('should manage scholarships', () => {
    const { result } = renderHook(() => useData(), { wrapper });

    expect(result.current.hasScholarships).toBe(false);
    expect(result.current.scholarshipsCount).toBe(0);

    const scholarships = [
      {
        id: '1',
        name: 'Merit Scholarship',
        amount: 10000,
        deadline: '2025-03-01',
        matchScore: 95,
        requirements: [],
      },
      {
        id: '2',
        name: 'Need-Based Grant',
        amount: 5000,
        deadline: '2025-04-01',
        matchScore: 88,
        requirements: [],
      },
    ];

    act(() => {
      result.current.setScholarships(scholarships);
    });

    expect(result.current.hasScholarships).toBe(true);
    expect(result.current.scholarshipsCount).toBe(2);
    expect(result.current.totalScholarshipAmount).toBe(15000);
  });

  it('should manage application results', () => {
    const { result } = renderHook(() => useData(), { wrapper });

    expect(result.current.resultsCount).toBe(0);
    expect(result.current.acceptedCount).toBe(0);

    act(() => {
      result.current.addApplicationResult({
        id: '1',
        schoolName: 'MIT',
        decision: 'accepted',
      });
    });

    expect(result.current.resultsCount).toBe(1);
    expect(result.current.acceptedCount).toBe(1);

    act(() => {
      result.current.addApplicationResult({
        id: '2',
        schoolName: 'Stanford',
        decision: 'pending',
      });
    });

    expect(result.current.resultsCount).toBe(2);
    expect(result.current.pendingCount).toBe(1);

    act(() => {
      result.current.updateApplicationResult('2', { decision: 'accepted' });
    });

    expect(result.current.acceptedCount).toBe(2);
    expect(result.current.pendingCount).toBe(0);
  });
});

describe('Integration: UI Hook', () => {
  it('should manage loading states', () => {
    const { result } = renderHook(() => useUI(), { wrapper });

    expect(result.current.loading).toBe(false);
    expect(result.current.isBusy).toBe(true); // initializing is true

    act(() => {
      result.current.setInitializing(false);
    });

    expect(result.current.isReady).toBe(true);
    expect(result.current.isBusy).toBe(false);

    act(() => {
      result.current.setLoading(true);
    });

    expect(result.current.isBusy).toBe(true);
  });

  it('should manage toast notifications', () => {
    const { result } = renderHook(() => useUI(), { wrapper });

    expect(result.current.toast.show).toBe(false);

    act(() => {
      result.current.showSuccess('Operation successful!');
    });

    expect(result.current.toast.show).toBe(true);
    expect(result.current.toast.message).toBe('Operation successful!');
    expect(result.current.toast.type).toBe('success');

    act(() => {
      result.current.hideToast();
    });

    expect(result.current.toast.show).toBe(false);
  });

  it('should provide convenience toast methods', () => {
    const { result } = renderHook(() => useUI(), { wrapper });

    act(() => {
      result.current.showError('Error occurred');
    });
    expect(result.current.toast.type).toBe('error');

    act(() => {
      result.current.showWarning('Warning message');
    });
    expect(result.current.toast.type).toBe('warning');

    act(() => {
      result.current.showInfo('Info message');
    });
    expect(result.current.toast.type).toBe('info');
  });
});

describe('Integration: Multi-Hook Interactions', () => {
  it('should coordinate across multiple hooks', () => {
    const studentHook = renderHook(() => useStudent(), { wrapper });
    const flowHook = renderHook(() => useFlow(), { wrapper });
    const uiHook = renderHook(() => useUI(), { wrapper });

    // Simulate user flow: select role -> fill profile -> show results
    act(() => {
      studentHook.result.current.setProfile({
        gpa: 3.8,
        satScore: 1400,
        actScore: null,
        homeState: 'CA',
        major: 'CS',
        careerPath: 'Tech',
      });
    });

    act(() => {
      flowHook.result.current.setCurrentStep('profile');
    });

    act(() => {
      uiHook.result.current.setLoading(true);
    });

    expect(studentHook.result.current.hasProfile).toBe(true);
    expect(flowHook.result.current.isOnProfile).toBe(true);
    expect(uiHook.result.current.isBusy).toBe(true);
  });
});
