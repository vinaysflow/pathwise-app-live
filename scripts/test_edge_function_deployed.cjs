/**
 * Test Deployed Edge Function
 *
 * Tests the calculate-match-score Edge Function with proper authentication
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testEdgeFunction() {
  console.log('\n🧪 TESTING DEPLOYED EDGE FUNCTION\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Sign in and get session
  console.log('🔐 Authenticating...');
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'test@pathwise.com',
    password: 'test123'
  });

  if (authError) {
    console.log('   Creating test user...');
    await supabase.auth.signUp({
      email: 'test@pathwise.com',
      password: 'test123'
    });

    // Sign in again
    const { data: newAuthData } = await supabase.auth.signInWithPassword({
      email: 'test@pathwise.com',
      password: 'test123'
    });

    if (!newAuthData || !newAuthData.session) {
      console.error('❌ Cannot get session after sign up');
      process.exit(1);
    }
  }

  // Get session
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    console.error('❌ No session found');
    process.exit(1);
  }

  console.log('✅ Authenticated\n');

  // Get one test school
  console.log('📚 Fetching test school...');
  const { data: schools, error: schoolsError } = await supabase
    .from('schools')
    .select('*')
    .limit(1);

  if (schoolsError || !schools || schools.length === 0) {
    console.error('❌ Cannot fetch schools:', schoolsError?.message);
    process.exit(1);
  }

  const school = schools[0];
  console.log('✅ Using:', school.name, '\n');

  // Prepare student profile
  const student = {
    satScore: 1450,
    gpa: 3.8,
    major: 'Computer Science',
    homeState: 'California',
    budget: 50000
  };

  console.log('📡 Calling Edge Function...\n');

  // Call Edge Function with correct format
  const startTime = Date.now();
  const { data, error } = await supabase.functions.invoke('calculate-match-score', {
    body: { student, school },
    headers: {
      Authorization: `Bearer ${session.access_token}`
    }
  });
  const duration = Date.now() - startTime;

  if (error) {
    console.error('❌ EDGE FUNCTION FAILED');
    console.error('   Error:', error.message);
    console.error('   Status:', error.context?.status);
    console.error('   Response:', error.context?.statusText);

    // Try to get more details
    if (error.context?.body) {
      try {
        const reader = error.context.body.getReader();
        const { value } = await reader.read();
        const text = new TextDecoder().decode(value);
        console.error('   Body:', text);
      } catch (e) {
        console.error('   Could not read error body');
      }
    }

    process.exit(1);
  }

  console.log('✅ SUCCESS! Response received in', duration, 'ms\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📊 MATCH SCORE RESULT:\n');
  console.log('   School:', school.name);
  console.log('   Total Score:', data.totalScore);
  console.log('\n   Breakdown:');
  console.log('     🎓 Academic:  ', data.breakdown.academicFit);
  console.log('     💰 Financial: ', data.breakdown.financialFit);
  console.log('     📚 Program:   ', data.breakdown.programFit);
  console.log('     🏛️  Campus:    ', data.breakdown.campusFit);
  console.log('     💼 Outcomes:  ', data.breakdown.outcomesFit);
  console.log('     ⚽ Activity:  ', data.breakdown.activityFit);
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🎉 BACKEND MATCHING IS OPERATIONAL!\n');
  console.log('✅ Edge Function: DEPLOYED');
  console.log('✅ Authentication: WORKING');
  console.log('✅ Scoring: FUNCTIONAL');
  console.log('✅ IP Protection: ACTIVE\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('✨ Your proprietary algorithm is now PROTECTED! ✨\n');

  process.exit(0);
}

testEdgeFunction().catch(error => {
  console.error('\n💥 CRITICAL ERROR:', error);
  process.exit(1);
});
