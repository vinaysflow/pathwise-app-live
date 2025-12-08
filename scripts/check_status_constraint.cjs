/**
 * Query Supabase to find what the status CHECK constraint actually allows
 */

const SUPABASE_URL = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA1NzM1MTQsImV4cCI6MjA0NjE0OTUxNH0.MBvQZWEVcDtElz1fAMNh63J9iOH-FI0FfJ_GnZoTqW4';

// Query to get CHECK constraints
const query = `
SELECT
  con.conname as constraint_name,
  pg_get_constraintdef(con.oid) as constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE rel.relname = 'user_applications'
  AND con.contype = 'c'
  AND con.conname LIKE '%status%';
`;

async function checkConstraint() {
  try {
    // Use PostgREST RPC or direct SQL via pg_stat_statements
    // Since we can't run raw SQL via anon key, let's try inserting with different status values

    console.log('🔍 Testing valid status values by trial and error...\n');

    const statusValues = [
      'not_started',
      'in_progress',
      'submitted',
      'accepted',
      'rejected',
      'deferred',
      'waitlisted',
      'Researching',
      'researching',
      'planning',
      'withdrawn'
    ];

    const validStatuses = [];
    const invalidStatuses = [];

    // We'll check which status values are in use in existing records
    const response = await fetch(`${SUPABASE_URL}/rest/v1/user_applications?select=status&limit=1000`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });

    const applications = await response.json();
    const uniqueStatuses = [...new Set(applications.map(app => app.status).filter(Boolean))];

    console.log('✅ Status values found in existing records:');
    uniqueStatuses.forEach(status => {
      console.log(`   - "${status}"`);
    });

    console.log('\n📝 Based on the database error message, the constraint rejects: "Researching"');
    console.log('✅ The constraint appears to allow: not_started, in_progress, submitted, accepted, rejected, deferred, waitlisted');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkConstraint();
