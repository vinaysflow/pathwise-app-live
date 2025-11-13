/**
 * Insert schools from SQL file into Supabase
 *
 * Parses the generated SQL file and inserts schools via Supabase client
 */

const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env');
  console.error('   Need: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function main() {
  console.log('🎓 Inserting Schools to Supabase');
  console.log('================================\n');

  // Read and parse SQL file
  console.log('📄 Reading SQL file...');
  const sql = fs.readFileSync('load_real_schools.sql', 'utf8');

  // Extract VALUES section
  const valuesMatch = sql.match(/VALUES\s+([\s\S]+?)ON CONFLICT/);
  if (!valuesMatch) {
    console.error('❌ Could not parse SQL VALUES');
    process.exit(1);
  }

  const valuesSection = valuesMatch[1];

  // Parse each school row
  console.log('🔍 Parsing school data...');
  const schools = [];
  const rows = valuesSection.split(/\),\s*\(/);

  for (let i = 0; i < rows.length; i++) {
    let row = rows[i].trim();
    row = row.replace(/^\(/, '').replace(/\)$/, '');

    // Split by comma, but handle strings with commas inside quotes
    const values = [];
    let current = '';
    let inQuote = false;

    for (let j = 0; j < row.length; j++) {
      const char = row[j];

      if (char === "'" && (j === 0 || row[j-1] !== "\\")) {
        inQuote = !inQuote;
      }

      if (char === ',' && !inQuote) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());

    // Helper to parse value
    const parseValue = (val) => {
      val = val.trim();
      if (val === 'NULL') return null;
      if (val.startsWith("'") && val.endsWith("'")) {
        return val.slice(1, -1).replace(/''/g, "'");
      }
      if (!isNaN(val) && val !== '') return Number(val);
      return val;
    };

    // Map to school object
    const school = {
      id: parseValue(values[0]),
      college_scorecard_id: parseValue(values[1]),
      name: parseValue(values[2]),
      city: parseValue(values[3]),
      state: parseValue(values[4]),
      state_code: parseValue(values[5]),
      type: parseValue(values[6]),
      acceptance_rate: parseValue(values[7]),
      sat_25th: parseValue(values[8]),
      sat_75th: parseValue(values[9]),
      act_25th: parseValue(values[10]),
      act_75th: parseValue(values[11]),
      gpa_25: parseValue(values[12]),
      gpa_75: parseValue(values[13]),
      enrollment: parseValue(values[14]),
      tuition_in_state: parseValue(values[15]),
      tuition_out_of_state: parseValue(values[16]),
      avg_net_price: parseValue(values[17]),
      website: parseValue(values[18]),
    };

    schools.push(school);
  }

  console.log(`✅ Parsed ${schools.length} schools\n`);

  // Delete existing schools first
  console.log('🗑️  Deleting old schools...');
  const { error: deleteError } = await supabase
    .from('schools')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

  if (deleteError) {
    console.error('❌ Error deleting schools:', deleteError);
  } else {
    console.log('✅ Old schools deleted\n');
  }

  // Insert in batches (Supabase has a limit)
  console.log('📥 Inserting schools in batches...');
  const batchSize = 50;
  let inserted = 0;
  let errors = 0;

  for (let i = 0; i < schools.length; i += batchSize) {
    const batch = schools.slice(i, i + batchSize);

    const { data, error } = await supabase
      .from('schools')
      .insert(batch)
      .select();

    if (error) {
      console.error(`❌ Batch ${Math.floor(i / batchSize) + 1} error:`, error.message);
      errors += batch.length;
    } else {
      inserted += batch.length;
      process.stdout.write(`   ✅ Inserted ${inserted}/${schools.length} schools\r`);
    }
  }

  console.log(`\n\n📊 Summary:`);
  console.log(`   ✅ Successfully inserted: ${inserted} schools`);
  if (errors > 0) {
    console.log(`   ❌ Failed to insert: ${errors} schools`);
  }

  // Verify count
  const { count, error: countError } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true });

  if (!countError) {
    console.log(`   📦 Total schools in database: ${count}`);
  }

  console.log('\n🎉 Done!\n');
}

main().catch(console.error);
