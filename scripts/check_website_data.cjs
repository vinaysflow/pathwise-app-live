require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function checkWebsites() {
  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  );

  // Schools missing acceptance_rate
  const { data: missing, count: missingCount } = await supabase
    .from('schools')
    .select('id, name, website, acceptance_rate', { count: 'exact' })
    .is('acceptance_rate', null);

  console.log(`Schools missing acceptance_rate: ${missingCount}`);

  // Schools missing acceptance_rate WITH websites
  const { data: withWebsite, count: withWebsiteCount } = await supabase
    .from('schools')
    .select('id, name, website, acceptance_rate', { count: 'exact' })
    .is('acceptance_rate', null)
    .not('website', 'is', null);

  console.log(`Schools with null acceptance_rate AND website: ${withWebsiteCount}`);

  // Sample of schools WITH acceptance_rate null but NO website
  const { data: noWebsite } = await supabase
    .from('schools')
    .select('id, name, website')
    .is('acceptance_rate', null)
    .is('website', null)
    .limit(5);

  console.log('\nSample schools missing BOTH acceptance_rate and website:');
  noWebsite?.forEach(s => console.log(`  - ${s.name}: ${s.website}`));

  // Sample of schools that SHOULD be scraped
  console.log('\nSample schools WITH website (should be scraped):');
  withWebsite?.slice(0, 5).forEach(s => console.log(`  - ${s.name}: ${s.website}`));
}

checkWebsites().then(() => process.exit(0));
