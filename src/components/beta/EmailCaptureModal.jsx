import React, { useState } from 'react';
import { storageAdapter } from '../../lib/storage';

/**
 * Email Capture Modal for Beta Access
 *
 * Collects email addresses for beta access without requiring full registration.
 * Stores in beta_signups table for future onboarding.
 */

const EmailCaptureModal = ({ isOpen, onClose, onSuccess }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/beta_signups`,
        {
          method: 'POST',
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            role,
            source: 'landing_page',
            status: 'pending'
          })
        }
      );

      if (response.ok) {
        // Store email in localStorage for guest session
        storageAdapter.setItem('beta_email', email);
        storageAdapter.setItem('beta_role', role);

        if (onSuccess) {
          onSuccess({ email, role });
        }
      } else {
        const errorText = await response.text();
        console.error('Beta signup failed:', errorText);
        setError('Failed to save email. Please try again.');
      }
    } catch (err) {
      console.error('Beta signup error:', err);
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">
            Welcome to PathWise Beta
          </h2>
          <p className="text-white/70">
            Enter your email to get started with your college journey
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Input */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-2">
              I am a...
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['student', 'parent', 'counselor'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    role === r
                      ? 'bg-purple-600 text-white'
                      : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3">
              <p className="text-red-200 text-sm">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || !email}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-lg hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {loading ? 'Getting Started...' : 'Get Started'}
          </button>

          {/* Skip Button */}
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 bg-white/10 text-white/80 font-medium rounded-lg hover:bg-white/20 transition-all"
          >
            Skip for Now
          </button>

          {/* Privacy Note */}
          <p className="text-white/50 text-xs text-center">
            We'll never share your email. Unsubscribe anytime.
          </p>
        </form>
      </div>
    </div>
  );
};

export default EmailCaptureModal;
