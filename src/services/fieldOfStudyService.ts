/**
 * Field of Study Service
 *
 * Fetches program-level outcomes from College Scorecard Field-of-Study data.
 * Uses CIP taxonomy to map majors to CIP-4 codes.
 */

import { getScorecard4DigitCIP } from '../utils/cipLookup';

const SCORECARD_BASE_URL = 'https://api.data.gov/ed/collegescorecard/v1/schools';
const FIELD_OF_STUDY_PATH = 'field-of-study';

type FieldOfStudySource = 'scorecard-api' | 'local-fallback' | 'missing-cip' | 'no-data';

export interface FieldOfStudyProgram {
  cip4: string | null;
  credentialLevel: number | null;
  title: string | null;
  earnings: Record<string, number | null> | null;
  raw: Record<string, unknown>;
}

export interface FieldOfStudyResult {
  unitId: string;
  major: string;
  cip4: string | null;
  program: FieldOfStudyProgram | null;
  source: FieldOfStudySource;
  message?: string;
}

export interface FieldOfStudyEarningsResult {
  unitId: string;
  major: string;
  cip4: string | null;
  medianEarnings: number | null;
  earningsMetric?: string;
  source: FieldOfStudySource;
  message?: string;
}

interface FieldOfStudyOptions {
  apiKey?: string;
  credentialLevel?: number;
  localUrl?: string;
}

function getApiKey(explicitKey?: string): string {
  if (explicitKey) return explicitKey;
  const metaKey = (typeof import.meta !== 'undefined' &&
    (import.meta as any).env &&
    (import.meta as any).env.VITE_COLLEGE_SCORECARD_API_KEY) as string | undefined;
  if (metaKey) return metaKey;
  if (typeof process !== 'undefined' && process.env?.VITE_COLLEGE_SCORECARD_API_KEY) {
    return process.env.VITE_COLLEGE_SCORECARD_API_KEY;
  }
  return '';
}

function normalizeCip4(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const normalized = String(value).replace(/\D/g, '');
  return normalized.length === 4 ? normalized : null;
}

function extractPrograms(result: any): any[] {
  if (!result) return [];
  if (Array.isArray(result.programs)) return result.programs;
  if (Array.isArray(result.latest?.programs?.cip_4_digit)) {
    return result.latest.programs.cip_4_digit;
  }
  if (Array.isArray(result['latest.programs.cip_4_digit'])) {
    return result['latest.programs.cip_4_digit'];
  }
  return [];
}

function extractProgramCip4(program: Record<string, unknown>): string | null {
  return (
    normalizeCip4(program.code) ||
    normalizeCip4(program.cip_4_digit) ||
    normalizeCip4(program.cip4) ||
    normalizeCip4(program.cipcode) ||
    normalizeCip4(program.cip_code) ||
    normalizeCip4(program.cip_4digit)
  );
}

function extractCredentialLevel(program: Record<string, unknown>): number | null {
  const value =
    (program.credential as any)?.level ??
    program.credential_level ??
    program.credlev ??
    program.credential_level_code ??
    program.credential_level_id;
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function extractTitle(program: Record<string, unknown>): string | null {
  const value = program.title ?? program.program_title ?? program.cip_title;
  return typeof value === 'string' ? value : null;
}

function extractEarnings(program: Record<string, unknown>): Record<string, number | null> | null {
  const earnings = program.earnings;
  if (earnings && typeof earnings === 'object') {
    return earnings as Record<string, number | null>;
  }
  return null;
}

function pickMedianEarnings(earnings: Record<string, number | null> | null): {
  value: number | null;
  metric?: string;
} {
  if (!earnings) return { value: null };
  const tiered = [
    { key: '5_yr', metric: 'earnings.5_yr.overall_median_earnings' },
    { key: '4_yr', metric: 'earnings.4_yr.overall_median_earnings' },
    { key: '3_yr', metric: 'earnings.3_yr.overall_median_earnings' },
    { key: '1_yr', metric: 'earnings.1_yr.overall_median_earnings' },
    { key: 'highest', metric: 'earnings.highest.overall_median_earnings' },
  ];

  for (const item of tiered) {
    const bucket = (earnings as any)[item.key];
    const value = bucket?.overall_median_earnings;
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return { value, metric: item.metric };
    }
  }

  const flatKeys = [
    'median_earnings_5yr',
    'median_earnings_4yr',
    'median_earnings_3yr',
    'median_earnings_1yr',
    'median_earnings',
  ];

  for (const key of flatKeys) {
    const value = (earnings as any)[key];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return { value, metric: `earnings.${key}` };
    }
  }

  return { value: null };
}

async function fetchProgramsFromApi(
  unitId: string,
  cip4: string,
  credentialLevel: number | undefined,
  apiKey: string
): Promise<any[] | null> {
  if (!apiKey) return null;

  const params = new URLSearchParams();
  params.set('api_key', apiKey);
  params.set('id', unitId);
  params.set('fields', 'id,school.name,latest.programs.cip_4_digit');
  params.set('keys_nested', 'true');

  const response = await fetch(`${SCORECARD_BASE_URL}?${params.toString()}`);
  if (!response.ok) {
    return null;
  }
  const data = await response.json();
  const result = data?.results?.[0];
  const programs = extractPrograms(result);
  if (programs.length > 0) {
    return programs;
  }
  return null;
}

async function fetchProgramsFromLocal(
  unitId: string,
  localUrl?: string
): Promise<any[] | null> {
  if (!localUrl) return null;

  try {
    const response = await fetch(localUrl);
    if (!response.ok) return null;
    const data = await response.json();

    if (Array.isArray(data)) {
      return data.filter((entry) => String(entry.unit_id || entry.id) === unitId);
    }

    if (data && typeof data === 'object') {
      const entry =
        (data as any)[unitId] ||
        (data as any).schools?.[unitId] ||
        (data as any).results?.find?.((item: any) => String(item.unit_id || item.id) === unitId);
      if (entry) {
        return extractPrograms(entry);
      }
    }
  } catch {
    return null;
  }

  return null;
}

export async function getFieldOfStudy(
  unitId: string,
  major: string,
  credentialLevel?: number,
  options?: FieldOfStudyOptions
): Promise<FieldOfStudyResult> {
  const cip4 = getScorecard4DigitCIP(major);
  if (!cip4) {
    return {
      unitId,
      major,
      cip4: null,
      program: null,
      source: 'missing-cip',
      message: 'No CIP mapping found for major.',
    };
  }

  const apiKey = getApiKey(options?.apiKey);
  const localUrl =
    options?.localUrl ||
    ((typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_FIELD_OF_STUDY_LOCAL_URL) as
      | string
      | undefined);

  const programsFromApi = await fetchProgramsFromApi(unitId, cip4, credentialLevel, apiKey);
  const programs =
    programsFromApi ||
    (await fetchProgramsFromLocal(unitId, localUrl));

  if (!programs || programs.length === 0) {
    return {
      unitId,
      major,
      cip4,
      program: null,
      source: programsFromApi ? 'scorecard-api' : 'no-data',
      message: 'No matching field-of-study program data found.',
    };
  }

  const matching = programs
    .map((program) => {
      const cipMatch = extractProgramCip4(program);
      const credMatch = extractCredentialLevel(program);
      if (cipMatch !== cip4) return null;
      if (credentialLevel && credMatch !== credentialLevel) return null;
      return {
        cip4: cipMatch,
        credentialLevel: credMatch,
        title: extractTitle(program),
        earnings: extractEarnings(program),
        raw: program,
      } as FieldOfStudyProgram;
    })
    .filter(Boolean) as FieldOfStudyProgram[];

  const picked = matching[0] || null;

  return {
    unitId,
    major,
    cip4,
    program: picked,
    source: programsFromApi ? 'scorecard-api' : 'local-fallback',
    message: picked ? undefined : 'No matching CIP program record found.',
  };
}

export async function getMajorEarnings(
  unitId: string,
  major: string,
  options?: FieldOfStudyOptions
): Promise<FieldOfStudyEarningsResult> {
  const fos = await getFieldOfStudy(unitId, major, options?.credentialLevel, options);

  if (!fos.program) {
    return {
      unitId,
      major,
      cip4: fos.cip4,
      medianEarnings: null,
      source: fos.source,
      message: fos.message,
    };
  }

  const { value, metric } = pickMedianEarnings(fos.program.earnings);

  return {
    unitId,
    major,
    cip4: fos.cip4,
    medianEarnings: value,
    earningsMetric: metric,
    source: fos.source,
    message: value ? undefined : 'Median earnings not available for this program.',
  };
}
