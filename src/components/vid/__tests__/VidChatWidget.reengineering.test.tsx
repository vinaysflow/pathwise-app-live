/**
 * VidChatWidget — Conversational Reengineering Tests
 *
 * 1. Normal response (no metadata) → no VidActionExecutor shown
 * 2. Response with interactionSignals → updateBehavioralProfile called
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: true,
  promptVersion: 'v1' as 'v1' | 'v2',
}));

const counselorServiceMock = vi.hoisted(() => ({
  startSession: vi.fn(),
  sendMessage: vi.fn(),
  hasActiveSession: vi.fn(() => false),
  endSession: vi.fn(),
}));

const behavioralProfileMock = vi.hoisted(() => ({
  updateBehavioralProfile: vi.fn(async () => {}),
}));

// ── Module mocks ──

vi.mock('../../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user', email: 'test@example.com' },
    profile: { grade: '11th' },
    isAuthenticated: true,
  }),
}));

vi.mock('../../../hooks/useProfile', () => ({
  useProfile: () => ({
    profile: { grade: '11th', gpa: 3.5, satScore: 1200, homeState: 'CA' },
    isLoading: false,
    reload: vi.fn(),
  }),
}));

vi.mock('../../../hooks/useFeatureGate', () => ({
  useFeatureGate: () => ({
    tier: 'free', isPremium: false, limits: { counselor: 5 },
    checkSchoolLimit: vi.fn(() => ({ allowed: true })),
    checkScholarshipLimit: vi.fn(() => ({ allowed: true })),
    checkCounselorLimit: vi.fn(() => ({ allowed: true, limit: 5, current: 0 })),
    canAccessFeature: vi.fn(() => ({ allowed: true })),
  }),
}));

vi.mock('../../../services/counselor/CounselorService', () => ({
  CounselorService: counselorServiceMock,
}));

vi.mock('../../../services/counselor/BehavioralProfileService', () => behavioralProfileMock);

vi.mock('../../../hooks/useSubscription', () => ({
  useSubscription: () => ({
    tier: 'free', status: 'active', stripeCustomerId: null, subscriptionId: null,
    endsAt: null, isLoading: false, error: null,
    limits: { schools: 5, scholarships: 5, essays: 'view-only', comparison: false, aiCoaching: 'templates-only', counselor: 5 },
    isPremium: false, isPastDue: false, refresh: vi.fn(),
  }),
}));

// Mock Capacitor (used by UpgradeModal)
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false },
}));

// Mock stripeService (used by UpgradeModal)
vi.mock('../../../services/stripeService', () => ({
  redirectToCheckout: vi.fn(),
}));

import VidChatWidget from '../VidChatWidget';

// jsdom does not implement scrollIntoView
Element.prototype.scrollIntoView = vi.fn();

describe('VidChatWidget — Reengineering + Behavioral Profile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('vid_last_visit');
    counselorServiceMock.hasActiveSession.mockReturnValue(false);
  });

  it('normal response → no VidActionExecutor', async () => {
    counselorServiceMock.startSession.mockResolvedValueOnce({
      session: { id: 'session-1', subject: 'COUNSELING', language: 'EN' },
      result: {
        response: 'Hello! How can I help?',
        questionType: 'socratic',
        intent: 'greeting',
        urgency: 'low',
        suggestedFocus: '',
        metadata: {},
      },
    });

    await act(async () => { render(<VidChatWidget />); });

    // Open chat and send a message
    const bubble = screen.getByTestId('vid-bubble');
    await act(async () => { fireEvent.click(bubble); });

    const input = screen.getByTestId('vid-chat-input');
    fireEvent.change(input, { target: { value: 'Hello' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    await waitFor(() => {
      expect(screen.getByText(/Hello! How can I help/)).toBeTruthy();
    });

    // No VidActionExecutor
    expect(screen.queryByTestId('vid-action-executor')).toBeNull();
  });

  it('response with interactionSignals → updateBehavioralProfile called', async () => {
    counselorServiceMock.startSession.mockResolvedValueOnce({
      session: { id: 'session-2', subject: 'COUNSELING', language: 'EN' },
      result: {
        response: 'Great question about your college list!',
        questionType: 'socratic',
        intent: 'academic',
        urgency: 'medium',
        suggestedFocus: 'school_list',
        metadata: {
          interactionSignals: {
            engagementQuality: 'high',
            topicsCovered: ['college_list'],
            behavioralObservations: ['focused'],
            messageCount: 1,
          },
        },
      },
    });

    await act(async () => { render(<VidChatWidget />); });

    const bubble = screen.getByTestId('vid-bubble');
    await act(async () => { fireEvent.click(bubble); });

    const input = screen.getByTestId('vid-chat-input');
    fireEvent.change(input, { target: { value: 'Am I applying to too many reach schools?' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    await waitFor(() => {
      expect(behavioralProfileMock.updateBehavioralProfile).toHaveBeenCalledWith(
        'test-user',
        expect.objectContaining({ engagementQuality: 'high' })
      );
    });
  });
});
