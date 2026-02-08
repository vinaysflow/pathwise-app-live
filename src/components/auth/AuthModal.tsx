/**
 * AuthModal Component
 *
 * Optional authentication modal for saving progress across devices.
 * Supports both sign up and sign in modes with guest continuation option.
 *
 * Features:
 * - Sign up / Sign in mode switching
 * - Email and password validation
 * - Success screen with auto-close
 * - Error handling and display
 * - "Continue as Guest" option
 * - Session storage tracking for auth prompts
 *
 * @component
 * @example
 * ```tsx
 * <AuthModal
 *   show={showAuth}
 *   onClose={() => setShowAuth(false)}
 *   onSignUp={async (email, password) => {
 *     const result = await authService.signUp(email, password);
 *     return result;
 *   }}
 *   onSignIn={async (email, password) => {
 *     const result = await authService.signIn(email, password);
 *     return result;
 *   }}
 *   onAuthSuccess={(user) => {
 *     setCurrentUser(user);
 *     setIsAuthenticated(true);
 *   }}
 * />
 * ```
 */

import { useState, FormEvent } from 'react';
import type { AuthModalProps, AuthMode } from './AuthModal.types';
import {
  AUTH_CONSTANTS,
  ACCOUNT_BENEFITS,
} from './AuthModal.types';
import { sessionAdapter } from '../../lib/storage';

export default function AuthModal({
  show,
  onClose,
  mode: initialMode = 'signup',
  onSignUp,
  onSignIn,
  onContinueAsGuest,
  onAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  /**
   * Handles form submission for sign up or sign in
   */
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result =
        mode === 'signup'
          ? await onSignUp(email, password)
          : await onSignIn(email, password);

      if (result.success) {
        setSuccess(true);

        // Show success message briefly, then close
        setTimeout(() => {
          if (onAuthSuccess && result.user) {
            onAuthSuccess(result.user);
          }
          onClose();
          setSuccess(false);
          // Reset form
          setEmail('');
          setPassword('');
          setError('');
        }, AUTH_CONSTANTS.SUCCESS_SCREEN_DURATION);
      } else {
        setError(result.error || 'Authentication failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handles "Continue as Guest" action
   */
  const handleSkip = () => {
    // Mark that auth prompt has been shown
    sessionAdapter.setItem(AUTH_CONSTANTS.AUTH_PROMPT_KEY, 'true');

    if (onContinueAsGuest) {
      onContinueAsGuest();
    }

    onClose();
  };

  /**
   * Switches between sign up and sign in modes
   */
  const handleModeSwitch = () => {
    setMode(mode === 'login' ? 'signup' : 'login');
    setError(''); // Clear any errors when switching modes
  };

  // Don't render if not shown
  if (!show) return null;

  const modeConfig = AUTH_CONSTANTS.MODE_LABELS[mode];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
        {success ? (
          // Success Screen
          <div className="text-center py-8" role="status" aria-live="polite">
            <div className="text-6xl mb-4">✅</div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900">
              {modeConfig.successMessage}
            </h2>
            <p className="text-gray-600">Loading your profile...</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="text-center mb-6">
              <div className="text-5xl mb-4">☁️</div>
              <h2 className="text-2xl font-bold mb-2 text-gray-900">
                Save Your Progress (Optional)
              </h2>
              <p className="text-gray-600 text-sm mb-4">
                Create a free account to:
              </p>

              {/* Benefits List */}
              <ul className="text-left text-sm text-gray-700 mb-4 space-y-2">
                {ACCOUNT_BENEFITS.map((benefit, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-lg">{benefit.icon}</span>
                    <span>
                      <strong>{benefit.label}</strong> {benefit.description}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="text-xs text-gray-500">
                Or continue as a guest - you can sign up anytime!
              </p>
            </div>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-medium mb-1 text-gray-700"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="your@email.com"
                  required
                  disabled={loading}
                  aria-label="Email address"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-medium mb-1 text-gray-700"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={`Min. ${AUTH_CONSTANTS.MIN_PASSWORD_LENGTH} characters`}
                  minLength={AUTH_CONSTANTS.MIN_PASSWORD_LENGTH}
                  required
                  disabled={loading}
                  aria-label="Password"
                />
              </div>

              {/* Error Message */}
              {error && (
                <div
                  className="text-red-600 text-sm bg-red-50 p-3 rounded-lg"
                  role="alert"
                  aria-live="assertive"
                >
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                aria-label={mode === 'signup' ? 'Create account' : 'Sign in'}
              >
                {loading
                  ? AUTH_CONSTANTS.BUTTON_TEXT.LOADING
                  : mode === 'signup'
                    ? AUTH_CONSTANTS.BUTTON_TEXT.SIGNUP
                    : AUTH_CONSTANTS.BUTTON_TEXT.LOGIN}
              </button>
            </form>

            {/* Mode Switch & Guest Option */}
            <div className="mt-4 space-y-3">
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleModeSwitch}
                  className="text-blue-500 hover:underline text-sm"
                  disabled={loading}
                  aria-label={modeConfig.switchPrompt}
                >
                  {modeConfig.switchPrompt}
                </button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleSkip}
                  className="text-gray-500 hover:text-gray-700 text-sm transition-colors"
                  disabled={loading}
                  aria-label="Continue as guest"
                >
                  Continue as Guest →
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
