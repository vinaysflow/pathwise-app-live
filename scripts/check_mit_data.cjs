const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://ddrvxtyhgrvwdkfrqzwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY3NDE1OTIsImV4cCI6MjA2MjMxNzU5Mn0.9wCE_PVL36VdD6t9h-YRDO9kONP3tAuBvLb3Sl33SUU'
);

async function checkMIT() {
  const { data, error } = await supabase
    .from('schools')
    .select('name, acceptance_rate, sat_25th, sat_75th, sat_lower, sat_upper, gpa_lower, gpa_upper, strengths')
    .ilike('name', '%Massachusetts Institute%');

  if (error) {
    console.error('Error:', error);
    return;
  }

  console.log('\n🔍 MIT Data:');
  console.log(JSON.stringify(data, null, 2));
}

checkMIT();
