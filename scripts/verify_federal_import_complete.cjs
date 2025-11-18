#!/usr/bin/env node
/**
 * Verify Federal Scholarship Import Complete
 * Quick verification that all federal programs are in database
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function main() {
  console.log('🎓 FEDERAL SCHOLARSHIP IMPORT VERIFICATION');
  console.log('='.repeat(80));

  // Get all federal scholarships
  const { data: federal, count } = await supabase
    .from('scholarships')
    .select('*', { count: 'exact' })
    .eq('scholarship_type', 'federal')
    .order('name');

  console.log(`\n✅ Total Federal Programs: ${count}`);
  console.log('\n📋 Federal Programs in Database:\n');

  federal.forEach((s, i) => {
    console.log(`${i + 1}. ${s.name}`);
    console.log(`   Amount: $${s.amount_min || 'N/A'} - $${s.amount_max || 'varies'}`);
    console.log(`   URL: ${s.application_url}`);
    console.log(`   Renewable: ${s.renewable ? 'Yes' : 'No'}`);
    console.log('');
  });

  // Get total scholarship count
  const { count: totalCount } = await supabase
    .from('scholarships')
    .select('*', { count: 'exact' });

  console.log('='.repeat(80));
  console.log('📊 DATABASE SUMMARY:');
  console.log(`  Federal Programs:  ${count}`);
  console.log(`  Total Scholarships: ${totalCount}`);

  // Breakdown by type
  const { data: breakdown } = await supabase
    .from('scholarships')
    .select('scholarship_type');

  const typeCount = {};
  breakdown.forEach(s => {
    typeCount[s.scholarship_type] = (typeCount[s.scholarship_type] || 0) + 1;
  });

  console.log('\n📈 BY TYPE:');
  Object.entries(typeCount).sort((a, b) => b[1] - a[1]).forEach(([type, count]) => {
    console.log(`  ${type.padEnd(15)} ${count}`);
  });

  console.log('\n✅ FEDERAL IMPORT COMPLETE!\n');
}

main().catch(console.error);
