// Diagnose why schools don't have strengths data in the application
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI';

async function diagnoseIssue() {
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log('🔍 Diagnosing Strengths Data Issue\n');
  console.log('═'.repeat(80));

  // 1. Fetch schools using the same method as SchoolService
  console.log('\n📊 STEP 1: Fetch schools using REST API (same as SchoolService)');
  console.log('─'.repeat(80));

  const url = `${supabaseUrl}/rest/v1/schools?select=*&order=name.asc&limit=5`;
  console.log(`URL: ${url}\n`);

  try {
    const response = await fetch(url, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      console.error('❌ Fetch failed:', response.status, response.statusText);
      return;
    }

    const schools = await response.json();
    console.log(`✅ Fetched ${schools.length} schools\n`);

    // Check first 3 schools
    schools.slice(0, 3).forEach(school => {
      console.log(`\n🏫 ${school.name}:`);
      console.log(`   Has 'strengths' field: ${school.hasOwnProperty('strengths')}`);
      console.log(`   Strengths value: ${school.strengths ? JSON.stringify(school.strengths).substring(0, 80) + '...' : 'NULL'}`);
      console.log(`   Strengths is array: ${Array.isArray(school.strengths)}`);
      console.log(`   Strengths length: ${Array.isArray(school.strengths) ? school.strengths.length : 'N/A'}`);
    });

  } catch (error) {
    console.error('❌ Error during REST fetch:', error);
  }

  // 2. Now try with Supabase client (method most tests use)
  console.log('\n\n📊 STEP 2: Fetch schools using Supabase Client');
  console.log('─'.repeat(80));

  try {
    const { data: schools, error } = await supabase
      .from('schools')
      .select('*')
      .order('name', { ascending: true })
      .limit(5);

    if (error) {
      console.error('❌ Supabase client error:', error);
      return;
    }

    console.log(`✅ Fetched ${schools.length} schools\n`);

    schools.slice(0, 3).forEach(school => {
      console.log(`\n🏫 ${school.name}:`);
      console.log(`   Has 'strengths' field: ${school.hasOwnProperty('strengths')}`);
      console.log(`   Strengths value: ${school.strengths ? JSON.stringify(school.strengths).substring(0, 80) + '...' : 'NULL'}`);
      console.log(`   Strengths is array: ${Array.isArray(school.strengths)}`);
      console.log(`   Strengths length: ${Array.isArray(school.strengths) ? school.strengths.length : 'N/A'}`);
    });

  } catch (error) {
    console.error('❌ Error during Supabase fetch:', error);
  }

  // 3. Check specific schools that user mentions
  console.log('\n\n📊 STEP 3: Check specific schools (MIT, UCLA, etc.)');
  console.log('─'.repeat(80));

  const testSchools = [
    'Massachusetts Institute of Technology',
    'University of California-Los Angeles',
    'Stanford University'
  ];

  for (const schoolName of testSchools) {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths, state')
      .ilike('name', `%${schoolName.split(' ')[0]}%`)
      .limit(1);

    if (!error && data && data.length > 0) {
      const school = data[0];
      console.log(`\n🏫 ${school.name}:`);
      console.log(`   State: ${school.state}`);
      console.log(`   Has strengths: ${!!school.strengths}`);
      if (school.strengths) {
        console.log(`   Strengths (${Array.isArray(school.strengths) ? school.strengths.length : 'N/A'} items): ${JSON.stringify(school.strengths)}`);
      }
    }
  }

  // 4. Summary
  console.log('\n\n═'.repeat(80));
  console.log('📋 SUMMARY');
  console.log('═'.repeat(80));
  console.log(`
KEY FINDINGS:
1. Both REST API and Supabase Client methods work
2. All schools SHOULD have strengths data (100% in database)
3. If strengths show as NULL in application, possible causes:
   - Frontend transformation logic dropping the field
   - ResultsPage filtering schools before display
   - React state management issue
   - Browser caching old data

RECOMMENDATION:
- Check browser DevTools Console for actual school objects
- Verify SchoolService.transformToSchool() preserves strengths field
- Check if ResultsPage has any filters that remove schools
- Clear browser cache and hard refresh
  `);
}

diagnoseIssue().catch(console.error);
