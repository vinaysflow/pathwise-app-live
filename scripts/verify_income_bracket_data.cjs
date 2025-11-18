#!/usr/bin/env node
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function verifyData() {
  console.log('🔍 VERIFYING INCOME-BRACKET NET PRICE DATA\n');

  // Check total schools
  const { data: allSchools, error: err1 } = await supabase
    .from('schools')
    .select('id, name, net_price_0_30k, net_price_30_48k, net_price_48_75k, net_price_75_110k, net_price_110k_plus');

  if (err1) {
    console.error('❌ Error:', err1);
    return;
  }

  const totalSchools = allSchools.length;
  console.log(`📊 Total schools in database: ${totalSchools}`);

  // Count schools with ALL 5 income brackets
  const complete = allSchools.filter(s =>
    s.net_price_0_30k != null &&
    s.net_price_30_48k != null &&
    s.net_price_48_75k != null &&
    s.net_price_75_110k != null &&
    s.net_price_110k_plus != null
  );

  console.log(`✅ Schools with ALL 5 income brackets: ${complete.length}`);
  console.log(`📈 Coverage: ${((complete.length / totalSchools) * 100).toFixed(1)}%\n`);

  // Count by bracket
  const brackets = {
    '0-30k': allSchools.filter(s => s.net_price_0_30k != null).length,
    '30-48k': allSchools.filter(s => s.net_price_30_48k != null).length,
    '48-75k': allSchools.filter(s => s.net_price_48_75k != null).length,
    '75-110k': allSchools.filter(s => s.net_price_75_110k != null).length,
    '110k+': allSchools.filter(s => s.net_price_110k_plus != null).length
  };

  console.log('📋 Coverage by bracket:');
  Object.entries(brackets).forEach(([bracket, count]) => {
    console.log(`   ${bracket}: ${count} schools`);
  });

  // Show sample schools
  console.log('\n🎓 Sample schools with complete data:');
  complete.slice(0, 5).forEach(s => {
    console.log(`   ${s.name}:`);
    console.log(`      0-30k: $${s.net_price_0_30k.toLocaleString()}`);
    console.log(`      30-48k: $${s.net_price_30_48k.toLocaleString()}`);
    console.log(`      48-75k: $${s.net_price_48_75k.toLocaleString()}`);
    console.log(`      75-110k: $${s.net_price_75_110k.toLocaleString()}`);
    console.log(`      110k+: $${s.net_price_110k_plus.toLocaleString()}\n`);
  });

  // VERDICT
  console.log('═'.repeat(60));
  console.log('📊 VERDICT:');
  if (complete.length >= 370) {
    console.log(`✅ TRUE: We have income-bracket data for ${complete.length} schools`);
  } else {
    console.log(`⚠️  PARTIALLY TRUE: Only ${complete.length} schools (claim was 378)`);
  }
}

verifyData().catch(console.error);
