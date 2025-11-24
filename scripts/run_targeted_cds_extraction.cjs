/**
 * Targeted CDS Extraction - Focus on Well-Known Universities
 *
 * Tests extraction on schools likely to publish CDS files (major universities)
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const CDSScraper = require('./data-import/scrapers/cdsScraper.cjs');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Well-known universities likely to have CDS files
const targetSchools = [
  'Stanford University',
  'Princeton University',
  'Columbia University',
  'Duke University',
  'Northwestern University',
  'Cornell University',
  'University of Pennsylvania',
  'Brown University',
  'Dartmouth College',
  'University of Chicago',
  'Johns Hopkins University',
  'Rice University',
  'Vanderbilt University',
  'University of Notre Dame',
  'Washington University in St Louis',
  'Emory University',
  'University of California-Berkeley',
  'University of California-Los Angeles',
  'University of Michigan-Ann Arbor',
  'University of Virginia-Main Campus'
];

async function runTargetedExtraction() {
  console.log('🎯 Targeted CDS Extraction (Major Universities)');
  console.log('='.repeat(80));
  console.log();

  // Fetch these specific schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate, sat_25th, sat_75th, act_25th, act_75th, enrollment, website')
    .in('name', targetSchools);

  if (error) {
    console.error('Error fetching schools:', error.message);
    process.exit(1);
  }

  console.log(`📋 Found ${schools.length} schools in database:`);
  schools.forEach((s, idx) => {
    const hasScores = s.sat_25th !== null || s.act_25th !== null;
    const icon = hasScores ? '✅' : '❌';
    console.log(`  ${icon} ${(idx + 1).toString().padStart(2)}. ${s.name} ${hasScores ? '(has scores)' : '(MISSING)'}`);
  });
  console.log();

  // Initialize scraper with manual CDS mapping
  const scraper = new CDSScraper({
    timeout: 15000,
    maxRetries: 2
  });

  console.log('🔍 Starting extraction...');
  console.log();

  const results = [];
  let successCount = 0;
  let foundCDSCount = 0;
  let extractedSATCount = 0;
  let extractedACTCount = 0;
  let alreadyHadScores = 0;

  for (let i = 0; i < schools.length; i++) {
    const school = schools[i];
    const num = (i + 1).toString().padStart(2);

    // Check if already has scores
    const hasScores = school.sat_25th !== null || school.act_25th !== null;
    if (hasScores) {
      alreadyHadScores++;
      console.log(`  [${num}/${schools.length}] ${school.name}... ⏭️  Already has scores`);
      continue;
    }

    process.stdout.write(`  [${num}/${schools.length}] ${school.name}... `);

    try {
      const result = await scraper.scrapeSchool(school);
      results.push(result);

      if (result.cds_found) {
        foundCDSCount++;

        if (result.cds_data) {
          const hasSAT = result.cds_data.sat_25th !== null || result.cds_data.sat_75th !== null;
          const hasACT = result.cds_data.act_25th !== null || result.cds_data.act_75th !== null;

          if (hasSAT || hasACT) {
            successCount++;
            if (hasSAT) extractedSATCount++;
            if (hasACT) extractedACTCount++;
            console.log('✅ SUCCESS');
          } else {
            console.log('⚠️  CDS found but no scores extracted');
          }
        } else {
          console.log('⚠️  CDS found but parsing failed');
        }
      } else {
        console.log('❌ CDS not found');
      }

      // Rate limiting
      await sleep(2000);
    } catch (error) {
      console.log(`❌ ERROR: ${error.message}`);
      results.push({
        ...school,
        cds_found: false,
        cds_error: error.message
      });
    }
  }

  console.log();
  console.log('='.repeat(80));
  console.log('📊 Targeted Extraction Results');
  console.log('='.repeat(80));
  console.log();

  const attemptedCount = schools.length - alreadyHadScores;

  console.log('Success Metrics:');
  console.log(`  Schools Tested:        ${attemptedCount}`);
  console.log(`  Already Had Scores:    ${alreadyHadScores}`);
  console.log(`  CDS Files Found:       ${foundCDSCount} / ${attemptedCount} (${attemptedCount > 0 ? (foundCDSCount / attemptedCount * 100).toFixed(1) : 0}%)`);
  console.log(`  Data Successfully Extracted: ${successCount} / ${attemptedCount} (${attemptedCount > 0 ? (successCount / attemptedCount * 100).toFixed(1) : 0}%)`);
  console.log(`  Schools with SAT Scores:     ${extractedSATCount}`);
  console.log(`  Schools with ACT Scores:     ${extractedACTCount}`);
  console.log();

  // Show successful extractions
  if (successCount > 0) {
    console.log('✅ Successful Extractions:');
    console.log('-'.repeat(80));
    results
      .filter(r => r.cds_data && (r.cds_data.sat_25th !== null || r.cds_data.act_25th !== null))
      .forEach(r => {
        console.log(`  📚 ${r.name}`);
        if (r.cds_data.acceptance_rate) {
          console.log(`     Acceptance Rate: ${r.cds_data.acceptance_rate}%`);
        }
        if (r.cds_data.sat_25th && r.cds_data.sat_75th) {
          console.log(`     SAT: ${r.cds_data.sat_25th} - ${r.cds_data.sat_75th}`);
        }
        if (r.cds_data.act_25th && r.cds_data.act_75th) {
          console.log(`     ACT: ${r.cds_data.act_25th} - ${r.cds_data.act_75th}`);
        }
        if (r.cds_data.total_enrollment) {
          console.log(`     Enrollment: ${r.cds_data.total_enrollment.toLocaleString()}`);
        }
        console.log(`     CDS URL: ${r.cds_url}`);
        console.log();
      });
  }

  // Save results
  const outputPath = path.join(__dirname, '../data/cds_targeted_results.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  console.log(`💾 Results saved to: ${outputPath}`);
  console.log();

  console.log('='.repeat(80));
  console.log('✅ Targeted extraction complete!');
  console.log();
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

runTargetedExtraction()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('\n❌ Fatal error:', error);
    process.exit(1);
  });
