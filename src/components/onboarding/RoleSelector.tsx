/**
 * RoleSelector Component
 *
 * First user interaction after compliance screens.
 * Allows users to identify their role (Student/Parent/Counselor) and optionally join the beta waitlist.
 *
 * Features:
 * - Beta waitlist signup form
 * - Three role selection options with descriptions
 * - Email validation
 * - Loading states for async operations
 * - Optional toast notifications and analytics
 * - Responsive design
 *
 * @component
 * @example
 * ```tsx
 * <RoleSelector
 *   onRoleSelect={(role) => {
 *     setUserRole(role);
 *     navigateToProfile();
 *   }}
 *   showToast={(msg, type) => toast(msg, type)}
 *   trackEvent={(event, params) => gtag('event', event, params)}
 * />
 * ```
 */

import { useState } from 'react';
import type { RoleSelectorProps, UserRole } from './RoleSelector.types';
import { ROLE_OPTIONS, WAITLIST_CONSTANTS } from './RoleSelector.types';

export default function RoleSelector({
  onRoleSelect,
  onWaitlistSubmit,
  showToast,
  trackEvent,
}: RoleSelectorProps) {
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);

  /**
   * Validates email format
   */
  const isValidEmail = (email: string): boolean => {
    return (
      email.length >= WAITLIST_CONSTANTS.MIN_EMAIL_LENGTH &&
      WAITLIST_CONSTANTS.EMAIL_REGEX.test(email)
    );
  };

  /**
   * Handles waitlist form submission
   */
  const handleWaitlistSubmit = async () => {
    if (!isValidEmail(waitlistEmail)) {
      if (showToast) {
        showToast('Please enter a valid email address', 'error');
      }
      return;
    }

    setWaitlistSubmitting(true);

    try {
      if (onWaitlistSubmit) {
        // Use custom submission handler if provided
        await onWaitlistSubmit(waitlistEmail);
      } else {
        // Default: Submit to Web3Forms
        const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

        if (!accessKey) {
          throw new Error('Web3Forms access key not configured');
        }

        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            access_key: accessKey,
            subject: 'MyPathWiz Beta Waitlist Signup',
            from_name: 'MyPathWiz Waitlist',
            email: waitlistEmail,
            message: `New waitlist signup: ${waitlistEmail}\n\nTimestamp: ${new Date().toLocaleString()}\n\nUser Agent: ${navigator.userAgent}`,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to submit');
        }
      }

      // Success
      setWaitlistSubmitted(true);
      if (showToast) {
        showToast('Successfully joined the waitlist!', 'success');
      }
      if (trackEvent) {
        trackEvent('waitlist_signup', {
          event_category: 'engagement',
          event_label: 'beta_waitlist',
        });
      }
    } catch (error) {
      console.error('Waitlist submission error:', error);
      if (showToast) {
        showToast('Failed to join waitlist. Please try again.', 'error');
      }
    } finally {
      setWaitlistSubmitting(false);
    }
  };

  /**
   * Handles role selection
   */
  const handleRoleClick = (role: UserRole) => {
    if (trackEvent) {
      trackEvent('role_selected', {
        event_category: 'onboarding',
        event_label: role,
      });
    }
    onRoleSelect(role);
  };

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-purple-600 via-purple-500 to-indigo-600 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Hero Section */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white mb-4">
            Welcome to MyPathWiz
          </h1>
          <p className="text-xl text-white/90">
            Your personalized college planning companion
          </p>
        </div>

        {/* Waitlist Banner */}
        {!waitlistSubmitted && (
          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 mb-8 border border-white/20">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🎉</span>
              <h2 className="text-xl font-semibold text-white">
                Join Our Beta Waitlist
              </h2>
            </div>
            <p className="text-white/80 mb-4">
              Be among the first to experience our enhanced college matching platform
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                value={waitlistEmail}
                onChange={(e) => setWaitlistEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !waitlistSubmitting) {
                    handleWaitlistSubmit();
                  }
                }}
                placeholder="Enter your email"
                className="flex-1 px-4 py-2 rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
                disabled={waitlistSubmitting}
                aria-label="Email address for waitlist"
              />
              <button
                onClick={handleWaitlistSubmit}
                disabled={waitlistSubmitting}
                className="px-6 py-2 bg-white text-purple-600 rounded-lg font-semibold hover:bg-white/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Submit waitlist signup"
              >
                {waitlistSubmitting
                  ? WAITLIST_CONSTANTS.BUTTON_TEXT.SUBMITTING
                  : WAITLIST_CONSTANTS.BUTTON_TEXT.IDLE}
              </button>
            </div>
          </div>
        )}

        {/* Success Message */}
        {waitlistSubmitted && (
          <div
            className="bg-white/10 backdrop-blur-lg rounded-lg p-6 mb-8 border border-white/20"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-2 text-white">
              <span className="text-2xl">✓</span>
              <p className="text-lg font-semibold">
                Thanks for joining! We'll be in touch soon.
              </p>
            </div>
          </div>
        )}

        {/* Role Selection */}
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-white">Get Started</h2>
          <p className="text-white/80 mt-2">Select your role to continue</p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {ROLE_OPTIONS.map((roleOption) => (
            <button
              key={roleOption.id}
              onClick={() => handleRoleClick(roleOption.id)}
              className="bg-white rounded-lg p-6 hover:shadow-xl transition-all hover:scale-105 text-left group"
              aria-label={`Select role: ${roleOption.title}`}
            >
              <div className="text-4xl mb-3">{roleOption.icon}</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-purple-600 transition-colors">
                {roleOption.title}
              </h3>
              <p className="text-gray-600">{roleOption.description}</p>
            </button>
          ))}
        </div>

        {/* Footer Note */}
        <div className="text-center mt-8">
          <p className="text-white/60 text-sm">
            Choose the role that best describes you. You can always update this later.
          </p>
        </div>
      </div>
    </div>
  );
}
