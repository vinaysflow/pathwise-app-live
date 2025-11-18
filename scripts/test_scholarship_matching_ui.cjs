#!/usr/bin/env node
/**
 * Test Scholarship Matching for UI
 * Simulates what a student would see on the Scholarships page
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Test student profiles
const testProfiles = [
  {
    name: 'Low-Income California Student',
    profile: {
      gpa: 3.5,
      familyIncome: 25000,
      state: 'CA',
      demographics: ['first-gen'],
      expectedMajor: 'Computer Science'
    }
  },
  {
    name: 'Middle-Income Texas Student',
    profile: {
      gpa: 3.8,
      familyIncome: 75000,
      state: 'TX',
      demographics: [],
      expectedMajor: 'Engineering'
    }
  },
  {
    name: 'High-Income NY Student (Merit Only)',
    profile: {
      gpa: 4.0,
      familyIncome: 200000,
      state: 'NY',
      demographics: [],
      expectedMajor: 'Business'
    }
  },
  {
    name: 'Military Family Student',
    profile: {
      gpa: 3.2,
      familyIncome: 50000,
      state: 'FL',
      demographics: ['military-family'],
      expectedMajor: 'Nursing'
    }
  }
];

async function matchScholarships(profile) {
  // Fetch all scholarships (this is what the UI does)
  const { data: scholarships } = await supabase
    .from('scholarships')
    .select('*');

  // Simple matching logic (simplified version of what's in the app)
  const matched = scholarships.filter(scholarship => {
    // Federal scholarships
    if (scholarship.scholarship_type === 'federal') {
      const criteria = scholarship.eligibility_criteria || {};

      // Pell Grant - low income
      if (scholarship.name.includes('Pell') && profile.familyIncome < 50000) {
        return true;
      }

      // SEOG - low income
      if (scholarship.name.includes('SEOG') && profile.familyIncome < 30000) {
        return true;
      }

      // Work-Study - need-based
      if (scholarship.name.includes('Work-Study') && profile.familyIncome < 60000) {
        return true;
      }

      // Loans - everyone qualifies
      if (scholarship.name.includes('Loan')) {
        return true;
      }

      // Military grants
      if (scholarship.name.includes('Iraq') || scholarship.name.includes('Afghanistan')) {
        return profile.demographics.includes('military-family');
      }

      return false;
    }

    // State scholarships - match by state (would need state field in scholarship)
    if (scholarship.scholarship_type === 'state') {
      // Basic state matching - in real app would check state field
      return true; // Show all for now
    }

    // National - basic criteria check
    if (scholarship.scholarship_type === 'national') {
      const criteria = scholarship.eligibility_criteria || {};

      // GPA check
      if (criteria.gpa && profile.gpa < criteria.gpa) {
        return false;
      }

      // Income check
      if (criteria.income === 'low' && profile.familyIncome > 60000) {
        return false;
      }

      return true;
    }

    // School-specific - show all for now
    return scholarship.scholarship_type === 'school-specific';
  });

  return matched;
}

async function main() {
  console.log('🎓 SCHOLARSHIP MATCHING TEST - UI SIMULATION');
  console.log('='.repeat(80));
  console.log('Testing what different students would see on the Scholarships page\n');

  for (const test of testProfiles) {
    console.log('═'.repeat(80));
    console.log(`\n👤 ${test.name.toUpperCase()}`);
    console.log(`   GPA: ${test.profile.gpa} | Income: $${test.profile.familyIncome.toLocaleString()} | State: ${test.profile.state}`);
    console.log(`   Demographics: ${test.profile.demographics.join(', ') || 'None'}\n`);

    const matches = await matchScholarships(test.profile);

    // Group by type
    const byType = {
      federal: matches.filter(s => s.scholarship_type === 'federal'),
      state: matches.filter(s => s.scholarship_type === 'state'),
      national: matches.filter(s => s.scholarship_type === 'national'),
      'school-specific': matches.filter(s => s.scholarship_type === 'school-specific')
    };

    console.log(`📊 Total Matches: ${matches.length} scholarships\n`);

    // Federal scholarships
    console.log(`💰 FEDERAL AID (${byType.federal.length} programs):`);
    if (byType.federal.length > 0) {
      byType.federal.forEach(s => {
        const amount = s.amount_max ? `$${s.amount_max.toLocaleString()}` : 'Varies';
        console.log(`   ✅ ${s.name} - Up to ${amount}`);
      });
    } else {
      console.log('   ℹ️  No federal aid matches (may qualify for loans)');
    }

    // State scholarships
    console.log(`\n🏛️  STATE SCHOLARSHIPS (${byType.state.length} programs):`);
    if (byType.state.length > 5) {
      console.log(`   📋 ${byType.state.length} state programs available`);
      console.log(`   Top 3: ${byType.state.slice(0, 3).map(s => s.name).join(', ')}`);
    } else if (byType.state.length > 0) {
      byType.state.forEach(s => {
        const amount = s.amount_max ? `$${s.amount_max.toLocaleString()}` : 'Varies';
        console.log(`   ✅ ${s.name} - ${amount}`);
      });
    }

    // National scholarships
    console.log(`\n🌎 NATIONAL SCHOLARSHIPS (${byType.national.length} programs):`);
    if (byType.national.length > 5) {
      console.log(`   📋 ${byType.national.length} national programs available`);
      console.log(`   Featured: ${byType.national.slice(0, 3).map(s => s.name).join(', ')}`);
    } else if (byType.national.length > 0) {
      byType.national.slice(0, 5).forEach(s => {
        const amount = s.amount_max ? `$${s.amount_max.toLocaleString()}` : 'Varies';
        console.log(`   ✅ ${s.name} - ${amount}`);
      });
    }

    // School-specific
    console.log(`\n🎓 SCHOOL-SPECIFIC (${byType['school-specific'].length} programs):`);
    if (byType['school-specific'].length > 3) {
      console.log(`   📋 ${byType['school-specific'].length} school programs available`);
    }

    // Calculate potential aid
    const totalPotential = matches
      .filter(s => s.amount_max)
      .reduce((sum, s) => sum + s.amount_max, 0);

    console.log(`\n💵 ESTIMATED TOTAL POTENTIAL AID: $${totalPotential.toLocaleString()}`);
    console.log('');
  }

  console.log('═'.repeat(80));
  console.log('\n✅ UI TESTING COMPLETE\n');
  console.log('📍 TO TEST ON ACTUAL UI:');
  console.log('   1. Go to http://localhost:5173/scholarships');
  console.log('   2. Create a profile with different income levels');
  console.log('   3. Verify federal scholarships appear for low-income students');
  console.log('   4. Check that Pell Grant shows $7,395 max amount');
  console.log('   5. Verify loans show up for all students\n');
}

main().catch(console.error);
