/**
 * IPEDS SAT/ACT Data Importer
 *
 * Imports test score data from IPEDS Admissions CSV file
 *
 * Usage: node scripts/importIPEDSData.cjs path/to/adm2023.csv
 *
 * Download IPEDS file from:
 * https://nces.ed.gov/ipeds/use-the-data (Complete Data Files → ADM2023.zip)
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

/**
 * Parse CSV line (handles quoted fields with commas)
 */
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());

  return result;
}

/**
 * Parse IPEDS CSV file
 */
function parseIPEDSCSV(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n').filter(line => line.trim());

  // First line is headers
  const headers = parseCSVLine(lines[0]).map(h => h.replace(/"/g, ''));

  // Rest are data rows
  const data = lines.slice(1).map(line => {
    const values = parseCSVLine(line);
    const row = {};
    headers.forEach((header, i) => {
      let value = values[i] ? values[i].replace(/"/g, '').trim() : null;
      // Convert empty strings and '.' to null
      if (value === '' || value === '.' || value === 'NULL') value = null;
      // Convert numeric strings to numbers
      if (value && !isNaN(value)) value = parseInt(value);
      row[header] = value;
    });
    return row;
  });

  return data;
}

/**
 * Map IPEDS field names to our database field names
 */
function mapIPEDSToDatabase(ipedsRow) {
  const mapped = {
    college_scorecard_id: ipedsRow.UNITID?.toString(),
    sat_25th_math: ipedsRow.SATMT25,
    sat_75th_math: ipedsRow.SATMT75,
    sat_25th_reading: ipedsRow.SATVR25,
    sat_75th_reading: ipedsRow.SATVR75,
    act_25th: ipedsRow.ACTCM25,
    act_75th: ipedsRow.ACTCM75,
  };

  // Remove null values
  Object.keys(mapped).forEach(key => {
    if (mapped[key] === null || mapped[key] === undefined) {
      delete mapped[key];
    }
  });

  return mapped;
}

/**
 * Validate test scores
 */
function validateScores(data) {
  const valid = { ...data };

  // SAT scores should be 200-800
  ['sat_25th_math', 'sat_75th_math', 'sat_25th_reading', 'sat_75th_reading'].forEach(field => {
    if (valid[field] !== undefined && (valid[field] < 200 || valid[field] > 800)) {
      console.warn(`  ⚠️  Invalid ${field}: ${valid[field]} (should be 200-800)`);
      delete valid[field];
    }
  });

  // ACT scores should be 1-36
  ['act_25th', 'act_75th'].forEach(field => {
    if (valid[field] !== undefined && (valid[field] < 1 || valid[field] > 36)) {
      console.warn(`  ⚠️  Invalid ${field}: ${valid[field]} (should be 1-36)`);
      delete valid[field];
    }
  });

  // 25th percentile should be ≤ 75th percentile
  if (valid.sat_25th_math && valid.sat_75th_math && valid.sat_25th_math > valid.sat_75th_math) {
    console.warn(`  ⚠️  SAT Math 25th (${valid.sat_25th_math}) > 75th (${valid.sat_75th_math})`);
    delete valid.sat_25th_math;
    delete valid.sat_75th_math;
  }

  return valid;
}

/**
 * Main import function
 */
async function importData(csvPath) {
  console.log('🎓 IPEDS SAT/ACT Data Importer');
  console.log('='.repeat(80));
  console.log(`\n📁 Reading file: ${csvPath}\n`);

  if (!fs.existsSync(csvPath)) {
    console.error(`❌ Error: File not found: ${csvPath}`);
    console.error('\nDownload IPEDS data from:');
    console.error('https://nces.ed.gov/ipeds/use-the-data');
    console.error('(Complete Data Files → ADM2023.zip)');
    process.exit(1);
  }

  // Parse IPEDS CSV
  console.log('📊 Parsing IPEDS CSV...');
  const ipedsData = parseIPEDSCSV(csvPath);
  console.log(`✅ Found ${ipedsData.length} schools in IPEDS\n`);

  // Get our schools from database
  console.log('🔍 Fetching schools from database...');
  const { data: ourSchools, error } = await supabase
    .from('schools')
    .select('college_scorecard_id, name');

  if (error) {
    console.error('❌ Database error:', error);
    process.exit(1);
  }

  console.log(`✅ Found ${ourSchools.length} schools in database\n`);

  // Create lookup map
  const ipedsMap = new Map();
  ipedsData.forEach(row => {
    if (row.UNITID) {
      ipedsMap.set(row.UNITID.toString(), row);
    }
  });

  // Match and update
  console.log('🔄 Matching and updating schools...\n');
  console.log('='.repeat(80));

  const stats = {
    total: ourSchools.length,
    matched: 0,
    updated: 0,
    noMatch: 0,
    noData: 0,
    errors: 0,
  };

  for (const school of ourSchools) {
    const ipedsRow = ipedsMap.get(school.college_scorecard_id);

    if (!ipedsRow) {
      stats.noMatch++;
      continue;
    }

    stats.matched++;

    // Map and validate
    const updateData = mapIPEDSToDatabase(ipedsRow);
    delete updateData.college_scorecard_id; // Don't update ID

    if (Object.keys(updateData).length === 0) {
      stats.noData++;
      continue;
    }

    // Validate scores
    const validData = validateScores(updateData);

    if (Object.keys(validData).length === 0) {
      stats.noData++;
      continue;
    }

    // Update database
    console.log(`\n📝 ${school.name}`);
    console.log(`   ID: ${school.college_scorecard_id}`);

    Object.entries(validData).forEach(([key, value]) => {
      console.log(`   ${key}: ${value}`);
    });

    const { error: updateError } = await supabase
      .from('schools')
      .update(validData)
      .eq('college_scorecard_id', school.college_scorecard_id);

    if (updateError) {
      console.error(`   ❌ Update failed: ${updateError.message}`);
      stats.errors++;
    } else {
      console.log(`   ✅ Updated`);
      stats.updated++;
    }
  }

  // Final summary
  console.log('\n\n' + '='.repeat(80));
  console.log('📊 IMPORT SUMMARY');
  console.log('='.repeat(80));
  console.log(`Total schools in database:     ${stats.total}`);
  console.log(`Matched with IPEDS:            ${stats.matched} (${((stats.matched / stats.total) * 100).toFixed(1)}%)`);
  console.log(`Successfully updated:          ${stats.updated} (${((stats.updated / stats.total) * 100).toFixed(1)}%)`);
  console.log(`No IPEDS match found:          ${stats.noMatch}`);
  console.log(`Matched but no test scores:    ${stats.noData}`);
  console.log(`Update errors:                 ${stats.errors}`);
  console.log('='.repeat(80));

  if (stats.updated > 0) {
    console.log('\n✅ Import complete!');
    console.log('\nNext steps:');
    console.log('1. Run verification: node scripts/check_existing_sat_data.cjs');
    console.log('2. Rerun tests to check MIT scoring improvement');
  }

  process.exit(0);
}

// Main
const csvPath = process.argv[2];

if (!csvPath) {
  console.error('Usage: node scripts/importIPEDSData.cjs path/to/adm2023.csv');
  console.error('\nDownload IPEDS data from:');
  console.error('https://nces.ed.gov/ipeds/use-the-data');
  process.exit(1);
}

importData(csvPath);
