/**
 * National Benchmarks for Schools Without Admission Data
 *
 * Provides fallback admission ranges for specialized schools where
 * similarity-based inference fails due to lack of comparable peers.
 *
 * Sources:
 * - IPEDS National Center for Education Statistics
 * - CollegeBoard Annual Trends
 * - Association of Theological Schools
 * - National Association of Schools of Art and Design
 */

export interface BenchmarkData {
  gpa25: number;
  gpa75: number;
  sat25: number;
  sat75: number;
  confidence: number; // Lower than similarity-based inference
  note: string;
}

/**
 * National admission benchmarks by school category
 *
 * These are conservative estimates based on national data for
 * specialized institutions. Confidence is intentionally lower
 * (35%) to reflect the generic nature of these estimates.
 */
export const NATIONAL_BENCHMARKS: Record<string, BenchmarkData> = {
  'seminary': {
    gpa25: 2.8,
    gpa75: 3.5,
    sat25: 1000,
    sat75: 1200,
    confidence: 0.35,
    note: 'Estimated using national seminary/divinity school averages'
  },
  'art_design': {
    gpa25: 3.0,
    gpa75: 3.7,
    sat25: 1050,
    sat75: 1250,
    confidence: 0.35,
    note: 'Estimated using national art/design school averages'
  },
  'music': {
    gpa25: 3.0,
    gpa75: 3.8,
    sat25: 1100,
    sat75: 1300,
    confidence: 0.35,
    note: 'Estimated using national music conservatory averages'
  },
  'culinary': {
    gpa25: 2.5,
    gpa75: 3.2,
    sat25: 950,
    sat75: 1150,
    confidence: 0.35,
    note: 'Estimated using national culinary school averages'
  },
  'technical': {
    gpa25: 2.7,
    gpa75: 3.4,
    sat25: 1000,
    sat75: 1200,
    confidence: 0.35,
    note: 'Estimated using national technical/vocational school averages'
  },
  'graduate': {
    gpa25: 3.0,
    gpa75: 3.7,
    sat25: 1100,
    sat75: 1350,
    confidence: 0.30,
    note: 'Graduate programs - undergraduate benchmarks may not apply'
  },
  'health_allied': {
    gpa25: 3.2,
    gpa75: 3.8,
    sat25: 1100,
    sat75: 1300,
    confidence: 0.35,
    note: 'Estimated using national allied health program averages'
  },
  'default': {
    gpa25: 2.8,
    gpa75: 3.5,
    sat25: 1000,
    sat75: 1250,
    confidence: 0.30,
    note: 'Estimated using broad national averages'
  }
};

/**
 * School name patterns for category detection
 */
const CATEGORY_PATTERNS: Record<string, RegExp[]> = {
  seminary: [
    /seminary/i,
    /theological/i,
    /school of theology/i,
    /divinity/i,
    /bible college/i,
    /apostles/i,
    /rabbinical/i,
    /yeshiva/i,
    /talmudic/i
  ],
  art_design: [
    /art institute/i,
    /institute of.*art/i,
    /school of art/i,
    /college of art/i,
    /school of design/i,
    /fashion/i,
    /parsons/i,
    /pratt/i,
    /risd/i
  ],
  music: [
    /conservatory/i,
    /music college/i,
    /college of music/i,
    /school of music/i,
    /berklee/i,
    /juilliard/i,
    /curtis/i
  ],
  culinary: [
    /culinary/i,
    /cooking/i,
    /\bcia\b/i // Culinary Institute of America
  ],
  technical: [
    /technical college/i,
    /technical institute/i,
    /polytechnic/i,
    /\bitt\b/i,
    /vocational/i,
    /trade school/i
  ],
  graduate: [
    /graduate school/i,
    /school of medicine/i,
    /medical school/i,
    /school of law/i,
    /law school/i,
    /school of dentistry/i,
    /professional school/i
  ],
  health_allied: [
    /school of nursing/i,
    /\bnursing\b/i,
    /health sciences/i,
    /dental/i,
    /school of pharmacy/i,
    /allied health/i,
    /occupational therapy/i,
    /physical therapy/i
  ]
};

/**
 * Detects school category based on name, type, and characteristics
 *
 * @param school - School object with name and optional type
 * @returns Category key or 'default' if no match
 *
 * @example
 * getSchoolCategory({ name: 'Holy Apostles College' }) // 'seminary'
 * getSchoolCategory({ name: 'Fashion Institute of Technology' }) // 'art_design'
 * getSchoolCategory({ name: 'Berklee College of Music' }) // 'music'
 */
export function getSchoolCategory(school: {
  name?: string;
  type?: string;
  [key: string]: any;
}): string {
  if (!school?.name) {
    return 'default';
  }

  const name = school.name.toLowerCase();

  // Check each category's patterns
  for (const [category, patterns] of Object.entries(CATEGORY_PATTERNS)) {
    if (patterns.some(pattern => pattern.test(name))) {
      return category;
    }
  }

  return 'default';
}

/**
 * Determines if a school likely uses holistic/test-optional admission
 *
 * Heuristics:
 * - High acceptance rate (>60%) suggests less emphasis on test scores
 * - Art/music schools typically prioritize portfolios/auditions
 * - Many culinary/technical schools are test-optional
 *
 * @param school - School with acceptance rate and category info
 * @returns true if school likely uses test-optional admission
 */
export function isLikelyTestOptional(school: {
  acceptanceRate?: number;
  ar?: number;
  name?: string;
  [key: string]: any;
}): boolean {
  const acceptanceRate = school.acceptanceRate ?? school.ar ?? 0;

  // Portfolio/audition-based programs (checked first before acceptance rate)
  const category = getSchoolCategory(school);
  if (['art_design', 'music', 'culinary'].includes(category)) {
    return true;
  }

  // High acceptance rate schools (>60%) often de-emphasize test scores
  // But only for non-default categories (specialized schools)
  if (acceptanceRate > 0.60 && category !== 'default') {
    return true;
  }

  return false;
}

/**
 * Determines if a school should be hidden from main recommendations
 *
 * Schools are hidden if:
 * - They are graduate-only programs (undergraduate students shouldn't see them)
 * - They have very specialized admission criteria not captured by GPA/SAT
 *
 * These schools remain searchable but won't appear in main recommendation flow.
 *
 * @param school - School with category and characteristics
 * @returns true if school should be hidden from recommendations
 */
export function shouldHideFromRecommendations(school: {
  name?: string;
  [key: string]: any;
}): boolean {
  const category = getSchoolCategory(school);

  // Graduate-only programs should not appear for undergrad students
  if (category === 'graduate') {
    return true;
  }

  // Very specialized programs with non-traditional admission
  // (Keep them searchable but don't recommend)
  const name = school.name?.toLowerCase() || '';
  if (name.includes('rabbinical') || name.includes('talmudic')) {
    return true;
  }

  return false;
}

/**
 * Check if a specialized school category is relevant for a student's major
 *
 * CRITICAL BUG FIX: Seminary/religious schools should NOT show up for STEM majors
 *
 * Rules:
 * - Seminary → Only for theology/religious studies majors
 * - Art/Design → Only for art/design/architecture majors
 * - Music → Only for music/performing arts majors
 * - Culinary → Only for culinary/hospitality majors
 * - Technical/Vocational → OK for most applied/technical majors
 * - Health Sciences → Only for health/medical/nursing majors
 * - Graduate Schools → Filter out (no undergrad programs)
 * - Default → Always OK (general universities)
 *
 * @param schoolCategory - School category from getSchoolCategory()
 * @param studentMajor - Student's intended major
 * @returns true if school category is relevant for student's major
 */
export function isSchoolCategoryRelevantForMajor(
  schoolCategory: string,
  studentMajor?: string
): boolean {
  // Default category (general universities) - always relevant
  if (schoolCategory === 'default') {
    return true;
  }

  // Graduate-only schools - hide from undergrad students
  if (schoolCategory === 'graduate') {
    return false;
  }

  // No major specified - be permissive (only exclude graduate schools)
  if (!studentMajor) {
    return schoolCategory !== 'graduate';
  }

  const majorLower = studentMajor.toLowerCase();

  // Seminary/Religious schools - ONLY for religious studies majors
  if (schoolCategory === 'seminary') {
    return /theolog|relig|ministry|divinity|bible|pastoral/i.test(majorLower);
  }

  // Art/Design schools - ONLY for art/design/architecture majors
  if (schoolCategory === 'art_design') {
    return /art|design|architecture|graphic|visual|fashion|illustration|animation/i.test(majorLower);
  }

  // Music schools - ONLY for music/performing arts majors
  if (schoolCategory === 'music') {
    return /music|perform|theater|theatre|drama|dance|opera|instrument/i.test(majorLower);
  }

  // Culinary schools - ONLY for culinary/hospitality majors
  if (schoolCategory === 'culinary') {
    return /culinary|hospitality|chef|food|restaurant|hotel|tourism/i.test(majorLower);
  }

  // Health sciences schools - ONLY for health/medical/nursing majors
  if (schoolCategory === 'health') {
    return /health|medical|nursing|nurs|pharmacy|medicine|doctor|physician|therapist|therapy|kines|exercise/i.test(majorLower);
  }

  // Technical/Vocational schools - OK for applied/technical majors
  if (schoolCategory === 'technical') {
    // Good for: engineering, computer science, technology, applied sciences
    // Bad for: liberal arts, humanities, pure sciences
    const isAppliedField = /engineer|computer|technology|tech|applied|mechanic|electric|construction|manufacturing/i.test(majorLower);
    const isTheoreticalField = /liberal arts|humanities|literature|philosophy|history|languages|pure.*science/i.test(majorLower);

    return isAppliedField && !isTheoreticalField;
  }

  // Unknown category - be permissive
  return true;
}
