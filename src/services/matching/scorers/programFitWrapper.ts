/**
 * Program Fit Wrapper
 *
 * Feature-flagged router between V1 (old) and V2 (new) algorithms
 *
 * Usage in browser console:
 * - Enable V2: localStorage.setItem('useProgramFitV2', 'true')
 * - Disable V2: localStorage.removeItem('useProgramFitV2')
 * - Check status: localStorage.getItem('useProgramFitV2')
 */

import type { StudentProfile, School } from '../types';
import { calculateProgramFit as calculateProgramFitV1 } from './programFit';
import { calculateProgramFitV2 } from './programFit.v2';
import { getFeatureFlags } from '../config/featureFlags';

/**
 * Check if V2 algorithm should be used
 */
function shouldUseV2(): boolean {
  // Use centralized feature flags
  const flags = getFeatureFlags();

  if (flags.useNewProgramFitScorer) {
    console.log('🔬 Using ProgramFit V2 (NEW algorithm - via feature flags)');
    return true;
  }

  // Backward compatibility: Check old localStorage flag
  if (typeof window !== 'undefined') {
    const flag = localStorage.getItem('useProgramFitV2');
    if (flag === 'true') {
      console.log('🔬 Using ProgramFit V2 (NEW algorithm - via localStorage)');
      return true;
    }
  }

  // Check environment variable
  if (import.meta.env.VITE_USE_PROGRAM_FIT_V2 === 'true') {
    console.log('🔬 Using ProgramFit V2 (env variable)');
    return true;
  }

  console.log('📊 Using ProgramFit V1 (OLD algorithm)');
  return false;
}

/**
 * Calculate program fit with feature-flagged algorithm selection
 *
 * Returns V1 format (number) for backward compatibility
 * V2 returns comprehensive result, but we extract just the score
 */
export function calculateProgramFit(student: StudentProfile, school: School): number {
  if (shouldUseV2()) {
    const resultV2 = calculateProgramFitV2(student, school);

    // Log V2 details for debugging
    if (resultV2.score > 0 || resultV2.shouldShow) {
      console.log(`  📍 ${school.name}:`, {
        score: resultV2.score,
        confidence: resultV2.confidence,
        majorMatch: resultV2.breakdown.majorMatchType,
        shouldShow: resultV2.shouldShow,
        reason: resultV2.reason.substring(0, 50) + '...'
      });
    }

    return resultV2.score;
  }

  // Use V1 (old algorithm)
  return calculateProgramFitV1(student, school);
}

/**
 * Get full V2 result (for advanced usage)
 */
export function calculateProgramFitDetailed(student: StudentProfile, school: School) {
  if (shouldUseV2()) {
    return calculateProgramFitV2(student, school);
  }

  // Return V1 result in V2 format for consistency
  const scoreV1 = calculateProgramFitV1(student, school);
  return {
    score: scoreV1,
    confidence: 'medium' as const,
    dataQuality: {
      hasStrengths: !!school.strengths,
      hasCareerData: !!school.careerOutcomes,
      hasAdmissionData: !!school.acceptanceRate,
      hasSATData: !!school.sat25,
      hasGPAData: !!school.gpaLower,
      confidence: 'medium' as const,
      missingFields: [],
    },
    breakdown: {
      majorMatchPoints: 0,
      majorMatchType: 'none' as const,
      majorMatchConfidence: 0,
      salaryPoints: 0,
      salaryTier: 'none' as const,
    },
    isRelevant: true,
    shouldShow: true,
    reason: 'V1 algorithm (backward compatibility)',
  };
}

/**
 * Browser console helpers
 */
if (typeof window !== 'undefined') {
  (window as any).programFitV2 = {
    enable: () => {
      localStorage.setItem('useProgramFitV2', 'true');
      console.log('✅ ProgramFit V2 ENABLED');
      console.log('💡 Refresh the page to see the new algorithm in action');
    },
    disable: () => {
      localStorage.removeItem('useProgramFitV2');
      console.log('❌ ProgramFit V2 DISABLED (using V1)');
      console.log('💡 Refresh the page to revert to the old algorithm');
    },
    status: () => {
      const enabled = localStorage.getItem('useProgramFitV2') === 'true';
      console.log(`Current algorithm: ${enabled ? 'V2 (NEW)' : 'V1 (OLD)'}`);
      return enabled;
    },
  };

  console.log('💡 ProgramFit V2 Test Helpers Available:');
  console.log('  window.programFitV2.enable()  - Enable new algorithm');
  console.log('  window.programFitV2.disable() - Disable new algorithm');
  console.log('  window.programFitV2.status()  - Check current algorithm');
}
