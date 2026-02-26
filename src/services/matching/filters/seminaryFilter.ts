/**
 * Seminary & Specialized School Filter
 *
 * PROBLEM: Seminary schools show up for STEM majors (bug reported by user)
 * SOLUTION: Filter specialized schools based on student's intended major
 *
 * This is a STANDALONE filter with zero dependencies on other services.
 * Safe to integrate without breaking existing master branch functionality.
 *
 * @example
 * const filtered = filterIrrelevantSchools(allSchools, studentProfile);
 * console.log(`Filtered ${allSchools.length} to ${filtered.length} relevant schools`);
 */

/**
 * School category types
 */
type SchoolCategory =
  | 'seminary'              // Religious/theological schools
  | 'art_design'            // Art & design schools
  | 'music'                 // Music conservatories
  | 'culinary'              // Culinary schools
  | 'health'                // Health sciences schools
  | 'technical'             // Technical/vocational schools
  | 'graduate_only'         // Graduate-only institutions
  | 'alternative_medicine'  // Acupuncture, chiropractic, naturopathic schools
  | 'trade_vocational'      // Barber, cosmetology, mortuary, welding schools
  | 'default';              // General universities (always OK)

/**
 * Detect school category from name
 *
 * Uses regex patterns to identify specialized schools.
 * Returns 'default' for general universities.
 */
function detectSchoolCategory(schoolName: string): SchoolCategory {
  const nameLower = schoolName.toLowerCase();

  // Seminary/Religious schools
  // Includes: seminaries, Bible schools, Baptist universities, Christian colleges, Jewish schools,
  // and standalone "religion" academies (e.g., "Academy for Jewish Religion")
  if (
    /seminary|theological|divinity|bible (college|institute)|baptist|rabbinical|yeshiva|yeshivah|yeshivath|talmudic|talmudical|jewish theological|hebrew|christian (college|university)|catholic university|seventh-day adventist|biola|azusa pacific|wheaton college|gordon college|calvin (college|university)|pepperdine|oral roberts|messianic|messiah college|liberty university|bob jones|brigham young|byu|academy.*(religion|religious)|religion.*academy|college of.*religion/i.test(nameLower)
  ) {
    return 'seminary';
  }

  // Graduate-only schools (no undergrad programs)
  if (
    /graduate (university|institute|school)|rockefeller university|scripps research/i.test(nameLower)
  ) {
    return 'graduate_only';
  }

  // Art & Design schools
  if (
    /art institute|college of art|art academy|design college|fashion institute|parsons|pratt institute|risd|rhode island school of design|cca|california college of the arts/i.test(nameLower)
  ) {
    return 'art_design';
  }

  // Music conservatories
  if (
    /conservatory|juilliard|berklee|curtis institute|manhattan school of music|new england conservatory/i.test(nameLower)
  ) {
    return 'music';
  }

  // Culinary schools
  if (
    /culinary|chef|cooking school|institute of culinary|le cordon bleu/i.test(nameLower)
  ) {
    return 'culinary';
  }

  // Health sciences schools (expanded word-order matching)
  if (
    /health sciences university|(college of (osteopathic )?medicine|medicine college|medical college)|medical university|nursing college|pharmacy school/i.test(nameLower)
  ) {
    return 'health';
  }

  // Alternative medicine schools (acupuncture, chiropractic, naturopathic, etc.)
  if (
    /acupuncture|chiropractic|naturopath|ayurved|homeopath|oriental medicine|integrative medicine/i.test(nameLower)
  ) {
    return 'alternative_medicine';
  }

  // Technical/vocational schools
  if (
    /technical (college|institute)|vocational|iti college/i.test(nameLower)
  ) {
    return 'technical';
  }

  // Trade/vocational schools (barber, cosmetology, mortuary, etc.)
  if (
    /barber|cosmetology|beauty (college|school|academy)|mortuary|funeral|welding (school|institute)|truck driving|cdl training/i.test(nameLower)
  ) {
    return 'trade_vocational';
  }

  // Default: General university (always relevant)
  return 'default';
}

/**
 * Check if a school category is relevant for a student's major
 *
 * CRITICAL LOGIC:
 * - Seminary → ONLY for theology/religious studies majors
 * - Art/Design → ONLY for art/design/architecture majors
 * - Music → ONLY for music/performing arts majors
 * - Culinary → ONLY for culinary/hospitality majors
 * - Health → ONLY for health/medical/nursing majors
 * - Technical → OK for applied/technical majors
 * - Graduate-only → Filter out (no undergrad)
 * - Default → Always OK (general universities)
 */
function isCategoryRelevantForMajor(
  category: SchoolCategory,
  major?: string | string[]
): boolean {
  // Default category (general universities) - always relevant
  if (category === 'default') {
    return true;
  }

  // Graduate-only schools - hide from undergrad students
  if (category === 'graduate_only') {
    return false;
  }

  // No major specified - be permissive (only exclude graduate-only)
  if (!major) {
    return category !== 'graduate_only';
  }

  // Handle array of majors
  const majors = Array.isArray(major) ? major : [major];
  const majorText = majors.join(' ').toLowerCase();

  // Seminary/Religious schools - ONLY for religious studies majors
  if (category === 'seminary') {
    // Must match religious/theology keywords
    const isReligiousMajor = /theolog|relig|ministry|divinity|bible|pastoral|sacred|rabbinical|jewish studies|hebrew|biblical|seminary/i.test(majorText);
    // Explicitly exclude STEM majors
    const isSTEM = /tech|computer|engineering|science|math|physics|chemistry|biology|medicine|nursing|data|software|programming|cyber|information technology|it|cs|stem/i.test(majorText);
    return isReligiousMajor && !isSTEM;
  }

  // Art/Design schools - ONLY for art/design/architecture majors
  if (category === 'art_design') {
    return /art|design|architecture|graphic|visual|fashion|illustration|animation|photography|fine arts/i.test(majorText);
  }

  // Music schools - ONLY for music/performing arts majors
  if (category === 'music') {
    return /music|perform|theater|theatre|drama|dance|opera|instrument|vocal|composition/i.test(majorText);
  }

  // Culinary schools - ONLY for culinary/hospitality majors
  if (category === 'culinary') {
    return /culinary|hospitality|chef|food service|restaurant|hotel|tourism/i.test(majorText);
  }

  // Health sciences schools - ONLY for health/medical/nursing majors
  if (category === 'health') {
    return /health|medical|nursing|nurs|pharmacy|medicine|doctor|physician|therapist|therapy|kinesiology|exercise science|pre-med/i.test(majorText);
  }

  // Alternative medicine schools - ONLY for alt medicine majors
  if (category === 'alternative_medicine') {
    return /alternative.*medicine|acupuncture|chiropractic|naturopath|integrative.*health|oriental medicine|ayurved|homeopath/i.test(majorText);
  }

  // Technical/Vocational schools - OK for applied/technical majors
  if (category === 'technical') {
    // Good for: engineering, computer science, technology, applied sciences
    const isAppliedField = /engineer|computer|technology|tech|applied|mechanic|electric|construction|manufacturing/i.test(majorText);
    // Bad for: liberal arts, humanities, pure sciences
    const isTheoreticalField = /liberal arts|humanities|literature|philosophy|history|languages|pure.*science/i.test(majorText);

    return isAppliedField && !isTheoreticalField;
  }

  // Trade/vocational schools - ONLY for specific trade majors
  if (category === 'trade_vocational') {
    return /cosmetology|barber|mortuary|welding|automotive|diesel|cdl|truck|funeral|beauty/i.test(majorText);
  }

  // Unknown category - be permissive
  return true;
}

/**
 * Filter out schools that are irrelevant for the student's major
 *
 * PRIMARY USE CASE: Remove seminary schools from STEM major results
 *
 * @param schools - All schools from database
 * @param profile - Student profile with major/interests
 * @returns Filtered array of relevant schools
 *
 * @example
 * // STEM major - seminaries will be filtered out
 * const filtered = filterIrrelevantSchools(schools, { major: 'Computer Science' });
 *
 * // Theology major - seminaries will be included
 * const filtered = filterIrrelevantSchools(schools, { major: 'Theology' });
 */
export function filterIrrelevantSchools(
  schools: any[],
  profile: { major?: string | string[]; interests?: string | string[] }
): any[] {
  if (!schools || schools.length === 0) {
    return [];
  }

  const major = profile.major || profile.interests;

  if (import.meta.env.DEV) console.log(`🔍 [Seminary Filter] Starting: ${schools.length} schools, major: ${major}`);

  const filtered = schools.filter(school => {
    const category = detectSchoolCategory(school.name);
    const isRelevant = isCategoryRelevantForMajor(category, major);

    if (!isRelevant) {
      if (import.meta.env.DEV) console.log(`❌ [Seminary Filter] Filtered: ${school.name} (${category})`);
    }

    return isRelevant;
  });

  const removedCount = schools.length - filtered.length;
  if (import.meta.env.DEV) console.log(`✅ [Seminary Filter] Complete: ${filtered.length} schools (removed ${removedCount})`);

  return filtered;
}

/**
 * Check if a single school is relevant (for testing/debugging)
 */
export function isSchoolRelevant(
  schoolName: string,
  major?: string | string[]
): { relevant: boolean; category: SchoolCategory; reason?: string } {
  const category = detectSchoolCategory(schoolName);
  const relevant = isCategoryRelevantForMajor(category, major);

  return {
    relevant,
    category,
    reason: relevant ? undefined : `${category} school not relevant for major: ${major}`
  };
}
