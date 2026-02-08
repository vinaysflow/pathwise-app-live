import { useCallback } from 'react';

/**
 * useEmailGate Hook (Simplified)
 *
 * Since all users must be authenticated (ProtectedRoute enforces this),
 * this hook simply executes the action immediately.
 * Kept for backwards compatibility with any remaining callers.
 */
export const useEmailGate = () => {
  const gateAction = useCallback((action, context = {}) => {
    // All users are authenticated — execute immediately
    if (window.trackGAEvent) {
      window.trackGAEvent('feature_use', 'authenticated', context.feature || 'unknown');
    }

    const result = action();
    if (result instanceof Promise) {
      result.catch(err => {
        console.error('❌ Error executing gated action:', err);
      });
    }
  }, []);

  return {
    showEmailGate: false,
    gateContext: null,
    gateAction,
    handleEmailGateSuccess: () => {},
    handleEmailGateDismiss: () => {},
    emailGateProps: {
      isOpen: false,
      onClose: () => {},
      onSuccess: () => {},
      feature: null,
      metadata: null
    }
  };
};
