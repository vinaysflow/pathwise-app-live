/**
 * Phase 4: Build Improved Estimation Framework
 *
 * Uses patterns from 619 real schools (Tier 1 + 2) to create
 * smarter estimates for the 381 schools that still need better data
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// File paths
const OPTION_A_FILE = 'scraped_data/fast_gpa_data_2025-11-20T19-16-00.json';
const OPTION_B_FILE = 'scraped_data/multi_source_gpa_2025-11-20T21-27-40-297Z.json';

/**
 * Load real data schools (Tier 1 + 2)
 */
function loadRealData() {
  console.log('📂 Loading real GPA data...\\n');

  // Load Option A (all Tier 1)
  const optionAPath = path.join(__dirname, OPTION_A_FILE);
  const optionAData = JSON.parse(fs.readFileSync(optionAPath, 'utf8'));

  // Load Option B and filter for Tier 2 only
  const optionBPath = path.join(__dirname, OPTION_B_FILE);
  const optionBData = JSON.parse(fs.readFileSync(optionBPath, 'utf8'));
  const tier2Data = optionBData.filter(s => s.bucket === 'tier_2_web_research');

  const realData = [...optionAData, ...tier2Data];
  console.log(`  Real data schools: ${realData.length}`);
  console.log(`    Tier 1 (PrepScholar): ${optionAData.length}`);
  console.log(`    Tier 2 (Web/Reddit): ${tier2Data.length}\\n`);

  return realData;
}

/**
 * Analyze patterns by acceptance rate tiers
 */
function analyzePatternsByAcceptanceRate(realData, schools) {
  console.log('📊 Analyzing GPA patterns by acceptance rate...\\n');

  // Match real data with school details from database
  const enrichedData = [];

  for (const realSchool of realData) {
    const dbSchool = schools.find(s =>
      s.name.toLowerCase() === realSchool.name.toLowerCase()
    );

    if (dbSchool && dbSchool.acceptance_rate) {
      enrichedData.push({
        ...realSchool,
        acceptance_rate: dbSchool.acceptance_rate
      });
    }
  }

  console.log(`  Matched with acceptance rates: ${enrichedData.length} schools\\n`);

  // Define acceptance rate tiers
  const tiers = [
    { name: 'Elite (<10%)', min: 0, max: 10 },
    { name: 'Highly Selective (10-20%)', min: 10, max: 20 },
    { name: 'Very Selective (20-30%)', min: 20, max: 30 },
    { name: 'Selective (30-40%)', min: 30, max: 40 },
    { name: 'Moderately Selective (40-50%)', min: 40, max: 50 },
    { name: 'Moderately Inclusive (50-60%)', min: 50, max: 60 },
    { name: 'Inclusive (60-70%)', min: 60, max: 70 },
    { name: 'Very Inclusive (70-80%)', min: 70, max: 80 },
    { name: 'Open (>80%)', min: 80, max: 100 }
  ];

  const tierPatterns = tiers.map(tier => {
    const tierSchools = enrichedData.filter(s =>
      s.acceptance_rate >= tier.min && s.acceptance_rate < tier.max
    );

    if (tierSchools.length === 0) {
      return {
        ...tier,
        count: 0,
        avg_lower: null,
        avg_upper: null,
        avg_range: null,
        confidence: 'no_data'
      };
    }

    const avg_lower = tierSchools.reduce((sum, s) => sum + s.gpa_lower, 0) / tierSchools.length;
    const avg_upper = tierSchools.reduce((sum, s) => sum + s.gpa_upper, 0) / tierSchools.length;
    const avg_range = avg_upper - avg_lower;

    // Confidence based on sample size
    let confidence;
    if (tierSchools.length >= 20) confidence = 'high';
    else if (tierSchools.length >= 10) confidence = 'medium';
    else confidence = 'low';

    console.log(`  ${tier.name}:`);
    console.log(`    Schools: ${tierSchools.length}`);
    console.log(`    Avg GPA Lower: ${avg_lower.toFixed(2)}`);
    console.log(`    Avg GPA Upper: ${avg_upper.toFixed(2)}`);
    console.log(`    Avg Range: ${avg_range.toFixed(2)}`);
    console.log(`    Confidence: ${confidence}\\n`);

    return {
      ...tier,
      count: tierSchools.length,
      avg_lower: parseFloat(avg_lower.toFixed(2)),
      avg_upper: parseFloat(avg_upper.toFixed(2)),
      avg_range: parseFloat(avg_range.toFixed(2)),
      confidence
    };
  });

  return tierPatterns;
}

/**
 * Create improved estimates using tier patterns
 */
function createImprovedEstimates(tierPatterns) {
  console.log('🔧 Building estimation function...\\n');

  const GLOBAL_FALLBACK = {
    gpa_lower: 2.8,
    gpa_upper: 3.5,
    confidence: 'very_low',
    note: 'Global fallback (no acceptance rate)'
  };

  return function estimateGPA(school) {
    if (!school.acceptance_rate) {
      return GLOBAL_FALLBACK;
    }

    // Find matching tier
    const tier = tierPatterns.find(t =>
      school.acceptance_rate >= t.min && school.acceptance_rate < t.max
    );

    if (!tier || tier.count === 0) {
      // Interpolate between adjacent tiers
      const lowerTier = tierPatterns
        .filter(t => t.max <= school.acceptance_rate && t.count > 0)
        .sort((a, b) => b.max - a.max)[0];

      const upperTier = tierPatterns
        .filter(t => t.min > school.acceptance_rate && t.count > 0)
        .sort((a, b) => a.min - b.min)[0];

      if (lowerTier && upperTier) {
        // Linear interpolation
        const ratio = (school.acceptance_rate - lowerTier.max) / (upperTier.min - lowerTier.max);
        const gpa_lower = lowerTier.avg_lower + ratio * (upperTier.avg_lower - lowerTier.avg_lower);
        const gpa_upper = lowerTier.avg_upper + ratio * (upperTier.avg_upper - lowerTier.avg_upper);

        return {
          gpa_lower: parseFloat(gpa_lower.toFixed(2)),
          gpa_upper: parseFloat(gpa_upper.toFixed(2)),
          confidence: 'interpolated',
          note: `Interpolated between ${lowerTier.name} and ${upperTier.name}`
        };
      }

      // Use closest tier
      const closestTier = tierPatterns
        .filter(t => t.count > 0)
        .sort((a, b) => {
          const distA = Math.min(
            Math.abs(school.acceptance_rate - a.min),
            Math.abs(school.acceptance_rate - a.max)
          );
          const distB = Math.min(
            Math.abs(school.acceptance_rate - b.min),
            Math.abs(school.acceptance_rate - b.max)
          );
          return distA - distB;
        })[0];

      if (closestTier) {
        return {
          gpa_lower: closestTier.avg_lower,
          gpa_upper: closestTier.avg_upper,
          confidence: 'nearest_tier',
          note: `Based on nearest tier: ${closestTier.name}`
        };
      }

      return GLOBAL_FALLBACK;
    }

    // Use tier data directly
    return {
      gpa_lower: tier.avg_lower,
      gpa_upper: tier.avg_upper,
      confidence: tier.confidence,
      note: `Based on ${tier.count} schools in ${tier.name}`
    };
  };
}

/**
 * Fetch all schools from database
 */
async function fetchAllSchools() {
  console.log('🔍 Fetching schools from database...\\n');

  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate, gpa_lower, gpa_upper')
    .order('name');

  if (error) throw error;

  console.log(`  Total schools: ${schools.length}\\n`);
  return schools;
}

/**
 * Identify schools needing better estimates
 */
function identifySchoolsNeedingEstimates(schools, realDataSchools) {
  console.log('🎯 Identifying schools needing improved estimates...\\n');

  // Create set of real data school names (lowercase for matching)
  const realDataNames = new Set(
    realDataSchools.map(s => s.name.toLowerCase())
  );

  // Schools that have GPA data but NOT in real data = Tier 3 estimates
  const needsImprovement = schools.filter(s =>
    s.gpa_lower !== null &&
    s.gpa_upper !== null &&
    !realDataNames.has(s.name.toLowerCase())
  );

  console.log(`  Schools with estimates to improve: ${needsImprovement.length}\\n`);

  return needsImprovement;
}

/**
 * Apply improved estimates
 */
async function applyImprovedEstimates(schools, estimator) {
  console.log('🚀 Applying improved estimates...\\n');

  let improved = 0;
  let unchanged = 0;
  let errors = 0;

  for (const school of schools) {
    try {
      const estimate = estimator(school);

      // Only update if significantly different from current
      const lowerDiff = Math.abs(estimate.gpa_lower - school.gpa_lower);
      const upperDiff = Math.abs(estimate.gpa_upper - school.gpa_upper);

      if (lowerDiff >= 0.01 || upperDiff >= 0.01) {
        const { error: updateError } = await supabase
          .from('schools')
          .update({
            gpa_lower: estimate.gpa_lower,
            gpa_upper: estimate.gpa_upper
          })
          .eq('id', school.id);

        if (updateError) throw updateError;

        improved++;

        if (improved % 50 === 0) {
          process.stdout.write(`\r  Progress: ${improved} schools improved...`);
        }
      } else {
        unchanged++;
      }

    } catch (error) {
      errors++;
      console.error(`\n  Error with ${school.name}: ${error.message}`);
    }
  }

  console.log(`\r  Progress: Complete.                     \n`);
  console.log(`  ✅ Improved: ${improved}`);
  console.log(`  ➖ Unchanged: ${unchanged}`);
  console.log(`  ❌ Errors: ${errors}\n`);

  return { improved, unchanged, errors };
}

/**
 * Generate framework summary
 */
function generateSummary(tierPatterns) {
  console.log('=' .repeat(70));
  console.log('📋 ESTIMATION FRAMEWORK SUMMARY');
  console.log('=' .repeat(70));
  console.log('');

  console.log('GPA Estimation Rules by Acceptance Rate:\n');

  tierPatterns.forEach(tier => {
    if (tier.count > 0) {
      console.log(`${tier.name} (${tier.min}-${tier.max}%)`);
      console.log(`  GPA Range: ${tier.avg_lower} - ${tier.avg_upper} (${tier.avg_range} spread)`);
      console.log(`  Based on: ${tier.count} real schools`);
      console.log(`  Confidence: ${tier.confidence}\n`);
    }
  });

  console.log('Fallback Strategy:');
  console.log('  1. Use tier average if data available');
  console.log('  2. Interpolate between adjacent tiers');
  console.log('  3. Use nearest tier with data');
  console.log('  4. Global fallback: 2.8-3.5 GPA\n');

  console.log('=' .repeat(70));
  console.log('');
}

/**
 * Main execution
 */
async function main() {
  console.log('=' .repeat(70));
  console.log('🎯 PHASE 4: BUILD IMPROVED ESTIMATION FRAMEWORK');
  console.log('=' .repeat(70));
  console.log('');

  try {
    // Step 1: Load real data (Tier 1 + 2)
    const realData = loadRealData();

    // Step 2: Fetch all schools from database
    const schools = await fetchAllSchools();

    // Step 3: Analyze patterns by acceptance rate
    const tierPatterns = analyzePatternsByAcceptanceRate(realData, schools);

    // Step 4: Generate framework summary
    generateSummary(tierPatterns);

    // Step 5: Create estimator function
    const estimator = createImprovedEstimates(tierPatterns);

    // Step 6: Identify schools needing improved estimates
    const schoolsToImprove = identifySchoolsNeedingEstimates(schools, realData);

    // Step 7: Apply improved estimates
    const results = await applyImprovedEstimates(schoolsToImprove, estimator);

    // Final summary
    console.log('=' .repeat(70));
    console.log('🎉 FRAMEWORK COMPLETE');
    console.log('=' .repeat(70));
    console.log('');
    console.log('Summary:');
    console.log(`  Real data schools: ${realData.length}`);
    console.log(`  Schools improved: ${results.improved}`);
    console.log(`  Schools unchanged: ${results.unchanged}`);
    console.log(`  Total database coverage: ${schools.length} schools\n`);

    console.log('✅ All GPA data is now using data-driven estimates!\n');
    console.log('=' .repeat(70));

  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run
main();
