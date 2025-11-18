#!/usr/bin/env node
const fs = require('fs');
const readline = require('readline');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

function parseCSVLine(line) {
  const result = []; let current = ''; let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') { inQuotes = !inQuotes; }
    else if (char === ',' && !inQuotes) { result.push(current.trim()); current = ''; }
    else { current += char; }
  }
  result.push(current.trim()); return result;
}

async function readCSV(filePath) {
  const records = []; const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });
  let headers = null;
  for await (const line of rl) {
    if (!headers) { headers = parseCSVLine(line); continue; }
    const values = parseCSVLine(line); const record = {};
    headers.forEach((header, index) => { record[header] = values[index] || ''; });
    records.push(record);
  }
  return records;
}

const NOTABLE = [
  'Harvard University', 'Yale University', 'Princeton University', 'Stanford University',
  'Massachusetts Institute of Technology', 'Columbia University', 'University of Pennsylvania',
  'Brown University', 'Dartmouth College', 'Cornell University', 'Duke University',
  'Northwestern University', 'Johns Hopkins University', 'University of Chicago',
  'California Institute of Technology', 'Vanderbilt University', 'Rice University',
  'University of California-Berkeley', 'University of California-Los Angeles',
  'University of Michigan-Ann Arbor', 'University of Virginia-Main Campus',
];

(async () => {
  console.log('🔍 CHECKING NOTABLE SCHOOLS\n');
  const records = await readCSV('/Users/vinaytripathi/Documents/CollegeScraper/all_us_colleges_financial_aid.csv');
  const { data: dbSchools } = await supabase.from('schools').select('name');
  const dbNames = new Set(dbSchools.map(s => s.name.toLowerCase().trim()));
  const present = [], missing = [];
  for (const school of NOTABLE) {
    (dbNames.has(school.toLowerCase().trim()) ? present : missing).push(school);
  }
  console.log(`✅ PRESENT (${present.length}/${NOTABLE.length}):`);
  present.forEach(n => console.log(`   ✓ ${n}`));
  console.log(`\n❌ MISSING (${missing.length}/${NOTABLE.length}):`);
  missing.forEach(n => console.log(`   ✗ ${n}`));
  console.log(`\n📊 COVERAGE: ${(present.length/NOTABLE.length*100).toFixed(1)}%\n`);
})().catch(console.error);
