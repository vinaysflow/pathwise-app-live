/**
 * Prepare Failed Schools List for Option B
 *
 * Extracts the 472 schools that failed in Option A and creates
 * a schools list for Option B multi-source scraper
 */

const fs = require('fs');
const path = require('path');

// Load the errors from Option A
const errorsPath = path.join(__dirname, 'scraped_data', 'fast_errors_2025-11-20T19-16-00.json');
const errors = JSON.parse(fs.readFileSync(errorsPath, 'utf8'));

console.log('📋 Preparing Failed Schools for Option B\n');
console.log(`Total failed schools: ${errors.length}\n`);

// Count error types
const errorTypes = {};
errors.forEach(err => {
  errorTypes[err.error] = (errorTypes[err.error] || 0) + 1;
});

console.log('Error Breakdown:');
Object.entries(errorTypes).forEach(([type, count]) => {
  console.log(`  ${type}: ${count} schools`);
});
console.log('');

// Create schools list for Option B
// Option B expects: { id, name }
const schoolsForOptionB = errors.map(err => ({
  id: err.school_id,
  name: err.name
}));

// Save to file
const outputPath = path.join(__dirname, 'schools_for_option_b.json');
fs.writeFileSync(outputPath, JSON.stringify(schoolsForOptionB, null, 2));

console.log(`✅ Created schools list for Option B: ${outputPath}`);
console.log(`   Schools to scrape: ${schoolsForOptionB.length}\n`);

// Sample a few schools
console.log('Sample schools for Option B:');
schoolsForOptionB.slice(0, 10).forEach(school => {
  console.log(`  - ${school.name}`);
});
console.log('');

console.log('🚀 Ready to run Option B!');
console.log('   Command: node scripts/option_b_multi_source_scraper.cjs\n');
