import { useCallback } from 'react';
import { useSubscription } from './useSubscription';

type GatedFeature = 'schools' | 'scholarships' | 'essays' | 'comparison' | 'aiCoaching' | 'counselor';

interface GateResult {
  allowed: boolean;
  reason?: string;
  limit?: number;
  current?: number;
}

export function useFeatureGate() {
  const { limits, isPremium, tier } = useSubscription();

  // DEV ONLY: bypass all payment gates when VITE_DEV_BYPASS_GATES=true
  // This flag is set in .env.development and is never loaded during `vite build` (production).
  if (import.meta.env.VITE_DEV_BYPASS_GATES === 'true') {
    const unlocked: GateResult = { allowed: true, reason: undefined, limit: Infinity, current: 0 };
    return {
      tier: 'premium' as const,
      isPremium: true,
      limits,
      checkSchoolLimit: () => unlocked,
      checkScholarshipLimit: () => unlocked,
      checkCounselorLimit: () => unlocked,
      canAccessFeature: () => unlocked,
    };
  }

  const checkSchoolLimit = useCallback((currentCount: number): GateResult => {
    if (isPremium) return { allowed: true };

    const allowed = currentCount < limits.schools;
    return {
      allowed,
      reason: allowed ? undefined : `Free plan limited to ${limits.schools} schools`,
      limit: limits.schools,
      current: currentCount
    };
  }, [isPremium, limits.schools]);

  const checkScholarshipLimit = useCallback((currentCount: number): GateResult => {
    if (isPremium) return { allowed: true };

    const allowed = currentCount < limits.scholarships;
    return {
      allowed,
      reason: allowed ? undefined : `Free plan shows ${limits.scholarships} scholarships`,
      limit: limits.scholarships,
      current: currentCount
    };
  }, [isPremium, limits.scholarships]);

  const canAccessFeature = useCallback((feature: GatedFeature): GateResult => {
    if (isPremium) return { allowed: true };

    switch (feature) {
      case 'essays':
        return {
          allowed: false,
          reason: 'AI essay feedback requires Premium'
        };
      case 'comparison':
        return {
          allowed: false,
          reason: 'School comparison requires Premium'
        };
      case 'aiCoaching':
        return {
          allowed: false,
          reason: 'Full AI coaching requires Premium'
        };
      case 'counselor':
        return {
          allowed: false,
          reason: 'AI Counselor requires Premium'
        };
      default:
        return { allowed: true };
    }
  }, [isPremium]);

  const checkCounselorLimit = useCallback((currentDailyCount: number): GateResult => {
    const limit = limits.counselor as number;
    const allowed = currentDailyCount < limit;
    return {
      allowed,
      reason: allowed ? undefined : `Daily counselor limit reached (${limit} messages/day)`,
      limit,
      current: currentDailyCount
    };
  }, [limits]);

  return {
    tier,
    isPremium,
    limits,
    checkSchoolLimit,
    checkScholarshipLimit,
    checkCounselorLimit,
    canAccessFeature
  };
}
