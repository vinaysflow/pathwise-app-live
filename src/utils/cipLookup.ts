import {
  ALIAS_TO_CIP,
  CIP_BROAD_CATEGORIES,
  CIP_CODES,
  CIPCode,
} from '../data/taxonomy/cipTaxonomy';

/**
 * Find CIP code from a major name or alias
 * @param majorName - User input like "Computer Science", "cs", "comp sci"
 * @returns CIPCode object or null
 */
export function getCIPFromMajor(majorName: string): CIPCode | null {
  const normalized = majorName.toLowerCase().trim();

  if (!normalized) {
    return null;
  }

  // Direct alias lookup
  const cipCode = ALIAS_TO_CIP[normalized];
  if (cipCode && CIP_CODES[cipCode]) {
    return CIP_CODES[cipCode];
  }

  // Fuzzy match on title
  for (const data of Object.values(CIP_CODES)) {
    const title = data.title.toLowerCase();
    if (title.includes(normalized) || normalized.includes(title)) {
      return data;
    }
  }

  return null;
}

/**
 * Get 4-digit CIP code for College Scorecard Field-of-Study API
 * @param majorName - Major name or alias
 * @returns 4-digit code string (e.g., "1107") or null
 */
export function getScorecard4DigitCIP(majorName: string): string | null {
  const cip = getCIPFromMajor(majorName);
  return cip?.code4 || null;
}

/**
 * Get all CIP codes in a broad category
 * @param code2 - 2-digit broad category code
 * @returns Array of CIPCode objects
 */
export function getCIPsByBroadCategory(code2: string): CIPCode[] {
  return Object.values(CIP_CODES).filter((cip) => cip.code2 === code2);
}

/**
 * Get broad category label from 2-digit code
 */
export function getBroadCategoryLabel(code2: string): string {
  return CIP_BROAD_CATEGORIES[code2] || 'Unknown';
}

/**
 * Get all majors for a career path
 */
export function getMajorsByCareerPath(careerPath: string): CIPCode[] {
  return Object.values(CIP_CODES).filter((cip) => cip.careerPaths.includes(careerPath));
}

/**
 * Validate if a string is a valid CIP code format
 */
export function isValidCIPCode(code: string): boolean {
  return /^\d{2}\.\d{4}$/.test(code);
}
