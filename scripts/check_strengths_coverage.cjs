#!/usr/bin/env node
/**
 * Check strengths field coverage in schools database
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ddrvxtyhgrvwdkfrqzwk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA1OTc4MzYsImV4cCI6MjA0NjE3MzgzNn0.gZc2okTre1l0Di5KNfwe9rZ9ucNJ-q8LH0bjuY4csic';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkStrengthsCoverage() {
  console.log('📊 Checking strengths field coverage...\n');

  // Get all schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, state, type, strengths');

  if (error) {
    console.error('❌ Error fetching schools:', error);
    return;
  }

  const total = schools.length;
  const withStrengths = schools.filter(s => s.strengths && s.strengths.length > 0).length;
  const missingStrengths = total - withStrengths;
  const percentWithStrengths = ((withStrengths / total) * 100).toFixed(2);

  console.log('='.repeat(60));
  console.log('OVERALL COVERAGE');
  console.log('='.repeat(60));
  console.log(`Total schools:              ${total}`);
  console.log(`Schools WITH strengths:     ${withStrengths} (${percentWithStrengths}%)`);
  console.log(`Schools MISSING strengths:  ${missingStrengths} (${(100 - percentWithStrengths).toFixed(2)}%)`);
  console.log('');

  // California schools breakdown
  const caSchools = schools.filter(s => s.state === 'CA');
  const caWithStrengths = caSchools.filter(s => s.strengths && s.strengths.length > 0).length;

  console.log('='.repeat(60));
  console.log('CALIFORNIA SCHOOLS');
  console.log('='.repeat(60));
  console.log(`Total CA schools:           ${caSchools.length}`);
  console.log(`CA WITH strengths:          ${caWithStrengths} (${((caWithStrengths / caSchools.length) * 100).toFixed(2)}%)`);
  console.log(`CA MISSING strengths:       ${caSchools.length - caWithStrengths}`);
  console.log('');

  // Sample CA schools missing strengths
  const caMissing = caSchools.filter(s => !s.strengths || s.strengths.length === 0).slice(0, 20);
  console.log('Sample CA schools MISSING strengths (first 20):');
  caMissing.forEach(s => {
    console.log(`  - ${s.name} (${s.type || 'unknown type'})`);
  });
  console.log('');

  // Check major CA schools specifically
  console.log('='.repeat(60));
  console.log('MAJOR CA SCHOOLS CHECK');
  console.log('='.repeat(60));

  const majorSchools = [
    'University of California-Berkeley',
    'University of California-Los Angeles',
    'Stanford University',
    'California Institute of Technology',
    'University of Southern California',
    'California Polytechnic State University-San Luis Obispo',
    'University of California-San Diego',
    'University of California-Santa Barbara',
    'University of California-Irvine',
    'University of California-Davis'
  ];

  for (const schoolName of majorSchools) {
    const school = schools.find(s => s.name === schoolName);
    if (school) {
      const hasStrengths = school.strengths && school.strengths.length > 0;
      const strengthCount = hasStrengths ? school.strengths.length : 0;
      const status = hasStrengths ? '✅' : '❌';
      console.log(`${status} ${schoolName}: ${strengthCount} strengths`);
      if (hasStrengths) {
        console.log(`   → ${school.strengths.slice(0, 5).join(', ')}${school.strengths.length > 5 ? '...' : ''}`);
      }
    } else {
      console.log(`⚠️  ${schoolName}: NOT FOUND in database`);
    }
  }
  console.log('');

  // Schools by type
  console.log('='.repeat(60));
  console.log('COVERAGE BY SCHOOL TYPE');
  console.log('='.repeat(60));

  const byType = {};
  schools.forEach(s => {
    const type = s.type || 'unknown';
    if (!byType[type]) {
      byType[type] = { total: 0, withStrengths: 0 };
    }
    byType[type].total++;
    if (s.strengths && s.strengths.length > 0) {
      byType[type].withStrengths++;
    }
  });

  Object.entries(byType).sort((a, b) => b[1].total - a[1].total).forEach(([type, stats]) => {
    const percent = ((stats.withStrengths / stats.total) * 100).toFixed(1);
    console.log(`${type.padEnd(20)} ${stats.withStrengths}/${stats.total} (${percent}%)`);
  });

  console.log('');
  console.log('='.repeat(60));
  console.log('RECOMMENDATION');
  console.log('='.repeat(60));

  if (percentWithStrengths < 50) {
    console.log('❌ CRITICAL: Less than 50% of schools have strengths data!');
    console.log('   ACTION REQUIRED: Scrape strengths data for all schools');
  } else if (percentWithStrengths < 80) {
    console.log('⚠️  WARNING: Less than 80% of schools have strengths data');
    console.log('   RECOMMENDED: Scrape strengths for remaining schools');
  } else {
    console.log('✅ GOOD: Most schools have strengths data');
    console.log('   OPTIONAL: Fill in remaining gaps');
  }
}

checkStrengthsCoverage().catch(console.error);
