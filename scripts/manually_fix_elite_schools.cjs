/**
 * Manually fix elite CA schools with correct acceptance rates
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function fixEliteSchools() {
  console.log('🎯 Manually fixing elite schools with correct rates...\n');

  const correctRates = {
    'University of California-Los Angeles': 0.0873, // 8.73%
    'University of California-Berkeley': 0.1166, // 11.66%
    'Stanford University': 0.0391, // 3.91%
    'California Institute of Technology': 0.03, // 3%
    'University of California-San Diego': 0.2452, // 24.52%
    'University of California-Irvine': 0.2557, // 25.57%
    'University of California-Santa Barbara': 0.2778, // 27.78%
    'University of California-Davis': 0.4163, // 41.63%
    'Pomona College': 0.0676, // 6.76%
    'Harvey Mudd College': 0.1306, // 13.06%
    'University of Southern California': 0.1002, // 10.02%
  };

  for (const [name, rate] of Object.entries(correctRates)) {
    const { data: school } = await supabase
      .from('schools')
      .select('id, name, acceptance_rate')
      .eq('name', name)
      .single();

    if (school) {
      console.log(`📝 ${name}:`);
      console.log(`   OLD: ${(school.acceptance_rate * 100).toFixed(2)}%`);
      console.log(`   NEW: ${(rate * 100).toFixed(2)}%`);

      await supabase
        .from('schools')
        .update({ acceptance_rate: rate })
        .eq('id', school.id);

      console.log(`   ✅ Updated\n`);
    } else {
      console.log(`❌ NOT FOUND: ${name}\n`);
    }
  }

  console.log('\n🔍 Final verification:');
  const names = Object.keys(correctRates).slice(0, 5);
  for (const name of names) {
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

fixEliteSchools();
