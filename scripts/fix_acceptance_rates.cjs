/**
 * Fix acceptance rates in database
 *
 * Current problem: Stored as percentages (873 for 8.73%)
 * Should be: Decimals (0.0873 for 8.73%)
 *
 * This script divides all acceptance_rate values by 10000
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function fixAcceptanceRates() {
  console.log('🔧 Fixing acceptance rates...\n');

  // Step 1: Get all schools with acceptance_rate data
  console.log('📊 Step 1: Fetching schools with acceptance rates...');
  const { data: schools, error: fetchError } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate')
    .not('acceptance_rate', 'is', null)
    .gt('acceptance_rate', 1); // Only fix rates > 1 (already in wrong format)

  if (fetchError) {
    console.error('❌ Error fetching schools:', fetchError);
    return;
  }

  console.log(`   Found ${schools.length} schools with acceptance rates > 1\n`);

  // Step 2: Show sample before
  console.log('📋 Sample BEFORE fix:');
  schools.slice(0, 5).forEach(s => {
    console.log(`   ${s.name}: ${s.acceptance_rate} (should be ${(s.acceptance_rate / 10000).toFixed(4)})`);
  });

  console.log('\n⚠️  About to update ALL acceptance rates by dividing by 10000');
  console.log(`   This will affect ${schools.length} schools`);
  console.log('\n⏳ Processing updates...\n');

  // Step 3: Update in batches
  let updated = 0;
  let errors = 0;

  for (const school of schools) {
    const newRate = school.acceptance_rate / 10000;

    const { error: updateError } = await supabase
      .from('schools')
      .update({ acceptance_rate: newRate })
      .eq('id', school.id);

    if (updateError) {
      console.error(`   ❌ Failed: ${school.name}`, updateError);
      errors++;
    } else {
      updated++;
      if (updated % 100 === 0) {
        console.log(`   ✅ Updated ${updated}/${schools.length} schools...`);
      }
    }
  }

  console.log(`\n✅ DONE!`);
  console.log(`   Updated: ${updated} schools`);
  console.log(`   Errors: ${errors} schools`);

  // Step 4: Verify with elite schools
  console.log('\n🔍 Verifying elite schools:');
  const eliteSchools = [
    'University of California-Los Angeles',
    'University of California-Berkeley',
    'Stanford University',
    'California Institute of Technology'
  ];

  for (const name of eliteSchools) {
    const { data } = await supabase
      .from('schools')
      .select('name, acceptance_rate')
      .eq('name', name)
      .single();

    if (data) {
      const percentage = (data.acceptance_rate * 100).toFixed(2);
      console.log(`   ${data.name}: ${percentage}%`);
    }
  }
}

fixAcceptanceRates();
