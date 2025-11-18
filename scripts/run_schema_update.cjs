#!/usr/bin/env node
/**
 * Run Schema Update via Supabase Management API
 * Adds financial aid columns to schools table
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Note: We need service_role key for schema changes
// For now, we'll use the REST API with anon key which has limited permissions

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function runSchemaUpdate() {
  console.log('⚠️  SCHEMA UPDATE NOTICE');
  console.log('=' .repeat(80));
  console.log('\nThe anon key cannot perform DDL operations (ALTER TABLE).');
  console.log('\nYou need to run the SQL script manually in Supabase SQL Editor:');
  console.log('\n1. Go to: https://supabase.com/dashboard/project/YOUR_PROJECT_ID/sql');
  console.log('2. Copy the SQL from: scripts/add_financial_aid_columns.sql');
  console.log('3. Paste and execute in the SQL Editor');
  console.log('\nOr use the SQL Editor in Supabase Dashboard:\n');

  // Read and display the SQL
  const fs = require('fs');
  const sqlPath = __dirname + '/add_financial_aid_columns.sql';
  const sql = fs.readFileSync(sqlPath, 'utf-8');

  console.log('─'.repeat(80));
  console.log(sql);
  console.log('─'.repeat(80));

  console.log('\n✅ After running the SQL, come back and run:');
  console.log('   node scripts/import_financial_aid_data.cjs');
  console.log('');
}

runSchemaUpdate().catch(console.error);
