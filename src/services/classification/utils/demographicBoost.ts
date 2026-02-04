/**
 * Demographic Boost Calculator
 *
 * Calculates admission probability boost based on demographic factors:
 * - First-generation college student status
 * - Geographic diversity (underrepresented/overrepresented states)
 * - In-state preference (for public/private schools)
 */

import type { StudentProfile } from '../../../types/StudentProfile.types';
import type { School } from '../../../types/School.types';
import { logError } from '../../../utils/monitoring';

/**
 * Demographic boost constants
 */
export const DEMOGRAPHIC_BOOSTS = {
  FIRST_GEN: 0.05,              // +5%
  GEO_UNDERREPRESENTED: 0.03,    // +3%
  GEO_OVERREPRESENTED: -0.01,   // -1% (selective only)
  IN_STATE_PUBLIC: 0.10,         // +10%
  IN_STATE_PRIVATE: 0.02,        // +2%
} as const;

/**
 * Maximum demographic boost cap (15%)
 */
export const MAX_DEMOGRAPHIC_BOOST = 0.15;

/**
 * Underrepresented states (less common in applicant pools)
 */
export const UNDERREPRESENTED_STATES = [
  'AK', 'AL', 'AR', 'DE', 'HI', 'ID', 'KS', 'KY', 'LA', 'ME',
  'MS', 'MT', 'ND', 'NE', 'NM', 'NV', 'OK', 'RI', 'SD', 'VT',
  'WV', 'WY', 'DC', 'PR', 'VI', 'GU', 'AS', 'MP'
];

/**
 * Overrepresented states (more common in applicant pools)
 */
export const OVERREPRESENTED_STATES = [
  'CA', 'NY', 'TX', 'FL', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI',
  'NJ', 'VA', 'WA', 'AZ', 'MA', 'TN', 'IN', 'MO', 'MD', 'WI'
];

/**
 * State name to code mapping (common full names)
 */
const STATE_NAME_TO_CODE: Record<string, string> = {
  'alabama': 'AL', 'alaska': 'AK', 'arizona': 'AZ', 'arkansas': 'AR',
  'california': 'CA', 'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE',
  'florida': 'FL', 'georgia': 'GA', 'hawaii': 'HI', 'idaho': 'ID',
  'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA', 'kansas': 'KS',
  'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
  'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS',
  'missouri': 'MO', 'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV',
  'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY',
  'north carolina': 'NC', 'north dakota': 'ND', 'ohio': 'OH', 'oklahoma': 'OK',
  'oregon': 'OR', 'pennsylvania': 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
  'south dakota': 'SD', 'tennessee': 'TN', 'texas': 'TX', 'utah': 'UT',
  'vermont': 'VT', 'virginia': 'VA', 'washington': 'WA', 'west virginia': 'WV',
  'wisconsin': 'WI', 'wyoming': 'WY', 'district of columbia': 'DC',
};

/**
 * Normalize state code (handle full names, lowercase, etc.)
 */
function normalizeStateCode(state: string | undefined | null): string | null {
  if (!state) return null;
  
  const stateStr = String(state).trim().toUpperCase();
  
  // If already a 2-letter code, return as-is
  if (stateStr.length === 2 && /^[A-Z]{2}$/.test(stateStr)) {
    return stateStr;
  }
  
  // Try to map full name to code
  const stateLower = stateStr.toLowerCase();
  if (STATE_NAME_TO_CODE[stateLower]) {
    return STATE_NAME_TO_CODE[stateLower];
  }
  
  // Try partial match (e.g., "New York" -> "NY")
  for (const [name, code] of Object.entries(STATE_NAME_TO_CODE)) {
    if (stateLower.includes(name) || name.includes(stateLower)) {
      return code;
    }
  }
  
  return null;
}

/**
 * Check if student is first-generation
 */
function isFirstGeneration(profile: StudentProfile): boolean {
  return profile.firstGeneration === true || 
         profile.firstGen === true || 
         (profile as any).first_generation === true;
}

/**
 * Determine if student is in-state for a school
 */
function isInState(studentState: string | null, schoolState: string | undefined | null): boolean {
  if (!studentState || !schoolState) return false;
  
  const studentCode = normalizeStateCode(studentState);
  const schoolCode = normalizeStateCode(schoolState);
  
  if (!studentCode || !schoolCode) return false;
  
  return studentCode === schoolCode;
}

/**
 * Determine if school is public
 */
function isPublicSchool(school: School): boolean {
  // Check type field
  if (school.type) {
    const typeLower = String(school.type).toLowerCase();
    if (typeLower.includes('public')) return true;
    if (typeLower.includes('private')) return false;
  }
  
  // Check isPublic flag
  if (school.isPublic !== undefined) {
    return school.isPublic === true;
  }
  
  // Default: assume private if unclear
  return false;
}

/**
 * Determine if school is selective (for overrepresented state penalty)
 */
function isSelectiveSchool(school: School): boolean {
  const acceptanceRate = school.acceptanceRate ?? school.ar ?? school.acceptance_rate;
  if (acceptanceRate !== undefined && acceptanceRate !== null) {
    const rate = typeof acceptanceRate === 'number'
      ? (acceptanceRate <= 1 ? acceptanceRate * 100 : acceptanceRate)
      : parseFloat(String(acceptanceRate));
    return rate > 0 && rate < 50; // <50% acceptance rate
  }
  return false;
}

/**
 * Demographic boost result
 */
export interface DemographicBoostResult {
  /** Boost percentage (0-0.15) */
  boost: number;
  /** Breakdown of boost components */
  breakdown: {
    firstGen: number;
    geographic: number;
    inState: number;
  };
  /** Human-readable explanation */
  explanation: string;
}

/**
 * Calculate demographic boost for admission probability
 *
 * @param profile - Student profile with demographic data
 * @param school - School to check in-state status
 * @returns DemographicBoostResult with boost percentage and explanation
 */
export function calculateDemographicBoost(
  profile: StudentProfile | null | undefined,
  school: School
): DemographicBoostResult {
  // Handle undefined/null/empty profile
  if (!profile) {
    return {
      boost: 0,
      breakdown: {
        firstGen: 0,
        geographic: 0,
        inState: 0,
      },
      explanation: 'No profile data provided',
    };
  }

  try {
    let firstGenBoost = 0;
    let geographicBoost = 0;
    let inStateBoost = 0;

    // First-generation boost
    if (isFirstGeneration(profile)) {
      firstGenBoost = DEMOGRAPHIC_BOOSTS.FIRST_GEN;
    }

    // Geographic diversity boost/penalty
    const studentState = normalizeStateCode(profile.homeState || profile.state || (profile as any).state);
    if (studentState) {
      if (UNDERREPRESENTED_STATES.includes(studentState)) {
        geographicBoost = DEMOGRAPHIC_BOOSTS.GEO_UNDERREPRESENTED;
      } else if (OVERREPRESENTED_STATES.includes(studentState) && isSelectiveSchool(school)) {
        // Only apply penalty for selective schools
        geographicBoost = DEMOGRAPHIC_BOOSTS.GEO_OVERREPRESENTED;
      }
    }

    // In-state boost
    const schoolState = school.state || school.location || (school as any).state_code;
    if (isInState(studentState || null, schoolState)) {
      const isPublic = isPublicSchool(school);
      inStateBoost = isPublic 
        ? DEMOGRAPHIC_BOOSTS.IN_STATE_PUBLIC 
        : DEMOGRAPHIC_BOOSTS.IN_STATE_PRIVATE;
    }

    // Calculate total boost (additive, then cap)
    let totalBoost = firstGenBoost + geographicBoost + inStateBoost;
    totalBoost = Math.min(totalBoost, MAX_DEMOGRAPHIC_BOOST);

    // Generate explanation
    const parts: string[] = [];
    if (firstGenBoost > 0) {
      parts.push(`first-generation (+${(firstGenBoost * 100).toFixed(1)}%)`);
    }
    if (geographicBoost > 0) {
      parts.push(`geographic diversity (+${(geographicBoost * 100).toFixed(1)}%)`);
    } else if (geographicBoost < 0) {
      parts.push(`geographic overrepresentation (${(geographicBoost * 100).toFixed(1)}%)`);
    }
    if (inStateBoost > 0) {
      parts.push(`in-state status (+${(inStateBoost * 100).toFixed(1)}%)`);
    }

    const explanation = parts.length > 0
      ? `Demographic boost: ${(totalBoost * 100).toFixed(1)}% from ${parts.join(', ')}`
      : 'No demographic boost';

    return {
      boost: totalBoost,
      breakdown: {
        firstGen: firstGenBoost,
        geographic: geographicBoost,
        inState: inStateBoost,
      },
      explanation,
    };
  } catch (error) {
    logError('Error calculating demographic boost', error as Error);
    return {
      boost: 0,
      breakdown: {
        firstGen: 0,
        geographic: 0,
        inState: 0,
      },
      explanation: 'Error calculating demographic boost',
    };
  }
}
