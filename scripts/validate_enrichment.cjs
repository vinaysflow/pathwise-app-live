/**
 * Validate Enrichment Data
 *
 * Compares before/after baseline to verify enrichment import success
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

async function validateEnrichment() {
  console.log('✅ Validating Enrichment Import');
  console.log('='.repeat(80));
  console.log();

  // Load baseline
  const baselinePath = path.join(__dirname, '../data/enrichment_baseline.json');
  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));

  console.log('📊 Baseline (Before Import):');
  console.log(`   Total Schools: ${baseline.total_schools}`);
  console.log(`   Timestamp: ${new Date(baseline.timestamp).toLocaleString()}`);
  console.log();

  // Fetch current state
  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .order('id');

  if (error) {
    console.error('Error fetching schools:', error.message);
    process.exit(1);
  }

  console.log('📊 Current State (After Import):');
  console.log(`   Total Schools: ${schools.length}`);
  console.log();

  // Analyze coverage for enrichment fields
  const enrichmentFields = [
    { field: 'net_price_public', name: 'Net Price (Public)' },
    { field: 'net_price_private', name: 'Net Price (Private)' },
    { field: 'cost_of_attendance', name: 'Cost of Attendance' },
    { field: 'graduation_rate', name: 'Graduation Rate (6 years)' },
    { field: 'pct_with_federal_loans', name: '% with Federal Loans' },
    { field: 'tuition_in_state', name: 'In-State Tuition' },
    { field: 'tuition_out_of_state', name: 'Out-of-State Tuition' },
    { field: 'retention_rate', name: 'Retention Rate (1st year)' }
  ];

  console.log('📈 Field Coverage (After Enrichment):');
  console.log('-'.repeat(80));

  const currentCoverage = {};

  enrichmentFields.forEach(({ field, name }) => {
    const nonNull = schools.filter(s => s[field] !== null).length;
    const pct = (nonNull / schools.length * 100).toFixed(1);
    const bar = '█'.repeat(Math.floor(parseFloat(pct) / 5));

    currentCoverage[field] = { nonNull, pct: parseFloat(pct) };

    const baselineVal = baseline.field_coverage[field];
    let change = '';
    if (baselineVal) {
      const oldPct = parseFloat(baselineVal.percentage);
      const diff = parseFloat(pct) - oldPct;
      if (diff > 0) {
        change = ` (+${diff.toFixed(1)}%)`;
      }
    }

    console.log(`  ${name.padEnd(30)} ${nonNull.toString().padStart(4)} / ${schools.length} (${pct.padStart(5)}%)${change} ${bar}`);
  });

  console.log();

  // Sample schools with enrichment data
  console.log('📋 Sample Schools with Enrichment Data (First 5):');
  console.log('-'.repeat(80));

  const samplesWithData = schools
    .filter(s => s.cost_of_attendance !== null || s.graduation_rate !== null)
    .slice(0, 5);

  samplesWithData.forEach((school, idx) => {
    console.log(`\n${idx + 1}. ${school.name} (${school.type || 'Unknown'})`);

    if (school.net_price_public || school.net_price_private) {
      const price = school.net_price_public || school.net_price_private;
      console.log(`   💰 Net Price: $${parseInt(price).toLocaleString()}`);
    }

    if (school.cost_of_attendance) {
      console.log(`   💵 Cost of Attendance: $${parseInt(school.cost_of_attendance).toLocaleString()}`);
    }

    if (school.tuition_in_state && school.tuition_out_of_state) {
      console.log(`   📚 Tuition: $${parseInt(school.tuition_in_state).toLocaleString()} (in-state) / $${parseInt(school.tuition_out_of_state).toLocaleString()} (out-of-state)`);
    }

    if (school.graduation_rate !== null) {
      console.log(`   🎓 Graduation Rate: ${(school.graduation_rate * 100).toFixed(1)}%`);
    }

    if (school.retention_rate !== null) {
      console.log(`   📊 Retention Rate: ${(school.retention_rate * 100).toFixed(1)}%`);
    }

    if (school.pct_with_federal_loans !== null) {
      console.log(`   💳 % with Federal Loans: ${(school.pct_with_federal_loans * 100).toFixed(1)}%`);
    }
  });

  console.log();
  console.log('='.repeat(80));

  // Summary statistics
  const withFinancialData = schools.filter(s =>
    s.net_price_public !== null ||
    s.net_price_private !== null ||
    s.cost_of_attendance !== null ||
    s.tuition_in_state !== null
  ).length;

  const withOutcomesData = schools.filter(s =>
    s.graduation_rate !== null ||
    s.retention_rate !== null ||
    s.pct_with_federal_loans !== null
  ).length;

  const withComprehensiveData = schools.filter(s => {
    const hasFinancial = s.net_price_public !== null || s.net_price_private !== null || s.cost_of_attendance !== null;
    const hasOutcomes = s.graduation_rate !== null && s.retention_rate !== null;
    return hasFinancial && hasOutcomes;
  }).length;

  console.log('🎯 Summary Statistics:');
  console.log('-'.repeat(80));
  console.log(`  Schools with Financial Data:       ${withFinancialData} / ${schools.length} (${(withFinancialData/schools.length*100).toFixed(1)}%)`);
  console.log(`  Schools with Outcomes Data:        ${withOutcomesData} / ${schools.length} (${(withOutcomesData/schools.length*100).toFixed(1)}%)`);
  console.log(`  Schools with Comprehensive Data:   ${withComprehensiveData} / ${schools.length} (${(withComprehensiveData/schools.length*100).toFixed(1)}%)`);
  console.log(`     (Has financial + grad rate + retention)`);
  console.log();

  // Success determination
  const successThreshold = 70; // 70% of schools should have enrichment data
  const success = (withFinancialData / schools.length * 100) >= successThreshold &&
                  (withOutcomesData / schools.length * 100) >= successThreshold;

  if (success) {
    console.log('✅ ENRICHMENT IMPORT SUCCESSFUL!');
    console.log(`   ${withFinancialData} schools now have financial data`);
    console.log(`   ${withOutcomesData} schools now have outcomes data`);
    console.log(`   ${withComprehensiveData} schools have comprehensive enrichment data`);
  } else {
    console.log('⚠️  ENRICHMENT IMPORT PARTIALLY SUCCESSFUL');
    console.log(`   Expected >70% coverage, got ${(withFinancialData/schools.length*100).toFixed(1)}% financial, ${(withOutcomesData/schools.length*100).toFixed(1)}% outcomes`);
  }

  console.log();
  console.log('='.repeat(80));
  console.log('✅ Validation Complete');
  console.log();
}

validateEnrichment()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
