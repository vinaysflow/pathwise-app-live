/**
 * Diagnose why enrichment didn't increase acceptance_rate coverage
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function diagnoseEnrichment() {
  console.log('🔍 Diagnosing Enrichment Issue\n');

  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  );

  // Check total counts
  const { count: total } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true });

  const { count: withAcceptanceRate } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .not('acceptance_rate', 'is', null);

  const { count: missingAcceptanceRate } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .is('acceptance_rate', null);

  console.log(`Total schools: ${total}`);
  console.log(`With acceptance_rate: ${withAcceptanceRate}`);
  console.log(`Missing acceptance_rate: ${missingAcceptanceRate}\n`);

  // Sample 5 schools that are missing acceptance_rate
  console.log('Sample of schools missing acceptance_rate:');
  const { data: missingSample } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate')
    .is('acceptance_rate', null)
    .limit(5);

  missingSample?.forEach(s => {
    console.log(`  - ${s.name}: acceptance_rate = ${s.acceptance_rate}`);
  });

  console.log('\n✅ Diagnosis complete');
}

diagnoseEnrichment()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
