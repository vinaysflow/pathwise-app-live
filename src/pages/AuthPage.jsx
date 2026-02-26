import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Capacitor } from '@capacitor/core';
import { Analytics } from '../services/analytics';

/**
 * Authentication Page
 *
 * Handles sign in and sign up with email/password
 * or allows guest mode access
 */

const AuthPage = () => {
  const [mode, setMode] = useState('signin'); // 'signin' or 'signup' or 'forgot'
  const [resetSent, setResetSent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const { signIn, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (mode === 'signup') {
      Analytics.track('Sign Up Form Viewed');
    }
  }, [mode]);

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const { error: oauthError } = await signInWithGoogle();
      if (oauthError) {
        setError(oauthError.message || 'Google sign-in is not available yet');
      } else {
        Analytics.track('Login Completed', { method: 'google' });
      }
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailValid) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    try {
      let result;
      if (mode === 'signin') {
        result = await signIn(email, password);
      } else {
        result = await signUp(email, password);
      }

      if (result.error) {
        setError(result.error.message);
      } else if (mode === 'signup') {
        Analytics.track('Sign Up Completed', { method: 'email', source: document.referrer || 'direct' });
        navigate('/profile-setup');
      } else {
        Analytics.track('Login Completed', { method: 'email' });
        navigate(result.profileComplete ? '/dashboard' : '/profile-setup');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailValid) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: Capacitor.isNativePlatform()
          ? 'com.mypathwiz.app://auth?mode=reset'
          : `${window.location.origin}/auth?mode=reset`,
      });

      if (error) {
        setError(error.message);
      } else {
        setResetSent(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gradient-bg min-h-screen-dvh flex items-center justify-center p-4 md:p-6">
      <div className="glass rounded-xl md:rounded-2xl p-6 md:p-8 max-w-md w-full fade-in">
        {/* Header */}
        <div className="text-center mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
            {mode === 'forgot' ? 'Reset Password' : mode === 'signin' ? 'Welcome Back!' : 'Create Account'}
          </h1>
          <p className="text-sm md:text-base text-white/70">
            {mode === 'forgot'
              ? 'Enter your email and we\'ll send you a reset link'
              : mode === 'signin'
              ? 'Sign in to continue your college journey'
              : 'Join MyPathWiz and start planning'}
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3 mb-4" data-testid="auth-error">
            <p className="text-red-200 text-sm">{error}</p>
          </div>
        )}

        {/* Reset Email Sent */}
        {resetSent && (
          <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-3 mb-4">
            <p className="text-green-200 text-sm">
              ✅ Password reset email sent! Check your inbox (and spam folder) for a link to reset your password.
            </p>
          </div>
        )}

        {/* Google SSO */}
        {mode !== 'forgot' && (
          <div className="mb-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || loading}
              data-testid="google-signin-button"
              aria-label="Continue with Google"
              className="w-full flex items-center justify-center gap-3 py-3 md:py-3.5 rounded-lg bg-white text-gray-800 font-medium hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 text-base"
            >
              {googleLoading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {/* OR Divider */}
            <div className="flex items-center gap-4 mt-4">
              <div className="flex-1 h-px bg-white/20" />
              <span className="text-white/50 text-sm">or</span>
              <div className="flex-1 h-px bg-white/20" />
            </div>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={mode === 'forgot' ? handleForgotPassword : handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-white/80 text-xs md:text-sm font-medium mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              data-testid="email-input"
              className="w-full px-4 py-3 md:py-3.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 text-base"
              placeholder="your@email.com"
              required
            />
          </div>

          {/* Password */}
          {mode !== 'forgot' && (
            <div>
              <label className="block text-white/80 text-xs md:text-sm font-medium mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 md:py-3.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 text-base"
                placeholder="••••••••"
                required
              />
            </div>
          )}

          {/* Forgot Password Link */}
          {mode === 'signin' && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                  setResetSent(false);
                }}
                className="text-white/60 text-xs hover:text-white/80 transition-colors"
              >
                Forgot password?
              </button>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            data-testid="submit-button"
            className="w-full py-3 md:py-3.5 rounded-lg bg-white text-purple-600 font-semibold hover:bg-white/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 text-base md:text-lg"
          >
            {loading
              ? 'Loading...'
              : mode === 'forgot'
              ? 'Send Reset Link'
              : mode === 'signin'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        {/* Toggle Mode */}
        <div className="text-center mt-6">
          {mode === 'forgot' ? (
            <p className="text-white/60 text-xs md:text-sm">
              Remember your password?{' '}
              <button
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setResetSent(false);
                }}
                className="text-white underline hover:text-white/80 transition-colors"
              >
                Sign In
              </button>
            </p>
          ) : (
            <p className="text-white/60 text-xs md:text-sm">
              {mode === 'signin'
                ? "Don't have an account? "
                : 'Already have an account? '}
              <button
                onClick={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                  setError('');
                }}
                className="text-white underline hover:text-white/80 transition-colors"
              >
                {mode === 'signin' ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          )}
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4 my-6">
          <div className="flex-1 h-px bg-white/20"></div>
          <span className="text-white/60 text-xs md:text-sm">OR</span>
          <div className="flex-1 h-px bg-white/20"></div>
        </div>

        {/* Guest Mode */}
        <button
          onClick={() => navigate('/')}
          className="w-full py-3 md:py-3.5 rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors active:scale-95 text-sm md:text-base"
        >
          ← Back to Role Selection
        </button>
      </div>
    </div>
  );
};

export default AuthPage;
