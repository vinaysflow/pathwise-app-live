/**
 * Tests for useNetworkStatus hook
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { NetworkStatusProvider, useNetworkStatus } from '../../src/lib/networkStatus';

describe('useNetworkStatus()', () => {
  beforeEach(() => {
    // Reset navigator.onLine (jsdom default is true)
    Object.defineProperty(navigator, 'onLine', {
      value: true,
      writable: true,
      configurable: true,
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(NetworkStatusProvider, null, children);

  it('returns isOnline: true by default', () => {
    const { result } = renderHook(() => useNetworkStatus(), { wrapper });
    expect(result.current.isOnline).toBe(true);
  });

  it('sets isOnline to false on offline event', () => {
    const { result } = renderHook(() => useNetworkStatus(), { wrapper });
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(result.current.isOnline).toBe(false);
  });

  it('sets isOnline back to true on online event', () => {
    const { result } = renderHook(() => useNetworkStatus(), { wrapper });

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(result.current.isOnline).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(result.current.isOnline).toBe(true);
  });
});
