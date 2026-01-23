/**
 * Program Inference Engine
 * 
 * Infers academic programs from school names and characteristics.
 * Part of Smart Data System to achieve 100% program coverage.
 * 
 * Priority Order:
 * 1. Exact name matches (95% confidence)
 * 2. Pattern matching (80% confidence)
 * 3. Location signals (70% confidence)
 * 4. School type defaults (60% confidence)
 */

import type { School } from '../../../components/school/types/School.types';

/**
 * Exact name matches - schools with known program focus
 */
const EXACT_NAME_MATCHES: Record<string, string[]> = {
  // Engineering & Technology
  'Massachusetts Institute of Technology': ['Engineering', 'Computer Science', 'Mathematics', 'Physics'],
  'MIT': ['Engineering', 'Computer Science', 'Mathematics', 'Physics'],
  'California Institute of Technology': ['Engineering', 'Physics', 'Mathematics', 'Chemistry'],
  'Caltech': ['Engineering', 'Physics', 'Mathematics', 'Chemistry'],
  'Georgia Institute of Technology': ['Engineering', 'Computer Science', 'Business'],
  'Georgia Tech': ['Engineering', 'Computer Science', 'Business'],
  'Rensselaer Polytechnic Institute': ['Engineering', 'Computer Science', 'Architecture'],
  'RPI': ['Engineering', 'Computer Science', 'Architecture'],
  'Stevens Institute of Technology': ['Engineering', 'Computer Science', 'Business'],
  'Worcester Polytechnic Institute': ['Engineering', 'Computer Science', 'Mathematics'],
  'WPI': ['Engineering', 'Computer Science', 'Mathematics'],
  'Rose-Hulman Institute of Technology': ['Engineering', 'Mathematics', 'Computer Science'],
  'Harvey Mudd College': ['Engineering', 'Mathematics', 'Computer Science', 'Physics'],
  'Cooper Union': ['Engineering', 'Architecture', 'Art'],
  'Colorado School of Mines': ['Engineering', 'Geology', 'Petroleum Engineering'],
  'Missouri University of Science and Technology': ['Engineering', 'Computer Science', 'Mathematics'],
  'New Mexico Institute of Mining and Technology': ['Engineering', 'Geology', 'Physics'],
  
  // Arts & Music
  'Juilliard School': ['Music', 'Dance', 'Drama'],
  'The Juilliard School': ['Music', 'Dance', 'Drama'],
  'Berklee College of Music': ['Music', 'Music Production', 'Music Business'],
  'Curtis Institute of Music': ['Music', 'Performance'],
  'New England Conservatory': ['Music', 'Performance', 'Composition'],
  'Manhattan School of Music': ['Music', 'Performance', 'Jazz'],
  'Rhode Island School of Design': ['Art', 'Design', 'Architecture'],
  'RISD': ['Art', 'Design', 'Architecture'],
  'School of the Art Institute of Chicago': ['Art', 'Design', 'Fine Arts'],
  'SAIC': ['Art', 'Design', 'Fine Arts'],
  'Parsons School of Design': ['Design', 'Fashion', 'Art'],
  'Parsons': ['Design', 'Fashion', 'Art'],
  'Fashion Institute of Technology': ['Fashion', 'Design', 'Business'],
  'FIT': ['Fashion', 'Design', 'Business'],
  'Pratt Institute': ['Art', 'Design', 'Architecture'],
  'Art Center College of Design': ['Design', 'Art', 'Media'],
  'California Institute of the Arts': ['Art', 'Film', 'Theater', 'Music'],
  'CalArts': ['Art', 'Film', 'Theater', 'Music'],
  
  // Business & Finance
  'Wharton School': ['Business', 'Finance', 'Economics'],
  'Stern School of Business': ['Business', 'Finance', 'Economics'],
  'Kellogg School of Management': ['Business', 'Management', 'Marketing'],
  'Booth School of Business': ['Business', 'Finance', 'Economics'],
  'Tuck School of Business': ['Business', 'Management'],
  'Fuqua School of Business': ['Business', 'Management', 'Marketing'],
  'Babson College': ['Business', 'Entrepreneurship'],
  'Bentley University': ['Business', 'Accounting', 'Finance'],
  
  // Medical & Health
  'Johns Hopkins University': ['Medicine', 'Public Health', 'Engineering', 'International Relations'],
  'Mayo Clinic': ['Medicine', 'Health Sciences'],
  'Cleveland Clinic': ['Medicine', 'Health Sciences'],
  
  // Military
  'United States Military Academy': ['Engineering', 'Military Science', 'Leadership'],
  'West Point': ['Engineering', 'Military Science', 'Leadership'],
  'United States Naval Academy': ['Engineering', 'Naval Science', 'Leadership'],
  'Annapolis': ['Engineering', 'Naval Science', 'Leadership'],
  'United States Air Force Academy': ['Engineering', 'Aerospace', 'Leadership'],
  
  // Agriculture & Environment
  'Cornell University': ['Agriculture', 'Veterinary Medicine', 'Engineering', 'Business', 'Hotel Management'],
  'University of California, Davis': ['Agriculture', 'Veterinary Medicine', 'Environmental Science'],
  'UC Davis': ['Agriculture', 'Veterinary Medicine', 'Environmental Science'],
  'Purdue University': ['Agriculture', 'Engineering', 'Aviation'],
  'Texas A&M University': ['Agriculture', 'Engineering', 'Veterinary Medicine'],
  'Iowa State University': ['Agriculture', 'Engineering', 'Veterinary Medicine'],
  
  // Liberal Arts (known for specific strengths)
  'Williams College': ['Liberal Arts', 'Economics', 'Political Science', 'English'],
  'Amherst College': ['Liberal Arts', 'Economics', 'Political Science', 'History'],
  'Swarthmore College': ['Liberal Arts', 'Engineering', 'Political Science'],
  'Wellesley College': ['Liberal Arts', 'Economics', 'Political Science', 'Women\'s Studies'],
  'Middlebury College': ['Liberal Arts', 'International Studies', 'Languages', 'Environmental Studies'],
  'Pomona College': ['Liberal Arts', 'Economics', 'Political Science', 'Mathematics'],
  'Bowdoin College': ['Liberal Arts', 'Environmental Studies', 'Government'],
  'Claremont McKenna College': ['Liberal Arts', 'Economics', 'Government', 'International Relations'],
  'Davidson College': ['Liberal Arts', 'Economics', 'Political Science'],
  'Haverford College': ['Liberal Arts', 'Biology', 'Chemistry', 'Physics'],
  
  // Specialized
  'United States Merchant Marine Academy': ['Maritime', 'Engineering', 'Business'],
  'United States Coast Guard Academy': ['Engineering', 'Maritime', 'Leadership'],
  'Deep Springs College': ['Liberal Arts', 'Agriculture', 'Leadership'],
  'St. John\'s College': ['Liberal Arts', 'Philosophy', 'Classics', 'Mathematics'],
  'College of the Atlantic': ['Environmental Studies', 'Marine Science', 'Sustainable Business'],
  'Minerva Schools': ['Liberal Arts', 'Global Studies', 'Technology'],
};

/**
 * Regex patterns for program inference
 */
const PATTERN_MATCHES: Array<{ pattern: RegExp; programs: string[] }> = [
  // Engineering schools
  { pattern: /institute of technology|polytechnic|tech/i, programs: ['Engineering', 'Computer Science', 'Mathematics'] },
  { pattern: /engineering/i, programs: ['Engineering', 'Computer Science'] },
  
  // Arts schools
  { pattern: /art institute|school of art|college of art/i, programs: ['Art', 'Design', 'Fine Arts'] },
  { pattern: /conservatory|school of music|college of music/i, programs: ['Music', 'Performance', 'Composition'] },
  { pattern: /fashion institute|school of design/i, programs: ['Fashion', 'Design', 'Business'] },
  
  // Business schools
  { pattern: /school of business|business school|college of business/i, programs: ['Business', 'Finance', 'Economics'] },
  { pattern: /wharton|stern|kellogg|booth|tuck|fuqua/i, programs: ['Business', 'Finance', 'Management'] },
  
  // Medical schools
  { pattern: /medical school|school of medicine|college of medicine/i, programs: ['Medicine', 'Health Sciences', 'Biology'] },
  { pattern: /mayo clinic|cleveland clinic/i, programs: ['Medicine', 'Health Sciences'] },
  
  // Agriculture schools
  { pattern: /agricultural|agri|a&m/i, programs: ['Agriculture', 'Veterinary Medicine', 'Environmental Science'] },
  { pattern: /state university.*agriculture/i, programs: ['Agriculture', 'Engineering', 'Veterinary Medicine'] },
  
  // Military academies
  { pattern: /military academy|naval academy|air force academy|coast guard academy|merchant marine/i, programs: ['Engineering', 'Military Science', 'Leadership'] },
  
  // Liberal arts
  { pattern: /liberal arts college|college$/i, programs: ['Liberal Arts', 'Economics', 'Political Science', 'English', 'History'] },
  
  // State universities (general)
  { pattern: /^university of [a-z]+$/i, programs: ['Business', 'Engineering', 'Liberal Arts', 'Education'] },
];

/**
 * Location-based program signals
 */
const LOCATION_SIGNALS: Record<string, string[]> = {
  // Silicon Valley / Bay Area
  'San Francisco': ['Computer Science', 'Technology', 'Business', 'Startups'],
  'San Jose': ['Computer Science', 'Engineering', 'Technology'],
  'Palo Alto': ['Computer Science', 'Engineering', 'Business', 'Technology'],
  'Berkeley': ['Engineering', 'Computer Science', 'Business', 'Public Policy'],
  'Stanford': ['Computer Science', 'Engineering', 'Business', 'Technology'],
  'Santa Clara': ['Computer Science', 'Engineering', 'Business'],
  'Silicon Valley': ['Computer Science', 'Engineering', 'Technology', 'Business'],
  
  // New York City
  'New York': ['Business', 'Finance', 'Economics', 'Art', 'Fashion', 'Media'],
  'NYC': ['Business', 'Finance', 'Economics', 'Art', 'Fashion', 'Media'],
  'Manhattan': ['Business', 'Finance', 'Art', 'Fashion', 'Media'],
  'Brooklyn': ['Art', 'Design', 'Media', 'Business'],
  
  // Los Angeles
  'Los Angeles': ['Film', 'Entertainment', 'Business', 'Art', 'Media'],
  'LA': ['Film', 'Entertainment', 'Business', 'Art', 'Media'],
  'Hollywood': ['Film', 'Entertainment', 'Media', 'Business'],
  
  // Boston
  'Boston': ['Medicine', 'Health Sciences', 'Business', 'Engineering', 'Technology'],
  'Cambridge': ['Engineering', 'Computer Science', 'Business', 'Technology'],
  
  // Washington DC
  'Washington': ['Political Science', 'International Relations', 'Public Policy', 'Government'],
  'DC': ['Political Science', 'International Relations', 'Public Policy', 'Government'],
  
  // Chicago
  'Chicago': ['Business', 'Finance', 'Economics', 'Art', 'Design'],
  
  // Texas
  'Houston': ['Engineering', 'Business', 'Energy', 'Medicine'],
  'Dallas': ['Business', 'Finance', 'Engineering'],
  'Austin': ['Computer Science', 'Engineering', 'Business', 'Technology'],
  
  // Seattle
  'Seattle': ['Computer Science', 'Engineering', 'Technology', 'Business'],
  
  // Atlanta
  'Atlanta': ['Business', 'Engineering', 'Computer Science'],
};

/**
 * School type defaults
 */
const SCHOOL_TYPE_DEFAULTS: Record<string, string[]> = {
  'Public': ['Business', 'Engineering', 'Education', 'Liberal Arts'],
  'Private': ['Business', 'Liberal Arts', 'Engineering', 'Arts'],
  'Research University': ['Engineering', 'Business', 'Medicine', 'Liberal Arts'],
  'Liberal Arts College': ['Liberal Arts', 'Economics', 'Political Science', 'English'],
  'Community College': ['Business', 'Education', 'Liberal Arts'],
};

/**
 * Confidence levels for different inference methods
 * 
 * CALIBRATED based on validation results (January 2025):
 * - Location Signal: 75% actual accuracy → confidence set to 75%
 * - Pattern Match: 33% actual accuracy → confidence set to 33%
 * - School Type: 31.5% actual accuracy → confidence set to 32%
 * - Exact Match: Not validated yet (assumed 95% based on known schools)
 */
const CONFIDENCE_LEVELS = {
  EXACT_MATCH: 95,      // Not validated - assumed high for known schools
  PATTERN_MATCH: 33,    // CALIBRATED: 33.3% actual accuracy
  LOCATION_SIGNAL: 75,  // CALIBRATED: 75% actual accuracy
  SCHOOL_TYPE: 32,      // CALIBRATED: 31.5% actual accuracy
} as const;

/**
 * Inference result
 */
export interface ProgramInference {
  programs: string[];
  confidence: number;
  method: 'exact' | 'pattern' | 'location' | 'type' | 'none';
  details?: string;
}

/**
 * Infer programs from school name
 * 
 * @param schoolName - Name of the school
 * @returns Inferred programs with confidence
 */
export function inferFromName(schoolName: string): ProgramInference {
  if (!schoolName) {
    return { programs: [], confidence: 0, method: 'none' };
  }

  const normalizedName = schoolName.trim();

  // Try exact match first (highest confidence)
  if (EXACT_NAME_MATCHES[normalizedName]) {
    return {
      programs: EXACT_NAME_MATCHES[normalizedName],
      confidence: CONFIDENCE_LEVELS.EXACT_MATCH,
      method: 'exact',
      details: `Exact name match for ${normalizedName}`,
    };
  }

  // Try pattern matching
  for (const { pattern, programs } of PATTERN_MATCHES) {
    if (pattern.test(normalizedName)) {
      return {
        programs,
        confidence: CONFIDENCE_LEVELS.PATTERN_MATCH,
        method: 'pattern',
        details: `Pattern match: ${pattern.source}`,
      };
    }
  }

  // No match found
  return { programs: [], confidence: 0, method: 'none' };
}

/**
 * Infer programs from school location
 * 
 * @param location - School location (city, state, or full address)
 * @returns Inferred programs with confidence
 */
export function inferFromLocation(location: string | undefined): ProgramInference {
  if (!location) {
    return { programs: [], confidence: 0, method: 'none' };
  }

  const normalizedLocation = location.trim();

  // Check for location signals
  for (const [key, programs] of Object.entries(LOCATION_SIGNALS)) {
    if (normalizedLocation.includes(key)) {
      return {
        programs,
        confidence: CONFIDENCE_LEVELS.LOCATION_SIGNAL,
        method: 'location',
        details: `Location signal: ${key}`,
      };
    }
  }

  return { programs: [], confidence: 0, method: 'none' };
}

/**
 * Infer programs from school characteristics
 * 
 * @param school - School object with type, location, etc.
 * @returns Inferred programs with confidence
 */
export function inferFromCharacteristics(school: School): ProgramInference {
  // Try location first
  if (school.location) {
    const locationInference = inferFromLocation(school.location);
    if (locationInference.programs.length > 0) {
      return locationInference;
    }
  }

  // Try school type
  if (school.type && SCHOOL_TYPE_DEFAULTS[school.type]) {
    return {
      programs: SCHOOL_TYPE_DEFAULTS[school.type],
      confidence: CONFIDENCE_LEVELS.SCHOOL_TYPE,
      method: 'type',
      details: `School type default: ${school.type}`,
    };
  }

  // Fallback: generic programs
  return {
    programs: ['Business', 'Liberal Arts', 'Education'],
    confidence: 50,
    method: 'type',
    details: 'Generic fallback',
  };
}

/**
 * Get inference confidence score
 * 
 * @param inference - Inference result
 * @returns Confidence score (0-100)
 */
export function getInferenceConfidence(inference: ProgramInference): number {
  return inference.confidence;
}

/**
 * Normalize program names to standard format
 * 
 * @param programs - Array of program names
 * @returns Normalized program names
 */
export function normalizePrograms(programs: string[]): string[] {
  const normalized: string[] = [];
  const seen = new Set<string>();

  for (const program of programs) {
    const normalizedProgram = program
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/&/g, 'and')
      .toLowerCase();

    // Map common variations to standard names
    const standardName = PROGRAM_NAME_MAP[normalizedProgram] || program.trim();

    if (!seen.has(standardName.toLowerCase())) {
      normalized.push(standardName);
      seen.add(standardName.toLowerCase());
    }
  }

  return normalized;
}

/**
 * Program name mapping for normalization
 */
const PROGRAM_NAME_MAP: Record<string, string> = {
  'cs': 'Computer Science',
  'comp sci': 'Computer Science',
  'computer science': 'Computer Science',
  'comp eng': 'Computer Engineering',
  'computer engineering': 'Computer Engineering',
  'ee': 'Electrical Engineering',
  'electrical engineering': 'Electrical Engineering',
  'me': 'Mechanical Engineering',
  'mechanical engineering': 'Mechanical Engineering',
  'ce': 'Civil Engineering',
  'civil engineering': 'Civil Engineering',
  'chem e': 'Chemical Engineering',
  'chemical engineering': 'Chemical Engineering',
  'bio': 'Biology',
  'biology': 'Biology',
  'chem': 'Chemistry',
  'chemistry': 'Chemistry',
  'physics': 'Physics',
  'math': 'Mathematics',
  'mathematics': 'Mathematics',
  'econ': 'Economics',
  'economics': 'Economics',
  'poli sci': 'Political Science',
  'political science': 'Political Science',
  'intl relations': 'International Relations',
  'international relations': 'International Relations',
  'pub policy': 'Public Policy',
  'public policy': 'Public Policy',
  'bus': 'Business',
  'business': 'Business',
  'finance': 'Finance',
  'accounting': 'Accounting',
  'marketing': 'Marketing',
  'mgmt': 'Management',
  'management': 'Management',
  'art': 'Art',
  'fine arts': 'Fine Arts',
  'design': 'Design',
  'fashion': 'Fashion',
  'music': 'Music',
  'film': 'Film',
  'theater': 'Theater',
  'drama': 'Drama',
  'medicine': 'Medicine',
  'health sciences': 'Health Sciences',
  'nursing': 'Nursing',
  'engineering': 'Engineering',
  'liberal arts': 'Liberal Arts',
  'education': 'Education',
};

/**
 * Comprehensive program inference combining all methods
 * 
 * @param school - School object
 * @returns Best inference result with highest confidence
 */
export function inferPrograms(school: School): ProgramInference {
  const inferences: ProgramInference[] = [];

  // Try name-based inference
  if (school.name) {
    const nameInference = inferFromName(school.name);
    if (nameInference.programs.length > 0) {
      inferences.push(nameInference);
    }
  }

  // Try location-based inference
  if (school.location) {
    const locationInference = inferFromLocation(school.location);
    if (locationInference.programs.length > 0) {
      inferences.push(locationInference);
    }
  }

  // Try characteristics-based inference
  const characteristicsInference = inferFromCharacteristics(school);
  if (characteristicsInference.programs.length > 0) {
    inferences.push(characteristicsInference);
  }

  // Return highest confidence inference
  if (inferences.length === 0) {
    return { programs: [], confidence: 0, method: 'none' };
  }

  const bestInference = inferences.reduce((best, current) =>
    current.confidence > best.confidence ? current : best
  );

  return bestInference;
}
