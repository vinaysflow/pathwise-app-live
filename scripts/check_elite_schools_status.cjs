/**
 * Check Elite Schools Status
 *
 * Verifies if Stanford, Berkeley, and other top schools exist in database
 * Critical for investor demo - they WILL search for these schools
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const ELITE_SCHOOLS = [
  'Stanford University',
  'University of California-Berkeley',
  'Harvard University',
  'Massachusetts Institute of Technology',
  'Yale University',
  'Princeton University',
  'Columbia University',
  'University of Pennsylvania',
  'California Institute of Technology',
  'Duke University'
];

async function checkEliteSchools() {
  console.log('🔍 Checking Elite Schools Status...\n');
  console.log('═'.repeat(60));

  const missing = [];
  const found = [];

  for (const schoolName of ELITE_SCHOOLS) {
    const { data, error } = await supabase
      .from('schools')
      .select('id, name, state_code, acceptance_rate, sat_25th, sat_75th')
      .ilike('name', schoolName)
      .limit(1);

    if (error) {
      console.error(`❌ Error checking ${schoolName}:`, error.message);
      continue;
    }

    if (data && data.length > 0) {
      found.push(data[0]);
      console.log(`✅ FOUND: ${data[0].name}`);
      console.log(`   State: ${data[0].state_code}, Accept Rate: ${data[0].acceptance_rate}%, SAT: ${data[0].sat_25th}-${data[0].sat_75th}\n`);
    } else {
      missing.push(schoolName);
      console.log(`❌ MISSING: ${schoolName}\n`);
    }
  }

  console.log('═'.repeat(60));
  console.log(`\n📊 Summary:`);
  console.log(`   Found: ${found.length}/${ELITE_SCHOOLS.length}`);
  console.log(`   Missing: ${missing.length}/${ELITE_SCHOOLS.length}\n`);

  if (missing.length > 0) {
    console.log('🚨 CRITICAL: The following elite schools are MISSING:');
    missing.forEach(school => console.log(`   - ${school}`));
    console.log('\n⚠️  Investors WILL search for these schools!');
    console.log('📝 Action needed: Add these schools before Dec 11th demo\n');
  } else {
    console.log('✅ All elite schools are present in database!\n');
  }
}

checkEliteSchools().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
