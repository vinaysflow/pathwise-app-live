/**
 * Check how many CA schools have strengths data
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkStrengths() {
  console.log('🔍 Checking CA schools strengths data...\n');

  // Total CA schools
  const { count: total } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .eq('state_code', 'CA');

  // CA schools WITH strengths
  const { data: withStrengths, count: withCount } = await supabase
    .from('schools')
    .select('name, strengths', { count: 'exact' })
    .eq('state_code', 'CA')
    .not('strengths', 'is', null);

  // CA schools WITHOUT strengths
  const { count: withoutCount } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .eq('state_code', 'CA')
    .is('strengths', null);

  console.log(`📊 CA Schools Strengths Data:`);
  console.log(`   Total CA schools: ${total}`);
  console.log(`   With strengths: ${withCount} (${Math.round(withCount/total * 100)}%)`);
  console.log(`   Without strengths: ${withoutCount} (${Math.round(withoutCount/total * 100)}%)`);

  if (withStrengths && withStrengths.length > 0) {
    console.log(`\n✅ Sample CA schools WITH strengths:\n`);
    withStrengths.slice(0, 10).forEach(school => {
      console.log(`   ${school.name}:`);
      console.log(`      ${(school.strengths || []).slice(0, 3).join(', ')}`);
    });
  }

  // Check some specific well-known schools
  console.log(`\n🎓 Checking well-known CA STEM schools:\n`);

  const wellKnown = [
    'Stanford University',
    'California Institute of Technology',
    'University of California-Berkeley',
    'Harvey Mudd College',
    'University of California-Los Angeles'
  ];

  for (const name of wellKnown) {
    const { data } = await supabase
      .from('schools')
      .select('name, strengths')
      .ilike('name', `%${name}%`)
      .limit(1)
      .single();

    if (data) {
      const hasStrengths = data.strengths && data.strengths.length > 0;
      console.log(`   ${data.name}: ${hasStrengths ? '✅' : '❌'} ${hasStrengths ? data.strengths.slice(0, 3).join(', ') : 'NO STRENGTHS DATA'}`);
    } else {
      console.log(`   ${name}: ❌ Not found`);
    }
  }

  console.log('\n');
}

checkStrengths().catch(console.error);
