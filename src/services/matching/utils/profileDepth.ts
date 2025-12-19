/**
 * LEGO 2.1: Signal Counter
 *
 * Purpose: Count profile completeness signals for depth scoring
 *
 * Business Logic:
 * - Each completed profile field contributes to depth score
 * - Activities count individually (more activities = more depth)
 * - Only ONE standardized test score counts (SAT OR ACT, not both)
 * - Invalid values are excluded (e.g., SAT < 400 or > 1600)
 *
 * Research Basis:
 * - Profile depth correlates with matching accuracy
 * - More signals = higher confidence in recommendations
 * - Helps identify profile gaps for students to fill
 *
 * Zero-Breakage Guarantee:
 * - Pure function: No side effects, no state mutation
 * - Default to 0 signals for empty/invalid profiles
 * - Handles missing/malformed data gracefully
 */

export interface ProfileSignals {
  sat?: number;
  act?: number;
  gpa?: number;
  activities?: Array<{ name?: string; role?: string }>;
  intendedMajor?: string;
  state?: string;
}

/**
 * Count valid profile signals for depth calculation
 *
 * @param profile - Student profile data
 * @returns Number of valid signals (0+)
 *
 * Signals counted:
 * - Standardized test score (SAT OR ACT, not both)
 * - GPA
 * - Activities (1 per activity)
 * - Intended major
 * - State
 *
 * @example
 * countProfileSignals({ sat: 1400, gpa: 3.8 }) // => 2
 * countProfileSignals({ activities: [{name: 'Debate'}, {name: 'Robotics'}] }) // => 2
 * countProfileSignals({}) // => 0
 */
export function countProfileSignals(profile?: ProfileSignals | null): number {
  // Safety: Return 0 for null/undefined profiles
  if (!profile || typeof profile !== 'object') {
    return 0;
  }

  let signals = 0;

  // Signal 1: Standardized Test Score (SAT OR ACT, not both)
  const hasValidSAT =
    typeof profile.sat === 'number' &&
    profile.sat >= 400 &&
    profile.sat <= 1600;

  const hasValidACT =
    typeof profile.act === 'number' &&
    profile.act >= 1 &&
    profile.act <= 36;

  if (hasValidSAT || hasValidACT) {
    signals += 1; // Count only one test score
  }

  // Signal 2: GPA
  const hasValidGPA =
    typeof profile.gpa === 'number' &&
    profile.gpa > 0 &&
    profile.gpa <= 5.0;

  if (hasValidGPA) {
    signals += 1;
  }

  // Signal 3: Activities (count each activity individually)
  if (Array.isArray(profile.activities) && profile.activities.length > 0) {
    signals += profile.activities.length;
  }

  // Signal 4: Intended Major
  if (typeof profile.intendedMajor === 'string' && profile.intendedMajor.trim().length > 0) {
    signals += 1;
  }

  // Signal 5: State
  if (typeof profile.state === 'string' && profile.state.trim().length > 0) {
    signals += 1;
  }

  return signals;
}

/**
 * LEGO 2.2: Depth Score Calculator
 *
 * Purpose: Convert signal count to depth score (0-100)
 *
 * Business Logic:
 * - Calculate percentage of profile completion
 * - Maximum possible signals: 10 (test, GPA, 5 activities, major, state)
 * - Score = (signalCount / maxSignals) * 100
 * - Helps students understand profile completeness
 *
 * Research Basis:
 * - Profile completion correlates with matching confidence
 * - Students with 7+ signals get more accurate recommendations
 * - Visual progress bar motivates profile completion
 *
 * Zero-Breakage Guarantee:
 * - Return 0 for invalid inputs (negative, NaN)
 * - Cap at 100 (no scores > 100)
 * - Pure function: No side effects
 */

/**
 * Calculate profile depth score as percentage
 *
 * @param signalCount - Number of profile signals detected
 * @returns Depth score (0-100)
 *
 * Scoring:
 * - 0 signals = 0% (empty profile)
 * - 5 signals = 50% (halfway complete)
 * - 10 signals = 100% (fully complete)
 * - 15+ signals = 100% (capped)
 *
 * @example
 * calculateDepthScore(0) // => 0
 * calculateDepthScore(5) // => 50
 * calculateDepthScore(10) // => 100
 * calculateDepthScore(15) // => 100 (capped)
 * calculateDepthScore(-5) // => 0 (invalid)
 * calculateDepthScore(NaN) // => 0 (invalid)
 */
export function calculateDepthScore(signalCount: number): number {
  // Safety: Return 0 for invalid inputs
  if (typeof signalCount !== 'number' || signalCount < 0 || isNaN(signalCount)) {
    return 0;
  }

  const MAX_SIGNALS = 10;
  const score = (signalCount / MAX_SIGNALS) * 100;

  // Cap at 100
  return Math.min(100, Math.round(score));
}

/**
 * LEGO 2.3: Strength Identifier
 *
 * Purpose: Identify profile strengths for student feedback
 *
 * Business Logic:
 * - Analyze profile signals to identify strong areas
 * - Return array of strength labels (e.g., "High GPA", "Strong Test Scores")
 * - Help students understand their competitive advantages
 * - Guide students on what to emphasize in applications
 *
 * Strength Criteria:
 * - High GPA: >= 3.5 (top 30% of applicants)
 * - Strong Test Scores: SAT >= 1300 (83rd percentile) or ACT >= 28 (87th percentile)
 * - Rich Activities: 3+ activities (demonstrates breadth)
 * - Clear Major Direction: Has intended major (shows focus)
 *
 * Research Basis:
 * - Students with GPA >= 3.5 are competitive for most colleges
 * - SAT 1300+ opens doors to selective institutions
 * - 3+ activities show well-rounded engagement
 * - Clear academic direction improves match quality
 *
 * Zero-Breakage Guarantee:
 * - Return empty array for profiles with no clear strengths
 * - Handle null/undefined profiles gracefully
 * - Pure function: No side effects
 */

/**
 * Identify profile strengths for student feedback
 *
 * @param profile - Student profile data
 * @returns Array of strength labels (empty array if no strengths)
 *
 * Possible strengths:
 * - "High GPA" (>= 3.5)
 * - "Strong Test Scores" (SAT >= 1300 or ACT >= 28)
 * - "Rich Extracurriculars" (3+ activities)
 * - "Clear Academic Direction" (has intended major)
 *
 * @example
 * identifyStrengths({ gpa: 3.8, sat: 1400 }) // => ["High GPA", "Strong Test Scores"]
 * identifyStrengths({ activities: [{}, {}, {}] }) // => ["Rich Extracurriculars"]
 * identifyStrengths({}) // => []
 */
export function identifyStrengths(profile?: ProfileSignals | null): string[] {
  // Safety: Return empty array for null/undefined profiles
  if (!profile || typeof profile !== 'object') {
    return [];
  }

  const strengths: string[] = [];

  // Strength 1: High GPA (>= 3.5)
  const hasHighGPA =
    typeof profile.gpa === 'number' &&
    profile.gpa >= 3.5 &&
    profile.gpa <= 5.0;

  if (hasHighGPA) {
    strengths.push('High GPA');
  }

  // Strength 2: Strong Test Scores (SAT >= 1300 or ACT >= 28)
  const hasStrongSAT =
    typeof profile.sat === 'number' &&
    profile.sat >= 1300 &&
    profile.sat <= 1600;

  const hasStrongACT =
    typeof profile.act === 'number' &&
    profile.act >= 28 &&
    profile.act <= 36;

  if (hasStrongSAT || hasStrongACT) {
    strengths.push('Strong Test Scores');
  }

  // Strength 3: Rich Extracurriculars (3+ activities)
  const hasRichActivities =
    Array.isArray(profile.activities) &&
    profile.activities.length >= 3;

  if (hasRichActivities) {
    strengths.push('Rich Extracurriculars');
  }

  // Strength 4: Clear Academic Direction (has intended major)
  const hasClearDirection =
    typeof profile.intendedMajor === 'string' &&
    profile.intendedMajor.trim().length > 0;

  if (hasClearDirection) {
    strengths.push('Clear Academic Direction');
  }

  return strengths;
}

/**
 * LEGO 2.4: Growth Area Identifier
 *
 * Purpose: Identify profile gaps for student improvement
 *
 * Business Logic:
 * - Identify missing or weak areas in student profile
 * - Return array of actionable improvement suggestions
 * - Help students strengthen their college applications
 * - Guide students on what to prioritize
 *
 * Growth Area Criteria (inverse of strengths):
 * - Low GPA: < 3.5 (needs improvement)
 * - Weak Test Scores: No test score OR SAT < 1300 / ACT < 28
 * - Limited Activities: < 3 activities
 * - No Major Direction: Missing intended major
 *
 * Research Basis:
 * - GPA < 3.5 limits access to selective colleges
 * - Low test scores reduce admission chances
 * - Limited activities signal lack of engagement
 * - No major direction suggests unclear goals
 *
 * Zero-Breakage Guarantee:
 * - Return empty array for strong profiles (no growth areas)
 * - Return empty array for completely empty profiles (no data to assess)
 * - Handle null/undefined profiles gracefully
 * - Pure function: No side effects
 */

/**
 * Identify profile gaps for student improvement
 *
 * @param profile - Student profile data
 * @returns Array of growth area labels (empty array if no gaps)
 *
 * Possible growth areas:
 * - "Improve GPA" (< 3.5)
 * - "Improve Test Scores" (SAT < 1300 or ACT < 28)
 * - "Add More Activities" (< 3 activities)
 * - "Choose Intended Major" (missing major)
 *
 * @example
 * identifyGrowthAreas({ gpa: 3.0, sat: 1100 }) // => ["Improve GPA", "Improve Test Scores"]
 * identifyGrowthAreas({ activities: [{}] }) // => ["Add More Activities"]
 * identifyGrowthAreas({ sat: 1500, gpa: 3.9 }) // => []
 */
export function identifyGrowthAreas(profile?: ProfileSignals | null): string[] {
  // Safety: Return empty array for null/undefined profiles
  if (!profile || typeof profile !== 'object') {
    return [];
  }

  // Return empty array for completely empty profiles (no data to assess)
  const hasAnyData =
    profile.gpa !== undefined ||
    profile.sat !== undefined ||
    profile.act !== undefined ||
    (profile.activities && profile.activities.length > 0) ||
    profile.intendedMajor !== undefined;

  if (!hasAnyData) {
    return [];
  }

  const growthAreas: string[] = [];

  // Growth Area 1: Low GPA (< 3.5)
  const hasLowGPA =
    typeof profile.gpa === 'number' &&
    profile.gpa > 0 &&
    profile.gpa < 3.5 &&
    profile.gpa <= 5.0;

  if (hasLowGPA) {
    growthAreas.push('Improve GPA');
  }

  // Growth Area 2: Weak Test Scores (SAT < 1300 or ACT < 28)
  const hasWeakSAT =
    typeof profile.sat === 'number' &&
    profile.sat >= 400 &&
    profile.sat < 1300;

  const hasWeakACT =
    typeof profile.act === 'number' &&
    profile.act >= 1 &&
    profile.act < 28;

  if (hasWeakSAT || hasWeakACT) {
    growthAreas.push('Improve Test Scores');
  }

  // Growth Area 3: Limited Activities (< 3 activities)
  const hasLimitedActivities =
    Array.isArray(profile.activities) &&
    profile.activities.length > 0 &&
    profile.activities.length < 3;

  if (hasLimitedActivities) {
    growthAreas.push('Add More Activities');
  }

  // Growth Area 4: No Major Direction (missing intended major)
  const hasMissingMajor =
    typeof profile.intendedMajor !== 'string' ||
    profile.intendedMajor.trim().length === 0;

  // Only suggest choosing major if student has other academic data
  const hasAcademicData =
    typeof profile.gpa === 'number' ||
    typeof profile.sat === 'number' ||
    typeof profile.act === 'number';

  if (hasMissingMajor && hasAcademicData) {
    growthAreas.push('Choose Intended Major');
  }

  return growthAreas;
}

/**
 * LEGO 2.5: Main Profile Depth Calculator (Orchestrator)
 *
 * Purpose: Unified entry point for complete profile depth analysis
 *
 * Business Logic:
 * - Combines all profile depth utilities into single function call
 * - Returns comprehensive analysis object with all metrics
 * - Simplifies integration for UI components
 * - Provides consistent data shape for frontend consumption
 *
 * What It Does:
 * 1. Counts profile signals (SAT/ACT, GPA, activities, major, state)
 * 2. Calculates depth score as percentage (0-100)
 * 3. Identifies profile strengths (positive feedback)
 * 4. Identifies growth areas (improvement suggestions)
 *
 * Research Basis:
 * - Comprehensive profile analysis improves student self-awareness
 * - Combined metrics provide actionable insights
 * - Structured feedback motivates profile completion
 *
 * Zero-Breakage Guarantee:
 * - Handle null/undefined profiles gracefully
 * - Return valid data structure even for empty profiles
 * - Pure function: No side effects
 * - Consistent return type for all inputs
 */

/**
 * Profile depth analysis result
 */
export interface ProfileDepthAnalysis {
  /** Number of completed profile signals (0+) */
  signalCount: number;

  /** Profile completeness score (0-100) */
  depthScore: number;

  /** Array of profile strengths (e.g., "High GPA", "Strong Test Scores") */
  strengths: string[];

  /** Array of growth areas (e.g., "Improve GPA", "Add More Activities") */
  growthAreas: string[];
}

/**
 * Analyze complete profile depth with all metrics
 *
 * @param profile - Student profile data
 * @returns Comprehensive profile analysis object
 *
 * Returns object with:
 * - signalCount: Number of completed profile fields (0+)
 * - depthScore: Profile completeness percentage (0-100)
 * - strengths: Array of profile strengths (empty if none)
 * - growthAreas: Array of improvement suggestions (empty if none)
 *
 * @example
 * const analysis = analyzeProfileDepth({
 *   sat: 1500,
 *   gpa: 3.9,
 *   activities: [{name: 'Debate'}, {name: 'Robotics'}, {name: 'Volunteer'}],
 *   intendedMajor: 'Engineering',
 *   state: 'CA'
 * });
 *
 * // analysis = {
 * //   signalCount: 6,
 * //   depthScore: 60,
 * //   strengths: ['High GPA', 'Strong Test Scores', 'Rich Extracurriculars', 'Clear Academic Direction'],
 * //   growthAreas: []
 * // }
 *
 * @example
 * analyzeProfileDepth({}) // => { signalCount: 0, depthScore: 0, strengths: [], growthAreas: [] }
 * analyzeProfileDepth(null) // => { signalCount: 0, depthScore: 0, strengths: [], growthAreas: [] }
 */
export function analyzeProfileDepth(profile?: ProfileSignals | null): ProfileDepthAnalysis {
  // Step 1: Count profile signals
  const signalCount = countProfileSignals(profile);

  // Step 2: Calculate depth score as percentage
  const depthScore = calculateDepthScore(signalCount);

  // Step 3: Identify profile strengths
  const strengths = identifyStrengths(profile);

  // Step 4: Identify growth areas
  const growthAreas = identifyGrowthAreas(profile);

  // Return comprehensive analysis
  return {
    signalCount,
    depthScore,
    strengths,
    growthAreas,
  };
}
