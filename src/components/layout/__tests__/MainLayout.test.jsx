/**
 * MainLayout Vid Wiring Tests
 *
 * 1. vidEnabled=false → VidChatWidget NOT in DOM
 * 2. vidEnabled=true → VidChatWidget IS in DOM
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

// ── Hoisted mocks ──

const featureFlagMock = vi.hoisted(() => ({
  vidEnabled: false,
  promptVersion: 'v1',
}));

// ── Module mocks ──

vi.mock('../../../hooks/useVidFeatureFlag', () => ({
  useVidFeatureFlag: () => featureFlagMock,
}));

vi.mock('../../../lib/networkStatus', () => ({
  useNetworkStatus: () => ({ isOnline: true }),
}));

vi.mock('react-router-dom', () => ({
  Outlet: () => <div data-testid="outlet">Page Content</div>,
}));

vi.mock('../Sidebar', () => ({
  default: () => <div data-testid="sidebar">Sidebar</div>,
}));

vi.mock('../Header', () => ({
  default: () => <div data-testid="header">Header</div>,
}));

vi.mock('../BottomTabBar', () => ({
  default: () => <div data-testid="bottom-tab-bar">BottomTabBar</div>,
}));

vi.mock('../../branding/AlphaBadge', () => ({
  default: () => <div data-testid="alpha-badge">AlphaBadge</div>,
}));

vi.mock('../../vid/VidChatWidget', () => ({
  default: () => <div data-testid="vid-chat-widget">VidChatWidget</div>,
}));

vi.mock('../../error/ErrorBoundary', () => ({
  default: ({ children }) => <>{children}</>,
}));

import MainLayout from '../MainLayout';

// ============================================
// TESTS
// ============================================

describe('MainLayout — Vid wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vidEnabled=false → VidChatWidget NOT in DOM', () => {
    featureFlagMock.vidEnabled = false;
    render(<MainLayout />);

    expect(screen.queryByTestId('vid-chat-widget')).toBeNull();
    // Existing elements still render
    expect(screen.getByTestId('outlet')).toBeTruthy();
    expect(screen.getByTestId('header')).toBeTruthy();
  });

  it('vidEnabled=true → VidChatWidget IS in DOM', () => {
    featureFlagMock.vidEnabled = true;
    render(<MainLayout />);

    expect(screen.getByTestId('vid-chat-widget')).toBeTruthy();
    // Existing elements still render
    expect(screen.getByTestId('outlet')).toBeTruthy();
    expect(screen.getByTestId('header')).toBeTruthy();
  });
});
