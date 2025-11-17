/**
 * Check if "missing" schools exist with different names
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function checkSchools() {
  const schoolsToCheck = [
    'Adelphi University',
    'Abraham Baldwin Agricultural College'
  ];

  for (const schoolName of schoolsToCheck) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`\n🔍 Searching for: ${schoolName}\n`);

    // Try exact match
    const { data: exact, error: exactError } = await supabase
      .from('schools')
      .select('id, name')
      .eq('name', schoolName)
      .limit(1);

    if (!exactError && exact && exact.length > 0) {
      console.log(`✅ EXACT MATCH: ${exact[0].name} (ID: ${exact[0].id})`);
      continue;
    }

    // Try case-insensitive
    const { data: ilike, error: ilikeError } = await supabase
      .from('schools')
      .select('id, name')
      .ilike('name', schoolName)
      .limit(1);

    if (!ilikeError && ilike && ilike.length > 0) {
      console.log(`✅ CASE-INSENSITIVE MATCH: ${ilike[0].name} (ID: ${ilike[0].id})`);
      continue;
    }

    // Try partial match
    const { data: partial, error: partialError } = await supabase
      .from('schools')
      .select('id, name')
      .ilike('name', `%${schoolName.split(' ')[0]}%`)
      .limit(5);

    if (!partialError && partial && partial.length > 0) {
      console.log(`🔎 PARTIAL MATCHES (${partial.length}):`);
      partial.forEach(school => {
        console.log(`   - ${school.name} (ID: ${school.id})`);
      });
    } else {
      console.log(`❌ NOT FOUND IN DATABASE`);
    }
  }
}

checkSchools().catch(console.error);
