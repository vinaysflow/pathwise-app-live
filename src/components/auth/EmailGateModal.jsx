/**
 * Email Gate Modal
 *
 * Captures email when guest users try to access premium features.
 * Creates Supabase Auth account and tracks in Google Analytics.
 *
 * Design: Mobile-first, 2-field form (email + password)
 *
 * Props:
 * - isOpen: Boolean - Show/hide modal
 * - onClose: Function - Close handler
 * - onSuccess: Function - Success handler (receives new user)
 * - schoolName: String - School name for context (legacy)
 * - feature: String - Feature name (e.g., "View School Details")
 * - metadata: Object - Additional context (school_name, category, etc.)
 */

import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import Modal from '../ui/Modal';
import toast from 'react-hot-toast';

/**
 * Send admin notification email (client-side)
 * Calls Supabase Edge Function directly - no database trigger needed!
 */
const sendAdminNotification = async (email, feature, metadata) => {
  try {
    // Get Supabase project URL from environment
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

    if (!supabaseUrl) {
      console.warn('⚠️ VITE_SUPABASE_URL not set - admin notification skipped');
      return;
    }

    const functionUrl = `${supabaseUrl}/functions/v1/send-admin-notification`;

    console.log('📧 Sending admin notification to:', functionUrl);

    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        created_at: new Date().toISOString(),
        context: feature || 'Email Gate Signup',
        metadata: {
          school_name: metadata?.school_name || 'N/A',
          feature: feature || 'Unknown',
          ...metadata
        }
      })
    });

    if (response.ok) {
      console.log('✅ Admin notification sent successfully');
    } else {
      const errorText = await response.text();
      console.warn('⚠️ Admin notification failed:', response.status, errorText);
    }
  } catch (error) {
    console.error('❌ Admin notification error:', error);
    // Non-blocking - don't throw
  }
};

const EmailGateModal = ({
  isOpen,
  onClose,
  onSuccess,
  schoolName, // Legacy prop - deprecated in favor of metadata.school_name
  feature = 'Email Gate',
  metadata = {}
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate inputs
      if (!email || !password) {
        toast.error('Please enter both email and password');
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        toast.error('Password must be at least 6 characters');
        setLoading(false);
        return;
      }

      // Sign up with Supabase Auth
      // Pass context metadata for admin notifications (database trigger reads this)
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            created_via: 'email_gate',
            signup_context: feature,
            feature: feature,
            school_name: metadata.school_name || schoolName || 'N/A',
            ...metadata // Include all additional metadata
          }
        }
      });

      if (error) {
        // Handle specific errors
        if (error.message.includes('already registered')) {
          toast.error('This email is already registered. Try signing in instead.');
        } else {
          toast.error(error.message);
        }
        setLoading(false);
        return;
      }

      // Track signup in Google Analytics
      if (typeof window.trackGAEvent === 'function') {
        window.trackGAEvent(
          'sign_up',
          'user_acquisition',
          'email_gate_add_to_applications',
          null,
          {
            method: 'email',
            school_name: schoolName,
          }
        );
      }

      // ✨ Send admin notification (client-side, no database trigger needed!)
      sendAdminNotification(email, feature, metadata).catch(err => {
        console.error('⚠️ Admin notification failed (non-blocking):', err);
        // Don't show error to user - this is just for admin
      });

      // Success!
      toast.success('Account created! Adding school to your list...', { duration: 2500 });

      // Close modal and trigger success callback
      onSuccess(data.user);

    } catch (err) {
      console.error('Signup error:', err);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignInInstead = () => {
    onClose();
    // Navigate to /auth with return URL
    window.location.href = '/auth?returnUrl=/results';
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-6 md:p-8">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">📚</div>
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
            Save Your College List
          </h2>
          <p className="text-white/70 text-sm md:text-base">
            Create a free account to track applications and get personalized recommendations
          </p>
        </div>

        {/* Context Preview - Show what user is trying to access */}
        {(metadata.school_name || schoolName) && (
          <div className="glass rounded-lg p-4 mb-6 border border-white/20">
            <p className="text-white/60 text-xs mb-1">
              {feature === 'Add to Applications' && 'You\'re adding:'}
              {feature === 'View School Details' && 'Viewing details for:'}
              {feature === 'View Scholarships' && 'Viewing scholarships at:'}
              {!['Add to Applications', 'View School Details', 'View Scholarships'].includes(feature) && 'School:'}
            </p>
            <p className="text-white font-semibold">{metadata.school_name || schoolName}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full px-4 py-3 rounded-lg glass text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
              required
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-4 py-3 rounded-lg glass text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
              required
              minLength={6}
            />
            <p className="text-white/40 text-xs mt-1">
              Minimum 6 characters
            </p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating Account...' : 'Create Account & Add School'}
          </button>
        </form>

        {/* Sign In Link */}
        <div className="mt-4 text-center">
          <p className="text-white/60 text-sm">
            Already have an account?{' '}
            <button
              onClick={handleSignInInstead}
              className="text-blue-400 hover:text-blue-300 font-medium"
            >
              Sign in
            </button>
          </p>
        </div>

        {/* Privacy Note */}
        <div className="mt-6 text-center">
          <p className="text-white/40 text-xs">
            By creating an account, you agree to our Terms of Service and Privacy Policy.
            We'll never share your email.
          </p>
        </div>
      </div>
    </Modal>
  );
};

export default EmailGateModal;
