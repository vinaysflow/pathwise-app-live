/**
 * Verify Final State Coverage
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

async function verifyStateCoverage() {
  console.log('🔍 Verifying State Coverage');
  console.log('='.repeat(80));
  console.log();

  // Check the school without state name
  const { data: noState } = await supabase
    .from('schools')
    .select('id, name, state, state_code')
    .or('state.is.null,state.eq.');

  console.log('Schools without state name:', noState.length);
  if (noState.length > 0) {
    console.log(JSON.stringify(noState, null, 2));
  }
  console.log();

  // Final statistics
  const { data: allSchools } = await supabase
    .from('schools')
    .select('state, state_code');

  const withState = allSchools.filter(s => s.state && s.state.trim() !== '').length;
  const withStateCode = allSchools.filter(s => s.state_code && s.state_code.trim() !== '').length;

  console.log('📊 FINAL STATE COVERAGE:');
  console.log(`Total schools: ${allSchools.length}`);
  console.log(`With state_code: ${withStateCode}/${allSchools.length} (${(withStateCode/allSchools.length*100).toFixed(1)}%)`);
  console.log(`With state name: ${withState}/${allSchools.length} (${(withState/allSchools.length*100).toFixed(1)}%)`);
  console.log();

  // Sample verified schools
  const { data: samples } = await supabase
    .from('schools')
    .select('name, state, state_code')
    .not('state', 'is', null)
    .limit(10);

  console.log('✅ Sample verified schools:');
  samples.forEach(s => {
    console.log(`  ${s.name}: ${s.state} (${s.state_code})`);
  });
  console.log();

  // Check state distribution
  const stateDistribution = {};
  allSchools.forEach(s => {
    if (s.state) {
      stateDistribution[s.state] = (stateDistribution[s.state] || 0) + 1;
    }
  });

  const topStates = Object.entries(stateDistribution)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  console.log('📈 Top 10 states by school count:');
  topStates.forEach(([state, count]) => {
    console.log(`  ${state}: ${count} schools`);
  });
  console.log();

  // Success check
  console.log('='.repeat(80));
  if (withState >= allSchools.length * 0.95) {
    console.log('✅ SUCCESS: 95%+ state coverage achieved!');
  } else {
    console.log(`⚠️  PARTIAL: ${(withState/allSchools.length*100).toFixed(1)}% coverage (target: 95%+)`);
  }
  console.log('='.repeat(80));
  console.log();

  return {
    total: allSchools.length,
    withState,
    withStateCode,
    coverage: (withState / allSchools.length * 100).toFixed(1)
  };
}

if (require.main === module) {
  verifyStateCoverage()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('\n❌ Error:', error.message);
      console.error(error.stack);
      process.exit(1);
    });
}

module.exports = { verifyStateCoverage };
