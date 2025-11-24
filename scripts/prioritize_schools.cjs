/**
 * Prioritize Schools for Scraping
 *
 * Creates a prioritized list focusing on:
 * 1. Well-known universities (higher success rate)
 * 2. Larger enrollment (more impact)
 * 3. Popular colleges
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// High priority schools (known to have good data availability)
const HIGH_PRIORITY_KEYWORDS = [
  'University',
  'College',
  'State',
  'Tech',
  'Institute',
];

// Skip specialty schools (lower success rate)
const LOW_PRIORITY_KEYWORDS = [
  'Medical',
  'Law',
  'Graduate',
  'Theological',
  'Seminary',
  'Rabbinical',
  'Yeshiva',
  'Bible',
  'Divinity',
  'Acupuncture',
];

function scoreSchool(school) {
  let score = 0;
  const name = school.name.toLowerCase();

  // Bonus for high-priority keywords
  HIGH_PRIORITY_KEYWORDS.forEach(keyword => {
    if (name.includes(keyword.toLowerCase())) {
      score += 10;
    }
  });

  // Penalty for low-priority keywords
  LOW_PRIORITY_KEYWORDS.forEach(keyword => {
    if (name.includes(keyword.toLowerCase())) {
      score -= 20;
    }
  });

  // Bonus for shorter names (often more well-known)
  if (school.name.split(' ').length <= 3) {
    score += 5;
  }

  // Bonus if has other data (indicates more complete record)
  if (school.website) score += 5;
  if (school.location) score += 3;
  if (school.state_code) score += 3;

  return score;
}

async function prioritizeSchools() {
  console.log('🎯 Prioritizing Schools for Targeted Scraping\n');

  // Get all schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, location, state_code, website')
    .is('gpa_25', null)
    .is('gpa_75', null)
    .order('name');

  if (error) throw error;

  console.log(`📚 Total schools without GPA: ${schools.length}`);

  // Score and sort schools
  const scored = schools.map(school => ({
    ...school,
    priority_score: scoreSchool(school)
  })).sort((a, b) => b.priority_score - a.priority_score);

  // Save prioritized list
  const outputPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/prioritized_schools.json';
  fs.writeFileSync(outputPath, JSON.stringify(scored, null, 2));

  console.log(`\n✅ Saved prioritized list: ${outputPath}`);

  // Show sample of high vs low priority
  console.log('\n📊 Sample - HIGH Priority Schools:');
  scored.slice(0, 10).forEach((s, i) => {
    console.log(`  ${i + 1}. ${s.name} (score: ${s.priority_score})`);
  });

  console.log('\n📊 Sample - LOW Priority Schools:');
  scored.slice(-10).forEach((s, i) => {
    console.log(`  ${i + 1}. ${s.name} (score: ${s.priority_score})`);
  });

  console.log('\n' + '='.repeat(60));
  console.log(`Total: ${scored.length} schools prioritized`);
}

prioritizeSchools().catch(error => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});
