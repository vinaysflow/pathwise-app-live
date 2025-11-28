/**
 * Fix the 2 remaining schools with percentage format
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function fixRemainingSchools() {
  console.log('🔧 Fixing remaining 2 schools...\n');

  const fixes = [
    { name: 'Stanbridge University', current: 11.37, correct: 0.1137 },
    { name: 'FIDM-Fashion Institute of Design & Merchandising', current: 41.5, correct: 0.4150 }
  ];

  for (const fix of fixes) {
    console.log(`📝 ${fix.name}:`);
    console.log(`   OLD: ${fix.current}%`);
    console.log(`   NEW: ${fix.correct} (${(fix.correct * 100).toFixed(2)}%)`);

    const { data: school } = await supabase
      .from('schools')
      .select('id')
      .eq('name', fix.name)
      .single();

    if (school) {
      await supabase
        .from('schools')
        .update({ acceptance_rate: fix.correct })
        .eq('id', school.id);

      console.log(`   ✅ Updated\n`);
    } else {
      console.log(`   ❌ NOT FOUND\n`);
    }
  }

  console.log('✅ DONE! All acceptance rates should now be in correct format.');
}

fixRemainingSchools();
