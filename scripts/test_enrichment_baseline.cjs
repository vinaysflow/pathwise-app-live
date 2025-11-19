/**
 * Test Enrichment Baseline
 *
 * Captures current state before enrichment import
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function captureBaseline() {
  console.log('📊 Capturing Enrichment Baseline');
  console.log('='.repeat(80));
  console.log();

  // Fetch all schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .order('id');

  if (error) {
    console.error('Error fetching schools:', error.message);
    process.exit(1);
  }

  const baseline = {
    timestamp: new Date().toISOString(),
    total_schools: schools.length,
    field_coverage: {},
    sample_schools: schools.slice(0, 5).map(s => ({
      id: s.id,
      name: s.name,
      type: s.type
    }))
  };

  // Check if enrichment fields exist
  const enrichmentFields = [
    'net_price_public',
    'net_price_private',
    'net_price_0_30k',
    'net_price_30_48k',
    'net_price_48_75k',
    'net_price_75_110k',
    'net_price_110k_plus',
    'tuition_in_state',
    'tuition_out_of_state',
    'cost_of_attendance',
    'graduation_rate',
    'retention_rate',
    'pct_with_federal_loans'
  ];

  console.log('Checking field existence:');
  console.log('-'.repeat(80));

  const firstSchool = schools[0];
  enrichmentFields.forEach(field => {
    const exists = firstSchool.hasOwnProperty(field);
    const icon = exists ? '✅' : '❌';
    console.log(`  ${icon} ${field.padEnd(30)} ${exists ? 'EXISTS' : 'NOT FOUND'}`);

    if (exists) {
      // Count coverage
      const nonNull = schools.filter(s => s[field] !== null).length;
      baseline.field_coverage[field] = {
        non_null: nonNull,
        percentage: (nonNull / schools.length * 100).toFixed(1)
      };
    }
  });

  console.log();
  console.log('Current Coverage:');
  console.log('-'.repeat(80));

  if (Object.keys(baseline.field_coverage).length > 0) {
    Object.entries(baseline.field_coverage).forEach(([field, coverage]) => {
      console.log(`  ${field.padEnd(30)}: ${coverage.non_null} / ${schools.length} (${coverage.percentage}%)`);
    });
  } else {
    console.log('  ⚠️  No enrichment fields found yet (expected for first run)');
  }

  // Save baseline
  const outputPath = path.join(__dirname, '../data/enrichment_baseline.json');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(baseline, null, 2));

  console.log();
  console.log(`💾 Baseline saved to: ${outputPath}`);
  console.log();
  console.log('='.repeat(80));
  console.log('✅ Baseline capture complete');
  console.log();

  return baseline;
}

captureBaseline()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
