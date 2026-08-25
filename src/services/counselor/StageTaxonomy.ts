/**
 * Canonical Stage Taxonomy
 *
 * Single source of truth for counseling stages. PathWiz and Vidya must use
 * these exact strings for consistent stage-aware behavior.
 *
 * Plan: Unify stage taxonomy between PathWiz and Vidya.
 */

/** Grade 9 stages */
export const GRADE_9_STAGES = [
  'orientation',
  'exploration',
  'foundation',
  'reflection',
] as const;

/** Grade 10 stages */
export const GRADE_10_STAGES = [
  'assessment',
  'deepening',
  'awareness',
  'planning',
] as const;

/** Grade 11 stages */
export const GRADE_11_STAGES = [
  'diagnostic',
  'testing',
  'list_building',
  'narrative',
  'execution_prep',
] as const;

/** All underclassman stages (9-11) */
export const UNDERCLASSMAN_STAGES = [
  ...GRADE_9_STAGES,
  ...GRADE_10_STAGES,
  ...GRADE_11_STAGES,
] as const;

export type Grade9Stage = (typeof GRADE_9_STAGES)[number];
export type Grade10Stage = (typeof GRADE_10_STAGES)[number];
export type Grade11Stage = (typeof GRADE_11_STAGES)[number];

/** Canonical stage string — use for API contract and Vidya prompts */
export type CanonicalStage = (typeof UNDERCLASSMAN_STAGES)[number];

/** Grade 12 stages (server-derived by Vidya) — for reference only */
export const GRADE_12_STAGES = ['executor', 'navigator'] as const;

/** Check if a string is a valid canonical stage */
export function isCanonicalStage(s: string): s is CanonicalStage {
  return (UNDERCLASSMAN_STAGES as readonly string[]).includes(s);
}
