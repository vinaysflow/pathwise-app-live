import { supabase } from '../lib/supabase';

/**
 * Profile Service
 *
 * Handles user profile CRUD operations with the public.users table
 */

/**
 * Fetch user profile from public.users table
 * @param {string} userId - User's auth ID
 * @returns {Promise<{data: Object|null, error: Error|null}>}
 */
export const getUserProfile = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return { data: null, error: null };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return { data: null, error };
  }
};

/**
 * Create user profile in public.users table
 * Called after signup
 * @param {string} userId - User's auth ID
 * @param {Object} profileData - Profile data
 * @returns {Promise<{data: Object|null, error: Error|null}>}
 */
export const createUserProfile = async (userId, profileData = {}) => {
  try {
    // #region agent log
    fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'profileService.js:44',message:'Create profile attempt',data:{hasUserId:!!userId,hasEmail:!!profileData?.email,hasFullName:!!profileData?.full_name},timestamp:Date.now(),sessionId:'debug-session',runId:'profile-1',hypothesisId:'H4'})}).catch(()=>{});
    // #endregion
    const { data, error } = await supabase
      .from('users')
      .upsert(
        {
          id: userId,
          email: profileData.email || null,
          full_name: profileData.full_name || null,
          profile_complete: profileData.profile_complete ?? false,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'id',
          ignoreDuplicates: false,
        }
      )
      .select()
      .maybeSingle();

    // #region agent log
    fetch('http://127.0.0.1:7244/ingest/4fe7f874-9aa5-4a73-8648-155c577bf312',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'profileService.js:59',message:'Create profile result',data:{hasError:!!error,code:error?.code||null,status:error?.status||null,message:error?.message||null},timestamp:Date.now(),sessionId:'debug-session',runId:'profile-1',hypothesisId:'H4'})}).catch(()=>{});
    // #endregion
    if (error) throw error;

    if (!data) {
      return { data: null, error: null };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error creating user profile:', error);
    return { data: null, error };
  }
};

/**
 * Update user profile
 * @param {string} userId - User's auth ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<{data: Object|null, error: Error|null}>}
 */
export const updateUserProfile = async (userId, updates) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return { data: null, error: null };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error updating user profile:', error);
    return { data: null, error };
  }
};

/**
 * Check if user has completed their profile
 * @param {string} userId - User's auth ID
 * @returns {Promise<{completed: boolean, profile: Object|null}>}
 */
export const checkProfileCompletion = async (userId) => {
  try {
    const { data, error } = await getUserProfile(userId);

    if (error || !data) {
      return { completed: false, profile: null };
    }

    return {
      completed: data.profile_complete || false, // ✅ FIXED: Use 'profile_complete' not 'profile_completed'
      profile: data,
    };
  } catch (error) {
    console.error('Error checking profile completion:', error);
    return { completed: false, profile: null };
  }
};

/**
 * Mark profile as completed
 * @param {string} userId - User's auth ID
 * @returns {Promise<{data: Object|null, error: Error|null}>}
 */
export const markProfileComplete = async (userId) => {
  return updateUserProfile(userId, {
    profile_complete: true, // ✅ FIXED: Use 'profile_complete' not 'profile_completed'
    profile_completed_at: new Date().toISOString(), // Keep timestamp field name for historical tracking
  });
};
