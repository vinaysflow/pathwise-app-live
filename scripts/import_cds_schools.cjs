/**
 * Import 7 Validated CDS Schools
 *
 * Imports test scores from manually validated CDS extraction
 * High-value schools: Harvard, Yale, Brown, UNC, Pitt, Claremont McKenna, Drury
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
                    process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function importCDSSchools() {
  console.log('📚 Importing 7 Validated CDS Schools');
  console.log('='.repeat(80));
  console.log();

  // Load validated data
  const dataPath = path.join(__dirname, 'data-import/data/cds_scores_clean.json');
  const schools = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

  console.log(`📊 Schools to Import: ${schools.length}`);
  console.log();

  // Measure current coverage before import
  const { data: allSchools, error: fetchError } = await supabase
    .from('schools')
    .select('sat_25th, sat_75th, act_25th, act_75th')
    .order('id');

  if (fetchError) {
    console.error('Error fetching schools:', fetchError.message);
    process.exit(1);
  }

  const beforeSAT = allSchools.filter(s => s.sat_25th && s.sat_75th).length;
  const beforeACT = allSchools.filter(s => s.act_25th && s.act_75th).length;

  console.log('📈 BEFORE IMPORT:');
  console.log(`   SAT Coverage: ${beforeSAT}/${allSchools.length} (${(beforeSAT/allSchools.length*100).toFixed(1)}%)`);
  console.log(`   ACT Coverage: ${beforeACT}/${allSchools.length} (${(beforeACT/allSchools.length*100).toFixed(1)}%)`);
  console.log();

  console.log('🔄 Importing Schools:');
  console.log('-'.repeat(80));

  let updated = 0;
  let errors = 0;

  for (const school of schools) {
    const updateData = {};

    if (school.sat_25th) updateData.sat_25th = school.sat_25th;
    if (school.sat_75th) updateData.sat_75th = school.sat_75th;
    if (school.act_25th) updateData.act_25th = school.act_25th;
    if (school.act_75th) updateData.act_75th = school.act_75th;
    if (school.acceptance_rate) updateData.acceptance_rate = school.acceptance_rate / 100; // Convert to decimal

    const { error } = await supabase
      .from('schools')
      .update(updateData)
      .eq('id', school.id);

    if (error) {
      console.error(`  ❌ ${school.name}: ${error.message}`);
      errors++;
    } else {
      const satRange = school.sat_25th ? `SAT ${school.sat_25th}-${school.sat_75th}` : '';
      const actRange = school.act_25th ? `ACT ${school.act_25th}-${school.act_75th}` : '';
      const ranges = [satRange, actRange].filter(Boolean).join(', ');
      console.log(`  ✅ ${school.name}: ${ranges}`);
      updated++;
    }
  }

  console.log();
  console.log('='.repeat(80));

  // Measure coverage after import
  const { data: allSchoolsAfter, error: fetchErrorAfter } = await supabase
    .from('schools')
    .select('sat_25th, sat_75th, act_25th, act_75th')
    .order('id');

  if (fetchErrorAfter) {
    console.error('Error fetching schools:', fetchErrorAfter.message);
    process.exit(1);
  }

  const afterSAT = allSchoolsAfter.filter(s => s.sat_25th && s.sat_75th).length;
  const afterACT = allSchoolsAfter.filter(s => s.act_25th && s.act_75th).length;

  console.log();
  console.log('📈 AFTER IMPORT:');
  console.log(`   SAT Coverage: ${afterSAT}/${allSchoolsAfter.length} (${(afterSAT/allSchoolsAfter.length*100).toFixed(1)}%)`);
  console.log(`   ACT Coverage: ${afterACT}/${allSchoolsAfter.length} (${(afterACT/allSchoolsAfter.length*100).toFixed(1)}%)`);
  console.log();

  console.log('📊 IMPORT SUMMARY:');
  console.log(`   ✅ Updated: ${updated}`);
  console.log(`   ❌ Errors: ${errors}`);
  console.log(`   SAT Improvement: +${afterSAT - beforeSAT} schools`);
  console.log(`   ACT Improvement: +${afterACT - beforeACT} schools`);
  console.log();

  if (updated === schools.length) {
    console.log('✅ IMPORT SUCCESSFUL!');
    console.log('   All 7 high-value schools imported (Harvard, Yale, Brown, etc.)');
  } else {
    console.log('⚠️  IMPORT PARTIALLY SUCCESSFUL');
    console.log(`   ${updated}/${schools.length} schools imported`);
  }

  console.log();
}

importCDSSchools()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
