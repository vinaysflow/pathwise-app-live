/**
 * Sample CDS Extraction - Test on 20 High-Priority Schools
 *
 * Tests the improved extractor on a small sample before full production run.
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

async function runSampleExtraction() {
  console.log('🧪 Sample CDS Extraction (20 Schools)');
  console.log('='.repeat(80));
  console.log();

  // Fetch high-priority schools (missing both SAT and ACT)
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate, sat_25th, sat_75th, act_25th, act_75th, enrollment, website')
    .is('sat_25th', null)
    .is('act_25th', null)
    .order('name')
    .limit(20);

  if (error) {
    console.error('Error fetching schools:', error.message);
    process.exit(1);
  }

  console.log(`📋 Testing on ${schools.length} schools:`);
  schools.forEach((s, idx) => {
    console.log(`  ${(idx + 1).toString().padStart(2)}. ${s.name}`);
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

  for (let i = 0; i < schools.length; i++) {
    const school = schools[i];
    const num = (i + 1).toString().padStart(2);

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
  console.log('📊 Sample Extraction Results');
  console.log('='.repeat(80));
  console.log();

  console.log('Success Metrics:');
  console.log(`  CDS Files Found:       ${foundCDSCount} / ${schools.length} (${(foundCDSCount / schools.length * 100).toFixed(1)}%)`);
  console.log(`  Data Successfully Extracted: ${successCount} / ${schools.length} (${(successCount / schools.length * 100).toFixed(1)}%)`);
  console.log(`  Schools with SAT Scores:     ${extractedSATCount}`);
  console.log(`  Schools with ACT Scores:     ${extractedACTCount}`);
  console.log();

  // Show successful extractions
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
    });
  console.log();

  // Save results
  const outputPath = path.join(__dirname, '../data/cds_sample_results.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  console.log(`💾 Results saved to: ${outputPath}`);
  console.log();

  // Projection for full extraction
  if (successCount > 0) {
    const successRate = successCount / schools.length;
    const totalMissing = 566; // From previous analysis
    const projectedSuccess = Math.floor(totalMissing * successRate);

    console.log('🎯 Projection for Full Extraction (566 schools):');
    console.log('-'.repeat(80));
    console.log(`  Expected Success Rate: ${(successRate * 100).toFixed(1)}%`);
    console.log(`  Projected Schools with New Data: ~${projectedSuccess} schools`);
    console.log(`  Current SAT Coverage: 412 schools (41.2%)`);
    console.log(`  Projected SAT Coverage: ~${412 + projectedSuccess} schools (~${((412 + projectedSuccess) / 1000 * 100).toFixed(1)}%)`);
    console.log();
  }

  console.log('='.repeat(80));
  console.log('✅ Sample extraction complete!');
  console.log();
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

runSampleExtraction()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('\n❌ Fatal error:', error);
    process.exit(1);
  });
