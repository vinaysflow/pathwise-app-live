/**
 * State Slices Tests
 *
 * Tests for all state slice reducers.
 */

import { describe, it, expect } from 'vitest';
import {
  studentReducer,
  initialStudentState,
  schoolsReducer,
  initialSchoolsState,
  userReducer,
  initialUserState,
  flowReducer,
  initialFlowState,
  dataReducer,
  initialDataState,
  uiReducer,
  initialUIState,
} from '../slices';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type { ScholarshipMatch, ApplicationResult } from '../types/State.types';

describe('Student Slice', () => {
  it('should return initial state', () => {
    const state = studentReducer(undefined, { type: 'student/clearProfile' });
    expect(state).toEqual(initialStudentState);
  });

  it('should set profile', () => {
    const profile: StudentProfile = {
      gpa: 3.8,
      satScore: 1400,
      actScore: null,
      homeState: 'CA',
      major: 'Computer Science',
      careerPath: 'Software Engineering',
    };

    const state = studentReducer(initialStudentState, {
      type: 'student/setProfile',
      payload: profile,
    });

    expect(state.profile).toEqual(profile);
    expect(state.lastUpdated).toBeTruthy();
  });

  it('should update a single field', () => {
    const profile: StudentProfile = {
      gpa: 3.5,
      satScore: 1300,
      actScore: null,
      homeState: 'NY',
      major: 'Biology',
      careerPath: 'Medicine',
    };

    let state = studentReducer(initialStudentState, {
      type: 'student/setProfile',
      payload: profile,
    });

    state = studentReducer(state, {
      type: 'student/updateField',
      payload: { field: 'gpa', value: 3.9 },
    });

    expect(state.profile?.gpa).toBe(3.9);
    expect(state.profile?.major).toBe('Biology'); // Other fields unchanged
  });

  it('should set profile step', () => {
    const state = studentReducer(initialStudentState, {
      type: 'student/setProfileStep',
      payload: 3,
    });

    expect(state.profileStep).toBe(3);
  });

  it('should set validation error', () => {
    const state = studentReducer(initialStudentState, {
      type: 'student/setValidationError',
      payload: { field: 'gpa', error: 'GPA must be between 0 and 4.0' },
    });

    expect(state.validationErrors['gpa']).toBe('GPA must be between 0 and 4.0');
  });

  it('should clear validation errors', () => {
    let state = studentReducer(initialStudentState, {
      type: 'student/setValidationError',
      payload: { field: 'gpa', error: 'Invalid GPA' },
    });

    state = studentReducer(state, {
      type: 'student/clearValidationErrors',
    });

    expect(state.validationErrors).toEqual({});
  });

  it('should set complete status', () => {
    const state = studentReducer(initialStudentState, {
      type: 'student/setComplete',
      payload: true,
    });

    expect(state.isComplete).toBe(true);
  });

  it('should clear profile', () => {
    const profile: StudentProfile = {
      gpa: 3.8,
      satScore: 1400,
      actScore: null,
      homeState: 'CA',
      major: 'CS',
      careerPath: 'Tech',
    };

    let state = studentReducer(initialStudentState, {
      type: 'student/setProfile',
      payload: profile,
    });

    state = studentReducer(state, {
      type: 'student/clearProfile',
    });

    expect(state).toEqual(initialStudentState);
  });
});

describe('Schools Slice', () => {
  it('should return initial state', () => {
    const state = schoolsReducer(undefined, { type: 'schools/clearMatches' });
    expect(state).toEqual(initialSchoolsState);
  });

  it('should set matched schools', () => {
    const schools = {
      preferred: [{ id: '1', name: 'Stanford' }] as any,
      match: [{ id: '2', name: 'UCLA' }] as any,
      reach: [{ id: '3', name: 'Harvard' }] as any,
      safety: [{ id: '4', name: 'State U' }] as any,
    };

    const state = schoolsReducer(initialSchoolsState, {
      type: 'schools/setMatchedSchools',
      payload: schools,
    });

    expect(state.matchedSchools).toEqual(schools);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('should set selected school', () => {
    const school = { id: '1', name: 'MIT' } as any;

    const state = schoolsReducer(initialSchoolsState, {
      type: 'schools/setSelectedSchool',
      payload: school,
    });

    expect(state.selectedSchool).toEqual(school);
  });

  it('should toggle show more', () => {
    let state = schoolsReducer(initialSchoolsState, {
      type: 'schools/toggleShowMore',
      payload: 'preferred',
    });

    expect(state.showMorePreferred).toBe(true);

    state = schoolsReducer(state, {
      type: 'schools/toggleShowMore',
      payload: 'preferred',
    });

    expect(state.showMorePreferred).toBe(false);
  });

  it('should set loading state', () => {
    const state = schoolsReducer(initialSchoolsState, {
      type: 'schools/setLoading',
      payload: true,
    });

    expect(state.isLoading).toBe(true);
  });

  it('should set error', () => {
    const state = schoolsReducer(initialSchoolsState, {
      type: 'schools/setError',
      payload: 'Failed to load schools',
    });

    expect(state.error).toBe('Failed to load schools');
    expect(state.isLoading).toBe(false);
  });
});

describe('User Slice', () => {
  it('should return initial state', () => {
    const state = userReducer(undefined, { type: 'user/logout' });
    expect(state.isAuthenticated).toBe(false);
    expect(state.currentUser).toBeNull();
  });

  it('should set authenticated', () => {
    const state = userReducer(initialUserState, {
      type: 'user/setAuthenticated',
      payload: true,
    });

    expect(state.isAuthenticated).toBe(true);
    expect(state.sessionStarted).toBeTruthy();
    expect(state.lastActivity).toBeTruthy();
  });

  it('should set current user', () => {
    const user = {
      id: '123',
      email: 'test@example.com',
      name: 'Test User',
      role: 'student' as const,
      createdAt: new Date().toISOString(),
    };

    const state = userReducer(initialUserState, {
      type: 'user/setCurrentUser',
      payload: user,
    });

    expect(state.currentUser).toEqual(user);
    expect(state.isAuthenticated).toBe(true);
  });

  it('should set user role', () => {
    const state = userReducer(initialUserState, {
      type: 'user/setUserRole',
      payload: 'student',
    });

    expect(state.userRole).toBe('student');
  });

  it('should handle logout', () => {
    let state = userReducer(initialUserState, {
      type: 'user/setAuthenticated',
      payload: true,
    });

    state = userReducer(state, {
      type: 'user/logout',
    });

    expect(state.isAuthenticated).toBe(false);
    expect(state.currentUser).toBeNull();
    expect(state.sessionStarted).toBeNull();
  });

  it('should update activity timestamp', () => {
    let state = userReducer(initialUserState, {
      type: 'user/setAuthenticated',
      payload: true,
    });

    const oldActivity = state.lastActivity;

    // Wait a bit
    setTimeout(() => {
      state = userReducer(state, {
        type: 'user/updateActivity',
      });

      expect(state.lastActivity).not.toBe(oldActivity);
    }, 10);
  });
});

describe('Flow Slice', () => {
  it('should return initial state', () => {
    const state = flowReducer(undefined, { type: 'flow/resetFlow' });
    expect(state).toEqual(initialFlowState);
  });

  it('should set current step', () => {
    const state = flowReducer(initialFlowState, {
      type: 'flow/setCurrentStep',
      payload: 'results',
    });

    expect(state.currentStep).toBe('results');
    expect(state.previousStep).toBe('role-selector');
  });

  it('should go back to previous step', () => {
    let state = flowReducer(initialFlowState, {
      type: 'flow/setCurrentStep',
      payload: 'profile',
    });

    state = flowReducer(state, {
      type: 'flow/goBack',
    });

    expect(state.currentStep).toBe('role-selector');
    expect(state.previousStep).toBeNull();
  });

  it('should not go back if no previous step', () => {
    const state = flowReducer(initialFlowState, {
      type: 'flow/goBack',
    });

    expect(state.currentStep).toBe('role-selector');
  });

  it('should set tutorial state', () => {
    const state = flowReducer(initialFlowState, {
      type: 'flow/setShowTutorial',
      payload: true,
    });

    expect(state.showTutorial).toBe(true);
    expect(state.tutorialStep).toBe(0);
  });

  it('should navigate tutorial steps', () => {
    let state = flowReducer(initialFlowState, {
      type: 'flow/setShowTutorial',
      payload: true,
    });

    state = flowReducer(state, {
      type: 'flow/nextTutorialStep',
    });
    expect(state.tutorialStep).toBe(1);

    state = flowReducer(state, {
      type: 'flow/nextTutorialStep',
    });
    expect(state.tutorialStep).toBe(2);

    state = flowReducer(state, {
      type: 'flow/prevTutorialStep',
    });
    expect(state.tutorialStep).toBe(1);
  });

  it('should not go below 0 tutorial steps', () => {
    const state = flowReducer(initialFlowState, {
      type: 'flow/prevTutorialStep',
    });

    expect(state.tutorialStep).toBe(0);
  });
});

describe('Data Slice', () => {
  it('should return initial state', () => {
    const state = dataReducer(undefined, { type: 'data/setScholarships', payload: [] });
    expect(state.scholarshipMatches).toEqual([]);
  });

  it('should set scholarships', () => {
    const scholarships: ScholarshipMatch[] = [
      {
        id: '1',
        name: 'Merit Scholarship',
        amount: 10000,
        deadline: '2025-03-01',
        matchScore: 95,
        requirements: ['GPA > 3.5'],
      },
    ];

    const state = dataReducer(initialDataState, {
      type: 'data/setScholarships',
      payload: scholarships,
    });

    expect(state.scholarshipMatches).toEqual(scholarships);
    expect(state.loadingScholarships).toBe(false);
  });

  it('should toggle show more scholarships', () => {
    let state = dataReducer(initialDataState, {
      type: 'data/toggleShowMoreScholarships',
    });

    expect(state.showMoreScholarships).toBe(true);

    state = dataReducer(state, {
      type: 'data/toggleShowMoreScholarships',
    });

    expect(state.showMoreScholarships).toBe(false);
  });

  it('should add application result', () => {
    const result: ApplicationResult = {
      id: '1',
      schoolName: 'MIT',
      decision: 'accepted',
      decisionDate: '2025-04-01',
      financialAid: 50000,
    };

    const state = dataReducer(initialDataState, {
      type: 'data/addApplicationResult',
      payload: result,
    });

    expect(state.applicationResults).toHaveLength(1);
    expect(state.applicationResults[0]).toEqual(result);
    expect(state.loadingResults).toBe(false);
  });

  it('should update application result', () => {
    const result: ApplicationResult = {
      id: '1',
      schoolName: 'MIT',
      decision: 'pending',
    };

    let state = dataReducer(initialDataState, {
      type: 'data/addApplicationResult',
      payload: result,
    });

    state = dataReducer(state, {
      type: 'data/updateApplicationResult',
      payload: {
        id: '1',
        updates: { decision: 'accepted', financialAid: 50000 },
      },
    });

    expect(state.applicationResults[0].decision).toBe('accepted');
    expect(state.applicationResults[0].financialAid).toBe(50000);
  });

  it('should remove application result', () => {
    const result: ApplicationResult = {
      id: '1',
      schoolName: 'MIT',
      decision: 'pending',
    };

    let state = dataReducer(initialDataState, {
      type: 'data/addApplicationResult',
      payload: result,
    });

    state = dataReducer(state, {
      type: 'data/removeApplicationResult',
      payload: '1',
    });

    expect(state.applicationResults).toHaveLength(0);
  });
});

describe('UI Slice', () => {
  it('should return initial state', () => {
    const state = uiReducer(undefined, { type: 'ui/setLoading', payload: false });
    expect(state.loading).toBe(false);
  });

  it('should set loading', () => {
    const state = uiReducer(initialUIState, {
      type: 'ui/setLoading',
      payload: true,
    });

    expect(state.loading).toBe(true);
  });

  it('should show toast', () => {
    const state = uiReducer(initialUIState, {
      type: 'ui/showToast',
      payload: { message: 'Success!', type: 'success', duration: 3000 },
    });

    expect(state.toast.show).toBe(true);
    expect(state.toast.message).toBe('Success!');
    expect(state.toast.type).toBe('success');
    expect(state.toast.duration).toBe(3000);
  });

  it('should hide toast', () => {
    let state = uiReducer(initialUIState, {
      type: 'ui/showToast',
      payload: { message: 'Test', type: 'info' },
    });

    state = uiReducer(state, {
      type: 'ui/hideToast',
    });

    expect(state.toast.show).toBe(false);
  });

  it('should set dashboard states', () => {
    const state = uiReducer(initialUIState, {
      type: 'ui/setShowDashboard',
      payload: true,
    });

    expect(state.showDashboard).toBe(true);
  });

  it('should set dashboard panel with just opened flag', () => {
    const state = uiReducer(initialUIState, {
      type: 'ui/setShowDashboardPanel',
      payload: true,
    });

    expect(state.showDashboardPanel).toBe(true);
    expect(state.dashboardPanelJustOpened).toBe(true);
  });
});
