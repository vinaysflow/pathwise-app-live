const { createClient } = require('@supabase/supabase-js');
const { classifySchool } = require('../src/services/classification/classifySchool.ts');

const supabase = createClient(
  'https://ddrvxtyhgrvwdkfrqzwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY3NDE1OTIsImV4cCI6MjA2MjMxNzU5Mn0.9wCE_PVL36VdD6t9h-YRDO9kONP3tAuBvLb3Sl33SUU'
);

async function debugMITClassification() {
  console.log('\n🔍 DEBUG MIT CLASSIFICATION\n');

  // Get MIT data
  const { data: schools } = await supabase
    .from('schools')
    .select('*')
    .ilike('name', '%Massachusetts Institute%');

  const mit = schools[0];

  if (!mit) {
    console.log('❌ MIT not found');
    return;
  }

  console.log('📚 MIT Data:');
  console.log('  Name:', mit.name);
  console.log('  Acceptance Rate:', mit.acceptance_rate);
  console.log('  SAT 25th:', mit.sat_25th);
  console.log('  SAT 75th:', mit.sat_75th);
  console.log('  SAT Lower:', mit.sat_lower);
  console.log('  SAT Upper:', mit.sat_upper);
  console.log('  GPA Lower:', mit.gpa_lower);
  console.log('  GPA Upper:', mit.gpa_upper);
  console.log('  Strengths:', mit.strengths);

  // Test with different student profiles
  const testProfiles = [
    { name: 'Top Student', gpa: 4.0, satScore: 1550, major: ['Computer Science'] },
    { name: 'Arts Major', gpa: 3.7, satScore: 1350, major: ['Art'] },
    { name: 'Business Major', gpa: 3.8, satScore: 1400, major: ['Business'] },
    { name: 'Pre-Med Major', gpa: 3.9, satScore: 1480, major: ['Biology', 'Pre-Med'] },
    { name: 'Out-of-State', gpa: 3.6, satScore: 1320, major: ['Computer Science'], homeState: 'NY' },
  ];

  console.log('\n🎯 CLASSIFICATION RESULTS:\n');

  for (const profile of testProfiles) {
    const result = classifySchool(profile, mit);
    console.log(`${profile.name} (GPA: ${profile.gpa}, SAT: ${profile.satScore}):`);
    console.log(`  Classification: ${result.label} (${result.category})`);
    console.log(`  Admission Chance: ${result.chance}%`);
    console.log();
  }
}

debugMITClassification().catch(console.error);
