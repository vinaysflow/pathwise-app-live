/**
 * Phase 3: Analyze Combined Data & Import to Database
 *
 * Combines Option A + Option B results, analyzes patterns,
 * and imports all GPA data to the database
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// File paths
const OPTION_A_FILE = 'scraped_data/fast_gpa_data_2025-11-20T19-16-00.json';
const OPTION_B_FILE = 'scraped_data/multi_source_gpa_2025-11-20T21-27-40-297Z.json';

/**
 * Load and combine data from both options
 */
function loadCombinedData() {
  console.log('📂 Loading data from Options A & B...\n');

  // Load Option A
  const optionAPath = path.join(__dirname, OPTION_A_FILE);
  const optionAData = JSON.parse(fs.readFileSync(optionAPath, 'utf8'));
  console.log(`  Option A: ${optionAData.length} schools (PrepScholar)`);

  // Load Option B
  const optionBPath = path.join(__dirname, OPTION_B_FILE);
  const optionBData = JSON.parse(fs.readFileSync(optionBPath, 'utf8'));
  console.log(`  Option B: ${optionBData.length} schools (Multi-source)`);

  // Combine and tag with quality tiers
  const combined = [
    ...optionAData.map(school => ({
      ...school,
      quality_tier: 'tier_1_prepscholar',
      confidence: 'high'
    })),
    ...optionBData
  ];

  console.log(`  Combined: ${combined.length} total schools\n`);

  return { optionA: optionAData, optionB: optionBData, combined };
}

/**
 * Analyze patterns in real data
 */
function analyzePatterns(data) {
  console.log('📊 Analyzing GPA Patterns...\n');

  // Filter real data only (Tier 1 & 2)
  const realData = data.combined.filter(s =>
    s.quality_tier === 'tier_1_prepscholar' ||
    s.bucket === 'tier_2_web_research'
  );

  console.log(`  Real data schools: ${realData.length}`);
  console.log(`  Estimated schools: ${data.combined.length - realData.length}\n`);

  // Calculate statistics
  const stats = {
    min_lower: Math.min(...realData.map(s => s.gpa_lower)),
    max_lower: Math.max(...realData.map(s => s.gpa_lower)),
    avg_lower: realData.reduce((sum, s) => sum + s.gpa_lower, 0) / realData.length,

    min_upper: Math.min(...realData.map(s => s.gpa_upper)),
    max_upper: Math.max(...realData.map(s => s.gpa_upper)),
    avg_upper: realData.reduce((sum, s) => sum + s.gpa_upper, 0) / realData.length,

    avg_range: realData.reduce((sum, s) => sum + (s.gpa_upper - s.gpa_lower), 0) / realData.length
  };

  console.log('  GPA Lower Bounds:');
  console.log(`    Min: ${stats.min_lower.toFixed(2)}`);
  console.log(`    Max: ${stats.max_lower.toFixed(2)}`);
  console.log(`    Avg: ${stats.avg_lower.toFixed(2)}\n`);

  console.log('  GPA Upper Bounds:');
  console.log(`    Min: ${stats.min_upper.toFixed(2)}`);
  console.log(`    Max: ${stats.max_upper.toFixed(2)}`);
  console.log(`    Avg: ${stats.avg_upper.toFixed(2)}\n`);

  console.log(`  Average Range: ${stats.avg_range.toFixed(2)}\n`);

  // Quality distribution
  const qualityDist = {
    tier_1: data.combined.filter(s => s.quality_tier === 'tier_1_prepscholar').length,
    tier_2: data.combined.filter(s => s.bucket === 'tier_2_web_research').length,
    tier_3: data.combined.filter(s => s.bucket === 'tier_3_estimated').length
  };

  console.log('  Quality Distribution:');
  console.log(`    Tier 1 (PrepScholar): ${qualityDist.tier_1} (${(qualityDist.tier_1/data.combined.length*100).toFixed(1)}%)`);
  console.log(`    Tier 2 (Web/Reddit):  ${qualityDist.tier_2} (${(qualityDist.tier_2/data.combined.length*100).toFixed(1)}%)`);
  console.log(`    Tier 3 (Estimated):   ${qualityDist.tier_3} (${(qualityDist.tier_3/data.combined.length*100).toFixed(1)}%)\n`);

  return stats;
}

/**
 * Import data to Supabase
 */
async function importToDatabase(data) {
  console.log('📥 Importing to Database...\n');

  let imported = 0;
  let updated = 0;
  let notFound = 0;
  let errors = 0;

  for (const school of data.combined) {
    try {
      // Find school in database by ID or name
      let dbSchool = null;

      if (school.school_id) {
        const { data: byId } = await supabase
          .from('schools')
          .select('id, name, gpa_lower, gpa_upper')
          .eq('id', school.school_id)
          .limit(1);

        if (byId && byId.length > 0) {
          dbSchool = byId[0];
        }
      }

      // Fallback: search by name
      if (!dbSchool) {
        const { data: byName } = await supabase
          .from('schools')
          .select('id, name, gpa_lower, gpa_upper')
          .ilike('name', school.name)
          .limit(1);

        if (byName && byName.length > 0) {
          dbSchool = byName[0];
        }
      }

      if (!dbSchool) {
        notFound++;
        continue;
      }

      // Update GPA data
      const { error: updateError } = await supabase
        .from('schools')
        .update({
          gpa_lower: school.gpa_lower,
          gpa_upper: school.gpa_upper
        })
        .eq('id', dbSchool.id);

      if (updateError) throw updateError;

      if (dbSchool.gpa_lower === null) {
        imported++;
      } else {
        updated++;
      }

      // Progress indicator
      if ((imported + updated) % 50 === 0) {
        process.stdout.write(`\r  Progress: ${imported + updated} schools processed...`);
      }

    } catch (error) {
      errors++;
      console.error(`\n  Error with ${school.name}: ${error.message}`);
    }
  }

  console.log(`\r  Progress: ${imported + updated} schools processed.     \n`);
  console.log(`  ✅ New imports: ${imported}`);
  console.log(`  🔄 Updated existing: ${updated}`);
  console.log(`  ❓ Not found in DB: ${notFound}`);
  console.log(`  ❌ Errors: ${errors}\n`);

  return { imported, updated, notFound, errors };
}

/**
 * Main execution
 */
async function main() {
  console.log('=' .repeat(70));
  console.log('🎯 PHASE 3: GPA DATA ANALYSIS & IMPORT');
  console.log('=' .repeat(70));
  console.log('');

  try {
    // Step 1: Load data
    const data = loadCombinedData();

    // Step 2: Analyze patterns
    const stats = analyzePatterns(data);

    // Step 3: Import to database
    const importResults = await importToDatabase(data);

    // Final summary
    console.log('=' .repeat(70));
    console.log('📊 FINAL SUMMARY');
    console.log('=' .repeat(70));
    console.log('');
    console.log('Data Collection:');
    console.log(`  ✅ Option A (PrepScholar):  ${data.optionA.length} schools`);
    console.log(`  ✅ Option B (Multi-source): ${data.optionB.length} schools`);
    console.log(`  📦 Total Combined:          ${data.combined.length} schools\n`);

    console.log('Database Import:');
    console.log(`  ✅ New imports:    ${importResults.imported}`);
    console.log(`  🔄 Updates:        ${importResults.updated}`);
    console.log(`  ❓ Not found:      ${importResults.notFound}`);
    console.log(`  ❌ Errors:         ${importResults.errors}\n`);

    const totalSuccess = importResults.imported + importResults.updated;
    console.log(`🎉 Successfully imported GPA data for ${totalSuccess} schools!\n`);

    console.log('=' .repeat(70));

  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run
main();
