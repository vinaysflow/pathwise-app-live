const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

async function checkCoverage() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://fpzcfmunmlygkkamcczp.supabase.co';
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZwemNmbXVubWx5Z2trYW1jY3pwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzEzNTM3NzIsImV4cCI6MjA0NjkyOTc3Mn0.tSILZ2bjNVNJtXqQHWOPJbX7LQhSBx8bN_LyLWGDDLg';

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data, error } = await supabase
    .from('schools')
    .select('id, name, sat_25th, sat_75th, act_25th, act_75th, enrollment')
    .order('enrollment', { ascending: false, nullsFirst: false })
    .limit(1000);

  if (error) {
    console.error('Error:', error);
    return;
  }

  console.log('=== CURRENT DATABASE COVERAGE (TOP 1000 BY ENROLLMENT) ===');
  console.log('Total schools:', data.length);
  const satPct = Math.round(data.filter(s => s.sat_25th).length / data.length * 100);
  const actPct = Math.round(data.filter(s => s.act_25th).length / data.length * 100);
  console.log('SAT 25th coverage:', data.filter(s => s.sat_25th).length, `(${satPct}%)`);
  console.log('SAT 75th coverage:', data.filter(s => s.sat_75th).length);
  console.log('ACT 25th coverage:', data.filter(s => s.act_25th).length, `(${actPct}%)`);
  console.log('ACT 75th coverage:', data.filter(s => s.act_75th).length);
  console.log('\nSchools missing ALL test scores:', data.filter(s => !s.sat_25th && !s.sat_75th && !s.act_25th && !s.act_75th).length);

  // Save missing schools
  const missing = data.filter(s => !s.sat_25th && !s.sat_75th && !s.act_25th && !s.act_75th);
  fs.writeFileSync(__dirname + '/data/schools_missing_scores.json', JSON.stringify(missing, null, 2));
  console.log('\nSaved missing schools to data/schools_missing_scores.json');
}

checkCoverage().catch(console.error);
