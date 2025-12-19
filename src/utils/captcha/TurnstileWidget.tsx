/**
 * TurnstileWidget - Cloudflare Turnstile CAPTCHA Component
 *
 * LEGO Brick Component (TDD Implementation - GREEN Phase)
 *
 * Responsibilities:
 * - Render Cloudflare Turnstile widget container
 * - Load Turnstile script and initialize widget
 * - Handle verification callbacks (success + error)
 * - Clean up on unmount
 *
 * Design Principles:
 * - Pure component (no side effects outside React lifecycle)
 * - Defensive programming (null checks, optional chaining)
 * - Single responsibility (ONLY render Turnstile widget)
 * - Predictable behavior (same props = same output)
 *
 * @packageDocumentation
 */

import React, { useEffect, useRef, useState } from 'react';

/**
 * TurnstileWidget Props
 */
export interface TurnstileWidgetProps {
  /** Cloudflare Turnstile site key (required) */
  siteKey: string;

  /** Callback when verification succeeds (required) */
  onVerify: (token: string) => void;

  /** Callback when verification fails (optional) */
  onError?: (error: string) => void;

  /** Trigger to reset the widget (increment to reset) */
  resetTrigger?: number;

  /** Theme: light, dark, or auto (default: auto) */
  theme?: 'light' | 'dark' | 'auto';

  /** Size: normal or compact (default: normal) */
  size?: 'normal' | 'compact';
}

/**
 * Cloudflare Turnstile Global API
 */
declare global {
  interface Window {
    turnstile?: {
      render: (containerId: string, config: TurnstileConfig) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
      getResponse: (widgetId: string) => string | null;
    };
  }
}

/**
 * Turnstile Render Configuration
 */
interface TurnstileConfig {
  sitekey: string;
  callback: (token: string) => void;
  'error-callback': (error: string) => void;
  theme: 'light' | 'dark' | 'auto';
  size: 'normal' | 'compact';
}

/**
 * TurnstileWidget Component
 *
 * @example
 * ```tsx
 * <TurnstileWidget
 *   siteKey="your-site-key"
 *   onVerify={(token) => console.log('Verified:', token)}
 *   onError={(error) => console.error('Error:', error)}
 *   theme="auto"
 *   size="normal"
 * />
 * ```
 */
const TurnstileWidget: React.FC<TurnstileWidgetProps> = ({
  siteKey,
  onVerify,
  onError,
  resetTrigger = 0,
  theme = 'auto',
  size = 'normal',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [containerId] = useState<string>(
    () => `turnstile-widget-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
  );

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Defensive: Return null if siteKey is invalid
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  if (!siteKey || siteKey.trim() === '') {
    return null;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Effect: Initialize Turnstile widget
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  useEffect(() => {
    // Defensive: Check if window.turnstile is available
    if (typeof window === 'undefined' || !window.turnstile) {
      console.warn('[TurnstileWidget] window.turnstile is not available');
      return;
    }

    // Defensive: Check if container exists
    if (!containerRef.current) {
      console.warn('[TurnstileWidget] Container ref is not available');
      return;
    }

    try {
      // Render Turnstile widget
      const widgetId = window.turnstile.render(containerId, {
        sitekey: siteKey,
        callback: (token: string) => {
          // Call onVerify callback with token
          onVerify(token);
        },
        'error-callback': (error: string) => {
          // Defensive: Only call onError if provided
          if (onError) {
            onError(error);
          } else {
            console.warn('[TurnstileWidget] Error callback not provided:', error);
          }
        },
        theme,
        size,
      });

      // Store widget ID for cleanup
      widgetIdRef.current = widgetId;

      console.log('[TurnstileWidget] Widget rendered successfully:', widgetId);
    } catch (error) {
      console.error('[TurnstileWidget] Failed to render widget:', error);

      // Defensive: Call onError if provided
      if (onError && error instanceof Error) {
        onError(error.message);
      }
    }

    // Cleanup on unmount
    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
          console.log('[TurnstileWidget] Widget removed:', widgetIdRef.current);
        } catch (error) {
          console.error('[TurnstileWidget] Failed to remove widget:', error);
        }
      }
    };
  }, [containerId, siteKey, theme, size]); // Intentionally omitting onVerify and onError to avoid re-renders

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Effect: Reset widget when resetTrigger changes
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  useEffect(() => {
    // Don't reset on initial mount (resetTrigger === 0)
    if (resetTrigger === 0) {
      return;
    }

    // Defensive: Check if widget exists and window.turnstile is available
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
        console.log('[TurnstileWidget] Widget reset triggered:', resetTrigger);
      } catch (error) {
        console.error('[TurnstileWidget] Failed to reset widget:', error);
      }
    }
  }, [resetTrigger]);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Render: Container div for Turnstile widget
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  return (
    <div
      ref={containerRef}
      id={containerId}
      data-testid="turnstile-widget"
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '65px', // Standard Turnstile widget height
      }}
    />
  );
};

export default TurnstileWidget;
