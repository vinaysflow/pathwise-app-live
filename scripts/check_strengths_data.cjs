// Check strengths data completeness in database
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI';

async function checkStrengthsData() {
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log('🔍 Checking strengths data completeness...\n');

  // Get total count
  const { count: totalCount, error: totalError } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true });

  if (totalError) {
    console.error('Error getting total count:', totalError);
    return;
  }

  // Get count with strengths (not null)
  const { count: withStrengths, error: withError } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .not('strengths', 'is', null);

  if (withError) {
    console.error('Error getting strengths count:', withError);
    return;
  }

  const percentage = ((withStrengths / totalCount) * 100).toFixed(2);

  console.log('📊 Database Statistics:');
  console.log('========================');
  console.log(`Total Schools: ${totalCount}`);
  console.log(`Schools with strengths: ${withStrengths}`);
  console.log(`Schools WITHOUT strengths: ${totalCount - withStrengths}`);
  console.log(`Percentage with data: ${percentage}%`);
  console.log('');

  // Sample a few schools without strengths
  const { data: samplesWithout, error: sampleError1 } = await supabase
    .from('schools')
    .select('name, state_code, strengths')
    .is('strengths', null)
    .limit(10);

  if (!sampleError1 && samplesWithout) {
    console.log('📋 Sample schools WITHOUT strengths data:');
    samplesWithout.forEach(school => {
      console.log(`  - ${school.name} (${school.state_code})`);
    });
    console.log('');
  }

  // Sample a few schools WITH strengths
  const { data: samplesWith, error: sampleError2 } = await supabase
    .from('schools')
    .select('name, state_code, strengths')
    .not('strengths', 'is', null)
    .limit(5);

  if (!sampleError2 && samplesWith) {
    console.log('✅ Sample schools WITH strengths data:');
    samplesWith.forEach(school => {
      console.log(`  - ${school.name} (${school.state_code})`);
      console.log(`    Strengths: ${JSON.stringify(school.strengths).substring(0, 100)}...`);
    });
    console.log('');
  }

  // Check specific high-profile schools
  console.log('🎓 Checking specific high-profile schools:');
  const checkSchools = [
    'Massachusetts Institute of Technology',
    'Stanford University',
    'University of California-Los Angeles',
    'Harvard University',
    'University of Michigan-Ann Arbor'
  ];

  for (const schoolName of checkSchools) {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .ilike('name', `%${schoolName}%`)
      .limit(1)
      .single();

    if (!error && data) {
      const hasStrengths = data.strengths !== null;
      console.log(`  ${hasStrengths ? '✅' : '❌'} ${data.name}`);
      if (hasStrengths) {
        console.log(`     Strengths count: ${Array.isArray(data.strengths) ? data.strengths.length : 'N/A'}`);
      }
    }
  }
}

checkStrengthsData().catch(console.error);
