#!/usr/bin/env node
/**
 * Test Full Matching Pipeline from Backend
 *
 * Profile: CA, 3.7 GPA, 1390 SAT, Computer Science
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://ddrvxtyhgrvwdkfrqzwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA1OTc4MzYsImV4cCI6MjA0NjE3MzgzNn0.gZc2okTre1l0Di5KNfwe9rZ9ucNJ-q8LH0bjuY4csic'
);

async function testFullPipeline() {
  console.log('🎓 Testing Full Matching Pipeline');
  console.log('='.repeat(60));
  console.log('Student Profile:');
  console.log('  State: CA');
  console.log('  GPA: 3.7');
  console.log('  SAT: 1390');
  console.log('  Major: Computer Science');
  console.log('');

  // Step 1: Fetch all schools
  console.log('📚 Step 1: Fetching schools from database...');
  const { data: allSchools, error } = await supabase
    .from('schools')
    .select('*');

  if (error) {
    console.error('❌ Error fetching schools:', error);
    process.exit(1);
  }

  console.log(`✅ Fetched ${allSchools.length} total schools`);
  console.log('');

  // Step 2: Transform schools (simulate SchoolService)
  console.log('🔄 Step 2: Transforming school data...');
  const transformedSchools = allSchools.map(row => ({
    id: row.id,
    name: row.name,
    state: row.state_code || row.state, // CRITICAL FIX
    city: row.city,
    acceptanceRate: row.acceptance_rate,
    sat25: row.sat_25th,
    sat75: row.sat_75th,
    gpaLower: row.gpa_lower || row.gpa_25,
    gpaUpper: row.gpa_upper || row.gpa_75,
    strengths: row.strengths,
  }));

  console.log(`✅ Transformed ${transformedSchools.length} schools`);
  console.log('');

  // Step 3: Filter by state
  console.log('🔍 Step 3: Filtering by state (CA)...');
  const caSchools = transformedSchools.filter(s => s.state === 'CA');
  console.log(`✅ Found ${caSchools.length} CA schools`);
  console.log('');

  // Step 4: Program Fit Filtering (simulate V2 algorithm)
  console.log('🎯 Step 4: Program Fit Filtering...');
  const student = {
    major: 'Computer Science',
    gpa: 3.7,
    sat: 1390,
    state: 'CA'
  };

  const withProgramFit = caSchools.map(school => {
    // Simplified program fit logic
    let programFitScore = 0;

    // Check if school has CS program
    if (school.strengths) {
      const hasCS = school.strengths.some(s =>
        s.toLowerCase().includes('computer') ||
        s.toLowerCase().includes('engineering')
      );
      if (hasCS) {
        programFitScore = 10; // Exact match
      } else {
        programFitScore = 5; // Neutral (missing data gets benefit of doubt)
      }
    } else {
      // Missing strengths data
      programFitScore = 5; // Neutral score (V2 fix)
    }

    return {
      ...school,
      programFitScore
    };
  });

  const afterProgramFit = withProgramFit.filter(s => s.programFitScore >= 2);
  console.log(`✅ After program fit: ${afterProgramFit.length} schools (removed ${withProgramFit.length - afterProgramFit.length})`);
  console.log('');

  // Step 5: Classification (Reach/Match/Safety)
  console.log('🎓 Step 5: Classification (Reach/Match/Safety)...');
  const classified = afterProgramFit.map(school => {
    // Simple classification logic
    let category = 'safety'; // Default

    if (school.acceptanceRate && school.acceptanceRate < 15) {
      category = 'reach';
    } else if (school.gpaLower && school.gpaUpper && school.sat25 && school.sat75) {
      // Has admission data - calculate probability
      const gpaInRange = student.gpa >= school.gpaLower && student.gpa <= school.gpaUpper;
      const satInRange = student.sat >= school.sat25 && student.sat <= school.sat75;

      if (gpaInRange && satInRange) {
        category = 'match';
      } else if (student.gpa > school.gpaUpper && student.sat > school.sat75) {
        category = 'safety';
      } else {
        category = 'reach';
      }
    } else {
      // Missing admission data - default to safety (high acceptance assumed)
      category = 'safety';
    }

    return {
      ...school,
      category
    };
  });

  const reach = classified.filter(s => s.category === 'reach');
  const match = classified.filter(s => s.category === 'match');
  const safety = classified.filter(s => s.category === 'safety');

  console.log(`📊 Classification Results:`);
  console.log(`   Reach: ${reach.length}`);
  console.log(`   Match: ${match.length}`);
  console.log(`   Safety: ${safety.length}`);
  console.log(`   Total: ${classified.length}`);
  console.log('');

  // Step 6: Sample results
  console.log('🎯 Sample CA Schools (first 20):');
  console.log('='.repeat(60));
  classified.slice(0, 20).forEach((school, idx) => {
    const programFitLabel = school.programFitScore === 10 ? 'CS/Eng' :
                           school.programFitScore === 5 ? 'Unknown' : 'Low';
    console.log(`${(idx + 1).toString().padStart(2)}. ${school.name.substring(0, 50).padEnd(50)} | ${school.category.padEnd(6)} | Fit: ${programFitLabel}`);
  });
  console.log('');

  // Step 7: Check for specific schools
  console.log('🔍 Checking for specific CA schools...');
  const targetSchools = [
    'Stanford University',
    'University of California-Berkeley',
    'University of California-Los Angeles',
    'California Institute of Technology',
    'California Polytechnic State University-San Luis Obispo'
  ];

  targetSchools.forEach(name => {
    const found = classified.find(s => s.name === name);
    if (found) {
      console.log(`✅ ${name}: ${found.category.toUpperCase()} (fit: ${found.programFitScore})`);
    } else {
      const inCA = caSchools.find(s => s.name === name);
      if (inCA) {
        console.log(`⚠️  ${name}: IN CA but FILTERED OUT (fit: ${inCA.programFitScore || 0})`);
      } else {
        console.log(`❌ ${name}: NOT FOUND in CA schools`);
      }
    }
  });
  console.log('');

  // Summary
  console.log('='.repeat(60));
  console.log('📊 FINAL SUMMARY');
  console.log('='.repeat(60));
  console.log(`Total schools in database:       ${allSchools.length}`);
  console.log(`CA schools (by state_code):      ${caSchools.length}`);
  console.log(`After program fit filter:        ${afterProgramFit.length}`);
  console.log(`After classification:            ${classified.length}`);
  console.log(`  - Reach:                       ${reach.length}`);
  console.log(`  - Match:                       ${match.length}`);
  console.log(`  - Safety:                      ${safety.length}`);
  console.log('');
  console.log(`Expected in UI (CA Home tab):    ${classified.length} schools`);
  console.log('');

  process.exit(0);
}

testFullPipeline().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
