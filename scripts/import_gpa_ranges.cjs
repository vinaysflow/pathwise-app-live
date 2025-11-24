/**
 * Import GPA Ranges - Two-Phase Approach
 *
 * Phase 1: Import 528 schools with scraped GPA data
 * Phase 2: Estimate GPA ranges for remaining schools based on characteristics
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

/**
 * Estimate GPA range based on school characteristics
 */
function estimateGPARange(school) {
  const acceptanceRate = school.acceptance_rate;
  const satMid = school.sat_25th && school.sat_75th
    ? (school.sat_25th + school.sat_75th) / 2
    : null;

  // Ivy League and highly selective (acceptance rate < 10%)
  if (acceptanceRate && acceptanceRate < 10) {
    return { gpa_lower: 3.85, gpa_upper: 4.0, confidence: 'high' };
  }

  // Highly selective (acceptance rate 10-20%)
  if (acceptanceRate && acceptanceRate >= 10 && acceptanceRate < 20) {
    return { gpa_lower: 3.7, gpa_upper: 3.95, confidence: 'high' };
  }

  // Very selective (acceptance rate 20-35%)
  if (acceptanceRate && acceptanceRate >= 20 && acceptanceRate < 35) {
    return { gpa_lower: 3.5, gpa_upper: 3.85, confidence: 'medium' };
  }

  // Selective (acceptance rate 35-50%)
  if (acceptanceRate && acceptanceRate >= 35 && acceptanceRate < 50) {
    return { gpa_lower: 3.2, gpa_upper: 3.7, confidence: 'medium' };
  }

  // Moderately selective (acceptance rate 50-70%)
  if (acceptanceRate && acceptanceRate >= 50 && acceptanceRate < 70) {
    return { gpa_lower: 2.9, gpa_upper: 3.5, confidence: 'low' };
  }

  // Less selective (acceptance rate 70%+)
  if (acceptanceRate && acceptanceRate >= 70) {
    return { gpa_lower: 2.5, gpa_upper: 3.2, confidence: 'low' };
  }

  // Use SAT scores as backup if no acceptance rate
  if (satMid) {
    if (satMid >= 1450) {
      return { gpa_lower: 3.8, gpa_upper: 4.0, confidence: 'medium' };
    } else if (satMid >= 1350) {
      return { gpa_lower: 3.5, gpa_upper: 3.9, confidence: 'medium' };
    } else if (satMid >= 1250) {
      return { gpa_lower: 3.2, gpa_upper: 3.7, confidence: 'low' };
    } else if (satMid >= 1150) {
      return { gpa_lower: 2.9, gpa_upper: 3.5, confidence: 'low' };
    } else {
      return { gpa_lower: 2.5, gpa_upper: 3.2, confidence: 'low' };
    }
  }

  // Default fallback - middle range
  return { gpa_lower: 2.8, gpa_upper: 3.5, confidence: 'very_low' };
}

/**
 * Phase 1: Import scraped GPA data
 */
async function importScrapedGPA() {
  console.log('📥 PHASE 1: Importing Scraped GPA Data\n');

  const dataPath = path.join(__dirname, 'scraped_data', 'fast_gpa_data_2025-11-19T23-11-21.json');

  if (!fs.existsSync(dataPath)) {
    console.log('❌ Scraped data file not found:', dataPath);
    return { imported: 0, failed: 0 };
  }

  const scrapedData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  console.log(`Found ${scrapedData.length} schools with scraped GPA data\n`);

  let imported = 0;
  let failed = 0;
  let notFound = 0;

  for (const item of scrapedData) {
    try {
      // Find school by name
      const { data: schools, error: findError } = await supabase
        .from('schools')
        .select('id, name')
        .ilike('name', item.name)
        .limit(1);

      if (findError) throw findError;

      if (!schools || schools.length === 0) {
        notFound++;
        continue;
      }

      const school = schools[0];

      // Update GPA data
      const { error: updateError } = await supabase
        .from('schools')
        .update({
          gpa_lower: item.gpa_lower,
          gpa_upper: item.gpa_upper
        })
        .eq('id', school.id);

      if (updateError) throw updateError;

      imported++;
      if (imported % 50 === 0) {
        console.log(`✅ Imported ${imported} schools...`);
      }
    } catch (error) {
      failed++;
      console.error(`❌ Failed to import ${item.name}:`, error.message);
    }
  }

  console.log(`\n✅ Phase 1 Complete:`);
  console.log(`   - Imported: ${imported}`);
  console.log(`   - Not found: ${notFound}`);
  console.log(`   - Failed: ${failed}\n`);

  return { imported, failed, notFound };
}

/**
 * Phase 2: Estimate GPA ranges for remaining schools
 */
async function estimateRemainingGPA(dryRun = false) {
  console.log(`📊 PHASE 2: Estimating GPA Ranges for Remaining Schools${dryRun ? ' (DRY RUN)' : ''}\n`);

  // Get schools without GPA data
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate, sat_25th, sat_75th, type')
    .is('gpa_lower', null)
    .limit(2000);

  if (error) {
    console.error('❌ Error fetching schools:', error);
    return { estimated: 0, failed: 0 };
  }

  console.log(`Found ${schools.length} schools without GPA data\n`);

  // Analyze confidence distribution
  const confidenceCounts = { high: 0, medium: 0, low: 0, very_low: 0 };

  schools.forEach(school => {
    const estimate = estimateGPARange(school);
    confidenceCounts[estimate.confidence]++;
  });

  console.log('Estimation Confidence Distribution:');
  console.log(`  High confidence:      ${confidenceCounts.high} schools (have acceptance rate < 35%)`);
  console.log(`  Medium confidence:    ${confidenceCounts.medium} schools (have acceptance rate or SAT data)`);
  console.log(`  Low confidence:       ${confidenceCounts.low} schools (limited data)`);
  console.log(`  Very low confidence:  ${confidenceCounts.very_low} schools (no relevant data)\n`);

  if (dryRun) {
    console.log('🔍 Sample Estimations:\n');
    schools.slice(0, 10).forEach(school => {
      const estimate = estimateGPARange(school);
      console.log(
        `${school.name.padEnd(40)} | ` +
        `GPA: ${estimate.gpa_lower.toFixed(2)}-${estimate.gpa_upper.toFixed(2)} | ` +
        `AR: ${school.acceptance_rate?.toFixed(1) || 'N/A'}% | ` +
        `Confidence: ${estimate.confidence}`
      );
    });
    console.log('\n✅ Dry run complete. Run without --dry-run to apply estimates.');
    return { estimated: 0, failed: 0 };
  }

  // Apply estimates
  let estimated = 0;
  let failed = 0;

  for (const school of schools) {
    try {
      const estimate = estimateGPARange(school);

      const { error: updateError } = await supabase
        .from('schools')
        .update({
          gpa_lower: estimate.gpa_lower,
          gpa_upper: estimate.gpa_upper
        })
        .eq('id', school.id);

      if (updateError) throw updateError;

      estimated++;
      if (estimated % 100 === 0) {
        console.log(`✅ Estimated ${estimated} schools...`);
      }
    } catch (error) {
      failed++;
      console.error(`❌ Failed to estimate ${school.name}:`, error.message);
    }
  }

  console.log(`\n✅ Phase 2 Complete:`);
  console.log(`   - Estimated: ${estimated}`);
  console.log(`   - Failed: ${failed}\n`);

  return { estimated, failed };
}

/**
 * Main execution
 */
async function main() {
  const dryRun = process.argv.includes('--dry-run');

  console.log('🎯 GPA RANGE IMPORT & ESTIMATION TOOL\n');
  console.log('=' .repeat(60));
  console.log('\n');

  // Phase 1: Import scraped data
  const phase1Results = await importScrapedGPA();

  // Phase 2: Estimate remaining schools
  const phase2Results = await estimateRemainingGPA(dryRun);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 FINAL SUMMARY\n');
  console.log(`Phase 1 (Scraped Data):`);
  console.log(`  ✅ Imported: ${phase1Results.imported} schools`);
  console.log(`  ❓ Not found: ${phase1Results.notFound} schools`);
  console.log(`  ❌ Failed: ${phase1Results.failed} schools\n`);

  console.log(`Phase 2 (Estimated Data):`);
  console.log(`  ✅ Estimated: ${phase2Results.estimated} schools`);
  console.log(`  ❌ Failed: ${phase2Results.failed} schools\n`);

  const totalSuccess = phase1Results.imported + phase2Results.estimated;
  console.log(`🎉 Total schools with GPA data: ${totalSuccess}\n`);

  if (dryRun) {
    console.log('💡 This was a dry run. Run without --dry-run to apply changes.');
  }
}

// Run script
main().catch(console.error);
