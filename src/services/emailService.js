/**
 * Email Collection Service
 *
 * Saves beta signup emails to Supabase and tracks in Google Analytics
 */

import { supabase } from '../lib/supabase';

export const EmailService = {
  /**
   * Validate email format
   */
  validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  },

  /**
   * Save email to Supabase beta_signups table
   * Also tracks in Google Analytics
   */
  async saveEmail(email, metadata = {}) {
    try {
      // Validate email
      if (!this.validateEmail(email)) {
        return {
          success: false,
          error: 'Invalid email format'
        };
      }

      // Prepare data
      const emailData = {
        email: email.toLowerCase().trim(),
        role: metadata.role || 'student', // Required field in schema
        source: metadata.source || 'quick_profile',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Check if email already exists
      const { data: existing, error: checkError } = await supabase
        .from('beta_signups')
        .select('id, email')
        .eq('email', emailData.email)
        .single();

      let result;
      let isUpdate = false;

      if (existing) {
        // Update existing record
        const { data, error } = await supabase
          .from('beta_signups')
          .update({
            updated_at: emailData.updated_at,
            source: emailData.source,
            role: emailData.role
          })
          .eq('email', emailData.email)
          .select();

        if (error) throw error;

        result = data;
        isUpdate = true;
        if (import.meta.env.DEV) console.log('📧 Email updated in Supabase:', emailData.email);
      } else {
        // Insert new record
        const { data, error } = await supabase
          .from('beta_signups')
          .insert([emailData])
          .select();

        if (error) throw error;

        result = data;
        if (import.meta.env.DEV) console.log('📧 Email saved to Supabase:', emailData.email);
      }

      // Track in Google Analytics
      if (typeof gtag !== 'undefined') {
        gtag('event', 'email_captured', {
          event_category: 'engagement',
          event_label: 'beta_signup',
          value: isUpdate ? 0 : 1
        });
        if (import.meta.env.DEV) console.log('📊 Google Analytics: email_captured event sent');
      }

      return {
        success: true,
        email: emailData.email,
        data: result?.[0] || emailData,
        updated: isUpdate
      };

    } catch (error) {
      console.error('❌ Failed to save email:', error.message);

      // Don't expose email in error (privacy)
      return {
        success: false,
        error: 'Failed to save email. Please try again.'
      };
    }
  },

  /**
   * Track email skip event in Google Analytics
   */
  trackEmailSkip() {
    if (typeof gtag !== 'undefined') {
      gtag('event', 'email_skipped', {
        event_category: 'engagement',
        event_label: 'guest_mode'
      });
      if (import.meta.env.DEV) console.log('📊 Google Analytics: email_skipped event sent');
    }
  }
};
