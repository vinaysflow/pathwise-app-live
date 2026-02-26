/**
 * VidChatWidget — Proactive Engagement Tests
 *
 * 1. First visit → VidBubble has hasProactivePrompt=true (pulses)
 * 2. Opening chat on first visit → proactive greeting auto-injected
 * 3. Return visit (localStorage set) → no first-visit prompt
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';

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

vi.mock('../../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user-123', email: 'test@example.com' },
    profile: { grade: '9th' },
    isAuthenticated: true,
  }),
}));

vi.mock('../../../hooks/useProfile', () => ({
  useProfile: () => ({
    profile: { grade: '9th' },
    isLoading: false,
    reload: vi.fn(),
  }),
}));

vi.mock('../../../hooks/useFeatureGate', () => ({
  useFeatureGate: () => ({
    tier: 'free', isPremium: false,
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

vi.mock('../../../components/UpgradeModal', () => ({
  UpgradeModal: () => null,
}));

import VidChatWidget from '../VidChatWidget';

describe('VidChatWidget — Proactive Engagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock scrollIntoView (not available in jsdom, VidChatPanel uses it)
    Element.prototype.scrollIntoView = vi.fn();
    localStorage.removeItem('vid_last_visit');
    localStorage.removeItem('vid_daily_count_' + new Date().toISOString().slice(0, 10));
    localStorage.removeItem('pathwise-underclassmen_assessment_results');
  });

  afterEach(() => {
    localStorage.removeItem('vid_last_visit');
    localStorage.removeItem('pathwise-underclassmen_assessment_results');
  });

  it('first visit → VidBubble renders with pulse animation', async () => {
    await act(async () => { render(<VidChatWidget />); });

    const bubble = screen.getByTestId('vid-bubble');
    expect(bubble).toBeTruthy();
    // hasProactivePrompt should add animate-pulse class
    expect(bubble.className).toContain('animate-pulse');
  });

  it('opening chat on first visit → proactive greeting appears', async () => {
    await act(async () => { render(<VidChatWidget />); });

    // Click the bubble to open chat
    const bubble = screen.getByTestId('vid-bubble');
    await act(async () => { fireEvent.click(bubble); });

    // Should see the proactive greeting (injected via useEffect after isOpen flip)
    // The first-visit trigger returns "Welcome! I'm Vid, your AI counselor..."
    await waitFor(() => {
      expect(screen.getByText(/Welcome/i)).toBeTruthy();
    });
  });

  it('return visit within 7 days, no assessment → different prompt or no first-visit prompt', async () => {
    // Simulate a previous visit yesterday
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    localStorage.setItem('vid_last_visit', yesterday);

    await act(async () => { render(<VidChatWidget />); });

    const bubble = screen.getByTestId('vid-bubble');
    // Not a first visit, daysSinceLastVisit=1 → no matching trigger → no pulse
    expect(bubble.className).not.toContain('animate-pulse');
  });
});
