import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  getUserProfile,
  createUserProfile,
  ensureProfileExists,
  checkProfileCompletion,
} from '../services/profileService';
import { StorageHelper } from '../utils/storage';
import { storageAdapter } from '../lib/storage';
import { Capacitor } from '@capacitor/core';
import { syncService } from '../services/sync/SyncService';
import { Analytics } from '../services/analytics';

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
   * Fetch user profile from database and sync to all stores.
   *
   * This is the SINGLE PLACE where Supabase → React state → localStorage
   * sync happens. All other profile consumers read from AuthContext.
   */
  const fetchUserProfile = async (userId, userMeta) => {
    if (!userId) return;

    try {
      let { data, error } = await getUserProfile(userId);

      // If no profile row exists and we have user metadata, create one.
      // This covers OAuth sign-ups (Google, etc.) where Supabase creates
      // auth.users but no public.users row exists yet.
      if (!error && !data && userMeta?.email) {
        if (import.meta.env.DEV) console.log('📝 AuthContext: No profile found, creating for user', userId);
        const result = await ensureProfileExists(userId, {
          email: userMeta.email,
          fullName: userMeta.fullName || null,
        });
        if (result.error) {
          console.error('Error ensuring profile exists:', result.error);
        }
        data = result.data;
      }

      if (error) {
        console.error('Error fetching profile:', error);
        // #region agent log
        if (import.meta.env.DEV) {
          fetch('http://127.0.0.1:7248/ingest/854e919d-df9e-41b4-a378-b144cc183895',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:64',message:'Profile fetch ERROR',data:{error:error?.message||String(error)},timestamp:Date.now(),hypothesisId:'D'})}).catch(()=>{});
        }
        // #endregion
        setProfile(null);
        return;
      }

      if (data) {
        // #region agent log
        if (import.meta.env.DEV) {
          fetch('http://127.0.0.1:7248/ingest/854e919d-df9e-41b4-a378-b144cc183895',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:70',message:'Profile fetch SUCCESS',data:{profile_complete:data.profile_complete,profile_completed:data.profile_completed,quick_profile:data.quick_profile,grade:data.grade,gpa_range:data.gpa_range,hasData:!!data},timestamp:Date.now(),hypothesisId:'A,B'})}).catch(()=>{});
        }
        // #endregion
        // Store the FULL Supabase row — not a subset.
        // This is the single source of truth for profile data.
        setProfile(data);

        // Cache to localStorage for offline / fast reload.
        // Write the full row so downstream consumers see all fields.
        const profileForStorage = {
          // Core fields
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
          // Extended fields (previously missing from cache)
          extracurriculars: data.extracurriculars,
          awards: data.awards,
          first_generation: data.first_generation,
          financial_need_level: data.financial_need_level,
          full_name: data.full_name,
          high_school: data.high_school,
          graduation_year: data.graduation_year,
          sat_score: data.sat_score,
          act_score: data.act_score,
          intended_majors: data.intended_majors,
          interests: data.interests,
          test_type: data.test_type,
          family_income: data.family_income,
          demographics: data.demographics,
          // Location / campus preferences
          location_preference: data.location_preference,
          school_size_preference: data.school_size_preference,
          career_path: data.career_path,
          career_earnings_goal: data.career_earnings_goal,
        };
        StorageHelper.save('profile', profileForStorage);

        // Notify same-tab listeners (useProfile and others)
        window.dispatchEvent(new Event('profile-updated'));

        Analytics.identify(userId, {
          $email: data?.email || userMeta?.email,
          grade: data?.grade,
          profile_complete: data?.profile_complete || data?.profile_completed,
          quick_profile: data?.quick_profile,
          created_at: data?.created_at,
          subscription_tier: data?.subscription_tier || 'free',
          market: import.meta.env.VITE_MARKET || 'us',
        });

        const lastVisit = localStorage.getItem('mypathwiz_last_visit');
        const firstVisit = localStorage.getItem('mypathwiz_first_visit') || new Date().toISOString();

        const now = new Date().toISOString();
        const daysSinceLastVisit = lastVisit
          ? Math.floor((Date.now() - new Date(lastVisit).getTime()) / 86400000)
          : null;
        const daysSinceFirstVisit = Math.floor((Date.now() - new Date(firstVisit).getTime()) / 86400000);

        Analytics.track('Session Started', {
          is_new_user: !lastVisit,
          days_since_last_visit: daysSinceLastVisit,
          days_since_first_visit: daysSinceFirstVisit,
          grade: data?.grade,
          profile_complete: data?.profile_complete,
          school_count: 0,
        });

        localStorage.setItem('mypathwiz_last_visit', now);
        if (!localStorage.getItem('mypathwiz_first_visit')) {
          localStorage.setItem('mypathwiz_first_visit', now);
        }

        Analytics.setUserProperties({
          last_seen: now,
          first_seen: firstVisit,
          grade: data?.grade,
          profile_complete: data?.profile_complete,
          days_active: daysSinceFirstVisit,
        });

        // Set role from profile if available
        if (data.grade_level && !userRole) {
          setUserRole('student');
        }
        return data;
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setProfile(null);
    }
  };

  /**
   * Refresh profile from Supabase.
   *
   * Call this after saving profile data (e.g., QuickProfilePage, ProfileSetupPage)
   * to ensure AuthContext, localStorage, and all consumers are in sync.
   */
  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await fetchUserProfile(user.id, { email: user.email });
    }
  }, [user]);

  // Initialize auth state
  useEffect(() => {
    let mounted = true;
    if (import.meta.env.DEV) console.log('🔐 AuthContext: Starting initialization...');

    // Safety net: never let loading hang more than 8 seconds
    const loadingTimeout = setTimeout(() => {
      if (mounted) {
        console.warn('⚠️ AuthContext: Loading timeout reached (8s), forcing ready state');
        setLoading(false);
      }
    }, 8000);

    const initializeAuth = async () => {
      try {
        if (import.meta.env.DEV) console.log('🔐 AuthContext: Calling getSession...');
        const { data: { session }, error } = await supabase.auth.getSession();
        if (import.meta.env.DEV) console.log('🔐 AuthContext: getSession returned', { hasSession: !!session, error: error?.message });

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
            if (import.meta.env.DEV) console.log('✅ AuthContext: Initialization complete (authenticated)');
          }

          // Fetch profile in background (non-blocking)
          fetchUserProfile(session.user.id, {
            email: session.user.email,
            fullName: session.user.user_metadata?.full_name || session.user.user_metadata?.name,
          }).catch(err =>
            console.warn('⚠️ Profile fetch error (non-fatal):', err)
          );
        } else {
          setUser(null);
          setSession(null);
          if (mounted) {
            setLoading(false);
            clearTimeout(loadingTimeout);
            if (import.meta.env.DEV) console.log('✅ AuthContext: Initialization complete (no session)');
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
        if (import.meta.env.DEV) console.log('🔐 AuthContext: onAuthStateChange event:', event);

        // Handle password recovery deep link
        if (event === 'PASSWORD_RECOVERY') {
          // Redirect to auth page with reset mode
          window.location.href = '/auth?mode=reset';
          return;
        }

        if (session?.user) {
          setUser(session.user);
          setSession(session);
          // Background profile fetch (non-blocking)
          // Pass user metadata so ensureProfileExists can create a row for OAuth users
          fetchUserProfile(session.user.id, {
            email: session.user.email,
            fullName: session.user.user_metadata?.full_name || session.user.user_metadata?.name,
          }).catch(() => {});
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
          // OAuth callback — close the in-app browser
          const { Browser } = await import('@capacitor/browser');
          await Browser.close();
        } else if (url.includes('type=recovery') || url.includes('auth?mode=reset')) {
          // Password reset deep link — extract tokens from hash
          // Supabase will fire PASSWORD_RECOVERY via onAuthStateChange
          try {
            window.location.hash = new URL(url).hash;
          } catch {
            // ignore invalid URL
          }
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

      // #region agent log
      if (import.meta.env.DEV) {
        fetch('http://127.0.0.1:7248/ingest/854e919d-df9e-41b4-a378-b144cc183895',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:signIn:280',message:'signIn: about to setUser (profile still null)',data:{userId:data.user?.id,profileIsNull:true},timestamp:Date.now(),hypothesisId:'E'})}).catch(()=>{});
      }
      // #endregion
      setUser(data.user);
      setSession(data.session);

      // Fetch user profile from public.users
      let profileData = null;
      if (data.user) {
        profileData = await fetchUserProfile(data.user.id, { email: data.user.email });
        // #region agent log
        if (import.meta.env.DEV) {
          fetch('http://127.0.0.1:7248/ingest/854e919d-df9e-41b4-a378-b144cc183895',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:signIn:286',message:'signIn: fetchUserProfile completed',data:{userId:data.user?.id},timestamp:Date.now(),hypothesisId:'E'})}).catch(()=>{});
        }
        // #endregion
      }

      // Load user role from profile or localStorage
      const savedRole = storageAdapter.getItem('userRole');
      if (savedRole) {
        setUserRole(savedRole);
      }

      return { data, error: null, profileComplete: !!profileData?.profile_complete };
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
        await fetchUserProfile(data.user.id, { email: data.user.email });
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
      const userId = user?.id;
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      if (userId) syncService.clearAll(userId);
      Analytics.reset();

      setUser(null);
      setSession(null);
      setUserRole(null);
      storageAdapter.removeItem('userRole');

      return { error: null };
    } catch (error) {
      console.error('Sign out error:', error);
      return { error };
    }
  }, [user]);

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
        redirectTo: `${window.location.origin}/profile-setup`,
        queryParams: {
          prompt: 'select_account',
        },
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
    refreshProfile,
    isAuthenticated: !!user,
    // #region agent log
    profileCompleted: (() => { const val = profile?.profile_complete || false; if (import.meta.env.DEV) { fetch('http://127.0.0.1:7248/ingest/854e919d-df9e-41b4-a378-b144cc183895',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:411',message:'profileCompleted value',data:{profileCompleteRaw:profile?.profile_complete,profileCompletedRaw:profile?.profile_completed,quickProfile:profile?.quick_profile,computed:val,profileIsNull:profile===null},timestamp:Date.now(),hypothesisId:'A'})}).catch(()=>{}); } return val; })(),
    // #endregion
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
