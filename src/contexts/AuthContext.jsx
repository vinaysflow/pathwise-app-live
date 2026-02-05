import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  getUserProfile,
  createUserProfile,
  checkProfileCompletion,
} from '../services/profileService';
import { StorageHelper } from '../utils/storage';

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

  const migrateGuestData = async (authenticatedUser) => {
    const guestProfile = StorageHelper.load('profile');
    if (!guestProfile || !authenticatedUser?.id) {
      return;
    }

    const mappedProfile = {
      id: authenticatedUser.id,
      email: authenticatedUser.email || null,
      full_name: guestProfile.full_name ?? guestProfile.fullName ?? null,
      grade: guestProfile.grade ?? null,
      graduation_year: guestProfile.graduation_year ?? guestProfile.graduationYear ?? null,
      high_school: guestProfile.high_school ?? guestProfile.highSchool ?? null,
      state: guestProfile.state ?? null,
      interests: guestProfile.interests ?? null,
      budget: guestProfile.budget ?? null,
      profile_complete: guestProfile.profile_complete ?? guestProfile.profileComplete ?? null,
      migrated_from_guest: true,
    };

    const { error } = await supabase
      .from('users')
      .upsert(mappedProfile, { onConflict: 'id' });

    if (!error) {
      StorageHelper.remove('profile');
      sessionStorage.removeItem('guestUser');
      sessionStorage.removeItem('pathwise_guest_id');
    } else {
      console.error('Guest profile migration failed:', error);
    }
  };

  // Initialize auth state
  useEffect(() => {
    let mounted = true;
    console.log('🔐 AuthContext: Starting initialization...');

    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (session?.user) {
          setUser(session.user);
          setSession(session);
          await migrateGuestData(session.user);
          await fetchUserProfile(session.user.id);
        } else {
          setUser(null);
          setSession(null);
        }
      } catch (error) {
        console.error('Auth error:', error);
        setUser(null);
        setSession(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser(session.user);
          setSession(session);
          await migrateGuestData(session.user);
          await fetchUserProfile(session.user.id);
        } else {
          setUser(null);
          setSession(null);
        }
      }
    );

    console.log('✅ AuthContext: Initialization complete (getSession)');

    return () => {
      mounted = false;
      subscription?.unsubscribe();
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
      sessionStorage.removeItem('pathwise_guest_id');
      sessionStorage.removeItem('guestUser');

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
   * Sign in with Google OAuth
   */
  const signInWithGoogle = useCallback(async () => {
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
    isGuest: false,
    profileCompleted: profile?.profile_complete || false, // FIX: Use 'profile_complete' not 'profile_completed'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
