/**
 * Comprehensive Database Audit
 *
 * Checks for:
 * - Data consistency issues
 * - Missing/invalid data
 * - Duplicates
 * - Schema issues
 * - Data quality problems
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function audit() {
  console.log('\n🔍 COMPREHENSIVE DATABASE AUDIT\n');
  console.log('='.repeat(80) + '\n');

  const issues = [];
  const warnings = [];

  // ============================================
  // 1. SCHOOLS TABLE AUDIT
  // ============================================
  console.log('1️⃣  SCHOOLS TABLE\n');

  const { data: allSchools, error: schoolsError } = await supabase
    .from('schools')
    .select('*');

  if (schoolsError) {
    console.log('❌ Error fetching schools:', schoolsError.message);
    return;
  }

  console.log(`Total schools: ${allSchools.length}\n`);

  // 1.1 Acceptance Rate Issues
  console.log('📊 Acceptance Rates:\n');

  const invalidRates = allSchools.filter(s => s.acceptance_rate && (s.acceptance_rate < 0 || s.acceptance_rate > 1));
  const nullRates = allSchools.filter(s => !s.acceptance_rate);
  const veryLowRates = allSchools.filter(s => s.acceptance_rate && s.acceptance_rate < 0.01);

  console.log(`  Valid rates (0-1): ${allSchools.length - invalidRates.length - nullRates.length}`);
  console.log(`  Null rates: ${nullRates.length}`);
  console.log(`  Very low (< 1%): ${veryLowRates.length}`);

  if (invalidRates.length > 0) {
    issues.push(`${invalidRates.length} schools have invalid acceptance rates (< 0 or > 1)`);
    console.log(`  ❌ Invalid rates: ${invalidRates.length}`);
    invalidRates.slice(0, 5).forEach(s => {
      console.log(`     ${s.name}: ${s.acceptance_rate}`);
    });
  } else {
    console.log(`  ✅ No invalid rates`);
  }

  if (veryLowRates.length > 50) {
    warnings.push(`${veryLowRates.length} schools have very low acceptance rates (< 1%) - verify these are correct`);
  }

  console.log('');

  // 1.2 State Field Consistency
  console.log('🗺️  State Field Consistency:\n');

  const fullStateNames = allSchools.filter(s => s.state && s.state.length > 2);
  const mixedCase = allSchools.filter(s => s.state && s.state !== s.state.toUpperCase() && s.state.length <= 2);
  const missingState = allSchools.filter(s => !s.state && !s.state_code);

  console.log(`  Standard 2-letter codes: ${allSchools.length - fullStateNames.length - missingState.length}`);
  console.log(`  Full state names: ${fullStateNames.length}`);
  console.log(`  Missing state data: ${missingState.length}`);

  if (fullStateNames.length > 0) {
    issues.push(`${fullStateNames.length} schools have full state names instead of abbreviations`);
    console.log(`  ⚠️  Schools with full state names (first 10):`);
    fullStateNames.slice(0, 10).forEach(s => {
      console.log(`     ${s.name}: "${s.state}"`);
    });
  }

  if (mixedCase.length > 0) {
    warnings.push(`${mixedCase.length} schools have mixed-case state codes`);
  }

  console.log('');

  // 1.3 Duplicate School Names
  console.log('👥 Duplicate Detection:\n');

  const nameCount = {};
  allSchools.forEach(s => {
    nameCount[s.name] = (nameCount[s.name] || 0) + 1;
  });

  const duplicates = Object.entries(nameCount).filter(([_, count]) => count > 1);

  if (duplicates.length > 0) {
    issues.push(`${duplicates.length} duplicate school names found`);
    console.log(`  ❌ ${duplicates.length} duplicate names:`);
    duplicates.slice(0, 10).forEach(([name, count]) => {
      console.log(`     ${name}: ${count} entries`);
    });
  } else {
    console.log(`  ✅ No duplicate school names`);
  }

  console.log('');

  // 1.4 Missing Critical Fields
  console.log('📋 Critical Fields:\n');

  const missingName = allSchools.filter(s => !s.name);
  const missingId = allSchools.filter(s => !s.id);

  console.log(`  Schools with name: ${allSchools.length - missingName.length} / ${allSchools.length}`);
  console.log(`  Schools with ID: ${allSchools.length - missingId.length} / ${allSchools.length}`);

  if (missingName.length > 0) {
    issues.push(`${missingName.length} schools missing name field`);
  }
  if (missingId.length > 0) {
    issues.push(`${missingId.length} schools missing ID field`);
  }

  console.log('');

  // 1.5 SAT/ACT Data
  console.log('🎯 Test Score Data:\n');

  const withSAT = allSchools.filter(s => s.sat_25th || s.sat_75th || s.sat_lower || s.sat_upper);
  const withACT = allSchools.filter(s => s.act_25th || s.act_75th || s.act_lower || s.act_upper);
  const withGPA = allSchools.filter(s => s.gpa_25 || s.gpa_75 || s.gpa_lower || s.gpa_upper);

  console.log(`  Schools with SAT data: ${withSAT.length} (${(withSAT.length / allSchools.length * 100).toFixed(1)}%)`);
  console.log(`  Schools with ACT data: ${withACT.length} (${(withACT.length / allSchools.length * 100).toFixed(1)}%)`);
  console.log(`  Schools with GPA data: ${withGPA.length} (${(withGPA.length / allSchools.length * 100).toFixed(1)}%)`);

  if (withSAT.length < allSchools.length * 0.5) {
    warnings.push(`Only ${(withSAT.length / allSchools.length * 100).toFixed(1)}% of schools have SAT data`);
  }

  console.log('');

  // 1.6 Strengths/Programs Data
  console.log('💪 Academic Strengths:\n');

  const withStrengths = allSchools.filter(s => s.strengths && s.strengths.length > 0);
  const withPrograms = allSchools.filter(s => s.programs && Object.keys(s.programs).length > 0);

  console.log(`  Schools with strengths: ${withStrengths.length} (${(withStrengths.length / allSchools.length * 100).toFixed(1)}%)`);
  console.log(`  Schools with programs: ${withPrograms.length} (${(withPrograms.length / allSchools.length * 100).toFixed(1)}%)`);

  if (withStrengths.length < 100) {
    warnings.push(`Only ${withStrengths.length} schools have strengths data - program fit filter will exclude most schools`);
  }

  console.log('');

  // 1.7 Financial Data
  console.log('💰 Financial Data:\n');

  const withTuition = allSchools.filter(s => s.tuition || s.tuition_in_state || s.tuition_out_of_state);
  const publicSchools = allSchools.filter(s => s.school_type === 'public');
  const privateSchools = allSchools.filter(s => s.school_type === 'private');

  console.log(`  Schools with tuition data: ${withTuition.length} (${(withTuition.length / allSchools.length * 100).toFixed(1)}%)`);
  console.log(`  Public schools: ${publicSchools.length}`);
  console.log(`  Private schools: ${privateSchools.length}`);
  console.log(`  Unknown type: ${allSchools.length - publicSchools.length - privateSchools.length}`);

  console.log('');

  // ============================================
  // 2. APPLICATIONS TABLE AUDIT
  // ============================================
  console.log('2️⃣  USER_APPLICATIONS TABLE\n');

  const { data: allApps } = await supabase
    .from('user_applications')
    .select('*');

  console.log(`Total applications: ${allApps?.length || 0}\n`);

  if (allApps && allApps.length > 0) {
    // Check for orphaned applications (school_id doesn't exist)
    const schoolIds = new Set(allSchools.map(s => s.id));
    const orphanedApps = allApps.filter(app => !schoolIds.has(app.school_id));

    if (orphanedApps.length > 0) {
      issues.push(`${orphanedApps.length} applications reference non-existent schools`);
      console.log(`  ❌ Orphaned applications: ${orphanedApps.length}`);
      orphanedApps.slice(0, 5).forEach(app => {
        console.log(`     School ID: ${app.school_id}, User: ${app.user_id}`);
      });
    } else {
      console.log(`  ✅ No orphaned applications`);
    }

    // Check for old test data
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const oldApps = allApps.filter(app => new Date(app.created_at) < sevenDaysAgo);

    if (oldApps.length > 0) {
      warnings.push(`${oldApps.length} applications older than 7 days (potential test data)`);
      console.log(`  ⚠️  Old applications (> 7 days): ${oldApps.length}`);
    }

    // User distribution
    const userCounts = {};
    allApps.forEach(app => {
      userCounts[app.user_id] = (userCounts[app.user_id] || 0) + 1;
    });

    const uniqueUsers = Object.keys(userCounts).length;
    const avgAppsPerUser = (allApps.length / uniqueUsers).toFixed(1);

    console.log(`  Unique users: ${uniqueUsers}`);
    console.log(`  Avg apps per user: ${avgAppsPerUser}`);
  } else {
    console.log(`  ℹ️  No applications in database`);
  }

  console.log('');

  // ============================================
  // 3. DATA QUALITY CHECKS
  // ============================================
  console.log('3️⃣  DATA QUALITY CHECKS\n');

  // Elite schools verification
  console.log('🎓 Elite Schools Verification:\n');

  const eliteSchools = [
    'Stanford University',
    'Harvard University',
    'Massachusetts Institute of Technology',
    'Princeton University',
    'Yale University',
    'Columbia University in the City of New York',
    'University of Pennsylvania',
    'Duke University',
    'California Institute of Technology',
    'Dartmouth College'
  ];

  let eliteFound = 0;
  let eliteIssues = 0;

  for (const name of eliteSchools) {
    const school = allSchools.find(s => s.name === name || s.name.includes(name.split(' ')[0]));
    if (school) {
      eliteFound++;
      const rate = school.acceptance_rate * 100;
      const isValid = rate > 0 && rate < 20;
      if (!isValid) {
        eliteIssues++;
        console.log(`  ⚠️  ${school.name}: ${rate.toFixed(2)}% (suspicious)`);
      }
    } else {
      eliteIssues++;
      console.log(`  ❌ Missing: ${name}`);
    }
  }

  console.log(`  Elite schools found: ${eliteFound} / ${eliteSchools.length}`);
  console.log(`  With valid data: ${eliteFound - eliteIssues} / ${eliteFound}`);

  console.log('');

  // ============================================
  // FINAL SUMMARY
  // ============================================
  console.log('='.repeat(80));
  console.log('\n📋 AUDIT SUMMARY\n');

  if (issues.length === 0 && warnings.length === 0) {
    console.log('🎉 ✅ DATABASE IS HEALTHY!\n');
    console.log('No critical issues or warnings found.\n');
  } else {
    if (issues.length > 0) {
      console.log(`❌ CRITICAL ISSUES (${issues.length}):\n`);
      issues.forEach((issue, i) => {
        console.log(`${i + 1}. ${issue}`);
      });
      console.log('');
    }

    if (warnings.length > 0) {
      console.log(`⚠️  WARNINGS (${warnings.length}):\n`);
      warnings.forEach((warning, i) => {
        console.log(`${i + 1}. ${warning}`);
      });
      console.log('');
    }
  }

  console.log('='.repeat(80));
  console.log('\n💡 RECOMMENDATIONS:\n');

  if (fullStateNames.length > 0) {
    console.log('• Standardize state fields to 2-letter codes');
  }

  if (withStrengths.length < 500) {
    console.log('• Add strengths data to more schools for better matching');
  }

  if (oldApps && oldApps.length > 5) {
    console.log('• Run cleanup script to remove old test data:');
    console.log('  node scripts/cleanup_test_data.cjs');
  }

  if (orphanedApps && orphanedApps.length > 0) {
    console.log('• Clean up orphaned applications');
  }

  console.log('');
}

audit()
  .then(() => {
    console.log('✅ Audit complete\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Audit failed:', error);
    process.exit(1);
  });
