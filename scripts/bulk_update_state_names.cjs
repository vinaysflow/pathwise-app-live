/**
 * Bulk Update State Names using SQL CASE statement
 *
 * More efficient than individual updates - uses a single SQL query
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

async function bulkUpdateStateNames() {
  console.log('🚀 Bulk Update State Names');
  console.log('='.repeat(80));
  console.log();

  // Check before
  console.log('📊 BEFORE UPDATE:');
  const { data: beforeData } = await supabase
    .from('schools')
    .select('state, state_code');

  const beforeWithState = beforeData.filter(s => s.state && s.state.trim() !== '' && s.state.length > 2).length;
  console.log(`   With full state name: ${beforeWithState}/${beforeData.length} (${(beforeWithState/beforeData.length*100).toFixed(1)}%)`);
  console.log();

  // Use SQL CASE statement for efficient bulk update
  console.log('⚡ Executing bulk SQL update...');

  const sqlQuery = `
    UPDATE schools
    SET state = CASE state_code
      WHEN 'AL' THEN 'Alabama'
      WHEN 'AK' THEN 'Alaska'
      WHEN 'AZ' THEN 'Arizona'
      WHEN 'AR' THEN 'Arkansas'
      WHEN 'CA' THEN 'California'
      WHEN 'CO' THEN 'Colorado'
      WHEN 'CT' THEN 'Connecticut'
      WHEN 'DE' THEN 'Delaware'
      WHEN 'DC' THEN 'District of Columbia'
      WHEN 'FL' THEN 'Florida'
      WHEN 'GA' THEN 'Georgia'
      WHEN 'HI' THEN 'Hawaii'
      WHEN 'ID' THEN 'Idaho'
      WHEN 'IL' THEN 'Illinois'
      WHEN 'IN' THEN 'Indiana'
      WHEN 'IA' THEN 'Iowa'
      WHEN 'KS' THEN 'Kansas'
      WHEN 'KY' THEN 'Kentucky'
      WHEN 'LA' THEN 'Louisiana'
      WHEN 'ME' THEN 'Maine'
      WHEN 'MD' THEN 'Maryland'
      WHEN 'MA' THEN 'Massachusetts'
      WHEN 'MI' THEN 'Michigan'
      WHEN 'MN' THEN 'Minnesota'
      WHEN 'MS' THEN 'Mississippi'
      WHEN 'MO' THEN 'Missouri'
      WHEN 'MT' THEN 'Montana'
      WHEN 'NE' THEN 'Nebraska'
      WHEN 'NV' THEN 'Nevada'
      WHEN 'NH' THEN 'New Hampshire'
      WHEN 'NJ' THEN 'New Jersey'
      WHEN 'NM' THEN 'New Mexico'
      WHEN 'NY' THEN 'New York'
      WHEN 'NC' THEN 'North Carolina'
      WHEN 'ND' THEN 'North Dakota'
      WHEN 'OH' THEN 'Ohio'
      WHEN 'OK' THEN 'Oklahoma'
      WHEN 'OR' THEN 'Oregon'
      WHEN 'PA' THEN 'Pennsylvania'
      WHEN 'RI' THEN 'Rhode Island'
      WHEN 'SC' THEN 'South Carolina'
      WHEN 'SD' THEN 'South Dakota'
      WHEN 'TN' THEN 'Tennessee'
      WHEN 'TX' THEN 'Texas'
      WHEN 'UT' THEN 'Utah'
      WHEN 'VT' THEN 'Vermont'
      WHEN 'VA' THEN 'Virginia'
      WHEN 'WA' THEN 'Washington'
      WHEN 'WV' THEN 'West Virginia'
      WHEN 'WI' THEN 'Wisconsin'
      WHEN 'WY' THEN 'Wyoming'
      WHEN 'AS' THEN 'American Samoa'
      WHEN 'GU' THEN 'Guam'
      WHEN 'MP' THEN 'Northern Mariana Islands'
      WHEN 'PR' THEN 'Puerto Rico'
      WHEN 'VI' THEN 'U.S. Virgin Islands'
      WHEN 'FM' THEN 'Federated States of Micronesia'
      WHEN 'MH' THEN 'Marshall Islands'
      WHEN 'PW' THEN 'Palau'
      ELSE state
    END
    WHERE state_code IS NOT NULL
      AND (state IS NULL OR state = '' OR LENGTH(state) <= 2);
  `;

  const { data, error } = await supabase.rpc('exec_sql', { sql: sqlQuery });

  if (error) {
    // Try direct update method if RPC not available
    console.log('   RPC method not available, using direct updates...');

    // Get all schools needing update
    const { data: schools } = await supabase
      .from('schools')
      .select('id, state_code')
      .is('state', null);

    console.log(`   Found ${schools.length} schools to update`);

    // State mapping
    const STATE_NAMES = {
      'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
      'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
      'DC': 'District of Columbia', 'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii',
      'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa',
      'KS': 'Kansas', 'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine',
      'MD': 'Maryland', 'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota',
      'MS': 'Mississippi', 'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska',
      'NV': 'Nevada', 'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico',
      'NY': 'New York', 'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio',
      'OK': 'Oklahoma', 'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island',
      'SC': 'South Carolina', 'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas',
      'UT': 'Utah', 'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington',
      'WV': 'West Virginia', 'WI': 'Wisconsin', 'WY': 'Wyoming',
      'AS': 'American Samoa', 'GU': 'Guam', 'MP': 'Northern Mariana Islands',
      'PR': 'Puerto Rico', 'VI': 'U.S. Virgin Islands', 'FM': 'Federated States of Micronesia',
      'MH': 'Marshall Islands', 'PW': 'Palau'
    };

    // Group by state for efficient batch updates
    const stateGroups = {};
    schools.forEach(s => {
      if (!stateGroups[s.state_code]) {
        stateGroups[s.state_code] = [];
      }
      stateGroups[s.state_code].push(s.id);
    });

    let updated = 0;
    for (const [stateCode, schoolIds] of Object.entries(stateGroups)) {
      const stateName = STATE_NAMES[stateCode];
      if (!stateName) continue;

      const { error: updateError } = await supabase
        .from('schools')
        .update({ state: stateName })
        .in('id', schoolIds);

      if (!updateError) {
        updated += schoolIds.length;
        console.log(`   Updated ${schoolIds.length} schools in ${stateName}`);
      } else {
        console.log(`   Error updating ${stateCode}:`, updateError.message);
      }
    }

    console.log(`   ✅ Total updated: ${updated} schools`);
  } else {
    console.log('   ✅ SQL query executed successfully');
  }

  // Wait a moment for database to process
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Check after
  console.log();
  console.log('📊 AFTER UPDATE:');
  const { data: afterData } = await supabase
    .from('schools')
    .select('state, state_code');

  const afterWithState = afterData.filter(s => s.state && s.state.trim() !== '' && s.state.length > 2).length;
  const afterWithoutState = afterData.filter(s => !s.state || s.state.trim() === '' || s.state.length <= 2).length;

  console.log(`   With full state name: ${afterWithState}/${afterData.length} (${(afterWithState/afterData.length*100).toFixed(1)}%)`);
  console.log(`   Missing or code only: ${afterWithoutState}`);
  console.log();

  // Sample verification
  console.log('✅ Sample schools:');
  const { data: samples } = await supabase
    .from('schools')
    .select('name, state, state_code')
    .not('state', 'is', null)
    .limit(5);

  samples.forEach(s => {
    console.log(`   ${s.name}: ${s.state} (${s.state_code})`);
  });
  console.log();

  console.log('='.repeat(80));
  if (afterWithState >= afterData.length * 0.95) {
    console.log('✅ SUCCESS: 95%+ coverage achieved!');
  } else {
    console.log(`⚠️  ${(afterWithState/afterData.length*100).toFixed(1)}% coverage (target: 95%+)`);
  }
  console.log('='.repeat(80));
}

bulkUpdateStateNames()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  });
