/**
 * Match Factor computation — quick-glance breakdown of WHY a school
 * is classified as reach / match / safety.
 *
 * Pure function — no side-effects, no UI. Takes raw profile + school,
 * reuses the same normalizeSchool() + computePercentiles() that the
 * real classifier uses so statuses are always consistent.
 */

import type { School, StudentProfile } from '../types/Classification.types';
import { normalizeSchool, computePercentiles } from './classificationHelpers';

// ── Public types ────────────────────────────────────────────────────────

export interface MatchFactor {
  label: string;
  studentValue: string;
  schoolValue: string;
  status: 'strong' | 'on-track' | 'stretch';
  weight: number;
}

// ── Helpers ─────────────────────────────────────────────────────────────

function percentileToStatus(p: number): MatchFactor['status'] {
  if (p >= 75) return 'strong';
  if (p >= 40) return 'on-track';
  return 'stretch';
}

function acceptanceRateToStatus(rate: number): MatchFactor['status'] {
  if (rate > 50) return 'strong';
  if (rate > 20) return 'on-track';
  return 'stretch';
}

/**
 * Extract a usable GPA number from the raw DB profile.
 * Handles: profile.gpa (number), profile.gpa_range ({ min, max }).
 */
function extractGpa(profile: Record<string, unknown>): number | null {
  if (typeof profile.gpa === 'number' && profile.gpa > 0) return profile.gpa;

  const range = profile.gpa_range as { min?: number; max?: number } | null | undefined;
  if (range && typeof range.min === 'number' && typeof range.max === 'number') {
    return (range.min + range.max) / 2;
  }
  return null;
}

/**
 * Extract a usable SAT score from the raw DB profile.
 * Handles: satScore, sat_score, test_score_range.
 */
function extractSat(profile: Record<string, unknown>): number | null {
  const sat = (profile.satScore ?? profile.sat_score) as number | undefined;
  if (typeof sat === 'number' && sat > 0) return sat;

  const range = profile.test_score_range as { min?: number | null; max?: number | null } | null | undefined;
  if (range && typeof range.min === 'number' && typeof range.max === 'number') {
    return (range.min + range.max) / 2;
  }
  return null;
}

function extractAct(profile: Record<string, unknown>): number | null {
  const act = (profile.actScore ?? profile.act_score) as number | undefined;
  if (typeof act === 'number' && act > 0) return act;
  return null;
}

// ── Main export ─────────────────────────────────────────────────────────

/**
 * Compute a quick-glance factor breakdown for a student × school pair.
 *
 * Returns 1-3 MatchFactor rows (GPA, SAT or ACT, Acceptance Rate).
 * Omits any factor where the student has no data.
 */
export function computeMatchFactors(
  profile: Record<string, unknown> | null | undefined,
  school: School | null | undefined,
): MatchFactor[] {
  if (!profile || !school) return [];

  const normalized = normalizeSchool(school);
  const acceptanceRate = normalized.acceptanceRate ?? 0;

  const gpa = extractGpa(profile);
  const sat = extractSat(profile);
  const act = extractAct(profile);

  // Build a minimal StudentProfile for computePercentiles
  const studentForPercentile: StudentProfile = {
    gpa: gpa ?? undefined,
    satScore: sat ?? undefined,
    actScore: act ?? undefined,
  };

  const { gpaPercentile, satPercentile } = computePercentiles(
    studentForPercentile,
    normalized,
  );

  const factors: MatchFactor[] = [];

  // GPA factor
  if (gpa != null) {
    const gpa25 = normalized.gpa25;
    const gpa75 = normalized.gpa75;
    const schoolLabel =
      gpa25 != null && gpa75 != null
        ? `${gpa25.toFixed(1)}–${gpa75.toFixed(1)}`
        : `~${((acceptanceRate < 20 ? 3.8 : acceptanceRate < 50 ? 3.4 : 3.0)).toFixed(1)} avg`;

    factors.push({
      label: 'GPA',
      studentValue: gpa.toFixed(2),
      schoolValue: schoolLabel,
      status: percentileToStatus(gpaPercentile),
      weight: 0.4,
    });
  }

  // Test score factor — prefer SAT, fall back to ACT
  if (sat != null) {
    const sat25 = normalized.sat25;
    const sat75 = normalized.sat75;
    const schoolLabel =
      sat25 != null && sat75 != null
        ? `${sat25}–${sat75}`
        : '—';

    factors.push({
      label: 'SAT Score',
      studentValue: String(Math.round(sat)),
      schoolValue: schoolLabel,
      status: percentileToStatus(satPercentile),
      weight: 0.35,
    });
  } else if (act != null) {
    // ACT — the percentile is already computed via SAT conversion
    factors.push({
      label: 'ACT Score',
      studentValue: String(Math.round(act)),
      schoolValue: '—',
      status: percentileToStatus(satPercentile),
      weight: 0.35,
    });
  }

  // Acceptance rate factor (always present for non-zero rates)
  if (acceptanceRate > 0) {
    factors.push({
      label: 'Acceptance Rate',
      studentValue: '—',
      schoolValue: `${acceptanceRate < 1 ? (acceptanceRate * 100).toFixed(0) : acceptanceRate.toFixed(0)}%`,
      status: acceptanceRateToStatus(acceptanceRate),
      weight: 0.25,
    });
  }

  return factors.sort((a, b) => b.weight - a.weight);
}
