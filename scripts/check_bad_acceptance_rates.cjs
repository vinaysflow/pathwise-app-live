/**
 * Check Acceptance Rates for Schools Showing Wrong
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkRates() {
  console.log('\n🔍 CHECKING ACCEPTANCE RATES\n');
  console.log('='.repeat(80) + '\n');

  const schoolsToCheck = [
    'Stanford University',
    'Fresno Pacific University',
    'Occidental College',
    'University of San Francisco',
    'Pitzer College',
    'University of California-Berkeley',
    'Santa Clara University'
  ];

  for (const schoolName of schoolsToCheck) {
    const { data: school } = await supabase
      .from('schools')
      .select('name, acceptance_rate')
      .ilike('name', `%${schoolName}%`)
      .limit(1)
      .single();

    if (school) {
      const rate = school.acceptance_rate;
      const asPercent = (rate * 100).toFixed(2);
      const asDecimal = rate.toFixed(4);

      console.log(`${school.name}:`);
      console.log(`  Raw value: ${rate}`);
      console.log(`  As decimal (×100): ${asPercent}%`);
      console.log(`  As stored: ${asDecimal}`);

      // Determine if this looks wrong
      if (rate < 0.01 && !schoolName.includes('Stanford')) {
        console.log(`  ⚠️  SUSPICIOUS - Too low for this school`);
      } else if (rate >= 0.01) {
        console.log(`  ✅ Looks correct`);
      }
      console.log('');
    } else {
      console.log(`❌ ${schoolName}: Not found\n`);
    }
  }

  // Count how many schools have suspiciously low rates
  console.log('='.repeat(80) + '\n');
  console.log('📊 ANALYSIS:\n');

  const { data: veryLowRate } = await supabase
    .from('schools')
    .select('name, acceptance_rate')
    .lt('acceptance_rate', 0.01)
    .order('acceptance_rate', { ascending: true })
    .limit(20);

  console.log(`Schools with acceptance_rate < 0.01 (< 1%):`);
  console.log(`Total: ${veryLowRate?.length || 0}\n`);

  if (veryLowRate && veryLowRate.length > 0) {
    console.log('Top 20 lowest acceptance rates:');
    veryLowRate.forEach(s => {
      console.log(`  ${s.name}: ${(s.acceptance_rate * 100).toFixed(3)}%`);
    });
  }

  console.log('\n' + '='.repeat(80) + '\n');
}

checkRates()
  .then(() => {
    console.log('✅ Done\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
