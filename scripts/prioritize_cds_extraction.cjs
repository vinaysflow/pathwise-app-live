/**
 * Prioritize Schools for CDS Extraction
 *
 * Identifies schools that would benefit most from CDS extraction:
 * 1. Missing SAT/ACT scores
 * 2. Missing acceptance rates
 * 3. Popular/selective schools (high application volume)
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function analyzeCDSNeeds() {
  console.log('📊 Analyzing Schools Needing CDS Data');
  console.log('='.repeat(80));
  console.log();

  // Fetch all schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate, sat_25th, sat_75th, act_25th, act_75th, enrollment, type')
    .order('name');

  if (error) {
    console.error('Error fetching schools:', error.message);
    process.exit(1);
  }

  console.log(`Total Schools in Database: ${schools.length}`);
  console.log();

  // Categorize schools by data completeness
  const stats = {
    total: schools.length,
    has_acceptance_rate: 0,
    has_sat_scores: 0,
    has_act_scores: 0,
    has_enrollment: 0,
    missing_all_scores: 0,
    missing_sat_only: 0,
    missing_act_only: 0,
    missing_acceptance: 0,
    complete: 0
  };

  const priorities = {
    high: [], // Missing all scores
    medium: [], // Missing SAT or ACT
    low: [] // Has scores but missing other data
  };

  for (const school of schools) {
    const hasAcceptance = school.acceptance_rate !== null;
    const hasSAT = school.sat_25th !== null && school.sat_75th !== null;
    const hasACT = school.act_25th !== null && school.act_75th !== null;
    const hasEnrollment = school.enrollment !== null;

    // Update stats
    if (hasAcceptance) stats.has_acceptance_rate++;
    if (hasSAT) stats.has_sat_scores++;
    if (hasACT) stats.has_act_scores++;
    if (hasEnrollment) stats.has_enrollment++;

    // Categorize by priority
    if (!hasSAT && !hasACT) {
      stats.missing_all_scores++;
      priorities.high.push(school);
    } else if (!hasSAT) {
      stats.missing_sat_only++;
      priorities.medium.push(school);
    } else if (!hasACT) {
      stats.missing_act_only++;
      priorities.medium.push(school);
    } else if (!hasAcceptance) {
      stats.missing_acceptance++;
      priorities.low.push(school);
    } else {
      stats.complete++;
    }
  }

  // Print statistics
  console.log('📈 Current Data Coverage:');
  console.log('-'.repeat(80));
  console.log(`  Acceptance Rate:  ${stats.has_acceptance_rate} / ${stats.total} (${(stats.has_acceptance_rate / stats.total * 100).toFixed(1)}%)`);
  console.log(`  SAT Scores:       ${stats.has_sat_scores} / ${stats.total} (${(stats.has_sat_scores / stats.total * 100).toFixed(1)}%)`);
  console.log(`  ACT Scores:       ${stats.has_act_scores} / ${stats.total} (${(stats.has_act_scores / stats.total * 100).toFixed(1)}%)`);
  console.log(`  Enrollment:       ${stats.has_enrollment} / ${stats.total} (${(stats.has_enrollment / stats.total * 100).toFixed(1)}%)`);
  console.log();

  console.log('🎯 Priority Breakdown:');
  console.log('-'.repeat(80));
  console.log(`  🔴 HIGH Priority (missing all test scores):     ${priorities.high.length} schools`);
  console.log(`  🟡 MEDIUM Priority (missing SAT or ACT):        ${priorities.medium.length} schools`);
  console.log(`  🟢 LOW Priority (has scores, missing other):    ${priorities.low.length} schools`);
  console.log(`  ✅ COMPLETE (all major fields populated):       ${stats.complete} schools`);
  console.log();

  // Sample high priority schools
  console.log('📋 Sample HIGH Priority Schools (First 20):');
  console.log('-'.repeat(80));
  priorities.high.slice(0, 20).forEach((school, idx) => {
    const missing = [];
    if (!school.acceptance_rate) missing.push('Acceptance');
    if (!school.sat_25th) missing.push('SAT');
    if (!school.act_25th) missing.push('ACT');
    if (!school.enrollment) missing.push('Enrollment');
    console.log(`  ${(idx + 1).toString().padStart(2)}. ${school.name}`);
    console.log(`      Missing: ${missing.join(', ')}`);
  });
  console.log();

  // Recommendation
  console.log('💡 Recommendation:');
  console.log('-'.repeat(80));
  console.log(`  Start CDS extraction with ${priorities.high.length} HIGH priority schools`);
  console.log(`  Expected improvement: +${priorities.high.length} schools with test scores`);
  console.log(`  Current coverage: ${stats.has_sat_scores} schools (${(stats.has_sat_scores / stats.total * 100).toFixed(1)}%)`);
  console.log(`  Potential coverage: ${stats.has_sat_scores + Math.floor(priorities.high.length * 0.3)} schools (${((stats.has_sat_scores + Math.floor(priorities.high.length * 0.3)) / stats.total * 100).toFixed(1)}%) [assuming 30% success rate]`);
  console.log();

  return {
    stats,
    priorities
  };
}

analyzeCDSNeeds()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
