/**
 * useConversationalReengineering Hook Tests
 *
 * 1. SAT score change → shows school reclassifications
 * 2. confirmUpdate calls profileService with correct values
 * 3. dismissSuggestion clears pending state
 * 4. No suggestion → hook returns null state (inert)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

// ── Hoisted mocks ──

const fitScoreMock = vi.hoisted(() => ({
  calculateSchoolFit: vi.fn(),
}));

const profileServiceMock = vi.hoisted(() => ({
  updateUserProfile: vi.fn(),
}));

vi.mock('../../services/matching/FitScoreService', () => ({
  calculateSchoolFit: fitScoreMock.calculateSchoolFit,
}));

vi.mock('../../services/profileService', () => ({
  updateUserProfile: profileServiceMock.updateUserProfile,
}));

import { useConversationalReengineering } from '../useConversationalReengineering';
import type { StudentFitProfile } from '../../types/FitScore.types';
import type { School } from '../../types/School.types';

// ── Test data ──

const mockFitProfile: StudentFitProfile = {
  gpa: 3.7,
  satScore: 1350,
  actScore: null,
  apCourseCount: 4,
  extracurricularScore: 60,
  familyIncome: 'middle',
  budgetPreference: null,
  preferredSize: null,
  preferredLocale: null,
  homeState: 'CA',
  maxDistanceMiles: null,
};

const mockSchools: School[] = [
  { name: 'MIT', location: 'Cambridge, MA' } as School,
  { name: 'Georgia Tech', location: 'Atlanta, GA' } as School,
];

describe('useConversationalReengineering', () => {
  beforeEach(() => {
    fitScoreMock.calculateSchoolFit.mockReset();
    profileServiceMock.updateUserProfile.mockReset();
    profileServiceMock.updateUserProfile.mockResolvedValue({ data: {}, error: null });
  });

  // 4. No suggestion → hook returns null state (inert)
  it('returns null state on init', () => {
    const { result } = renderHook(() => useConversationalReengineering());

    expect(result.current.pendingSuggestion).toBeNull();
    expect(result.current.impactDiff).toBeNull();
    expect(result.current.isProcessing).toBe(false);
  });

  // 1. SAT score change → shows school reclassifications
  it('processSuggestion with SAT score change shows school reclassifications', async () => {
    // MIT: reach → match when SAT goes from 1350 to 1480
    // Georgia Tech: match → match (no change)
    let callCount = 0;
    fitScoreMock.calculateSchoolFit.mockImplementation((profile: StudentFitProfile) => {
      callCount++;
      const isMIT = callCount <= 2; // first 2 calls are MIT (old, new), next 2 are GT
      if (isMIT) {
        return {
          schoolId: 'mit-1',
          overallScore: profile.satScore === 1350 ? 45 : 72,
          classification: profile.satScore === 1350 ? 'reach' : 'match',
          classificationConfidence: 'high',
          dimensions: [],
          topStrengths: [],
          topConcerns: [],
          summary: '',
        };
      }
      return {
        schoolId: 'gt-1',
        overallScore: 75,
        classification: 'match',
        classificationConfidence: 'high',
        dimensions: [],
        topStrengths: [],
        topConcerns: [],
        summary: '',
      };
    });

    const { result } = renderHook(() => useConversationalReengineering());

    await act(async () => {
      await result.current.processSuggestion(
        { fieldKey: 'testScores.sat', currentValue: 1350, suggestedValue: 1480, confidence: 0.95 },
        mockFitProfile,
        mockSchools,
      );
    });

    await waitFor(() => {
      expect(result.current.isProcessing).toBe(false);
    });

    expect(result.current.pendingSuggestion).toEqual({
      fieldKey: 'testScores.sat',
      currentValue: 1350,
      suggestedValue: 1480,
      confidence: 0.95,
    });

    expect(result.current.impactDiff).toBeDefined();
    expect(result.current.impactDiff!.schoolChanges).toHaveLength(1);
    expect(result.current.impactDiff!.schoolChanges[0]).toEqual(
      expect.objectContaining({
        schoolName: 'MIT',
        oldClassification: 'reach',
        newClassification: 'match',
      }),
    );
    expect(result.current.impactDiff!.summary).toContain('1');
    expect(result.current.impactDiff!.summary).toContain('improve');
  });

  // 2. confirmUpdate calls profileService with correct values
  it('confirmUpdate calls updateUserProfile with mapped column name', async () => {
    // Set up a pending suggestion first
    fitScoreMock.calculateSchoolFit.mockReturnValue({
      schoolId: 'any',
      overallScore: 50,
      classification: 'match',
      classificationConfidence: 'high',
      dimensions: [],
      topStrengths: [],
      topConcerns: [],
      summary: '',
    });

    const { result } = renderHook(() => useConversationalReengineering());

    // Process a suggestion
    await act(async () => {
      await result.current.processSuggestion(
        { fieldKey: 'testScores.sat', currentValue: 1350, suggestedValue: 1480, confidence: 0.95 },
        mockFitProfile,
        mockSchools,
      );
    });

    // Confirm the update
    await act(async () => {
      const res = await result.current.confirmUpdate('user-123');
      expect(res.success).toBe(true);
    });

    // Verify profileService was called with the correct DB column
    expect(profileServiceMock.updateUserProfile).toHaveBeenCalledWith('user-123', {
      sat_score: 1480,
    });

    // State should be cleared
    expect(result.current.pendingSuggestion).toBeNull();
    expect(result.current.impactDiff).toBeNull();
  });

  // 3. dismissSuggestion clears pending state
  it('dismissSuggestion clears pending state', async () => {
    fitScoreMock.calculateSchoolFit.mockReturnValue({
      schoolId: 'any',
      overallScore: 50,
      classification: 'match',
      classificationConfidence: 'high',
      dimensions: [],
      topStrengths: [],
      topConcerns: [],
      summary: '',
    });

    const { result } = renderHook(() => useConversationalReengineering());

    // Process a suggestion
    await act(async () => {
      await result.current.processSuggestion(
        { fieldKey: 'gpa', currentValue: 3.5, suggestedValue: 3.8, confidence: 0.9 },
        mockFitProfile,
        mockSchools,
      );
    });

    // Verify suggestion is set
    expect(result.current.pendingSuggestion).not.toBeNull();
    expect(result.current.impactDiff).not.toBeNull();

    // Dismiss
    act(() => {
      result.current.dismissSuggestion();
    });

    expect(result.current.pendingSuggestion).toBeNull();
    expect(result.current.impactDiff).toBeNull();
  });
});
