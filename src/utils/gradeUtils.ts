/**
 * Grade-level utilities
 *
 * Single source of truth for underclassman classification and
 * GPA-requirement logic, used by QuickProfilePage, UnderclassmenExplorePage,
 * and ProfileSetupPageEnhanced.
 */

/** Grades considered "underclassmen" for explore/assessment routing */
export const UNDERCLASSMAN_GRADES = ['9th', '10th', '11th'] as const;

/** Grades where GPA entry is optional (student may not have one yet) */
export const GPA_OPTIONAL_GRADES = ['9th', '10th'] as const;

/**
 * Returns true when the grade is 9th, 10th, or 11th.
 * Used to decide explore-page eligibility and assessment availability.
 */
export function isUnderclassman(grade: string): boolean {
  return (UNDERCLASSMAN_GRADES as readonly string[]).includes(
    String(grade).toLowerCase()
  );
}

/**
 * Returns true when the grade requires a GPA selection during onboarding.
 * 9th and 10th graders may not have a GPA yet; everyone else must provide one.
 */
export function isGpaRequired(grade: string): boolean {
  return !(GPA_OPTIONAL_GRADES as readonly string[]).includes(
    String(grade).toLowerCase()
  );
}
