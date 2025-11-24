const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://ddrvxtyhgrvwdkfrqzwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzU2NzE3NzIsImV4cCI6MjA1MTI0Nzc3Mn0.z01TkJeY3u_w3cMZ38ezVRkZWz3tZn0zolRC7tT7DEg'
);

async function debugMatchingIssue() {
  console.log('🔍 DEBUG: Matching Algorithm Issue\n');
  console.log('=' .repeat(80));

  // Get latest profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (profileError) {
    console.error('❌ Error fetching profile:', profileError);
    return;
  }

  console.log('\n📋 LATEST PROFILE:');
  console.log('GPA:', profile.gpa);
  console.log('SAT:', profile.sat_composite);
  console.log('ACT:', profile.act_composite);
  console.log('State:', profile.state_preference);
  console.log('Major:', profile.intended_major);
  console.log('Extracurriculars:', profile.extracurriculars?.length || 0);

  // Get CA schools with science programs
  const { data: schools, error: schoolsError } = await supabase
    .from('schools')
    .select('name, state, acceptance_rate, sat_25th, sat_75th, gpa_lower, gpa_upper')
    .eq('state', 'California')
    .not('sat_25th', 'is', null)
    .not('sat_75th', 'is', null)
    .order('acceptance_rate', { ascending: true })
    .limit(20);

  if (schoolsError) {
    console.error('❌ Error fetching schools:', schoolsError);
    return;
  }

  console.log(`\n🏫 FOUND ${schools.length} CA SCHOOLS WITH SAT DATA\n`);

  // Calculate admission probability for each
  const studentGPA = profile.gpa || 0;
  const studentSAT = profile.sat_composite || 0;

  schools.forEach(school => {
    const satMidpoint = (school.sat_25th + school.sat_75th) / 2;
    const gpaMidpoint = school.gpa_lower && school.gpa_upper
      ? (school.gpa_lower + school.gpa_upper) / 2
      : null;

    // Simple probability calculation
    let prob = 0.5; // baseline

    if (studentSAT > 0 && satMidpoint > 0) {
      const satDiff = (studentSAT - satMidpoint) / satMidpoint;
      prob += satDiff * 0.3;
    }

    if (studentGPA > 0 && gpaMidpoint) {
      const gpaDiff = (studentGPA - gpaMidpoint) / gpaMidpoint;
      prob += gpaDiff * 0.2;
    }

    prob = Math.max(0.05, Math.min(0.95, prob));

    let bucket = 'SAFETY';
    if (prob < 0.25) bucket = 'REACH';
    else if (prob < 0.6) bucket = 'MATCH';

    console.log(`${bucket.padEnd(8)} ${prob.toFixed(2)} | ${school.name}`);
    console.log(`         SAT: ${school.sat_25th}-${school.sat_75th} (mid: ${satMidpoint.toFixed(0)}) vs student: ${studentSAT}`);
    if (gpaMidpoint) {
      console.log(`         GPA: ${school.gpa_lower?.toFixed(2)}-${school.gpa_upper?.toFixed(2)} (mid: ${gpaMidpoint.toFixed(2)}) vs student: ${studentGPA}`);
    }
    console.log('');
  });

  console.log('\n🔍 DIAGNOSIS:');
  if (studentSAT === 0 || studentSAT === null) {
    console.log('❌ PROBLEM: Student SAT is 0 or null!');
  }
  if (studentGPA === 0 || studentGPA === null) {
    console.log('❌ PROBLEM: Student GPA is 0 or null!');
  }
  if (schools.length === 0) {
    console.log('❌ PROBLEM: No schools found with SAT data!');
  }

  // Check actual admission probability calculation
  console.log('\n📊 CHECKING ACTUAL ALGORITHM:');
  const admissionProbModule = require('../src/services/matching/admissionProbability.js');

  const testSchool = schools[0];
  const result = admissionProbModule.calculateAdmissionProbability(profile, testSchool);

  console.log('\nTest School:', testSchool.name);
  console.log('Algorithm Result:', JSON.stringify(result, null, 2));
}

debugMatchingIssue().catch(console.error);
