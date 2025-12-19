/**
 * Email Gate Modal
 *
 * Captures email when guest users try to access premium features.
 * Sends magic link (passwordless) via Supabase OTP and tracks in Google Analytics.
 *
 * Design: Mobile-first, 1-field form (email only, no password)
 *
 * Props:
 * - isOpen: Boolean - Show/hide modal
 * - onClose: Function - Close handler
 * - onSuccess: Function - Success handler (receives user with email)
 * - schoolName: String - School name for context (legacy)
 * - feature: String - Feature name (e.g., "Add to Applications")
 * - metadata: Object - Additional context (school_name, category, etc.)
 *
 * Pricing: Free tier with optional Premium ($89.99/year)
 */

import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import Modal from '../ui/Modal';
import toast from 'react-hot-toast';

/**
 * Send admin notification email (client-side)
 * Uses Web3Forms - super simple, no backend needed!
 */
const sendAdminNotification = async (email, feature, metadata) => {
  try {
    console.log('📧 Sending admin notification via Web3Forms');

    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        access_key: 'fdedb2eb-d1a2-4b3a-9d16-ef173e5a3973',
        subject: `🎓 New PathWiz Signup - ${feature}`,
        from_name: 'PathWiz Notifications',
        to: 'vinay@aurviaglobal.com',
        message: `
New User Signup!

📧 Email: ${email}
⏰ Time: ${new Date().toLocaleString()}
🎯 Feature: ${feature}
🏫 School: ${metadata?.school_name || 'N/A'}

View in Supabase: https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/auth/users
        `.trim()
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
  const [loading, setLoading] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate email
      if (!email) {
        toast.error('Please enter your email');
        setLoading(false);
        return;
      }

      // Send magic link via Supabase OTP
      const { data, error } = await supabase.auth.signInWithOtp({
        email: email.toLowerCase().trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/results`,
          data: {
            created_via: 'email_gate_magic_link',
            signup_context: feature,
            feature: feature,
            school_name: metadata.school_name || schoolName || 'N/A',
            ...metadata // Include all additional metadata
          }
        }
      });

      if (error) {
        toast.error(error.message);
        setLoading(false);
        return;
      }

      // Save email to beta_signups for tracking
      try {
        await supabase
          .from('beta_signups')
          .upsert({
            email: email.toLowerCase().trim(),
            role: 'student',
            source: 'email_gate_magic_link',
            created_at: new Date().toISOString()
          }, {
            onConflict: 'email'
          });
      } catch (err) {
        console.warn('Failed to save to beta_signups:', err);
        // Non-blocking
      }

      // Track email capture in Google Analytics with enhanced metadata
      if (typeof window.trackGAEvent === 'function') {
        // 1. Set User ID for cross-session tracking
        if (typeof window.gtag === 'function') {
          window.gtag('config', window.GA_MEASUREMENT_ID || 'G-XXXXXXXXXX', {
            'user_id': email.toLowerCase().trim()
          });
          console.log('📊 GA: Set User ID:', email.toLowerCase().trim());
        }

        // 2. Track email_captured event with comprehensive metadata
        window.trackGAEvent(
          'email_captured',
          'email_gate',
          feature || 'unknown',
          null,
          {
            method: 'magic_link',
            email: email.toLowerCase().trim(), // Track email for analytics
            feature: feature,
            school_name: metadata.school_name || schoolName,
            category: metadata.category,
            timestamp: new Date().toISOString(),
            ...metadata // Include all additional metadata
          }
        );
        console.log('📊 GA: Tracked email_captured event', {
          feature,
          email: email.toLowerCase().trim(),
          metadata
        });
      }

      // ✨ Send admin notification
      sendAdminNotification(email, feature, metadata).catch(err => {
        console.error('⚠️ Admin notification failed (non-blocking):', err);
      });

      // Show success state
      setMagicLinkSent(true);
      toast.success('✅ Check your email for a login link!', { duration: 5000 });

      // 🔑 CRITICAL: Save email to localStorage so we don't ask again
      localStorage.setItem('pathwise_captured_email', email.toLowerCase().trim());
      console.log('🔑 EmailGateModal: Saved email to localStorage - user will bypass future gates');

      // Execute pending action immediately (user can continue as guest with email)
      onSuccess({ email, isGuest: true, pendingVerification: true, emailCaptured: true });

    } catch (err) {
      console.error('Magic link error:', err);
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

        {!magicLinkSent ? (
          // Show email input form
          <>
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
                <p className="text-white/60 text-xs mt-2">
                  ✨ No password needed - we'll email you a login link
                </p>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending Link...' : 'Save My List →'}
              </button>

              <p className="text-white/40 text-xs text-center">
                Takes 5 seconds. 100% free. No credit card.
              </p>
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
                We'll never share your email. Free forever.
              </p>
            </div>
          </>
        ) : (
          // Show success state after sending
          <div className="text-center py-8">
            <div className="text-6xl mb-4">📧</div>
            <h3 className="text-2xl font-bold text-white mb-2">Check Your Email!</h3>
            <p className="text-white/70 mb-4">
              We sent a login link to <strong>{email}</strong>
            </p>
            <p className="text-white/60 text-sm mb-6">
              Click the link in the email to access your saved schools.
              You can keep browsing while you wait!
            </p>
            <button
              onClick={onClose}
              className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-all"
            >
              Continue Browsing
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default EmailGateModal;
