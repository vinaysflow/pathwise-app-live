/**
 * Fix acceptance rates CORRECTLY
 *
 * The rates are currently decimals that are TOO SMALL (0.0873 instead of 0.873)
 * We need to MULTIPLY by 100 to get them to the right scale
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function fixAcceptanceRates() {
  console.log('🔧 Fixing acceptance rates (MULTIPLY by 100)...\n');

  // Get all schools
  console.log('📊 Fetching ALL schools with acceptance rates...');
  const { data: schools, error: fetchError } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate')
    .not('acceptance_rate', 'is', null);

  if (fetchError) {
    console.error('❌ Error:', fetchError);
    return;
  }

  console.log(`   Found ${schools.length} schools\n`);

  // Show samples
  console.log('📋 Sample BEFORE fix:');
  const eliteSchools = schools.filter(s =>
    s.name.includes('UCLA') ||
    s.name.includes('Berkeley') ||
    s.name.includes('Stanford') ||
    s.name.includes('Caltech')
  ).slice(0, 5);

  eliteSchools.forEach(s => {
    console.log(`   ${s.name}: ${s.acceptance_rate} → ${(s.acceptance_rate * 100).toFixed(4)}`);
  });

  console.log('\n⚠️  About to MULTIPLY all acceptance rates by 100');
  console.log(`   This will affect ${schools.length} schools`);
  console.log('\n⏳ Processing...\n');

  let updated = 0;
  for (const school of schools) {
    const newRate = school.acceptance_rate * 100;

    await supabase
      .from('schools')
      .update({ acceptance_rate: newRate })
      .eq('id', school.id);

    updated++;
    if (updated % 200 === 0) {
      console.log(`   ✅ Updated ${updated}/${schools.length}...`);
    }
  }

  console.log(`\n✅ DONE! Updated ${updated} schools\n`);

  // Verify
  console.log('🔍 Verifying elite schools:');
  for (const name of ['University of California-Los Angeles', 'University of California-Berkeley', 'Stanford University']) {
    const { data } = await supabase
      .from('schools')
      .select('name, acceptance_rate')
      .eq('name', name)
      .single();

    if (data) {
      console.log(`   ${data.name}: ${(data.acceptance_rate * 100).toFixed(2)}%`);
    }
  }
}

fixAcceptanceRates();
