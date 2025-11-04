import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  getUserProfile,
  createUserProfile,
  checkProfileCompletion,
} from '../services/profileService';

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

  // Initialize auth state
  useEffect(() => {
    let mounted = true;
    console.log('🔐 AuthContext: Starting initialization...');

    // Skip getSession - it hangs
    // For guest users, create a fake user from localStorage
   // ALWAYS create guest user (don't require email)
const guestEmail = localStorage.getItem('pathwise_beta_email') || 'guest-student@mypathwiz.com';
const guestId = 'e57fc8e7-24d0-43c1-8deb-24375dd80fbb';

console.log('✅ AuthContext: Creating guest user', { email: guestEmail });

const guestUser = {
  id: guestId,
  email: guestEmail,
  role: 'authenticated'
};

setUser(guestUser);
setSession({ user: guestUser });

// Load user role from localStorage if exists
const savedRole = localStorage.getItem('userRole');
if (savedRole) {
  console.log('🔐 AuthContext: Loaded role from localStorage:', savedRole);
  setUserRole(savedRole);
}

    setLoading(false);
    console.log('✅ AuthContext: Initialization complete (bypassed getSession)');

    return () => { mounted = false; };
  }, []);

  /**
   * Sign in with email and password
   */
  const signIn = async (email, password) => {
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
  };

  /**
   * Sign up with email and password
   */
  const signUp = async (email, password, metadata = {}) => {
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
  };

  /**
   * Sign out
   */
  const signOut = async () => {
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
  };

  /**
   * Set user role (student/parent/counselor)
   * Persists to localStorage for guest mode
   */
  const setRole = (role) => {
    setUserRole(role);
    localStorage.setItem('userRole', role);
  };

  /**
   * Guest mode sign in (no authentication required)
   * Used for demo/testing purposes
   */
  const signInAsGuest = (role) => {
    const guestUser = {
      id: 'guest-' + Date.now(),
      email: `guest-${role}@mypathwiz.com`,
      role: role,
      isGuest: true,
    };

    setUser(guestUser);
    setUserRole(role);
    localStorage.setItem('userRole', role);
    localStorage.setItem('guestUser', JSON.stringify(guestUser));

    return { data: { user: guestUser }, error: null };
  };

  /**
   * Check if current user is a guest
   */
  const isGuest = () => {
    return user?.isGuest === true || localStorage.getItem('guestUser') !== null;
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
    profileCompleted: profile?.profile_completed || false,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
