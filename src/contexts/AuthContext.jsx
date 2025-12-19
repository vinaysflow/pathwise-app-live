import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  getUserProfile,
  createUserProfile,
  checkProfileCompletion,
} from '../services/profileService';
import { v4 as uuidv4 } from 'uuid';

/**
 * Authentication Context
 *
 * Manages authentication state and user role (student/parent/counselor)
 * Integrates with Supabase for authentication and profile data
 */

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null); // User profile from public.users
  const [userRole, setUserRole] = useState(null); // 'student' | 'parent' | 'counselor'
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

  /**
   * Fetch user profile from database
   */
  const fetchUserProfile = async (userId) => {
    if (!userId) return;

    try {
      const { data, error } = await getUserProfile(userId);

      if (error) {
        console.error('Error fetching profile:', error);
        // Profile doesn't exist yet - that's okay, they'll complete it later
        setProfile(null);
        return;
      }

      if (data) {
        setProfile(data);

        // Set role from profile if available
        if (data.grade_level && !userRole) {
          setUserRole('student');
        }
      } else {
        // No profile yet - that's okay
        setProfile(null);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setProfile(null);
    }
  };

  /**
   * ✅ FIX #4: Refresh profile from localStorage (for guest users) or database
   * Call this after profile updates to sync AuthContext with latest data
   */
  const refreshProfile = useCallback(async () => {
    console.log('🔄 AuthContext: Refreshing profile...');

    // For guest users: reload from localStorage
    const isGuestUser = user?.isGuest === true || sessionStorage.getItem('guestUser') === 'true';

    if (isGuestUser) {
      const storedProfile = localStorage.getItem('pathwise-profile');
      if (storedProfile) {
        try {
          const parsedProfile = JSON.parse(storedProfile);
          setProfile(parsedProfile);
          console.log('✅ AuthContext: Profile refreshed from localStorage');
        } catch (error) {
          console.error('Error parsing stored profile:', error);
        }
      }
    } else if (user?.id) {
      // For authenticated users: re-fetch from database
      await fetchUserProfile(user.id);
      console.log('✅ AuthContext: Profile refreshed from database');
    }
  }, [user]);

  // Initialize auth state
  useEffect(() => {
    let mounted = true;
    console.log('🔐 AuthContext: Starting initialization...');

    // Skip getSession - it hangs
    // For guest users, create a fake user from localStorage
   // ALWAYS create guest user (don't require email)
const guestEmail = localStorage.getItem('pathwise_beta_email') || 'guest-student@mypathwiz.com';

// ✅ FIX: Generate unique guest ID for each SESSION (not persistent across browser closes)
// SECURITY: Use sessionStorage to prevent UUID collision on shared devices
// Each browser tab/window gets its own isolated session
let guestId = sessionStorage.getItem('pathwise_guest_id');

if (!guestId) {
  // Generate new UUID for this session (Supabase requires UUID format)
  guestId = uuidv4();

  // Store in sessionStorage (auto-cleared when tab closes)
  sessionStorage.setItem('pathwise_guest_id', guestId);
  console.log('✅ AuthContext: Generated NEW session UUID:', guestId);
} else {
  console.log('✅ AuthContext: Using EXISTING session ID:', guestId);
}

console.log('✅ AuthContext: Creating guest user', { email: guestEmail, id: guestId });

const guestUser = {
  id: guestId,
  email: guestEmail,
  role: 'authenticated',
  isGuest: true  // FIX: Mark as guest user so ProtectedRoute can detect it
};

// Also set sessionStorage flag for isGuest() function check
// SECURITY: Use sessionStorage for session isolation
sessionStorage.setItem('guestUser', 'true');

setUser(guestUser);
setSession({ user: guestUser });

// Load user role from localStorage if exists
const savedRole = localStorage.getItem('userRole');
if (savedRole) {
  console.log('🔐 AuthContext: Loaded role from localStorage:', savedRole);
  setUserRole(savedRole);
}

// ✅ FIX #2: Load guest profile from localStorage on initialization
// This syncs AuthContext.profile state with localStorage (source of truth for guests)
const storedProfile = localStorage.getItem('pathwise-profile');
if (storedProfile) {
  try {
    const parsedProfile = JSON.parse(storedProfile);
    setProfile(parsedProfile);
    console.log('✅ AuthContext: Loaded profile from localStorage', {
      profile_complete: parsedProfile.profile_complete,
      enhanced_profile_submitted: parsedProfile.enhanced_profile_submitted
    });
  } catch (error) {
    console.error('❌ AuthContext: Error parsing stored profile:', error);
  }
}

    setLoading(false);
    console.log('✅ AuthContext: Initialization complete (bypassed getSession)');

    return () => { mounted = false; };
  }, []);

  // ✅ FIX #4: Listen for localStorage changes (cross-tab sync)
  useEffect(() => {
    const handleStorageChange = (event) => {
      // Only respond to profile changes
      if (event.key === 'pathwise-profile' && event.newValue) {
        console.log('🔄 AuthContext: Profile changed in another tab, syncing...');
        try {
          const updatedProfile = JSON.parse(event.newValue);
          setProfile(updatedProfile);
          console.log('✅ AuthContext: Profile synced across tabs');
        } catch (error) {
          console.error('Error syncing profile across tabs:', error);
        }
      }
    };

    // Listen for storage events (fired when localStorage changes in OTHER tabs)
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  /**
   * Sign in with email and password
   */
  const signIn = useCallback(async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      setUser(data.user);
      setSession(data.session);

      // Fetch user profile from public.users
      if (data.user) {
        await fetchUserProfile(data.user.id);
      }

      // Load user role from profile or localStorage
      const savedRole = localStorage.getItem('userRole');
      if (savedRole) {
        setUserRole(savedRole);
      }

      return { data, error: null };
    } catch (error) {
      console.error('Sign in error:', error);
      return { data: null, error };
    }
  }, []);

  /**
   * Sign up with email and password
   */
  const signUp = useCallback(async (email, password, metadata = {}) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata,
        },
      });

      if (error) throw error;

      // Create user profile in public.users table
      if (data.user) {
        const profileData = {
          email: data.user.email,
          full_name: metadata.full_name || null,
        };

        const { error: profileError } = await createUserProfile(
          data.user.id,
          profileData
        );

        if (profileError) {
          console.error('Error creating user profile:', profileError);
          // Don't fail signup if profile creation fails, user can complete later
        }

        // Fetch the newly created profile
        await fetchUserProfile(data.user.id);
      }

      setUser(data.user);
      setSession(data.session);

      return { data, error: null };
    } catch (error) {
      console.error('Sign up error:', error);
      return { data: null, error };
    }
  }, []);

  /**
   * Sign out
   */
  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      setUser(null);
      setSession(null);
      setUserRole(null);
      localStorage.removeItem('userRole');

      return { error: null };
    } catch (error) {
      console.error('Sign out error:', error);
      return { error };
    }
  }, []);

  /**
   * Set user role (student/parent/counselor)
   * Persists to localStorage for guest mode
   */
  const setRole = useCallback((role) => {
    setUserRole(role);
    localStorage.setItem('userRole', role);
  }, []);

  /**
   * Guest mode sign in (no authentication required)
   * Used for demo/testing purposes
   */
  const signInAsGuest = useCallback((role) => {
    const guestUser = {
      id: uuidv4(), // Generate UUID for Supabase compatibility
      email: `guest-${role}@mypathwiz.com`,
      role: role,
      isGuest: true,
    };

    setUser(guestUser);
    setUserRole(role);
    localStorage.setItem('userRole', role);
    localStorage.setItem('guestUser', JSON.stringify(guestUser));
    // Note: guest_id already stored in sessionStorage (lines 108-115) - session-based for security

    return { data: { user: guestUser }, error: null };
  }, []);

  /**
   * Check if current user is a guest
   * ✅ FIX: Use sessionStorage to match initialization storage (line 132)
   */
  const isGuest = () => {
    return user?.isGuest === true || sessionStorage.getItem('guestUser') !== null;
  };

  const value = {
    user,
    profile,
    userRole,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    setRole,
    signInAsGuest,
    isGuest: isGuest(),
    profileCompleted: profile?.profile_complete || false, // FIX: Use 'profile_complete' not 'profile_completed'
    refreshProfile, // ✅ FIX #4: Expose refreshProfile method for components
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
