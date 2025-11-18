#!/usr/bin/env node
/**
 * Check Database Schema
 * Verifies all tables and columns exist with proper structure
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkSchema() {
  console.log('🔍 CHECKING DATABASE SCHEMA\n');

  // Check schools table
  console.log('📊 SCHOOLS TABLE');
  console.log('=' .repeat(80));

  try {
    // Get a sample school to see current schema
    const { data: schools, error } = await supabase
      .from('schools')
      .select('*')
      .limit(1);

    if (error) {
      console.error('❌ Error fetching schools:', error);
      return;
    }

    if (!schools || schools.length === 0) {
      console.error('❌ No schools found in database');
      return;
    }

    const school = schools[0];
    const columns = Object.keys(school);

    console.log(`\n✅ Found ${columns.length} columns in schools table:\n`);

    // Define expected columns for financial aid import
    const expectedColumns = {
      // Existing columns (should already be there)
      id: 'PRIMARY KEY',
      name: 'School name',
      location: 'City, State',
      type: 'Public/Private',
      acceptance_rate: 'Acceptance rate %',
      sat_25th: 'SAT 25th percentile',
      sat_75th: 'SAT 75th percentile',
      gpa_lower: 'GPA lower bound',
      gpa_upper: 'GPA upper bound',
      tuition_in_state: 'In-state tuition',
      tuition_out_of_state: 'Out-of-state tuition',
      state_code: 'State abbreviation',
      total_cost_of_attendance: 'Total COA',
      average_net_price: 'Average net price',

      // NEW columns needed for financial aid data
      median_debt_at_graduation: 'Median debt at graduation',
      median_earnings_10yr: 'Median earnings 10 years after entry',
      financial_aid_generosity: 'Financial aid generosity score (0-100)',
      completion_rate_4yr: '4-year completion rate',
      retention_rate: 'First-year retention rate',
      instructional_expenditure_per_fte: 'Spending per student',

      // Income-based net prices
      net_price_0_30k: 'Net price for $0-30k income',
      net_price_30_48k: 'Net price for $30-48k income',
      net_price_48_75k: 'Net price for $48-75k income',
      net_price_75_110k: 'Net price for $75-110k income',
      net_price_110k_plus: 'Net price for $110k+ income',

      // Student body
      pct_students_pell_grant: '% students with Pell Grants',
      pct_undergrads_federal_loan: '% undergrads with federal loans',

      // Location
      locale: 'Urban/suburban/rural',
      zip_code: 'ZIP code',
    };

    // Check which columns exist
    const existingColumns = [];
    const missingColumns = [];

    for (const [col, description] of Object.entries(expectedColumns)) {
      if (columns.includes(col)) {
        existingColumns.push({ col, description, value: school[col] });
      } else {
        missingColumns.push({ col, description });
      }
    }

    console.log('✅ EXISTING COLUMNS:\n');
    existingColumns.forEach(({ col, description, value }) => {
      const valueStr = value !== null && value !== undefined ? `(sample: ${value})` : '(null)';
      console.log(`   ✓ ${col.padEnd(35)} - ${description} ${valueStr}`);
    });

    if (missingColumns.length > 0) {
      console.log('\n❌ MISSING COLUMNS (need to add):\n');
      missingColumns.forEach(({ col, description }) => {
        console.log(`   ✗ ${col.padEnd(35)} - ${description}`);
      });
    } else {
      console.log('\n✅ All required columns exist!');
    }

    // Check indexes
    console.log('\n\n📇 CHECKING INDEXES');
    console.log('=' .repeat(80));
    console.log('Note: Supabase REST API does not expose index information.');
    console.log('Recommended indexes for performance:');
    console.log('   - schools(name) - for name-based lookups');
    console.log('   - schools(state_code) - for state filtering');
    console.log('   - schools(acceptance_rate) - for sorting');
    console.log('   - schools(type) - for public/private filtering');

    // Count total schools
    const { count, error: countError } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true });

    if (!countError) {
      console.log(`\n📊 Total schools in database: ${count}`);
    }

    // Check scholarships table
    console.log('\n\n💰 SCHOLARSHIPS TABLE');
    console.log('=' .repeat(80));

    const { data: scholarships, error: scholError } = await supabase
      .from('scholarships')
      .select('*')
      .limit(1);

    if (scholError) {
      console.error('❌ Error fetching scholarships:', scholError);
    } else if (scholarships && scholarships.length > 0) {
      const scholColumns = Object.keys(scholarships[0]);
      console.log(`\n✅ Found ${scholColumns.length} columns in scholarships table`);
      console.log('\nColumns:', scholColumns.join(', '));

      const { count: scholCount } = await supabase
        .from('scholarships')
        .select('*', { count: 'exact', head: true });

      console.log(`\n📊 Total scholarships in database: ${scholCount}`);
    }

    // Generate SQL for missing columns
    if (missingColumns.length > 0) {
      console.log('\n\n🔧 SQL TO ADD MISSING COLUMNS');
      console.log('=' .repeat(80));
      console.log('\n-- Run this in Supabase SQL Editor:\n');

      missingColumns.forEach(({ col, description }) => {
        // Determine data type based on column name
        let dataType = 'NUMERIC';
        if (col.includes('locale') || col.includes('zip_code')) {
          dataType = 'VARCHAR(50)';
        } else if (col.startsWith('pct_')) {
          dataType = 'NUMERIC'; // Percentage (0-1)
        }

        console.log(`ALTER TABLE schools ADD COLUMN IF NOT EXISTS ${col} ${dataType};`);
        console.log(`COMMENT ON COLUMN schools.${col} IS '${description}';`);
      });

      console.log('\n-- Create indexes for performance:');
      console.log('CREATE INDEX IF NOT EXISTS idx_schools_name ON schools(name);');
      console.log('CREATE INDEX IF NOT EXISTS idx_schools_state_code ON schools(state_code);');
      console.log('CREATE INDEX IF NOT EXISTS idx_schools_acceptance_rate ON schools(acceptance_rate);');
      console.log('CREATE INDEX IF NOT EXISTS idx_schools_type ON schools(type);');
    }

    console.log('\n\n✅ SCHEMA CHECK COMPLETE');

  } catch (err) {
    console.error('❌ Unexpected error:', err);
  }
}

checkSchema().catch(console.error);
