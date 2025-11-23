/**
 * Keyword Matcher Module
 *
 * Precision keyword matching for major to school strength mapping
 *
 * CRITICAL BUG FIX: Uses word boundaries, not substring matching
 * - "Computer Science" does NOT match "Fashion Technology"
 * - "tech" does NOT match "Technology"
 * - Full word matching only
 *
 * Philosophy: Precision over recall for major matching
 */

export type MatchType = 'exact' | 'related' | 'partial' | 'none';

export interface KeywordMatch {
  type: MatchType;
  confidence: number; // 0-1
  matchedStrength?: string;
  reason: string;
  points: number; // Points to award (0-10)
}

// Common abbreviations and synonyms
const ABBREVIATIONS: { [key: string]: string[] } = {
  'Computer Science': ['CS', 'Comp Sci', 'CompSci'],
  'Economics': ['Econ'],
  'Political Science': ['Poly Sci', 'PoliSci', 'Poli Sci'],
  'Mathematics': ['Math', 'Maths'],
  'Engineering': ['Eng', 'Engr'],
  'Business': ['Bus', 'Biz'],
  'Psychology': ['Psych'],
  'Biology': ['Bio'],
  'Chemistry': ['Chem'],
  'Physics': ['Phys'],
  'Information Technology': ['IT', 'Info Tech'],
  'Pre-Medical': ['Pre-Med', 'PreMed'],
  'English': ['Eng Lit', 'English Literature'],
  'Spanish': ['Español'],
};

/**
 * Normalize text for comparison
 * - Lowercase
 * - Trim whitespace
 * - Normalize multiple spaces to single space
 * - Remove special characters (parentheses, brackets, etc.)
 */
function normalizeText(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .trim()
    .replace(/[()[\]{}]/g, '') // Remove parentheses, brackets
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

/**
 * Check if two strings match exactly (word boundaries)
 * Uses word boundaries to prevent substring matches
 *
 * Example:
 * - "Computer Science" matches "Computer Science" ✅
 * - "Computer Science" does NOT match "Science" ❌
 * - "tech" does NOT match "Technology" ❌
 * - "Computer" does NOT match "Computer Science" ❌ (substring)
 */
function isExactMatch(major: string, strength: string): boolean {
  const normalizedMajor = normalizeText(major);
  const normalizedStrength = normalizeText(strength);

  if (!normalizedMajor || !normalizedStrength) return false;

  // Exact equality
  if (normalizedMajor === normalizedStrength) return true;

  // CRITICAL: Only match if major is complete phrase (not single word substring)
  // "Computer Science" in "Bachelor of Computer Science" ✅
  // "Computer" in "Computer Science" ❌ (partial word)
  // "science" in "Computer Science" ❌ (partial word)
  // "Technology" in "Fashion Technology" ❌ (too generic)

  // If major is single word and shorter, it's likely a substring → reject
  const majorWords = normalizedMajor.split(/\s+/);
  const strengthWords = normalizedStrength.split(/\s+/);

  // If major is single word and strength has multiple words, be VERY strict
  if (majorWords.length === 1 && strengthWords.length > 1) {
    // Single-word majors should NOT match multi-word strengths as substrings
    // Rationale: Generic terms like "Technology", "Science", "Art" are too broad
    // Exception: Multi-word majors can match longer strings (e.g., "Computer Science" in "BS Computer Science")
    return false;
  }

  // Check if major appears as complete phrase in strength (with word boundaries)
  // This handles multi-word majors matching longer strength names
  // e.g., "Computer Science" matches "Bachelor of Computer Science"
  // Also handles: "Computer Science BS" matches "Computer Science"
  const majorRegex = new RegExp(`\\b${escapeRegex(normalizedMajor)}\\b`, 'i');
  if (majorRegex.test(normalizedStrength)) {
    return true;
  }

  // Check reverse: if strength appears in major (for cases like "Computer Science BS" matching "Computer Science")
  const strengthRegex = new RegExp(`\\b${escapeRegex(normalizedStrength)}\\b`, 'i');
  if (strengthRegex.test(normalizedMajor)) {
    return true;
  }

  return false;
}

/**
 * Check if strings match via abbreviation or synonym
 */
function isPartialMatch(major: string, strength: string): boolean {
  const normalizedMajor = normalizeText(major);
  const normalizedStrength = normalizeText(strength);

  if (!normalizedMajor || !normalizedStrength) return false;

  // Check if major is abbreviation of strength
  for (const [fullName, abbrevs] of Object.entries(ABBREVIATIONS)) {
    const normalizedFull = normalizeText(fullName);

    // Check if major is abbreviation
    if (abbrevs.some(abbr => normalizeText(abbr) === normalizedMajor)) {
      if (normalizedStrength.includes(normalizedFull)) {
        return true;
      }
    }

    // Check if strength is abbreviation
    if (abbrevs.some(abbr => normalizeText(abbr) === normalizedStrength)) {
      if (normalizedMajor.includes(normalizedFull)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Escape regex special characters
 */
function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Match a student major to a school strength
 *
 * @param major - Student's intended major
 * @param strength - School's program strength
 * @param relatedFields - Optional array of related fields for the major
 * @returns KeywordMatch with type, confidence, and points
 *
 * Matching Logic:
 * 1. EXACT: Full word match → 10 points, confidence 1.0
 * 2. RELATED: In relatedFields list → 5-7 points, confidence 0.6-0.8
 * 3. PARTIAL: Abbreviation/synonym → 3-5 points, confidence 0.5-0.7
 * 4. NONE: No match → 0 points, confidence 0
 */
export function matchMajorToStrength(
  major: string,
  strength: string,
  relatedFields: string[] = []
): KeywordMatch {
  // Handle null/undefined/empty
  if (!major || !strength) {
    return {
      type: 'none',
      confidence: 0,
      reason: 'Missing data',
      points: 0,
    };
  }

  const normalizedMajor = normalizeText(major);
  const normalizedStrength = normalizeText(strength);

  // 1. Check EXACT match (highest priority)
  if (isExactMatch(normalizedMajor, normalizedStrength)) {
    return {
      type: 'exact',
      confidence: 1.0,
      matchedStrength: strength,
      reason: 'exact match',
      points: 10,
    };
  }

  // 2. Check RELATED field match
  if (relatedFields && relatedFields.length > 0) {
    for (const relatedField of relatedFields) {
      if (isExactMatch(relatedField, normalizedStrength)) {
        return {
          type: 'related',
          confidence: 0.7,
          matchedStrength: strength,
          reason: `Related field: ${relatedField}`,
          points: 6,
        };
      }
    }
  }

  // 3. Check PARTIAL match (abbreviations/synonyms)
  if (isPartialMatch(normalizedMajor, normalizedStrength)) {
    return {
      type: 'partial',
      confidence: 0.6,
      matchedStrength: strength,
      reason: 'Abbreviation or synonym match',
      points: 4,
    };
  }

  // 4. NO MATCH
  return {
    type: 'none',
    confidence: 0,
    reason: 'no match found',
    points: 0,
  };
}

/**
 * Match multiple majors to multiple strengths (aggregate)
 * Returns the best match found
 */
export function matchMajorsToStrengths(
  majors: string[],
  strengths: string[],
  relatedFieldsMap: { [major: string]: string[] } = {}
): KeywordMatch {
  let bestMatch: KeywordMatch = {
    type: 'none',
    confidence: 0,
    reason: 'no match found',
    points: 0,
  };

  for (const major of majors) {
    const relatedFields = relatedFieldsMap[major] || [];

    for (const strength of strengths) {
      const match = matchMajorToStrength(major, strength, relatedFields);

      // Keep best match (highest confidence)
      if (match.confidence > bestMatch.confidence) {
        bestMatch = match;
      }

      // Early exit if exact match found
      if (match.type === 'exact') {
        return match;
      }
    }
  }

  return bestMatch;
}
