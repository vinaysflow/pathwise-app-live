/**
 * Profile Normalizer
 *
 * Normalizes profile data from different sources (Quick Search, Enhanced Profile)
 * into a consistent format that all services can consume.
 *
 * Design Principles:
 * - Single Responsibility: Only normalizes data, doesn't transform business logic
 * - Defensive: Handles null/undefined/missing data gracefully
 * - Immutable: Returns new object, doesn't mutate input
 * - Backward Compatible: Works with legacy profile formats
 * - Type-Safe: Provides metadata for data quality assessment
 */

/**
 * Profile metadata for data quality tracking
 */
export interface ProfileMetadata {
  dataQuality: 'none' | 'basic' | 'medium' | 'high';
  dataQualityScore: number; // 0-100
  hasExactGPA: boolean;
  hasRangeGPA: boolean;
  hasExactSAT: boolean;
  hasRangeSAT: boolean;
  sourceType: 'quick' | 'enhanced' | 'hybrid' | 'unknown';
}

/**
 * Normalized profile structure
 */
export interface NormalizedProfile {
  // Academic fields
  gpa?: number;
  satScore?: number;
  actScore?: number;

  // Location fields
  homeState?: string;
  state?: string;
  location?: string;

  // Interest/Major fields
  major?: string | string[];
  interests?: string[];

  // Financial fields
  budget?: number | string;
  familyIncome?: number;

  // Demographics & Activities
  demographics?: Record<string, any>;
  activities?: string[];

  // Preferences
  preferences?: Record<string, any>;

  // Metadata
  _metadata: ProfileMetadata;

  // Preserve any other fields
  [key: string]: any;
}

/**
 * Normalize a profile from any format to consistent structure
 *
 * @param rawProfile - Profile from Quick Search, Enhanced Profile, or hybrid
 * @returns Normalized profile with metadata
 */
export function normalizeProfile(rawProfile: any): NormalizedProfile {
  // Handle null/undefined
  if (!rawProfile || typeof rawProfile !== 'object') {
    return {
      _metadata: {
        dataQuality: 'none',
        dataQualityScore: 0,
        hasExactGPA: false,
        hasRangeGPA: false,
        hasExactSAT: false,
        hasRangeSAT: false,
        sourceType: 'unknown'
      }
    };
  }

  // ===== GPA NORMALIZATION =====
  let gpa: number | undefined;
  let hasExactGPA = false;
  let hasRangeGPA = false;

  if (rawProfile.gpa !== undefined && rawProfile.gpa !== null) {
    // Exact GPA exists - use it
    gpa = rawProfile.gpa;
    hasExactGPA = true;
  } else if (rawProfile.gpa_range &&
             typeof rawProfile.gpa_range === 'object' &&
             rawProfile.gpa_range.min !== undefined &&
             rawProfile.gpa_range.max !== undefined) {
    // Range exists - calculate midpoint
    gpa = (rawProfile.gpa_range.min + rawProfile.gpa_range.max) / 2;
    hasRangeGPA = true;
  }

  // ===== SAT SCORE NORMALIZATION =====
  let satScore: number | undefined;
  let hasExactSAT = false;
  let hasRangeSAT = false;

  if (rawProfile.satScore !== undefined && rawProfile.satScore !== null) {
    // Exact SAT exists - use it
    satScore = rawProfile.satScore;
    hasExactSAT = true;
  } else if (rawProfile.sat !== undefined && rawProfile.sat !== null) {
    // Legacy field name
    satScore = rawProfile.sat;
    hasExactSAT = true;
  } else if (rawProfile.test_score_range &&
             typeof rawProfile.test_score_range === 'object' &&
             rawProfile.test_score_range.min !== undefined &&
             rawProfile.test_score_range.min !== null &&
             rawProfile.test_score_range.max !== undefined &&
             rawProfile.test_score_range.max !== null) {
    // Range exists - calculate midpoint
    satScore = (rawProfile.test_score_range.min + rawProfile.test_score_range.max) / 2;
    hasRangeSAT = true;
  }

  // ===== LOCATION NORMALIZATION =====
  const homeState = rawProfile.homeState || rawProfile.state;
  const state = rawProfile.state || rawProfile.homeState;
  const location = rawProfile.location || rawProfile.state || rawProfile.homeState;

  // ===== MAJOR/INTERESTS NORMALIZATION =====
  const major = rawProfile.major || rawProfile.interests;
  const interests = rawProfile.interests || rawProfile.major;

  // ===== FINANCIAL NORMALIZATION =====
  const budget = rawProfile.budget;
  const familyIncome = rawProfile.family_income || rawProfile.familyIncome;

  // ===== DEMOGRAPHICS & ACTIVITIES =====
  const demographics = rawProfile.demographics || {};
  const activities = rawProfile.extracurriculars || rawProfile.activities || [];

  // ===== ACT SCORE (pass through) =====
  const actScore = rawProfile.actScore;

  // ===== PREFERENCES (pass through) =====
  const preferences = rawProfile.preferences || {};

  // ===== ASSESS DATA QUALITY =====
  const metadata = assessDataQuality({
    hasExactGPA,
    hasRangeGPA,
    hasExactSAT,
    hasRangeSAT,
    hasDemographics: Object.keys(demographics).length > 0,
    hasActivities: activities.length > 0,
    hasACT: actScore !== undefined,
    isQuickProfile: rawProfile.quick_profile === true
  });

  // ===== BUILD NORMALIZED PROFILE =====
  return {
    // Spread original to preserve all fields
    ...rawProfile,

    // Override with normalized values
    gpa,
    satScore,
    actScore,
    homeState,
    state,
    location,
    major,
    interests,
    budget,
    familyIncome,
    demographics,
    activities,
    preferences,

    // Add metadata
    _metadata: metadata
  };
}

/**
 * Assess data quality of a profile
 *
 * @param flags - Quality indicators
 * @returns Metadata with quality assessment
 */
export function assessDataQuality(flags: {
  hasExactGPA: boolean;
  hasRangeGPA: boolean;
  hasExactSAT: boolean;
  hasRangeSAT: boolean;
  hasDemographics: boolean;
  hasActivities: boolean;
  hasACT: boolean;
  isQuickProfile: boolean;
}): ProfileMetadata {
  let score = 0;

  // GPA scoring (20 points max)
  if (flags.hasExactGPA) {
    score += 20;
  } else if (flags.hasRangeGPA) {
    score += 10;
  }

  // SAT scoring (20 points max)
  if (flags.hasExactSAT) {
    score += 20;
  } else if (flags.hasRangeSAT) {
    score += 10;
  }

  // ACT scoring (10 points max)
  if (flags.hasACT) {
    score += 10;
  }

  // Demographics (20 points max)
  if (flags.hasDemographics) {
    score += 20;
  }

  // Activities (20 points max)
  if (flags.hasActivities) {
    score += 20;
  }

  // Awards (10 points max) - would need to add this flag if available
  // For now, we'll cap at 90 points without awards

  // Determine quality level
  let dataQuality: 'none' | 'basic' | 'medium' | 'high';
  if (score >= 70) {
    dataQuality = 'high';
  } else if (score >= 40) {
    dataQuality = 'medium';
  } else if (score > 0) {
    dataQuality = 'basic';
  } else {
    dataQuality = 'none';
  }

  // Determine source type
  let sourceType: 'quick' | 'enhanced' | 'hybrid' | 'unknown';
  if (flags.isQuickProfile) {
    sourceType = 'quick';
  } else if (flags.hasExactGPA && flags.hasExactSAT) {
    sourceType = 'enhanced';
  } else if ((flags.hasExactGPA || flags.hasExactSAT) && (flags.hasRangeGPA || flags.hasRangeSAT)) {
    sourceType = 'hybrid';
  } else {
    sourceType = 'unknown';
  }

  return {
    dataQuality,
    dataQualityScore: score,
    hasExactGPA: flags.hasExactGPA,
    hasRangeGPA: flags.hasRangeGPA,
    hasExactSAT: flags.hasExactSAT,
    hasRangeSAT: flags.hasRangeSAT,
    sourceType
  };
}
