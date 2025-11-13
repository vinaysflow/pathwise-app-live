/**
 * Check what SAT/ACT data currently exists in the database
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function checkData() {
  console.log('🔍 Checking existing SAT/ACT data in database\n');
  console.log('='.repeat(80));

  // Get a few well-known schools
  const { data: schools } = await supabase
    .from('schools')
    .select(`
      name,
      sat_lower,
      sat_upper,
      sat_25th,
      sat_75th,
      sat_25th_math,
      sat_75th_math,
      sat_25th_reading,
      sat_75th_reading,
      act_25th,
      act_75th,
      gpa_25,
      gpa_75,
      acceptance_rate
    `)
    .in('name', ['Massachusetts Institute of Technology', 'Stanford University', 'Harvard University', 'California Institute of Technology'])
    .order('name');

  if (!schools || schools.length === 0) {
    console.log('❌ No schools found');
    process.exit(1);
  }

  schools.forEach(school => {
    console.log(`\n📚 ${school.name}`);
    console.log('─'.repeat(80));
    console.log(`  Acceptance Rate:     ${school.acceptance_rate ?? 'NULL'}`);
    console.log(`  SAT Lower (old):     ${school.sat_lower ?? 'NULL'}`);
    console.log(`  SAT Upper (old):     ${school.sat_upper ?? 'NULL'}`);
    console.log(`  SAT 25th (combined): ${school.sat_25th ?? 'NULL'}`);
    console.log(`  SAT 75th (combined): ${school.sat_75th ?? 'NULL'}`);
    console.log(`  SAT Math 25th:       ${school.sat_25th_math ?? 'NULL'}`);
    console.log(`  SAT Math 75th:       ${school.sat_75th_math ?? 'NULL'}`);
    console.log(`  SAT Reading 25th:    ${school.sat_25th_reading ?? 'NULL'}`);
    console.log(`  SAT Reading 75th:    ${school.sat_75th_reading ?? 'NULL'}`);
    console.log(`  ACT 25th:            ${school.act_25th ?? 'NULL'}`);
    console.log(`  ACT 75th:            ${school.act_75th ?? 'NULL'}`);
    console.log(`  GPA 25:              ${school.gpa_25 ?? 'NULL'}`);
    console.log(`  GPA 75:              ${school.gpa_75 ?? 'NULL'}`);
  });

  // Count how many schools have each field
  console.log('\n' + '='.repeat(80));
  console.log('📊 DATA COVERAGE ACROSS ALL SCHOOLS');
  console.log('='.repeat(80));

  const { data: allSchools } = await supabase
    .from('schools')
    .select(`
      sat_lower,
      sat_upper,
      sat_25th,
      sat_75th,
      sat_25th_math,
      sat_75th_math,
      sat_25th_reading,
      sat_75th_reading,
      act_25th,
      act_75th
    `);

  const total = allSchools.length;
  const fields = {
    'sat_lower': allSchools.filter(s => s.sat_lower !== null).length,
    'sat_upper': allSchools.filter(s => s.sat_upper !== null).length,
    'sat_25th': allSchools.filter(s => s.sat_25th !== null).length,
    'sat_75th': allSchools.filter(s => s.sat_75th !== null).length,
    'sat_25th_math': allSchools.filter(s => s.sat_25th_math !== null).length,
    'sat_75th_math': allSchools.filter(s => s.sat_75th_math !== null).length,
    'sat_25th_reading': allSchools.filter(s => s.sat_25th_reading !== null).length,
    'sat_75th_reading': allSchools.filter(s => s.sat_75th_reading !== null).length,
    'act_25th': allSchools.filter(s => s.act_25th !== null).length,
    'act_75th': allSchools.filter(s => s.act_75th !== null).length,
  };

  console.log(`\nTotal schools: ${total}\n`);

  Object.entries(fields).forEach(([field, count]) => {
    const pct = ((count / total) * 100).toFixed(1);
    const icon = count > 0 ? '✅' : '❌';
    console.log(`${icon} ${field.padEnd(25)} ${count.toString().padStart(3)}/${total} (${pct}%)`);
  });

  console.log('\n' + '='.repeat(80));
  console.log('💡 CONCLUSION:');
  console.log('='.repeat(80));

  const hasOldFormat = fields.sat_lower > 0 || fields.sat_upper > 0;
  const hasCombined = fields.sat_25th > 0 || fields.sat_75th > 0;
  const hasPercentiles = fields.sat_25th_math > 0 || fields.sat_25th_reading > 0;

  if (hasOldFormat) {
    console.log('✅ Old SAT format (sat_lower/sat_upper) has data');
    console.log('   → Can calculate combined scores from this');
  }
  if (hasCombined) {
    console.log('✅ Combined SAT scores (sat_25th/sat_75th) have data');
    console.log('   → Can use these directly');
  }
  if (hasPercentiles) {
    console.log('✅ SAT percentile breakdown has data');
    console.log('   → Math and Reading separate');
  }
  if (!hasOldFormat && !hasCombined && !hasPercentiles) {
    console.log('❌ NO SAT DATA AVAILABLE');
    console.log('   → Need alternative data source');
  }

  process.exit(0);
}

checkData();
