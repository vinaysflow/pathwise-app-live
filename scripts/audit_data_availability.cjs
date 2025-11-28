/**
 * Complete Data Availability Audit
 *
 * Shows exactly what data we have vs what matching algorithm expects
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function auditDataAvailability() {
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║             COMPLETE DATA AVAILABILITY AUDIT                   ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  // Get schema info - check what fields actually exist
  const { data: sample, error } = await supabase
    .from('schools')
    .select('*')
    .limit(1)
    .single();

  if (error || !sample) {
    console.error('❌ Error fetching sample:', error?.message);
    return;
  }

  console.log('📋 AVAILABLE FIELDS IN SCHOOLS TABLE:\n');
  const allFields = Object.keys(sample).sort();

  // Categorize fields
  const categories = {
    'Basic Info': ['id', 'name', 'state_code', 'state_name', 'city', 'school_type', 'website'],
    'Academic Data': ['sat_25th', 'sat_75th', 'gpa_lower', 'gpa_upper', 'gpa_25', 'gpa_75', 'acceptance_rate'],
    'Inferred Data': ['sat_25th_inferred', 'sat_75th_inferred', 'gpa_25_inferred', 'gpa_75_inferred', 'gpa_lower_inferred', 'gpa_upper_inferred', 'inference_confidence', 'inference_source'],
    'Program Data': ['strengths', 'programs_offered', 'majors'],
    'Cost Data': ['tuition_in_state', 'tuition_out_of_state', 'room_board', 'books_supplies', 'other_expenses'],
    'Enrollment': ['undergrad_enrollment', 'total_enrollment', 'size'],
    'Outcomes': ['median_earnings', 'employment_rate', 'retention_rate', 'graduation_rate'],
    'Other': []
  };

  // Show what fields exist
  for (const [category, fields] of Object.entries(categories)) {
    const existing = fields.filter(f => allFields.includes(f));
    const missing = fields.filter(f => !allFields.includes(f));

    if (existing.length > 0 || category === 'Other') {
      console.log(`${category}:`);
      if (category === 'Other') {
        const uncategorized = allFields.filter(f =>
          !Object.values(categories).flat().includes(f)
        );
        uncategorized.forEach(f => console.log(`  ✅ ${f}`));
      } else {
        existing.forEach(f => console.log(`  ✅ ${f}`));
        missing.forEach(f => console.log(`  ❌ ${f} (not in table)`));
      }
      console.log('');
    }
  }

  // Now check data coverage for CA schools
  console.log('━'.repeat(70));
  console.log('📊 DATA COVERAGE FOR CA SCHOOLS\n');

  const { data: caSchools } = await supabase
    .from('schools')
    .select('*')
    .eq('state_code', 'CA');

  if (!caSchools) {
    console.error('❌ Could not fetch CA schools');
    return;
  }

  console.log(`Total CA Schools: ${caSchools.length}\n`);

  // Check coverage for critical matching fields
  const criticalFields = {
    // Academic fit
    'SAT Range': { fields: ['sat_25th', 'sat_75th'], inferred: ['sat_25th_inferred', 'sat_75th_inferred'] },
    'GPA Range': { fields: ['gpa_lower', 'gpa_upper', 'gpa_25', 'gpa_75'], inferred: ['gpa_25_inferred', 'gpa_75_inferred', 'gpa_lower_inferred', 'gpa_upper_inferred'] },
    'Acceptance Rate': { fields: ['acceptance_rate'], inferred: [] },

    // Program fit
    'Strengths/Programs': { fields: ['strengths'], inferred: [] },

    // Financial fit
    'Tuition': { fields: ['tuition_in_state', 'tuition_out_of_state'], inferred: [] },
    'Total Cost': { fields: ['room_board', 'books_supplies'], inferred: [] },

    // Other
    'School Type': { fields: ['school_type'], inferred: [] },
    'Enrollment': { fields: ['undergrad_enrollment'], inferred: [] },
  };

  for (const [name, config] of Object.entries(criticalFields)) {
    console.log(`${name}:`);

    // Check real data
    let withRealData = 0;
    config.fields.forEach(field => {
      const count = caSchools.filter(s => s[field] != null && s[field] !== '').length;
      const pct = ((count / caSchools.length) * 100).toFixed(1);
      withRealData = Math.max(withRealData, count);
      console.log(`  Real (${field}): ${count}/${caSchools.length} (${pct}%)`);
    });

    // Check inferred data
    if (config.inferred.length > 0) {
      let withInferredData = 0;
      config.inferred.forEach(field => {
        const count = caSchools.filter(s => s[field] != null && s[field] !== '').length;
        const pct = ((count / caSchools.length) * 100).toFixed(1);
        withInferredData = Math.max(withInferredData, count);
        console.log(`  Inferred (${field}): ${count}/${caSchools.length} (${pct}%)`);
      });

      // Combined coverage
      const combinedCount = caSchools.filter(s => {
        const hasReal = config.fields.some(f => s[f] != null && s[f] !== '');
        const hasInferred = config.inferred.some(f => s[f] != null && s[f] !== '');
        return hasReal || hasInferred;
      }).length;
      const combinedPct = ((combinedCount / caSchools.length) * 100).toFixed(1);
      console.log(`  📊 COMBINED: ${combinedCount}/${caSchools.length} (${combinedPct}%)`);
    }

    console.log('');
  }

  // Show critical issue: what matching expects vs what we have
  console.log('━'.repeat(70));
  console.log('⚠️  MATCHING ALGORITHM vs DATA REALITY\n');

  console.log('What Matching Expects:');
  console.log('  1. academicFit: student.gpa vs school.gpa_lower/gpa_upper');
  console.log('  2. academicFit: student.satScore vs school.sat_25th/sat_75th');
  console.log('  3. programFit: student.major vs school.strengths');
  console.log('  4. financialFit: student.budget vs school.tuition_in_state');
  console.log('  5. campusFit: student.preferences vs school.type/size');
  console.log('');

  console.log('What We Actually Have:');

  // GPA coverage
  const gpaReal = caSchools.filter(s => s.gpa_lower != null || s.gpa_25 != null).length;
  const gpaInferred = caSchools.filter(s => s.gpa_lower_inferred != null || s.gpa_25_inferred != null).length;
  const gpaCombined = caSchools.filter(s =>
    s.gpa_lower != null || s.gpa_25 != null ||
    s.gpa_lower_inferred != null || s.gpa_25_inferred != null
  ).length;
  console.log(`  1. GPA: ${gpaReal} real + ${gpaInferred} inferred = ${gpaCombined}/203 (${(gpaCombined/203*100).toFixed(1)}%)`);

  // SAT coverage
  const satReal = caSchools.filter(s => s.sat_25th != null).length;
  const satInferred = caSchools.filter(s => s.sat_25th_inferred != null).length;
  const satCombined = caSchools.filter(s => s.sat_25th != null || s.sat_25th_inferred != null).length;
  console.log(`  2. SAT: ${satReal} real + ${satInferred} inferred = ${satCombined}/203 (${(satCombined/203*100).toFixed(1)}%)`);

  // Strengths coverage
  const strengthsCount = caSchools.filter(s => s.strengths && s.strengths.length > 0).length;
  console.log(`  3. Strengths: ${strengthsCount}/203 (${(strengthsCount/203*100).toFixed(1)}%) ⚠️ CRITICAL GAP`);

  // Tuition coverage
  const tuitionCount = caSchools.filter(s => s.tuition_in_state != null).length;
  console.log(`  4. Tuition: ${tuitionCount}/203 (${(tuitionCount/203*100).toFixed(1)}%)`);

  // School type coverage
  const typeCount = caSchools.filter(s => s.school_type != null).length;
  console.log(`  5. School Type: ${typeCount}/203 (${(typeCount/203*100).toFixed(1)}%)`);

  console.log('\n━'.repeat(70));
  console.log('💡 KEY INSIGHTS\n');

  console.log('✅ GOOD:');
  if (gpaCombined > 150) console.log('  - GPA data (real + inferred) covers most schools');
  if (satCombined > 150) console.log('  - SAT data (real + inferred) covers most schools');
  if (tuitionCount > 150) console.log('  - Cost data available for most schools');

  console.log('\n❌ PROBLEMS:');
  if (strengthsCount < 100) console.log(`  - Strengths data only for ${strengthsCount}/203 schools (${(strengthsCount/203*100).toFixed(0)}%)`);
  console.log('  - Matching will filter out 83% of schools for major mismatch');
  console.log('  - User sees only 35 schools instead of 200+');

  console.log('\n🔧 SOLUTIONS:');
  console.log('  Option 1: Use inference for strengths too');
  console.log('  Option 2: Make strengths optional in matching');
  console.log('  Option 3: Use school name/type to infer programs');
  console.log('  Option 4: Scrape strengths from college websites');

  console.log('\n━'.repeat(70));
}

auditDataAvailability().catch(console.error);
