/**
 * VidChatWidget Tests
 *
 * 5 tests:
 * 1. vidEnabled=false → renders null
 * 2. vidEnabled=true → renders VidBubble
 * 3. Click bubble → panel opens
 * 4. Send message → calls CounselorService
 * 5. CounselorService error → ErrorBoundary catches, page still renders
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: true,
  promptVersion: 'v1' as 'v1' | 'v2',
}));

const counselorServiceMock = vi.hoisted(() => ({
  startSession: vi.fn(),
  sendMessage: vi.fn(),
  hasActiveSession: vi.fn(),
  endSession: vi.fn(),
}));

// ── Module mocks ──

vi.mock('../../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user-123', email: 'test@example.com' },
    profile: { grade: '11th' },
    isAuthenticated: true,
  }),
}));

vi.mock('../../../hooks/useProfile', () => ({
  useProfile: () => ({
    profile: { grade: '11th' },
    isLoading: false,
    reload: vi.fn(),
  }),
}));

vi.mock('../../../hooks/useFeatureGate', () => ({
  useFeatureGate: () => ({
    tier: 'free',
    isPremium: false,
    limits: { counselor: 5 },
    checkSchoolLimit: vi.fn(() => ({ allowed: true })),
    checkScholarshipLimit: vi.fn(() => ({ allowed: true })),
    checkCounselorLimit: vi.fn(() => ({ allowed: true, limit: 5, current: 0 })),
    canAccessFeature: vi.fn(() => ({ allowed: true })),
  }),
}));

vi.mock('../../../services/counselor/CounselorService', () => ({
  CounselorService: counselorServiceMock,
}));

vi.mock('../../../hooks/useSubscription', () => ({
  useSubscription: () => ({
    tier: 'free',
    status: 'active',
    stripeCustomerId: null,
    subscriptionId: null,
    endsAt: null,
    isLoading: false,
    error: null,
    limits: { schools: 5, scholarships: 5, essays: 'view-only', comparison: false, aiCoaching: 'templates-only', counselor: 5 },
    isPremium: false,
    isPastDue: false,
    refresh: vi.fn(),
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

// ============================================
// TESTS
// ============================================

// jsdom does not implement scrollIntoView
Element.prototype.scrollIntoView = vi.fn();

describe('VidChatWidget', () => {
  beforeEach(() => {
    featureFlagMock.vidEnabled = true;
    featureFlagMock.promptVersion = 'v1';
    counselorServiceMock.hasActiveSession.mockReturnValue(false);
    counselorServiceMock.startSession.mockResolvedValue({
      session: { id: 'session-1', subject: 'COUNSELING', language: 'EN' },
      result: {
        response: 'Hello! How can I help you today?',
        questionType: 'clarifying',
        intent: 'greeting',
        urgency: 'low',
        suggestedFocus: '',
        metadata: {},
      },
    });
    counselorServiceMock.sendMessage.mockResolvedValue({
      response: 'That sounds great!',
      questionType: 'socratic',
      intent: 'question',
      urgency: 'medium',
      suggestedFocus: '',
      metadata: {},
    });
  });

  // 1. vidEnabled=false → renders null
  it('renders null when vidEnabled is false', () => {
    featureFlagMock.vidEnabled = false;
    const { container } = render(<VidChatWidget />);
    expect(container.innerHTML).toBe('');
  });

  // 2. vidEnabled=true → renders VidBubble
  it('renders VidBubble when vidEnabled is true', () => {
    render(<VidChatWidget />);
    expect(screen.getByTestId('vid-bubble')).toBeInTheDocument();
  });

  // 3. Click bubble → panel opens
  it('opens chat panel when bubble is clicked', () => {
    render(<VidChatWidget />);

    // Panel should not be visible initially
    expect(screen.queryByTestId('vid-chat-panel')).not.toBeInTheDocument();

    // Click the bubble
    fireEvent.click(screen.getByTestId('vid-bubble'));

    // Panel should now be visible
    expect(screen.getByTestId('vid-chat-panel')).toBeInTheDocument();
    expect(screen.getByTestId('vid-chat-input')).toBeInTheDocument();
  });

  // 4. Send message → calls CounselorService.startSession
  it('calls CounselorService.startSession when sending a message', async () => {
    render(<VidChatWidget />);

    // Open panel
    fireEvent.click(screen.getByTestId('vid-bubble'));

    // Type a message
    const input = screen.getByTestId('vid-chat-input');
    fireEvent.change(input, { target: { value: 'Help me with my school list' } });

    // Send via Enter
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    await waitFor(() => {
      expect(counselorServiceMock.startSession).toHaveBeenCalledWith(
        'test-user-123',
        'Help me with my school list'
      );
    });

    // Assistant response should appear
    await waitFor(() => {
      expect(screen.getByText('Hello! How can I help you today?')).toBeInTheDocument();
    });
  });

  // 5. CounselorService error → ErrorBoundary catches, page still renders
  it('handles CounselorService errors gracefully', async () => {
    counselorServiceMock.startSession.mockRejectedValue(new Error('Network error'));

    render(<VidChatWidget />);

    // Open panel
    fireEvent.click(screen.getByTestId('vid-bubble'));

    // Type and send a message
    const input = screen.getByTestId('vid-chat-input');
    fireEvent.change(input, { target: { value: 'Hello' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    // The error is handled within the component (not thrown to ErrorBoundary)
    // — an error message should appear in chat
    await waitFor(() => {
      expect(
        screen.getByText("I'm having trouble connecting right now. Please try again in a moment.")
      ).toBeInTheDocument();
    });

    // The widget should still be rendered (not crashed)
    expect(screen.getByTestId('vid-chat-panel')).toBeInTheDocument();
  });
});
