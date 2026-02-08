import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  getUserProfile,
  createUserProfile,
  checkProfileCompletion,
} from '../services/profileService';
import { StorageHelper } from '../utils/storage';
import { storageAdapter } from '../lib/storage';
import { Capacitor } from '@capacitor/core';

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

        // Sync DB profile to localStorage for ResultsPage and ProtectedRoute
        // This ensures multi-device users get correct data even with empty localStorage
        const profileForStorage = {
          grade: data.grade || data.grade_level,
          state: data.state,
          residency_country: data.residency_country || 'us',
          residency_region: data.residency_region,
          gpa_range: data.gpa_range,
          test_score_range: data.test_score_range,
          budget: data.budget,
          major: data.major || data.major_interests,
          profile_complete: data.profile_complete ?? data.profile_completed ?? true,
          quick_profile: data.quick_profile ?? true,
          // Preserve any extra fields from DB
          extracurriculars: data.extracurriculars,
          awards: data.awards,
          first_generation: data.first_generation,
          financial_need_level: data.financial_need_level,
        };
        StorageHelper.save('profile', profileForStorage);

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

    // Safety net: never let loading hang more than 8 seconds
    const loadingTimeout = setTimeout(() => {
      if (mounted) {
        console.warn('⚠️ AuthContext: Loading timeout reached (8s), forcing ready state');
        setLoading(false);
      }
    }, 8000);

    const initializeAuth = async () => {
      try {
        console.log('🔐 AuthContext: Calling getSession...');
        const { data: { session }, error } = await supabase.auth.getSession();
        console.log('🔐 AuthContext: getSession returned', { hasSession: !!session, error: error?.message });

        if (error) {
          throw error;
        }

        if (session?.user) {
          setUser(session.user);
          setSession(session);

          // CRITICAL: Set loading to false BEFORE profile fetch
          // Profile data is not needed for routing decisions - auth state is enough
          if (mounted) {
            setLoading(false);
            clearTimeout(loadingTimeout);
            console.log('✅ AuthContext: Initialization complete (authenticated)');
          }

          // Fetch profile in background (non-blocking)
          fetchUserProfile(session.user.id).catch(err =>
            console.warn('⚠️ Profile fetch error (non-fatal):', err)
          );
        } else {
          setUser(null);
          setSession(null);
          if (mounted) {
            setLoading(false);
            clearTimeout(loadingTimeout);
            console.log('✅ AuthContext: Initialization complete (no session)');
          }
        }
      } catch (error) {
        console.error('Auth error:', error);
        setUser(null);
        setSession(null);
        if (mounted) {
          setLoading(false);
          clearTimeout(loadingTimeout);
        }
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('🔐 AuthContext: onAuthStateChange event:', event);
        if (session?.user) {
          setUser(session.user);
          setSession(session);
          // Background profile fetch (non-blocking)
          fetchUserProfile(session.user.id).catch(() => {});
        } else {
          setUser(null);
          setSession(null);
        }
      }
    );

    return () => {
      mounted = false;
      clearTimeout(loadingTimeout);
      subscription?.unsubscribe();
    };
  }, []);

  // Deep link listener for native OAuth callbacks
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let cleanup;
    import('@capacitor/app').then(({ App }) => {
      App.addListener('appUrlOpen', async ({ url }) => {
        if (url.includes('auth/callback')) {
          const { Browser } = await import('@capacitor/browser');
          await Browser.close();
        }
      }).then(handle => { cleanup = handle; });
    });
    return () => { if (cleanup) cleanup.remove(); };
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
      const savedRole = storageAdapter.getItem('userRole');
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
      storageAdapter.removeItem('userRole');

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
    storageAdapter.setItem('userRole', role);
  }, []);

  /**
   * Sign in with Google OAuth
   */
  const signInWithGoogle = useCallback(async () => {
    if (Capacitor.isNativePlatform()) {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'com.mypathwiz.app://auth/callback',
          skipBrowserRedirect: true,
        }
      });
      if (data?.url) {
        const { Browser } = await import('@capacitor/browser');
        await Browser.open({ url: data.url });
      }
      return { data, error };
    }
    // Web: existing flow, unchanged
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/profile-setup`
      }
    });
    return { data, error };
  }, []);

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
    signInWithGoogle,
    isAuthenticated: !!user,
    profileCompleted: profile?.profile_complete || false, // FIX: Use 'profile_complete' not 'profile_completed'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
