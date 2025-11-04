const fs = require('fs');

console.log('🚀 Extracting ALL scholarships from legacy code...\n');

// Read legacy file
const legacyContent = fs.readFileSync('index.html.backup', 'utf8');

// Extract scholarship array using regex
const scholarshipMatch = legacyContent.match(/const SCHOLARSHIPS = \[([\s\S]*?)\n\s*\];/);

if (!scholarshipMatch) {
  console.error('❌ Could not find SCHOLARSHIPS array');
  process.exit(1);
}

const scholarshipArrayStr = scholarshipMatch[1];

// Convert JavaScript object notation to JSON
// Replace single quotes with double quotes for JSON parsing
const jsonStr = scholarshipArrayStr
  .replace(/(\s+)(\w+):/g, '$1"$2":') // Convert property names to quoted
  .replace(/'/g, '"') // Convert single quotes to double
  .replace(/,(\s*[}\]])/g, '$1'); // Remove trailing commas

// Parse as JSON
let scholarships;
try {
  scholarships = JSON.parse(`[${jsonStr}]`);
  console.log(`✅ Successfully parsed ${scholarships.length} scholarships\n`);
} catch (error) {
  console.error('❌ Failed to parse scholarships:', error.message);
  console.error('Trying alternative parsing method...\n');

  // Alternative: Use eval (safe in this migration context)
  try {
    scholarships = eval(`[${scholarshipArrayStr}]`);
    console.log(`✅ Successfully parsed ${scholarships.length} scholarships using eval\n`);
  } catch (evalError) {
    console.error('❌ Both parsing methods failed');
    process.exit(1);
  }
}

// Transform to TypeScript format
const transformedScholarships = scholarships.map(s => {
  // Parse deadline as Date
  const deadline = new Date(s.deadline);

  // Map demographics to our types
  const eligibility = {
    minGPA: s.eligibility?.gpa || undefined,
    minSAT: s.eligibility?.sat || undefined,
    minACT: s.eligibility?.act || undefined,
    majors: s.eligibility?.majors || [],
    states: s.stateRestrictions || [],
    ethnicities: mapDemographics(s.eligibility?.demographics),
    genders: mapGender(s.eligibility?.demographics),
    firstGeneration: s.eligibility?.demographics?.includes('first-gen') || undefined,
    financialNeed: s.eligibility?.income === 'low' || undefined,
    classYear: undefined,
    citizenship: undefined,
    other: []
  };

  return {
    id: s.id,
    name: s.name,
    organization: s.organization || guessOrganization(s.name),
    amount: s.amount,
    amountType: 'fixed',
    deadline: deadline.toISOString(),
    isRenewable: s.renewable === true,
    renewableYears: s.yearsRenewable || undefined,
    url: s.url || `https://www.google.com/search?q=${encodeURIComponent(s.name + ' scholarship')}`,
    description: generateDescription(s),
    eligibility,
    requirements: generateRequirements(s),
    applicationProcess: ['Visit scholarship website', 'Complete online application', 'Submit required documents'],
    tags: s.categories || []
  };
});

function mapDemographics(demographics) {
  if (!demographics || demographics.includes('all')) return [];

  const ethnicityMap = {
    'urm': 'Underrepresented Minority',
    'hispanic': 'Hispanic/Latino',
    'african-american': 'African American',
    'asian': 'Asian American',
    'native-american': 'Native American'
  };

  return demographics
    .filter(d => ethnicityMap[d])
    .map(d => ethnicityMap[d]);
}

function mapGender(demographics) {
  if (!demographics) return [];
  if (demographics.includes('female')) return ['Female'];
  if (demographics.includes('male')) return ['Male'];
  return [];
}

function guessOrganization(name) {
  // Extract organization name from scholarship name
  const parts = name.split(' ');
  if (parts.length > 2) {
    return parts.slice(0, -2).join(' ');
  }
  return 'Various Organizations';
}

function generateDescription(s) {
  let desc = `${s.name} provides `;

  if (s.renewable) {
    const totalValue = s.amount * (s.yearsRenewable || 1);
    desc += `up to $${totalValue.toLocaleString()} over ${s.yearsRenewable} years `;
  } else {
    desc += `$${s.amount.toLocaleString()} `;
  }

  desc += `for students `;

  if (s.eligibility?.majors && !s.eligibility.majors.includes('all')) {
    desc += `pursuing ${s.eligibility.majors.join(', ')} `;
  }

  if (s.eligibility?.gpa) {
    desc += `with minimum ${s.eligibility.gpa} GPA`;
  }

  return desc + '.';
}

function generateRequirements(s) {
  const reqs = [];

  if (s.eligibility?.gpa) {
    reqs.push(`Minimum ${s.eligibility.gpa} GPA`);
  }

  if (s.eligibility?.majors && !s.eligibility.majors.includes('all')) {
    reqs.push(`Major in ${s.eligibility.majors.join(' or ')}`);
  }

  if (s.eligibility?.income === 'low') {
    reqs.push('Demonstrate financial need');
  }

  if (s.eligibility?.demographics && !s.eligibility.demographics.includes('all')) {
    if (s.eligibility.demographics.includes('urm')) {
      reqs.push('Underrepresented minority status');
    }
    if (s.eligibility.demographics.includes('first-gen')) {
      reqs.push('First-generation college student');
    }
    if (s.eligibility.demographics.includes('female')) {
      reqs.push('Female student');
    }
    if (s.eligibility.demographics.includes('disability')) {
      reqs.push('Student with disability');
    }
  }

  reqs.push('U.S. citizen or permanent resident');

  return reqs;
}

// Generate TypeScript file
const tsContent = `import { Scholarship } from '../types';

/**
 * Complete Scholarship Database
 * Extracted from legacy code
 * Total Scholarships: ${transformedScholarships.length}
 * Last updated: ${new Date().toISOString().split('T')[0]}
 *
 * This database contains scholarships across multiple categories:
 * - National Merit & Academic
 * - STEM & Technology
 * - Need-Based
 * - Diversity & Inclusion
 * - State & Regional
 * - Major-Specific
 */
export const SCHOLARSHIP_DATABASE: Scholarship[] = ${JSON.stringify(transformedScholarships, null, 2)
  .replace(/"(\d{4}-\d{2}-\d{2}T[\d:.-]+Z)"/g, 'new Date("$1")')
};

/**
 * Get scholarships by category/tag
 */
export function getScholarshipsByCategory(category: string): Scholarship[] {
  return SCHOLARSHIP_DATABASE.filter(s => s.tags.includes(category));
}

/**
 * Get scholarships by deadline (before specified date)
 */
export function getScholarshipsByDeadline(beforeDate: Date): Scholarship[] {
  return SCHOLARSHIP_DATABASE.filter(s => s.deadline <= beforeDate)
    .sort((a, b) => a.deadline.getTime() - b.deadline.getTime());
}

/**
 * Search scholarships by keyword
 */
export function searchScholarships(query: string): Scholarship[] {
  const lowerQuery = query.toLowerCase();
  return SCHOLARSHIP_DATABASE.filter(s =>
    s.name.toLowerCase().includes(lowerQuery) ||
    s.organization.toLowerCase().includes(lowerQuery) ||
    s.description.toLowerCase().includes(lowerQuery) ||
    s.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
  );
}

/**
 * Get high-value scholarships (>= $10,000)
 */
export function getHighValueScholarships(): Scholarship[] {
  return SCHOLARSHIP_DATABASE.filter(s => s.amount >= 10000)
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Get renewable scholarships
 */
export function getRenewableScholarships(): Scholarship[] {
  return SCHOLARSHIP_DATABASE.filter(s => s.isRenewable);
}

/**
 * Get statistics
 */
export function getScholarshipStatistics() {
  const total = SCHOLARSHIP_DATABASE.length;
  const renewable = SCHOLARSHIP_DATABASE.filter(s => s.isRenewable).length;
  const highValue = SCHOLARSHIP_DATABASE.filter(s => s.amount >= 10000).length;
  const totalValue = SCHOLARSHIP_DATABASE.reduce((sum, s) => {
    const value = s.isRenewable ? s.amount * (s.renewableYears || 1) : s.amount;
    return sum + value;
  }, 0);

  return {
    total,
    renewable,
    highValue,
    totalValue,
    averageValue: totalValue / total
  };
}
`;

// Write to file
fs.writeFileSync('src/services/scholarships/data/scholarshipDatabase.ts', tsContent);

// Generate summary
console.log('📊 EXTRACTION SUMMARY:');
console.log('━'.repeat(60));
console.log(`✅ Total Scholarships: ${transformedScholarships.length}`);
console.log(`💰 Total Potential Value: $${transformedScholarships.reduce((sum, s) => sum + (s.isRenewable ? s.amount * (s.renewableYears || 1) : s.amount), 0).toLocaleString()}`);
console.log(`🔄 Renewable Scholarships: ${transformedScholarships.filter(s => s.isRenewable).length}`);
console.log(`💎 High-Value (>=$10k): ${transformedScholarships.filter(s => s.amount >= 10000).length}`);
console.log(`📝 Generated: src/services/scholarships/data/scholarshipDatabase.ts`);
console.log('━'.repeat(60));
console.log('\n✅ Extraction complete!\n');
