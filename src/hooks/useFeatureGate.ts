import { useCallback } from 'react';
import { useSubscription } from './useSubscription';

type GatedFeature = 'schools' | 'scholarships' | 'essays' | 'comparison' | 'aiCoaching';

interface GateResult {
  allowed: boolean;
  reason?: string;
  limit?: number;
  current?: number;
}

export function useFeatureGate() {
  const { limits, isPremium, tier } = useSubscription();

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
      default:
        return { allowed: true };
    }
  }, [isPremium]);

  return {
    tier,
    isPremium,
    limits,
    checkSchoolLimit,
    checkScholarshipLimit,
    canAccessFeature
  };
}
