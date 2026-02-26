// MOBILE-READY: Platform-agnostic profile access
// This hook is the SINGLE SOURCE OF TRUTH for reading profile data.
//
// Data priority: AuthContext (Supabase row) → localStorage cache → empty
// AuthContext is always refreshed on login and after profile edits.

import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { storageAdapter } from '../lib/storage';
import { syncService } from '../services/sync/SyncService';

// Normalized profile shape - what consumers receive
export interface NormalizedProfile {
  // Identity
  fullName?: string;
  grade?: string;
  graduationYear?: number;
  highSchool?: string;

  // Location
  homeState?: string;
  residencyCountry?: string;
  residencyRegion?: string;

  // Academics
  gpa?: number;
  gpaRange?: string;
  gpaRangeData?: { min?: number; max?: number; display?: string } | null;
  testType?: 'sat' | 'act' | 'both' | 'none';
  satScore?: number;
  actScore?: number;
  testScoreRangeData?: { min?: number | null; max?: number | null; display?: string } | null;

  // Program preferences
  major?: string | null; // Always normalized to single string
  majors?: string[]; // Always normalized to array
  careerPath?: string;
  interests?: string[];

  // Financial
  budget?: number;
  familyIncome?: number;

  // Preferences
  preferredSize?: string[];
  locationPreferences?: string[];

  // Flags
  firstGeneration?: boolean;
  profileComplete?: boolean;
  quickProfile?: boolean;

  // Meta
  _raw?: Record<string, any>; // Original data for debugging
}

const PROFILE_KEY = 'pathwise-profile';

/**
 * Normalize major from various field names to consistent format
 */
function normalizeMajor(raw: Record<string, any>): { major: string | null; majors: string[] } {
  // Priority order for finding major data
  const majorSources = [
    raw.major,
    raw.specific_major,
    raw.interests,
    raw.intendedMajors,
    raw.intended_majors,
  ];

  let majors: string[] = [];

  for (const source of majorSources) {
    if (source) {
      if (Array.isArray(source)) {
        majors = source.filter((item) => typeof item === 'string' && item.trim());
      } else if (typeof source === 'string' && source.trim()) {
        majors = [source.trim()];
      }
      if (majors.length > 0) break;
    }
  }

  const primaryMajor = majors[0] ?? null;
  return {
    major: primaryMajor, // First/primary major
    majors: majors, // All majors
  };
}

/**
 * Normalize state/location from various field names
 */
function normalizeLocation(
  raw: Record<string, any>
): Pick<NormalizedProfile, 'homeState' | 'residencyCountry' | 'residencyRegion'> {
  return {
    homeState: raw.homeState || raw.state || raw.residency_state || raw.home_state,
    residencyCountry: raw.residencyCountry || raw.residency_country || 'US',
    residencyRegion: raw.residencyRegion || raw.residency_region,
  };
}

/**
 * Normalize budget from string ranges to number
 */
function normalizeBudget(raw: Record<string, any>): number | undefined {
  const budget = raw.budget;
  if (typeof budget === 'number') return budget;
  if (typeof budget === 'string') {
    // Handle range strings like "50000-75000" or "$50K-$75K"
    const match = budget.match(/(\d+)/);
    if (match) {
      return parseInt(match[1], 10) * (budget.toLowerCase().includes('k') ? 1000 : 1);
    }
  }
  return undefined;
}

/**
 * Normalize GPA from various formats
 */
function normalizeGPA(raw: Record<string, any>): { gpa?: number; gpaRange?: string } {
  if (typeof raw.gpa === 'number') {
    return { gpa: raw.gpa };
  }
  if (typeof raw.gpa === 'string') {
    const parsed = parseFloat(raw.gpa);
    if (!isNaN(parsed)) return { gpa: parsed };
  }
  if (raw.gpa_range) {
    if (typeof raw.gpa_range === 'string') {
      return { gpaRange: raw.gpa_range };
    }
    if (typeof raw.gpa_range === 'object' && raw.gpa_range.display) {
      return { gpaRange: raw.gpa_range.display };
    }
  }
  return {};
}

/**
 * Normalize test scores
 */
function normalizeTestScores(
  raw: Record<string, any>
): Pick<NormalizedProfile, 'testType' | 'satScore' | 'actScore'> {
  const satScore =
    typeof raw.satScore === 'number'
      ? raw.satScore
      : typeof raw.sat_score === 'number'
        ? raw.sat_score
        : typeof raw.satScore === 'string'
          ? parseInt(raw.satScore, 10)
          : typeof raw.sat_score === 'string'
            ? parseInt(raw.sat_score, 10)
            : undefined;

  const actScore =
    typeof raw.actScore === 'number'
      ? raw.actScore
      : typeof raw.act_score === 'number'
        ? raw.act_score
        : typeof raw.actScore === 'string'
          ? parseInt(raw.actScore, 10)
          : typeof raw.act_score === 'string'
            ? parseInt(raw.act_score, 10)
            : undefined;

  const testType =
    raw.testType ||
    raw.test_type ||
    (satScore && actScore ? 'both' : satScore ? 'sat' : actScore ? 'act' : undefined);

  return {
    testType,
    satScore: isNaN(satScore as number) ? undefined : satScore,
    actScore: isNaN(actScore as number) ? undefined : actScore,
  };
}

/**
 * Load and normalize profile from localStorage
 */
export const cleanOrphanProfileKeys = () => {
  const orphanKeys = ['mypathwiz_profile', 'userProfile', 'profile'];
  orphanKeys.forEach((key) => {
    if (storageAdapter.getItem(key)) {
      if (import.meta.env.DEV) console.log(`🧹 Removing orphan key: ${key}`);
      storageAdapter.removeItem(key);
    }
  });
};

/**
 * Normalize a raw profile object (from AuthContext or localStorage) to NormalizedProfile.
 */
function normalizeFromRaw(raw: Record<string, any>): NormalizedProfile {
  if (!raw) return {};

  const { major, majors } = normalizeMajor(raw);
  const location = normalizeLocation(raw);
  const { gpa, gpaRange } = normalizeGPA(raw);
  const testScores = normalizeTestScores(raw);
  const budget = normalizeBudget(raw);
  const gpaRangeData =
    raw.gpa_range && typeof raw.gpa_range === 'object' ? raw.gpa_range : null;
  const testScoreRangeData =
    raw.test_score_range && typeof raw.test_score_range === 'object' ? raw.test_score_range : null;

  return {
    // Identity
    fullName: raw.full_name || raw.fullName || raw.name,
    grade: raw.grade,
    graduationYear:
      typeof raw.graduation_year === 'number'
        ? raw.graduation_year
        : typeof raw.graduationYear === 'number'
          ? raw.graduationYear
          : undefined,
    highSchool: raw.high_school || raw.highSchool || raw.school,

    // Location
    ...location,

    // Academics
    gpa,
    gpaRange,
    gpaRangeData,
    ...testScores,
    testScoreRangeData,

    // Program preferences
    major,
    majors,
    careerPath: raw.careerPath || raw.career_path,
    interests: Array.isArray(raw.interests) ? raw.interests : raw.interests ? [raw.interests] : undefined,

    // Financial
    budget,
    familyIncome: raw.family_income || raw.familyIncome,

    // Preferences
    preferredSize: raw.preferredSize || raw.preferred_size || raw.school_size_preference,
    locationPreferences: raw.locationPreferences || raw.location_preferences || raw.location_preference
      ? [raw.location_preference]
      : undefined,

    // Flags
    firstGeneration: raw.firstGeneration || raw.first_generation,
    profileComplete: raw.profile_complete || raw.profileComplete,
    quickProfile: raw.quick_profile || raw.quickProfile,

    // Debug
    _raw: raw,
  };
}

/**
 * Load profile from localStorage cache (fallback when AuthContext is unavailable).
 */
function loadProfile(): NormalizedProfile {
  try {
    cleanOrphanProfileKeys();
    const stored = storageAdapter.getItem(PROFILE_KEY);
    if (!stored) return {};

    const raw = JSON.parse(stored);
    return normalizeFromRaw(raw);
  } catch (error) {
    console.warn('Failed to load profile from localStorage:', error);
    return {};
  }
}

/**
 * Main hook for accessing normalized profile data.
 *
 * Reads from AuthContext first (the canonical Supabase row), falling back
 * to localStorage cache when AuthContext hasn't loaded yet.
 * This ensures the profile is always fresh after edits.
 */
export function useProfile(): {
  profile: NormalizedProfile;
  isLoading: boolean;
  reload: () => void;
} {
  // AuthContext holds the canonical Supabase row
  let authProfile: Record<string, any> | null = null;
  let userId: string | null = null;
  try {
    const auth = useAuth();
    authProfile = auth.profile;
    userId = auth.user?.id ?? null;
  } catch {
    // useProfile may be called outside AuthProvider (tests, etc.) — fall back to localStorage
  }

  const [profile, setProfile] = useState<NormalizedProfile>(() => {
    if (authProfile) return normalizeFromRaw(authProfile);
    return loadProfile(); // localStorage fallback
  });
  const [isLoading, setIsLoading] = useState(!authProfile);

  // Re-derive whenever AuthContext profile changes
  useEffect(() => {
    if (authProfile) {
      setProfile(normalizeFromRaw(authProfile));
      setIsLoading(false);
    }
  }, [authProfile]);

  // When AuthContext hasn't loaded yet, try SyncService (cache then Supabase)
  useEffect(() => {
    if (authProfile || !userId) return;
    let cancelled = false;

    syncService
      .read<Record<string, unknown>>('users', { column: 'id', value: userId }, {
        cacheKey: `sync_profile_${userId}`,
        select: '*',
        maxAgeMs: 5 * 60 * 1000,
      })
      .then((data) => {
        if (!cancelled && data) {
          setProfile(normalizeFromRaw(data as Record<string, any>));
          setIsLoading(false);
        } else if (!cancelled) {
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => { cancelled = true; };
  }, [userId, authProfile]);

  const reload = () => {
    if (authProfile) {
      setProfile(normalizeFromRaw(authProfile));
    } else if (userId) {
      syncService.invalidate(`sync_profile_${userId}`);
      syncService
        .read<Record<string, unknown>>('users', { column: 'id', value: userId }, {
          cacheKey: `sync_profile_${userId}`,
          select: '*',
        })
        .then((data) => {
          if (data) setProfile(normalizeFromRaw(data as Record<string, any>));
        })
        .catch(() => {});
    } else {
      setProfile(loadProfile());
    }
  };

  useEffect(() => {
    // Listen for storage changes (cross-tab sync — still useful for multi-tab)
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === PROFILE_KEY && !authProfile) {
        reload();
      }
    };

    // Listen for same-tab profile updates (covers cases where AuthContext
    // hasn't re-rendered yet but localStorage was just written)
    const handleProfileUpdated = () => {
      reload();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('profile-updated', handleProfileUpdated);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('profile-updated', handleProfileUpdated);
    };
  }, [authProfile]);

  return { profile, isLoading, reload };
}

/**
 * Get profile synchronously (for non-hook contexts)
 */
export function getProfile(): NormalizedProfile {
  return loadProfile();
}

/**
 * Get just the major (convenience function)
 */
export function getProfileMajor(): string | undefined {
  return loadProfile().major ?? undefined;
}
