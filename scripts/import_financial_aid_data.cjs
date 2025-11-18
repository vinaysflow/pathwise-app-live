#!/usr/bin/env node
/**
 * Import Financial Aid Data
 * Imports data from all_us_colleges_financial_aid.csv into schools table
 */

const fs = require('fs');
const readline = require('readline');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Simple CSV parser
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

async function readCSV(filePath) {
  const records = [];
  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let headers = null;

  for await (const line of rl) {
    if (!headers) {
      headers = parseCSVLine(line);
      continue;
    }

    const values = parseCSVLine(line);
    const record = {};
    headers.forEach((header, index) => {
      record[header] = values[index] || '';
    });
    records.push(record);
  }

  return records;
}

async function main() {
  console.log('📊 IMPORTING FINANCIAL AID DATA');
  console.log('=' .repeat(80));

  // Read CSV
  console.log('\n📂 Reading CSV file...');
  const csvPath = '/Users/vinaytripathi/Documents/CollegeScraper/all_us_colleges_financial_aid.csv';

  if (!fs.existsSync(csvPath)) {
    console.error(`❌ File not found: ${csvPath}`);
    return;
  }

  const records = await readCSV(csvPath);
  console.log(`✅ Found ${records.length} schools in CSV`);

  // Fetch existing schools from database
  console.log('\n📂 Fetching schools from database...');
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, type, state_code');

  if (error) {
    console.error('❌ Error fetching schools:', error);
    return;
  }

  console.log(`✅ Found ${schools.length} schools in database`);

  // Create lookup map for faster matching
  const schoolMap = new Map();
  schools.forEach(school => {
    const key = school.name.toLowerCase().trim();
    schoolMap.set(key, school);
  });

  // Match and update
  console.log('\n🔄 Matching and updating schools...\n');

  let matched = 0;
  let updated = 0;
  let errors = 0;
  const unmatchedSchools = [];

  for (const csvRecord of records) {
    const csvName = csvRecord.college_name.toLowerCase().trim();
    const school = schoolMap.get(csvName);

    if (!school) {
      unmatchedSchools.push(csvRecord.college_name);
      continue;
    }

    matched++;

    // Determine if public or private
    const isPublic = school.type === 'Public';

    // Helper to parse numeric values
    const parseNum = (val) => {
      if (!val || val === '' || val === 'NULL' || val === 'PrivacySuppressed') return null;
      const num = parseFloat(val);
      return isNaN(num) ? null : num;
    };

    // Prepare update data
    const updateData = {
      // Total cost
      total_cost_of_attendance: parseNum(csvRecord.avg_cost_of_attendance),

      // Income-based net prices (choose public or private columns)
      net_price_0_30k: isPublic
        ? parseNum(csvRecord.net_price_0_30k_income_public)
        : parseNum(csvRecord.net_price_0_30k_income_private),
      net_price_30_48k: isPublic
        ? parseNum(csvRecord.net_price_30_48k_income_public)
        : parseNum(csvRecord.net_price_30_48k_income_private),
      net_price_48_75k: isPublic
        ? parseNum(csvRecord.net_price_48_75k_income_public)
        : parseNum(csvRecord.net_price_48_75k_income_private),
      net_price_75_110k: isPublic
        ? parseNum(csvRecord.net_price_75_110k_income_public)
        : parseNum(csvRecord.net_price_75_110k_income_private),
      net_price_110k_plus: isPublic
        ? parseNum(csvRecord.net_price_110k_plus_income_public)
        : parseNum(csvRecord.net_price_110k_plus_income_private),

      // Average net price (general)
      average_net_price: isPublic
        ? parseNum(csvRecord.avg_net_price_public)
        : parseNum(csvRecord.avg_net_price_private),

      // Debt
      median_debt_at_graduation: parseNum(csvRecord.median_debt_completers),

      // Earnings
      median_earnings_10yr: parseNum(csvRecord.median_earnings_10yr_after_entry),

      // Financial aid quality
      financial_aid_generosity: parseNum(csvRecord.financial_aid_generosity_score),

      // Academic quality
      instructional_expenditure_per_fte: parseNum(csvRecord.instructional_expenditure_per_fte),

      // Outcomes
      completion_rate_4yr: parseNum(csvRecord.completion_rate_4yr_150pct),
      retention_rate: parseNum(csvRecord.retention_rate_full_time),

      // Student body
      pct_students_pell_grant: parseNum(csvRecord.pct_students_pell_grant),
      pct_undergrads_federal_loan: parseNum(csvRecord.pct_undergrads_federal_loan),

      // Location
      locale: csvRecord.locale || null,
      zip_code: csvRecord.zip_code || null,

      // Location string (City, State)
      location: csvRecord.city && csvRecord.state
        ? `${csvRecord.city}, ${csvRecord.state}`
        : null,
    };

    // Filter out null values (don't overwrite existing data with nulls)
    const filteredData = {};
    Object.entries(updateData).forEach(([key, value]) => {
      if (value !== null) {
        filteredData[key] = value;
      }
    });

    // Only update if we have data to update
    if (Object.keys(filteredData).length === 0) {
      continue;
    }

    // Update database
    const { error: updateError } = await supabase
      .from('schools')
      .update(filteredData)
      .eq('id', school.id);

    if (updateError) {
      console.error(`❌ Error updating ${school.name}:`, updateError.message);
      errors++;
    } else {
      updated++;
      if (updated % 25 === 0) {
        console.log(`   ✅ Updated ${updated} schools...`);
      }
    }
  }

  // Summary
  console.log('\n\n📊 IMPORT SUMMARY');
  console.log('=' .repeat(80));
  console.log(`Total CSV records:     ${records.length}`);
  console.log(`Total DB schools:      ${schools.length}`);
  console.log(`Matched:               ${matched} (${(matched/schools.length*100).toFixed(1)}%)`);
  console.log(`Successfully updated:  ${updated}`);
  console.log(`Errors:                ${errors}`);
  console.log(`Unmatched:             ${records.length - matched}`);

  if (unmatchedSchools.length > 0 && unmatchedSchools.length < 20) {
    console.log('\n⚠️  Unmatched schools (first 20):');
    unmatchedSchools.slice(0, 20).forEach(name => {
      console.log(`   - ${name}`);
    });
  }

  // Verify a few updated records
  console.log('\n\n🔍 VERIFICATION - Sample Updated Records');
  console.log('=' .repeat(80));

  const { data: sampleSchools } = await supabase
    .from('schools')
    .select('name, median_earnings_10yr, median_debt_at_graduation, net_price_0_30k, net_price_110k_plus, financial_aid_generosity')
    .not('median_earnings_10yr', 'is', null)
    .limit(5);

  if (sampleSchools && sampleSchools.length > 0) {
    console.log('\nSample schools with updated data:\n');
    sampleSchools.forEach(school => {
      console.log(`📍 ${school.name}`);
      console.log(`   Median earnings (10yr): $${school.median_earnings_10yr?.toLocaleString() || 'N/A'}`);
      console.log(`   Median debt: $${school.median_debt_at_graduation?.toLocaleString() || 'N/A'}`);
      console.log(`   Net price ($0-30k income): $${school.net_price_0_30k?.toLocaleString() || 'N/A'}`);
      console.log(`   Net price ($110k+ income): $${school.net_price_110k_plus?.toLocaleString() || 'N/A'}`);
      console.log(`   Aid generosity: ${school.financial_aid_generosity || 'N/A'}/100`);
      console.log('');
    });
  }

  console.log('✅ IMPORT COMPLETE!\n');
}

main().catch(console.error);
