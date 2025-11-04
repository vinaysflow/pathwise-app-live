const fs = require('fs');

// Read the legacy data
const rawData = fs.readFileSync('/tmp/schools_raw.txt', 'utf8');

// Extract just the JSON array
const jsonMatch = rawData.match(/\[([\s\S]*)\];/);
if (!jsonMatch) {
  console.error('Could not find JSON array');
  process.exit(1);
}

const schoolsJSON = '[' + jsonMatch[1] + ']';
const compressed = JSON.parse(schoolsJSON);

console.log(`✅ Parsed ${compressed.length} schools`);

// Prop mappings from legacy code
const PROPS = {
  n: 'name', l: 'location', ar: 'acceptanceRate', t: 'tuition', s: 'size',
  r: 'ranking', ty: 'type', w: 'website', to: 'tour', reg: 'region',
  ut: 'urbanType', st: 'strengths', c: 'culture', f: 'features',
  g25: 'gpa25', g75: 'gpa75', sat25: 'sat25', sat75: 'sat75',
  act25: 'act25', act75: 'act75',
  tca: 'totalCostOfAttendance', anp: 'averageNetPrice', anpi: 'averageNetPriceByIncome',
  fyg: 'fourYearGraduationRate', syg: 'sixYearGraduationRate', yr: 'yieldRate',
  rr: 'retentionRate', sfr: 'studentFacultyRatio', plc: 'percentLiveOnCampus',
  to_opt: 'testOptional', nba: 'needBlindAdmissions', ma: 'meritAidAvailable',
  dit: 'demonstratedInterestTracked', co: 'careerOutcomes', dem: 'demographics',
  ds: 'dataSource', lu: 'lastUpdated', dc: 'dataCompleteness',
  stc: 'stateCode', ti: 'tuitionInState', tos: 'tuitionOutState'
};

// Transform compressed data to expanded format
const schools = compressed.map((c, index) => {
  const expanded = {};

  for (const [key, value] of Object.entries(c)) {
    const fullKey = PROPS[key] || key;
    expanded[fullKey] = value;
  }

  // Generate website URLs (simple placeholder)
  const schoolNameSlug = expanded.name.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');

  if (!expanded.website) {
    expanded.website = `https://www.google.com/search?q=${encodeURIComponent(expanded.name + ' official website')}&btnI=1`;
  }
  if (!expanded.tour) {
    expanded.tour = `https://www.google.com/search?q=${encodeURIComponent(expanded.name + ' virtual tour')}&btnI=1`;
  }

  // Restructure career outcomes
  if (expanded.careerOutcomes) {
    expanded.careerOutcomes = {
      medianSalary: expanded.careerOutcomes.medianStartingSalary,
      employmentRate: expanded.careerOutcomes.employmentRate
    };
  }

  // Restructure demographics
  if (expanded.demographics) {
    expanded.demographics = {
      firstGeneration: expanded.demographics.percentFirstGeneration,
      medianFamilyIncome: expanded.demographics.medianFamilyIncome
    };
  }

  return expanded;
});

// Generate TypeScript file
const tsContent = `import { School } from '@/components/school/types/School.types';

/**
 * School Database
 *
 * CRITICAL FINDING: Legacy code only contained 10 schools, not 170 as claimed
 * in comments. This is a starter database extracted from index.html.backup.
 *
 * Current: 10 top universities (Ivy League + top publics)
 * TODO: Expand to 100+ schools covering all tiers and categories
 *
 * Schools included:
 * - Princeton, MIT, Harvard, Stanford, Yale (Top 5)
 * - UCLA, Dartmouth, UC Berkeley, Rice, Vanderbilt (Top 10)
 *
 * Last extracted: ${new Date().toISOString()}
 */
export const SCHOOL_DATABASE: School[] = ${JSON.stringify(schools, null, 2)};

/**
 * Get school by name
 */
export function getSchoolByName(name: string): School | undefined {
  return SCHOOL_DATABASE.find(s => s.name.toLowerCase() === name.toLowerCase());
}

/**
 * Get schools by state
 */
export function getSchoolsByState(stateCode: string): School[] {
  return SCHOOL_DATABASE.filter(s => s.stateCode === stateCode);
}

/**
 * Get schools by type
 */
export function getSchoolsByType(type: 'Public' | 'Private'): School[] {
  return SCHOOL_DATABASE.filter(s => s.type === type);
}

/**
 * Search schools by name or location
 */
export function searchSchools(query: string): School[] {
  const lowerQuery = query.toLowerCase();
  return SCHOOL_DATABASE.filter(s =>
    s.name.toLowerCase().includes(lowerQuery) ||
    s.location?.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Get schools by ranking range
 */
export function getSchoolsByRanking(minRank: number, maxRank: number): School[] {
  return SCHOOL_DATABASE.filter(s =>
    s.ranking && s.ranking >= minRank && s.ranking <= maxRank
  ).sort((a, b) => (a.ranking || 0) - (b.ranking || 0));
}

/**
 * Database statistics
 */
export const SCHOOL_DATABASE_STATS = {
  total: SCHOOL_DATABASE.length,
  byType: {
    public: SCHOOL_DATABASE.filter(s => s.type === 'Public').length,
    private: SCHOOL_DATABASE.filter(s => s.type === 'Private').length
  },
  byRegion: SCHOOL_DATABASE.reduce((acc, s) => {
    const region = s.region || 'Unknown';
    acc[region] = (acc[region] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
  averageAcceptanceRate: SCHOOL_DATABASE.reduce((sum, s) => sum + (s.acceptanceRate || 0), 0) / SCHOOL_DATABASE.length
};
`;

fs.writeFileSync('src/data/schools/schoolDatabase.ts', tsContent);
console.log(`✅ Created src/data/schools/schoolDatabase.ts with ${schools.length} schools!`);
console.log(`\nSchools extracted:`);
schools.forEach((s, i) => {
  console.log(`  ${i + 1}. ${s.name} (${s.location}, Rank #${s.ranking})`);
});
