import { useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { StorageHelper } from '../utils/storage';

/**
 * useEmailGate Hook
 *
 * Reusable hook for gating features behind email signup.
 * Makes it trivial to add email gates to any feature.
 *
 * Usage:
 * ```javascript
 * const { gateAction, showEmailGate, pendingAction } = useEmailGate();
 *
 * // Wrap any action with gateAction
 * onClick={() => gateAction(
 *   () => handleViewDetails(school), // Action to execute after signup
 *   {
 *     feature: 'View School Details',
 *     metadata: { school_name: school.name }
 *   }
 * )}
 * ```
 */
export const useEmailGate = () => {
  const { user } = useAuth();
  const [showEmailGate, setShowEmailGate] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [gateContext, setGateContext] = useState(null);

  /**
   * Gate an action - shows email gate for guests, executes immediately for authenticated users
   *
   * @param {Function} action - Function to execute (can be sync or async)
   * @param {Object} context - Context for analytics and admin notifications
   * @param {string} context.feature - Feature name (e.g., "View School Details")
   * @param {Object} context.metadata - Additional metadata (school_name, etc.)
   */
  const gateAction = useCallback((action, context = {}) => {
    console.log('🎬 useEmailGate: gateAction called', {
      feature: context.feature,
      metadata: context.metadata
    });

    const isGuest = StorageHelper.isGuest(user);
    const capturedEmail = localStorage.getItem('pathwise_captured_email');

    console.log('👤 useEmailGate: Guest check', {
      isGuest,
      userEmail: user?.email,
      userId: user?.id,
      hasCapturedEmail: !!capturedEmail
    });

    // CHECK: Bypass gate if user is authenticated OR has captured email
    if (isGuest && !capturedEmail) {
      // GUEST WITHOUT EMAIL: Show email gate
      console.log('🚪 useEmailGate: SHOWING GATE for:', context.feature);

      // Track gate shown in Google Analytics
      if (window.trackGAEvent) {
        console.log('📊 useEmailGate: Tracking GA event');
        window.trackGAEvent('email_gate', 'show', context.feature || 'unknown', null, {
          feature: context.feature,
          ...context.metadata
        });
      }

      // Store the pending action and context
      console.log('💾 useEmailGate: Storing pending action and context');
      setPendingAction(() => action); // Wrap in function to store function reference
      setGateContext(context);
      setShowEmailGate(true);
      console.log('✅ useEmailGate: showEmailGate set to TRUE');
    } else {
      // AUTHENTICATED OR EMAIL CAPTURED: Execute immediately
      const accessType = !isGuest ? 'authenticated' : 'email_captured';
      console.log(`✅ useEmailGate: User ${accessType} - executing action directly`);

      // Track feature access in Google Analytics with persisted email
      if (window.trackGAEvent) {
        window.trackGAEvent(
          'feature_access',
          accessType,
          context.feature || 'unknown',
          null,
          {
            feature: context.feature,
            email: capturedEmail || user?.email,
            timestamp: new Date().toISOString(),
            ...context.metadata
          }
        );
        console.log('📊 GA: Tracked feature_access', {
          feature: context.feature,
          accessType,
          email: capturedEmail || user?.email
        });
      }

      // Execute action (handle both sync and async)
      const result = action();
      if (result instanceof Promise) {
        result.catch(err => {
          console.error('❌ Error executing gated action:', err);
        });
      }
    }
  }, [user]);

  /**
   * Handle email gate success - executes pending action
   *
   * @param {Object} newUser - Newly created user object
   */
  const handleEmailGateSuccess = useCallback(async (newUser) => {
    console.log('✅ Email gate signup successful:', newUser.email);

    // Track conversion in Google Analytics
    if (window.trackGAEvent) {
      window.trackGAEvent('email_gate', 'signup_success', gateContext?.feature || 'unknown');
      window.trackGAEvent('conversion', 'guest_to_user', newUser.email);

      // Track which feature drove the conversion
      if (gateContext?.feature) {
        window.trackGAEvent('conversion_source', gateContext.feature, newUser.email);
      }
    }

    // Close modal
    setShowEmailGate(false);

    // Execute the pending action
    if (pendingAction) {
      console.log('🎬 Executing pending action after signup');
      try {
        const result = pendingAction();
        if (result instanceof Promise) {
          await result;
        }
      } catch (err) {
        console.error('❌ Error executing pending action:', err);
      }
    }

    // Clear state
    setPendingAction(null);
    setGateContext(null);
  }, [pendingAction, gateContext]);

  /**
   * Handle email gate dismissal
   */
  const handleEmailGateDismiss = useCallback(() => {
    console.log('👋 Email gate dismissed');

    // Track dismissal in Google Analytics
    if (window.trackGAEvent) {
      window.trackGAEvent('email_gate', 'dismiss', gateContext?.feature || 'unknown');
    }

    // Close modal and clear state
    setShowEmailGate(false);
    setPendingAction(null);
    setGateContext(null);
  }, [gateContext]);

  return {
    // State
    showEmailGate,
    gateContext,

    // Actions
    gateAction,
    handleEmailGateSuccess,
    handleEmailGateDismiss,

    // For rendering EmailGateModal
    emailGateProps: {
      isOpen: showEmailGate,
      onClose: handleEmailGateDismiss,
      onSuccess: handleEmailGateSuccess,
      feature: gateContext?.feature,
      metadata: gateContext?.metadata
    }
  };
};
