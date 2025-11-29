/**
 * Test seminary filter on real database data
 */

const { createClient } = require('@supabase/supabase-js');

// Supabase connection
const supabase = createClient(
  'https://aws-0-us-west-1.pooler.supabase.com',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA2NzkyMDAsImV4cCI6MjA0NjI1NTIwMH0.wrT5DV7pC0JoKvLR7lXAqKBgFyxJk62F1bJg1X-g-Rw'
);

// Import the filter logic (simplified version for testing)
function detectSchoolCategory(schoolName) {
  const nameLower = schoolName.toLowerCase();

  // Seminary/Religious schools
  if (
    /seminary|theological|divinity|bible (college|institute)|rabbinical|yeshiva|talmudic/i.test(nameLower)
  ) {
    return 'seminary';
  }

  // Graduate-only schools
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

  // Health sciences schools
  if (
    /health sciences university|college of (osteopathic )?medicine|medical university|nursing college|pharmacy school/i.test(nameLower)
  ) {
    return 'health';
  }

  // Technical/vocational schools
  if (
    /technical (college|institute)|vocational|iti college/i.test(nameLower)
  ) {
    return 'technical';
  }

  // Default: General university
  return 'default';
}

function isCategoryRelevantForMajor(category, major) {
  if (category === 'default') return true;
  if (category === 'graduate_only') return false;

  if (!major) return category !== 'graduate_only';

  const majors = Array.isArray(major) ? major : [major];
  const majorText = majors.join(' ').toLowerCase();

  if (category === 'seminary') {
    return /theolog|relig|ministry|divinity|bible|pastoral|sacred/i.test(majorText);
  }

  // All other categories would be checked here...
  return true; // For simplicity
}

async function testFilter() {
  console.log('🔍 Testing seminary filter on real database data...\n');

  // Get all CA schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, state_code, acceptance_rate')
    .eq('state_code', 'CA')
    .order('name');

  if (error) {
    console.error('❌ Database error:', error);
    return;
  }

  console.log(`📊 Total CA schools in database: ${schools.length}\n`);

  // Test profile: Computer Science major from CA
  const testProfile = {
    major: 'Computer Science',
    state: 'CA'
  };

  // Apply seminary filter
  const filtered = schools.filter(school => {
    const category = detectSchoolCategory(school.name);
    const relevant = isCategoryRelevantForMajor(category, testProfile.major);

    if (!relevant) {
      console.log(`❌ FILTERED: ${school.name} (category: ${category})`);
    }

    return relevant;
  });

  console.log(`\n✅ After seminary filter: ${filtered.length} schools\n`);
  console.log(`🚫 Filtered out: ${schools.length - filtered.length} schools\n`);

  // Check for Baptist universities
  const baptistSchools = schools.filter(s => /baptist/i.test(s.name));
  console.log(`\n🔍 Baptist universities in CA: ${baptistSchools.length}`);
  baptistSchools.forEach(s => {
    const category = detectSchoolCategory(s.name);
    const relevant = isCategoryRelevantForMajor(category, testProfile.major);
    console.log(`   - ${s.name} (category: ${category}, relevant: ${relevant})`);
  });

  // Show sample of filtered schools
  console.log(`\n📋 Sample of remaining schools (first 10):`);
  filtered.slice(0, 10).forEach(s => {
    console.log(`   - ${s.name}`);
  });

  // Check if there's a specific issue with filtering
  if (filtered.length < 50) {
    console.log(`\n⚠️  WARNING: Only ${filtered.length} schools after filter - seems too few!`);
  }
}

testFilter().then(() => {
  process.exit(0);
}).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
