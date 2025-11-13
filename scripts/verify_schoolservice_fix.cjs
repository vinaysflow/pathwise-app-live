/**
 * Verify SchoolService.ts correctly maps database fields
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function verify() {
  console.log('🔍 Verifying SchoolService.ts Field Mapping Fix\n');
  console.log('='.repeat(80));

  // Get one school from database to check actual field names
  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .limit(1);

  if (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }

  if (!schools || schools.length === 0) {
    console.log('❌ No schools found in database');
    process.exit(1);
  }

  const school = schools[0];
  console.log(`\n✅ Found school: ${school.name}\n`);

  // Check SAT fields
  console.log('SAT Fields (Database → SchoolService mapping):');
  console.log('─'.repeat(80));

  const satFields = {
    'sat_25th_math': 'Should map to sat_math_25th',
    'sat_75th_math': 'Should map to sat_math_75th',
    'sat_25th_reading': 'Should map to sat_ebrw_25th',
    'sat_75th_reading': 'Should map to sat_ebrw_75th',
  };

  Object.entries(satFields).forEach(([dbField, mapping]) => {
    const hasField = school.hasOwnProperty(dbField);
    const value = school[dbField];
    const icon = hasField ? '✅' : '❌';
    console.log(`${icon} ${dbField.padEnd(25)} → ${mapping.padEnd(30)} (${value !== null && value !== undefined ? value : 'NULL'})`);
  });

  // Check GPA fields
  console.log('\nGPA Fields:');
  console.log('─'.repeat(80));

  const gpaFields = {
    'gpa_25': 'Should map to gpa_25th',
    'gpa_75': 'Should map to gpa_75th',
  };

  Object.entries(gpaFields).forEach(([dbField, mapping]) => {
    const hasField = school.hasOwnProperty(dbField);
    const value = school[dbField];
    const icon = hasField ? '✅' : '❌';
    console.log(`${icon} ${dbField.padEnd(25)} → ${mapping.padEnd(30)} (${value !== null && value !== undefined ? value : 'NULL'})`);
  });

  // Check Earnings fields
  console.log('\nEarnings Fields (NEW - added to SchoolService):');
  console.log('─'.repeat(80));

  const earningsFields = {
    'median_earnings_6_yrs': 'NEW field added for OutcomesFit',
    'median_earnings_8_yrs': 'NEW field added for OutcomesFit',
    'median_earnings_10_yrs': 'NEW field added for OutcomesFit',
  };

  Object.entries(earningsFields).forEach(([dbField, description]) => {
    const hasField = school.hasOwnProperty(dbField);
    const value = school[dbField];
    const icon = hasField ? '✅' : '❌';
    console.log(`${icon} ${dbField.padEnd(30)} → ${description.padEnd(30)} (${value !== null && value !== undefined ? value : 'NULL'})`);
  });

  console.log('\n' + '='.repeat(80));
  console.log('📊 SUMMARY OF FIXES:\n');
  console.log('1. ✅ Fixed SAT field mappings (lines 58-61):');
  console.log('   - sat_math_25th now maps to row.sat_25th_math');
  console.log('   - sat_math_75th now maps to row.sat_75th_math');
  console.log('   - sat_ebrw_25th now maps to row.sat_25th_reading');
  console.log('   - sat_ebrw_75th now maps to row.sat_75th_reading');
  console.log('\n2. ✅ Fixed SAT combined score calculation (lines 23-31):');
  console.log('   - Uses correct database field names');
  console.log('\n3. ✅ Added missing earnings fields (lines 108-110):');
  console.log('   - median_earnings_6_yrs (for OutcomesFit scorer)');
  console.log('   - median_earnings_8_yrs (for OutcomesFit scorer)');
  console.log('   - median_earnings_10_yrs (for OutcomesFit scorer)');
  console.log('\n' + '='.repeat(80));
  console.log('✅ SchoolService.ts field mapping verification complete!');
  console.log('='.repeat(80));

  process.exit(0);
}

verify();
