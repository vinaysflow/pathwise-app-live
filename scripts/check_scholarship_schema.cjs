const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjAzNDYwMywiZXhwIjoyMDc3NjEwNjAzfQ.wJ_k_1OeWi4RHBwVKMuk0ypVzghY38QaPvTefVhG9r4'
);

async function checkSchema() {
  console.log('=== SCHOLARSHIP SCHEMA CHECK ===\n');

  // Get a sample scholarship to see actual columns
  const { data: sample, error } = await supabase
    .from('scholarships')
    .select('*')
    .limit(1);

  if (error) {
    console.error('Error:', error);
    return;
  }

  if (sample && sample.length > 0) {
    console.log('Available columns in scholarships table:');
    Object.keys(sample[0]).forEach(key => {
      console.log(`  - ${key}: ${typeof sample[0][key]} = ${JSON.stringify(sample[0][key]).substring(0, 100)}`);
    });
  }

  console.log('\n=== SAMPLE SCHOLARSHIPS WITH VALUES ===\n');
  const { data: scholarships } = await supabase
    .from('scholarships')
    .select('*')
    .limit(5);

  if (scholarships) {
    scholarships.forEach((s, i) => {
      console.log(`\n${i+1}. ${s.name || 'Unnamed'}`);
      console.log(`   ID: ${s.id}`);
      // Look for amount-related fields
      Object.keys(s).forEach(key => {
        if (key.toLowerCase().includes('amount') ||
            key.toLowerCase().includes('value') ||
            key.toLowerCase().includes('award') ||
            key.toLowerCase().includes('renew')) {
          console.log(`   ${key}: ${s[key]}`);
        }
      });
    });
  }
}

checkSchema().catch(console.error);
