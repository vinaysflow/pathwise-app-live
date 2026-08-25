/**
 * CounselingStageService
 *
 * Pure function that derives the current counseling stage for underclassmen
 * (grades 9-11) based on their data, the calendar month, and milestones.
 *
 * Grade 12 returns undefined — the Vidya server already derives
 * executor/navigator for seniors based on submission status.
 *
 * This stage is sent as part of CounselorClientContext so Vidya can use
 * the more granular client-derived stage alongside its own derivation.
 *
 * Stage progression is NOT linear — stages are derived fresh from current
 * data each time. A student can "jump" stages if their data changes.
 */

// ============================================
// STAGE TYPES
// ============================================

/** Grade 9: Discovery-oriented stages */
export type Grade9Stage =
  | 'orientation'      // New user, no assessment done
  | 'exploration'      // Assessment done, trying activities
  | 'foundation'       // Has activities, building habits (Sep-Mar)
  | 'reflection';      // End of year, reviewing progress (Apr-Aug)

/** Grade 10: Growth-oriented stages */
export type Grade10Stage =
  | 'assessment'       // Start of year, GPA/PSAT baseline (Sep-Nov)
  | 'deepening'        // Narrowing activities, pursuing leadership (Dec-Mar)
  | 'awareness'        // Learning college concepts (Apr-May)
  | 'planning';        // Summer strategy, next year's courses (Jun-Aug)

/** Grade 11: Strategy-oriented stages */
export type Grade11Stage =
  | 'diagnostic'       // Full profile assessment, test readiness (Sep-Nov)
  | 'testing'          // SAT/ACT strategy and prep (Dec-Mar)
  | 'list_building'    // College research and classification (Jan-Apr)
  | 'narrative'        // Essay brainstorming, recommenders (Mar-Jun)
  | 'execution_prep';  // Common App, senior year plan (Jul-Aug)

/** Union of all underclassman stages */
export type CounselingStage = Grade9Stage | Grade10Stage | Grade11Stage;

// ============================================
// DERIVATION INPUTS
// ============================================

export interface StageDerivationInput {
  /** Student's numeric grade (6-12) */
  grade: 6 | 7 | 8 | 9 | 10 | 11 | 12;
  /** Whether the student has completed any assessment */
  assessmentCompleted: boolean;
  /** Number of active goals the student has set */
  goalCount: number;
  /** Current month (1-12, January = 1) */
  currentMonth: number;
  // ── Grade 11 specific (optional) ──
  /** Whether SAT/ACT scores are available */
  testScoresAvailable?: boolean;
  /** Number of schools on the student's college list */
  collegeListSize?: number;
}

// ============================================
// CORE DERIVATION FUNCTION
// ============================================

/**
 * Derive the counseling stage for a student based on their grade, data, and calendar.
 *
 * @returns The derived stage string, or undefined for grade 12 (server-derived)
 *
 * This is a pure function: no side effects, no async, no DB queries.
 * It uses data already fetched by ContextAssemblerService.
 */
export function deriveCounselingStage(input: StageDerivationInput): CounselingStage | undefined {
  const { grade, assessmentCompleted, goalCount, currentMonth } = input;

  switch (grade) {
    case 6:
    case 7:
    case 8:
      return undefined;
    case 9:
      return deriveGrade9Stage(assessmentCompleted, goalCount, currentMonth);
    case 10:
      return deriveGrade10Stage(currentMonth);
    case 11:
      return deriveGrade11Stage(
        currentMonth,
        input.testScoresAvailable ?? false,
        input.collegeListSize ?? 0,
      );
    case 12:
      // Grade 12 stages (executor/navigator) are derived server-side by Vidya
      return undefined;
    default:
      return undefined;
  }
}

// ============================================
// GRADE-SPECIFIC DERIVATION
// ============================================

function deriveGrade9Stage(
  assessmentCompleted: boolean,
  goalCount: number,
  currentMonth: number,
): Grade9Stage {
  // No assessment → orientation (they need onboarding first)
  if (!assessmentCompleted) {
    return 'orientation';
  }

  // Assessment done but no goals/activities → still exploring
  if (goalCount < 2) {
    return 'exploration';
  }

  // Has activities/goals: split by calendar
  // Apr-Aug → end-of-year reflection
  if (currentMonth >= 4 && currentMonth <= 8) {
    return 'reflection';
  }

  // Sep-Mar → building foundations
  return 'foundation';
}

function deriveGrade10Stage(currentMonth: number): Grade10Stage {
  // Sep-Nov → baseline assessment period (GPA check, PSAT)
  if (currentMonth >= 9 && currentMonth <= 11) {
    return 'assessment';
  }

  // Dec-Mar → deepening involvement and leadership
  if (currentMonth === 12 || (currentMonth >= 1 && currentMonth <= 3)) {
    return 'deepening';
  }

  // Apr-May → college awareness phase
  if (currentMonth >= 4 && currentMonth <= 5) {
    return 'awareness';
  }

  // Jun-Aug → summer planning
  return 'planning';
}

function deriveGrade11Stage(
  currentMonth: number,
  testScoresAvailable: boolean,
  collegeListSize: number,
): Grade11Stage {
  // Jul-Aug → execution prep (Common App, senior year schedule)
  if (currentMonth >= 7 && currentMonth <= 8) {
    return 'execution_prep';
  }

  // Sep-Nov → diagnostic phase (profile assessment, test readiness)
  if (currentMonth >= 9 && currentMonth <= 11) {
    return 'diagnostic';
  }

  // Dec-Mar with no test scores → testing phase
  if ((currentMonth === 12 || (currentMonth >= 1 && currentMonth <= 3)) && !testScoresAvailable) {
    return 'testing';
  }

  // Jan-Apr with no college list → list building
  if (currentMonth >= 1 && currentMonth <= 4 && collegeListSize === 0) {
    return 'list_building';
  }

  // Mar-Jun → narrative development (essay brainstorming, recommenders)
  if (currentMonth >= 3 && currentMonth <= 6) {
    return 'narrative';
  }

  // Fallback: testing (most common default for grade 11)
  return 'testing';
}
