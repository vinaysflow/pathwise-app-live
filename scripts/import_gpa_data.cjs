/**
 * Import GPA Data to Supabase
 *
 * Imports validated GPA data from scraper results into the schools table
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Validate GPA data
 */
function validateRecord(record) {
  const errors = [];

  if (!record.school_id) {
    errors.push('Missing school_id');
  }

  if (!record.gpa_lower || !record.gpa_upper) {
    errors.push('Missing GPA values');
  }

  if (record.gpa_lower < 0 || record.gpa_lower > 4.0) {
    errors.push(`Invalid gpa_lower: ${record.gpa_lower}`);
  }

  if (record.gpa_upper < 0 || record.gpa_upper > 4.0) {
    errors.push(`Invalid gpa_upper: ${record.gpa_upper}`);
  }

  if (record.gpa_lower > record.gpa_upper) {
    errors.push(`gpa_lower (${record.gpa_lower}) > gpa_upper (${record.gpa_upper})`);
  }

  if (record.gpa_upper - record.gpa_lower > 1.5) {
    errors.push(`Suspicious range: ${record.gpa_upper - record.gpa_lower}`);
  }

  return errors;
}

/**
 * Import records to database
 */
async function importRecords(records) {
  console.log(`\n📤 Importing ${records.length} records to Supabase...`);

  const stats = {
    total: records.length,
    imported: 0,
    failed: 0,
    skipped: 0
  };

  const errors = [];

  // Process in batches of 50
  const BATCH_SIZE = 50;

  for (let i = 0; i < records.length; i += BATCH_SIZE) {
    const batch = records.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(records.length / BATCH_SIZE);

    console.log(`\nProcessing batch ${batchNum}/${totalBatches} (${batch.length} records)...`);

    for (const record of batch) {
      try {
        // Validate record
        const validationErrors = validateRecord(record);
        if (validationErrors.length > 0) {
          console.log(`  ⚠️  ${record.name}: Validation failed`);
          validationErrors.forEach(err => console.log(`      - ${err}`));
          stats.skipped++;
          errors.push({
            school_id: record.school_id,
            name: record.name,
            errors: validationErrors
          });
          continue;
        }

        // Update school with GPA data
        const { error } = await supabase
          .from('schools')
          .update({
            gpa_25: record.gpa_lower,
            gpa_75: record.gpa_upper,
            data_source: record.source,
            last_updated: new Date().toISOString()
          })
          .eq('id', record.school_id);

        if (error) {
          console.log(`  ✗ ${record.name}: ${error.message}`);
          stats.failed++;
          errors.push({
            school_id: record.school_id,
            name: record.name,
            errors: [error.message]
          });
        } else {
          console.log(`  ✓ ${record.name}: ${record.gpa_lower} - ${record.gpa_upper}`);
          stats.imported++;
        }

      } catch (error) {
        console.log(`  ✗ ${record.name}: ${error.message}`);
        stats.failed++;
        errors.push({
          school_id: record.school_id,
          name: record.name,
          errors: [error.message]
        });
      }
    }

    // Small delay between batches
    if (i + BATCH_SIZE < records.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return { stats, errors };
}

/**
 * Verify import
 */
async function verifyImport() {
  console.log('\n🔍 Verifying import...\n');

  try {
    // Count schools with GPA data
    const { count: totalCount } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true });

    const { count: withGPA } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .or('gpa_25.not.is.null,gpa_75.not.is.null');

    const coverage = ((withGPA / totalCount) * 100).toFixed(1);

    console.log('📊 Coverage After Import:');
    console.log(`  Total schools: ${totalCount}`);
    console.log(`  With GPA data: ${withGPA} (${coverage}%)`);
    console.log(`  Missing GPA: ${totalCount - withGPA} (${(100 - parseFloat(coverage)).toFixed(1)}%)`);

    // Sample some imported data
    const { data: samples } = await supabase
      .from('schools')
      .select('name, gpa_25, gpa_75, data_source')
      .not('gpa_25', 'is', null)
      .limit(5);

    console.log('\n📝 Sample Imported Data:');
    samples.forEach(s => {
      console.log(`  ${s.name}: ${s.gpa_25} - ${s.gpa_75} (${s.data_source})`);
    });

    return {
      totalCount,
      withGPA,
      coverage: parseFloat(coverage)
    };

  } catch (error) {
    console.error('❌ Error verifying import:', error.message);
    return null;
  }
}

/**
 * Main import function
 */
async function main() {
  console.log('🚀 GPA Data Import to Supabase\n');
  console.log('='.repeat(60));

  // Find the most recent scraper results
  const scrapedDir = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data';

  if (!fs.existsSync(scrapedDir)) {
    console.error('❌ Scraped data directory not found');
    console.error('   Run the scraper first');
    process.exit(1);
  }

  // Get all gpa_data files (including fast_gpa_data)
  const files = fs.readdirSync(scrapedDir)
    .filter(f => (f.startsWith('gpa_data_') || f.startsWith('fast_gpa_data_')) && f.endsWith('.json'))
    .map(f => ({
      name: f,
      path: path.join(scrapedDir, f),
      mtime: fs.statSync(path.join(scrapedDir, f)).mtime
    }))
    .sort((a, b) => b.mtime - a.mtime);

  if (files.length === 0) {
    console.error('❌ No GPA data files found');
    console.error('   Run the scraper first');
    process.exit(1);
  }

  // Use most recent file
  const dataFile = files[0];
  console.log(`📁 Using data file: ${dataFile.name}`);
  console.log(`   Created: ${dataFile.mtime.toISOString()}`);

  // Load data
  const records = JSON.parse(fs.readFileSync(dataFile.path, 'utf8'));
  console.log(`   Records: ${records.length}`);
  console.log('='.repeat(60));

  // Import records
  const { stats, errors } = await importRecords(records);

  // Print results
  console.log('\n' + '='.repeat(60));
  console.log('📊 Import Results:');
  console.log('='.repeat(60));
  console.log(`Total records: ${stats.total}`);
  console.log(`Imported: ${stats.imported} (${((stats.imported/stats.total)*100).toFixed(1)}%)`);
  console.log(`Skipped: ${stats.skipped}`);
  console.log(`Failed: ${stats.failed}`);

  // Save errors if any
  if (errors.length > 0) {
    const errorsPath = path.join(scrapedDir, 'import_errors.json');
    fs.writeFileSync(errorsPath, JSON.stringify(errors, null, 2));
    console.log(`\n⚠️  ${errors.length} errors saved to: ${errorsPath}`);
  }

  // Verify import
  const verification = await verifyImport();

  console.log('\n' + '='.repeat(60));
  console.log('✅ Import Complete!');
  console.log('='.repeat(60));

  if (verification) {
    console.log(`\n🎯 Achievement: ${verification.coverage}% GPA coverage`);

    if (verification.coverage >= 40) {
      console.log('   🌟 TARGET MET: 40%+ coverage achieved!');
    } else {
      console.log(`   ⚠️  Below target: Need ${(40 - verification.coverage).toFixed(1)}% more`);
    }
  }
}

main().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
