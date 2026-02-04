/**
 * Root Reducer Tests
 *
 * Tests for the root reducer that combines all slices.
 */

import { describe, it, expect } from 'vitest';
import { rootReducer, initialRootState } from '../store/rootReducer';
import type { StudentProfile } from '../../types/StudentProfile.types';

describe('Root Reducer', () => {
  it('should return initial state', () => {
    const state = rootReducer(undefined, { type: '__INIT__' } as any);
    expect(state).toEqual(initialRootState);
  });

  it('should handle student actions', () => {
    const profile: StudentProfile = {
      gpa: 3.8,
      satScore: 1400,
      actScore: null,
      homeState: 'CA',
      major: 'Computer Science',
      careerPath: 'Software Engineering',
    };

    const state = rootReducer(initialRootState, {
      type: 'student/setProfile',
      payload: profile,
    });

    expect(state.student.profile).toEqual(profile);
    // Other slices unchanged
    expect(state.schools).toEqual(initialRootState.schools);
    expect(state.user).toEqual(initialRootState.user);
  });

  it('should handle schools actions', () => {
    const schools = {
      preferred: [{ id: '1', name: 'Stanford' }] as any,
      match: [] as any,
      reach: [] as any,
      safety: [] as any,
    };

    const state = rootReducer(initialRootState, {
      type: 'schools/setMatchedSchools',
      payload: schools,
    });

    expect(state.schools.matchedSchools).toEqual(schools);
    // Other slices unchanged
    expect(state.student).toEqual(initialRootState.student);
  });

  it('should handle user actions', () => {
    const state = rootReducer(initialRootState, {
      type: 'user/setUserRole',
      payload: 'student',
    });

    expect(state.user.userRole).toBe('student');
    // Other slices unchanged
    expect(state.student).toEqual(initialRootState.student);
  });

  it('should handle flow actions', () => {
    const state = rootReducer(initialRootState, {
      type: 'flow/setCurrentStep',
      payload: 'profile',
    });

    expect(state.flow.currentStep).toBe('profile');
    // Other slices unchanged
    expect(state.student).toEqual(initialRootState.student);
  });

  it('should handle data actions', () => {
    const scholarships = [
      {
        id: '1',
        name: 'Test Scholarship',
        amount: 5000,
        deadline: '2025-03-01',
        matchScore: 90,
        requirements: [],
      },
    ];

    const state = rootReducer(initialRootState, {
      type: 'data/setScholarships',
      payload: scholarships,
    });

    expect(state.data.scholarshipMatches).toEqual(scholarships);
    // Other slices unchanged
    expect(state.student).toEqual(initialRootState.student);
  });

  it('should handle ui actions', () => {
    const state = rootReducer(initialRootState, {
      type: 'ui/setLoading',
      payload: true,
    });

    expect(state.ui.loading).toBe(true);
    // Other slices unchanged
    expect(state.student).toEqual(initialRootState.student);
  });

  it('should handle multiple actions in sequence', () => {
    let state = rootReducer(initialRootState, {
      type: 'user/setUserRole',
      payload: 'student',
    });

    state = rootReducer(state, {
      type: 'flow/setCurrentStep',
      payload: 'profile',
    });

    state = rootReducer(state, {
      type: 'ui/setLoading',
      payload: true,
    });

    expect(state.user.userRole).toBe('student');
    expect(state.flow.currentStep).toBe('profile');
    expect(state.ui.loading).toBe(true);
  });

  it('should return unchanged state for unknown actions', () => {
    const state = rootReducer(initialRootState, {
      type: 'unknown/action' as any,
      payload: 'test',
    });

    expect(state).toEqual(initialRootState);
  });
});
