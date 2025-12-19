/**
 * TurnstileWidget - LEGO Brick Tests (TDD Cycle 1)
 *
 * Tests for Cloudflare Turnstile CAPTCHA widget component.
 * Following TDD RED-GREEN-REFACTOR cycle.
 *
 * Component Requirements:
 * - Pure component (no side effects outside React lifecycle)
 * - Defensive programming (null checks, optional chaining)
 * - Single responsibility (ONLY render Turnstile widget)
 * - Predictable behavior (same props = same output)
 *
 * Test Coverage:
 * - Tests 1-7: Core TurnstileWidget component
 * - Tests 8-12: Integration with EmailGateModal (see separate test file)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import React from 'react';
import TurnstileWidget from '../TurnstileWidget';

// Mock Cloudflare Turnstile API
declare global {
  interface Window {
    turnstile?: {
      render: ReturnType<typeof vi.fn>;
      reset: ReturnType<typeof vi.fn>;
      remove: ReturnType<typeof vi.fn>;
      getResponse: ReturnType<typeof vi.fn>;
    };
  }
}

describe('TurnstileWidget - LEGO Brick Tests', () => {
  beforeEach(() => {
    // Clean setup before each test
    cleanup();

    // Mock Cloudflare Turnstile global object
    window.turnstile = {
      render: vi.fn().mockReturnValue('widget-id-123'),
      reset: vi.fn(),
      remove: vi.fn(),
      getResponse: vi.fn().mockReturnValue('mock-token-abc'),
    };
  });

  afterEach(() => {
    // Cleanup after each test
    cleanup();
    delete window.turnstile;
    vi.clearAllMocks();
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 1 - Component renders container with unique ID
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should render turnstile container with unique ID', () => {
    const { container } = render(
      <TurnstileWidget siteKey="test-site-key" onVerify={vi.fn()} />
    );

    const turnstileDiv = container.querySelector('[data-testid="turnstile-widget"]');
    expect(turnstileDiv).toBeInTheDocument();
    expect(turnstileDiv).toHaveAttribute('id');
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 2 - Calls window.turnstile.render with correct config
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should call window.turnstile.render with site key and callbacks', async () => {
    const onVerify = vi.fn();
    const onError = vi.fn();

    render(
      <TurnstileWidget
        siteKey="test-site-key-123"
        onVerify={onVerify}
        onError={onError}
      />
    );

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    const renderCall = (window.turnstile?.render as any).mock.calls[0];
    const [containerId, config] = renderCall;

    expect(containerId).toBeTruthy();
    expect(config).toMatchObject({
      sitekey: 'test-site-key-123',
      theme: 'auto',
      size: 'normal',
    });
    expect(typeof config.callback).toBe('function');
    expect(typeof config['error-callback']).toBe('function');
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 3 - Calls onVerify callback when token received
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should call onVerify callback with token when verification succeeds', async () => {
    const onVerify = vi.fn();

    render(<TurnstileWidget siteKey="test-key" onVerify={onVerify} />);

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    // Simulate Turnstile calling the callback with a token
    const renderCall = (window.turnstile?.render as any).mock.calls[0];
    const config = renderCall[1];
    const mockToken = 'test-token-abc123';

    config.callback(mockToken);

    await waitFor(() => {
      expect(onVerify).toHaveBeenCalledWith(mockToken);
    });
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 4 - Calls onError callback when error occurs
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should call onError callback when verification fails', async () => {
    const onError = vi.fn();

    render(<TurnstileWidget siteKey="test-key" onVerify={vi.fn()} onError={onError} />);

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    // Simulate Turnstile calling the error callback
    const renderCall = (window.turnstile?.render as any).mock.calls[0];
    const config = renderCall[1];
    const mockError = 'network-error';

    config['error-callback'](mockError);

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(mockError);
    });
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 5 - Resets widget when resetTrigger prop changes
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should reset widget when resetTrigger prop changes', async () => {
    const { rerender } = render(
      <TurnstileWidget siteKey="test-key" onVerify={vi.fn()} resetTrigger={0} />
    );

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    // Change resetTrigger to force reset
    rerender(
      <TurnstileWidget siteKey="test-key" onVerify={vi.fn()} resetTrigger={1} />
    );

    await waitFor(() => {
      expect(window.turnstile?.reset).toHaveBeenCalled();
    });
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 6 - Cleans up widget on unmount
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should remove widget on component unmount', async () => {
    const { unmount } = render(
      <TurnstileWidget siteKey="test-key" onVerify={vi.fn()} />
    );

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    unmount();

    await waitFor(() => {
      expect(window.turnstile?.remove).toHaveBeenCalled();
    });
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 7 - Defensive: Returns null if no siteKey provided
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should return null if siteKey is empty or undefined (defensive)', () => {
    // Empty string
    const { container: container1 } = render(
      <TurnstileWidget siteKey="" onVerify={vi.fn()} />
    );
    expect(container1.querySelector('[data-testid="turnstile-widget"]')).not.toBeInTheDocument();

    // Whitespace only
    const { container: container2 } = render(
      <TurnstileWidget siteKey="   " onVerify={vi.fn()} />
    );
    expect(container2.querySelector('[data-testid="turnstile-widget"]')).not.toBeInTheDocument();
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 8 - Defensive: Handles missing window.turnstile gracefully
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should not crash if window.turnstile is undefined (defensive)', () => {
    delete window.turnstile;

    expect(() => {
      render(<TurnstileWidget siteKey="test-key" onVerify={vi.fn()} />);
    }).not.toThrow();
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 9 - Supports theme customization (light/dark/auto)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should pass theme prop to turnstile.render config', async () => {
    render(
      <TurnstileWidget siteKey="test-key" onVerify={vi.fn()} theme="dark" />
    );

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    const renderCall = (window.turnstile?.render as any).mock.calls[0];
    const config = renderCall[1];

    expect(config.theme).toBe('dark');
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 10 - Supports size customization (normal/compact)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should pass size prop to turnstile.render config', async () => {
    render(
      <TurnstileWidget siteKey="test-key" onVerify={vi.fn()} size="compact" />
    );

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    const renderCall = (window.turnstile?.render as any).mock.calls[0];
    const config = renderCall[1];

    expect(config.size).toBe('compact');
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 11 - Uses default values when optional props omitted
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should use default theme="auto" and size="normal" when not specified', async () => {
    render(<TurnstileWidget siteKey="test-key" onVerify={vi.fn()} />);

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    const renderCall = (window.turnstile?.render as any).mock.calls[0];
    const config = renderCall[1];

    expect(config.theme).toBe('auto');
    expect(config.size).toBe('normal');
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 12 - Defensive: onError is optional (doesn't crash if omitted)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should not crash if onError callback is not provided (defensive)', async () => {
    render(<TurnstileWidget siteKey="test-key" onVerify={vi.fn()} />);

    await waitFor(() => {
      expect(window.turnstile?.render).toHaveBeenCalled();
    });

    const renderCall = (window.turnstile?.render as any).mock.calls[0];
    const config = renderCall[1];

    // Simulate error without onError callback
    expect(() => {
      config['error-callback']('mock-error');
    }).not.toThrow();
  });
});
