/**
 * Check if income-based pricing data is populated in database
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function checkData() {
  console.log('🔍 Checking Income-Based Pricing Data\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Check MIT specifically
  const { data: mitData } = await supabase
    .from('schools')
    .select('name, tuition, avg_net_price, average_net_price_by_income')
    .eq('college_scorecard_id', '166683')
    .single();

  if (mitData) {
    console.log(`School: ${mitData.name}`);
    console.log(`Tuition (sticker): ${mitData.tuition ? '$' + mitData.tuition.toLocaleString() : 'NULL'}`);
    console.log(`Average net price: ${mitData.avg_net_price ? '$' + mitData.avg_net_price.toLocaleString() : 'NULL'}`);
    console.log(`Income-based pricing field: ${mitData.average_net_price_by_income ? 'EXISTS' : 'NULL'}`);

    if (mitData.average_net_price_by_income) {
      console.log('\n📊 Income brackets data:');
      console.log(JSON.stringify(mitData.average_net_price_by_income, null, 2));
    }
    console.log();
  }

  // Check overall coverage
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('DATABASE COVERAGE:\n');

  const { data: allSchools } = await supabase
    .from('schools')
    .select('college_scorecard_id, average_net_price_by_income, avg_net_price, tuition');

  const total = allSchools.length;
  const withIncomePricing = allSchools.filter(s => s.average_net_price_by_income !== null).length;
  const withUsableIncomePricing = allSchools.filter(s => {
    if (!s.average_net_price_by_income) return false;
    // Check if any bracket has non-null value
    return Object.values(s.average_net_price_by_income).some(v => v !== null && v > 0);
  }).length;
  const withAvgNetPrice = allSchools.filter(s => s.avg_net_price !== null).length;
  const withTuition = allSchools.filter(s => s.tuition !== null).length;

  console.log(`Total schools: ${total}`);
  console.log(`With average_net_price_by_income field: ${withIncomePricing}/${total} (${((withIncomePricing/total)*100).toFixed(1)}%)`);
  console.log(`  └─ With USABLE data: ${withUsableIncomePricing}/${total} (${((withUsableIncomePricing/total)*100).toFixed(1)}%)`);
  console.log(`With avg_net_price: ${withAvgNetPrice}/${total} (${((withAvgNetPrice/total)*100).toFixed(1)}%)`);
  console.log(`With tuition: ${withTuition}/${total} (${((withTuition/total)*100).toFixed(1)}%)`);

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  if (withUsableIncomePricing === 0) {
    console.log('\n❌ ISSUE FOUND: average_net_price_by_income has NO usable data!\n');
    console.log('Why this matters:');
    console.log('  - FinancialFit scorer checks averageNetPriceByIncome first (line 71)');
    console.log('  - Field exists but contains only null values');
    console.log('  - Falls back to tuition, which is often NULL or inflated');
    console.log('  - This causes incorrect affordability calculations\n');
    console.log('The Real Problem:');
    console.log('  - MIT tuition field is NULL in database');
    console.log('  - Test is passing tuition: 63255 directly in the School object');
    console.log('  - This bypasses the database entirely\n');
    console.log('Solutions:');
    console.log('  1. Use avg_net_price ($' + (mitData?.avg_net_price?.toLocaleString() ?? '19K') + ') instead of tuition as fallback');
    console.log('  2. Populate tuition field in database');
    console.log('  3. Fix average_net_price_by_income to have real values');
  } else {
    console.log(`\n✅ Income-based pricing data is populated (${withUsableIncomePricing} schools)`);
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  process.exit(0);
}

checkData();
