const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjAzNDYwMywiZXhwIjoyMDc3NjEwNjAzfQ.wJ_k_1OeWi4RHBwVKMuk0ypVzghY38QaPvTefVhG9r4'
);

async function diagnose() {
  console.log('=== SCHOLARSHIP AMOUNTS CHECK ===');

  // Check scholarship amounts
  const { data: scholarships, error: schError } = await supabase
    .from('scholarships')
    .select('name, amount, is_renewable')
    .limit(10);

  if (schError) {
    console.error('Scholarship query error:', schError);
  } else {
    console.log('Sample scholarships:');
    scholarships.forEach(s => {
      console.log(`  - ${s.name}: $${s.amount} (renewable: ${s.is_renewable})`);
    });
  }

  // Count scholarships
  const { count: totalCount } = await supabase
    .from('scholarships')
    .select('*', { count: 'exact', head: true });

  console.log(`\nTotal scholarships in DB: ${totalCount}`);

  // Check for zero amounts
  const { count: zeroCount } = await supabase
    .from('scholarships')
    .select('*', { count: 'exact', head: true })
    .or('amount.is.null,amount.eq.0');

  console.log(`Scholarships with zero/null amount: ${zeroCount}`);

  console.log('\n=== SCHOOL MATCHING CHECK ===');

  // Check schools query with limit
  const { data: schools, error: schoolError, count: schoolCount } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate', { count: 'exact' })
    .limit(50);

  if (schoolError) {
    console.error('School query error:', schoolError);
  } else {
    console.log(`Schools returned: ${schools.length}`);
    console.log(`Total schools in DB: ${schoolCount}`);
  }

  console.log('\n=== RATE LIMIT CHECK ===');
  // Try multiple rapid queries
  const start = Date.now();
  for (let i = 0; i < 5; i++) {
    const { data, error } = await supabase
      .from('schools')
      .select('id')
      .limit(1);
    if (error) {
      console.log(`Query ${i+1} failed:`, error.message);
    } else {
      console.log(`Query ${i+1} succeeded`);
    }
  }
  const elapsed = Date.now() - start;
  console.log(`5 queries completed in ${elapsed}ms`);
}

diagnose().catch(console.error);
