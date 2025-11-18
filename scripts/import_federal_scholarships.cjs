#!/usr/bin/env node
/**
 * Import Federal Aid Programs
 * Surgical import of 8 federal programs from CSV
 */

const fs = require('fs');
const readline = require('readline');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') { inQuotes = !inQuotes; }
    else if (char === ',' && !inQuotes) { result.push(current.trim()); current = ''; }
    else { current += char; }
  }
  result.push(current.trim());
  return result;
}

async function readCSV(filePath) {
  const records = [];
  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });
  let headers = null;
  for await (const line of rl) {
    if (!headers) { headers = parseCSVLine(line); continue; }
    const values = parseCSVLine(line);
    const record = {};
    headers.forEach((header, index) => { record[header] = values[index] || ''; });
    records.push(record);
  }
  return records;
}

async function main() {
  console.log('🎓 IMPORTING FEDERAL AID PROGRAMS');
  console.log('='.repeat(80));

  // Read federal aid CSV
  const csvPath = '/Users/vinaytripathi/Documents/CollegeScraper/federal_aid_programs.csv';
  const records = await readCSV(csvPath);

  console.log(`\n📂 Found ${records.length} federal programs in CSV\n`);

  // Check for existing federal scholarships
  const { data: existing } = await supabase
    .from('scholarships')
    .select('name')
    .eq('scholarship_type', 'federal');

  const existingNames = new Set(existing?.map(s => s.name) || []);
  console.log(`Existing federal scholarships: ${existingNames.size}`);

  let imported = 0;
  let skipped = 0;
  let errors = 0;

  for (const record of records) {
    const scholarshipName = record.program_name;

    // Skip if already exists
    if (existingNames.has(scholarshipName)) {
      console.log(`⏭️  Skipping ${scholarshipName} (already exists)`);
      skipped++;
      continue;
    }

    // Map CSV fields to scholarship table fields
    const scholarshipData = {
      name: scholarshipName,
      scholarship_type: 'federal',
      amount_min: parseInt(record.min_amount) || null,
      amount_max: parseInt(record.max_amount) || null,
      description: `${record.type} - ${record.eligibility}`,
      eligibility_criteria: record.eligibility,
      renewable: record.renewable?.includes('Yes') ? true : false,
      application_url: record.website,
      requirements: {
        application: record.application,
        need_based: record.need_based === 'Yes',
        merit_based: record.merit_based === 'Yes' || record.merit_based === 'Partial',
      },
      categories: ['federal', 'financial-aid'],
    };

    // Insert into database
    const { error } = await supabase
      .from('scholarships')
      .insert(scholarshipData);

    if (error) {
      console.error(`❌ Error importing ${scholarshipName}:`, error.message);
      errors++;
    } else {
      console.log(`✅ Imported: ${scholarshipName}`);
      imported++;
    }
  }

  // Summary
  console.log('\n\n📊 IMPORT SUMMARY');
  console.log('='.repeat(80));
  console.log(`Total programs:   ${records.length}`);
  console.log(`Imported:         ${imported}`);
  console.log(`Skipped:          ${skipped}`);
  console.log(`Errors:           ${errors}`);

  // Verify
  const { count: finalCount } = await supabase
    .from('scholarships')
    .select('*', { count: 'exact' })
    .eq('scholarship_type', 'federal');

  console.log(`\n✅ Total federal scholarships in database: ${finalCount}`);

  if (finalCount >= 8) {
    console.log('✅ SUCCESS: All federal programs imported!\n');
  } else {
    console.log(`⚠️  WARNING: Expected 8+ federal programs, found ${finalCount}\n`);
  }
}

main().catch(console.error);
