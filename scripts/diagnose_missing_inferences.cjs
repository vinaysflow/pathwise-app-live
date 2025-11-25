/**
 * Diagnose Why Schools Don't Have Inferred Data
 *
 * Investigates the HIGH and MEDIUM severity schools to understand why
 * the inference system didn't generate data for them.
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Similarity calculation (copied from generateInferredData.cjs)
function calculateSimilarityScore(school, candidate) {
  let score = 0;
  let weights = 0;

  // Acceptance rate similarity (40% weight)
  if (school.acceptance_rate && candidate.acceptance_rate) {
    const diff = Math.abs(school.acceptance_rate - candidate.acceptance_rate);
    const similarity = Math.max(0, 1 - (diff / 100));
    score += similarity * 0.40;
    weights += 0.40;
  }

  // State match (30% weight)
  if (school.state_code && candidate.state_code) {
    if (school.state_code === candidate.state_code) {
      score += 0.30;
    }
    weights += 0.30;
  }

  // School type match (20% weight)
  if (school.school_type && candidate.school_type) {
    if (school.school_type === candidate.school_type) {
      score += 0.20;
    }
    weights += 0.20;
  }

  // Size similarity (10% weight)
  if (school.undergrad_enrollment && candidate.undergrad_enrollment) {
    const ratio = Math.min(school.undergrad_enrollment, candidate.undergrad_enrollment) /
                  Math.max(school.undergrad_enrollment, candidate.undergrad_enrollment);
    score += ratio * 0.10;
    weights += 0.10;
  }

  return weights > 0 ? score / weights : 0;
}

async function diagnoseMissingInferences() {
  console.log('🔬 DIAGNOSING MISSING INFERRED DATA\n');
  console.log('═'.repeat(80));

  // Sample problematic schools
  const problematicSchools = [
    'Salem University',
    'Capella University',
    'American Public University System',
    'Strayer University-Maryland',
    'University of Phoenix-Arizona'
  ];

  console.log('\n📋 Analyzing why these schools have no inferred data:\n');

  for (const schoolName of problematicSchools) {
    console.log('─'.repeat(80));
    console.log(`\n🏫 ${schoolName}\n`);

    // Fetch the school
    const { data: school, error: schoolError } = await supabase
      .from('schools')
      .select('*')
      .ilike('name', schoolName)
      .limit(1)
      .single();

    if (schoolError || !school) {
      console.log('   ❌ School not found in database\n');
      continue;
    }

    // Check what data it has
    console.log('   Current Data:');
    console.log(`   - Acceptance Rate: ${school.acceptance_rate || 'MISSING'}`);
    console.log(`   - State: ${school.state_code || 'MISSING'}`);
    console.log(`   - School Type: ${school.school_type || 'MISSING'}`);
    console.log(`   - Enrollment: ${school.undergrad_enrollment || 'MISSING'}`);
    console.log(`   - Real GPA Data: ${school.gpa_25 ? 'YES' : 'NO'}`);
    console.log(`   - Inferred GPA Data: ${school.gpa_25_inferred ? 'YES' : 'NO'}`);

    // Try to find similar schools
    console.log('\n   🔍 Searching for similar schools...\n');

    const { data: allSchools } = await supabase
      .from('schools')
      .select('id, name, acceptance_rate, state_code, school_type, undergrad_enrollment, gpa_25, gpa_75, sat_25th, sat_75th')
      .not('gpa_25', 'is', null)
      .not('id', 'eq', school.id);

    if (!allSchools || allSchools.length === 0) {
      console.log('   ❌ No schools with real data found\n');
      continue;
    }

    // Calculate similarity scores
    const candidates = allSchools
      .map(candidate => ({
        ...candidate,
        similarity: calculateSimilarityScore(school, candidate)
      }))
      .filter(c => c.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    if (candidates.length === 0) {
      console.log('   ❌ No similar schools found (all similarity scores = 0)\n');
      console.log('   🔎 Reason: School has insufficient metadata for matching:');
      if (!school.acceptance_rate) console.log('      • Missing acceptance_rate (40% weight)');
      if (!school.state_code) console.log('      • Missing state_code (30% weight)');
      if (!school.school_type) console.log('      • Missing school_type (20% weight)');
      if (!school.undergrad_enrollment) console.log('      • Missing undergrad_enrollment (10% weight)');
      console.log('\n   💡 Solution: Enrich school metadata first, then re-run inference\n');
      continue;
    }

    console.log(`   ✅ Found ${candidates.length} similar schools:\n`);

    candidates.forEach((c, i) => {
      console.log(`   ${i + 1}. ${c.name}`);
      console.log(`      Similarity: ${(c.similarity * 100).toFixed(0)}%`);
      console.log(`      Acceptance Rate: ${c.acceptance_rate}%`);
      console.log(`      State: ${c.state_code || 'N/A'}`);
      console.log(`      Type: ${c.school_type || 'N/A'}`);
      console.log(`      GPA Range: ${c.gpa_25} - ${c.gpa_75}`);
      console.log(`      SAT Range: ${c.sat_25th} - ${c.sat_75th}\n`);
    });

    // Calculate what the inferred data WOULD be
    const avgGpa25 = candidates.reduce((sum, c) => sum + c.gpa_25, 0) / candidates.length;
    const avgGpa75 = candidates.reduce((sum, c) => sum + c.gpa_75, 0) / candidates.length;
    const avgSat25 = candidates.reduce((sum, c) => sum + c.sat_25th, 0) / candidates.length;
    const avgSat75 = candidates.reduce((sum, c) => sum + c.sat_75th, 0) / candidates.length;
    const avgConfidence = candidates.reduce((sum, c) => sum + c.similarity, 0) / candidates.length;

    console.log('   📊 Potential Inferred Data:');
    console.log(`      GPA Range: ${avgGpa25.toFixed(2)} - ${avgGpa75.toFixed(2)}`);
    console.log(`      SAT Range: ${Math.round(avgSat25)} - ${Math.round(avgSat75)}`);
    console.log(`      Confidence: ${(avgConfidence * 100).toFixed(0)}%`);

    if (avgConfidence < 0.50) {
      console.log('\n   ⚠️  Confidence below 50% threshold - would be rejected by inference system');
      console.log('   💡 Solution: Lower confidence threshold OR enrich school metadata\n');
    } else {
      console.log('\n   ✅ Confidence above 50% - SHOULD have inferred data!');
      console.log('   🔎 Possible reasons it was skipped:');
      console.log('      1. Inference script hasn\'t been run yet');
      console.log('      2. School was added after last inference run');
      console.log('      3. Bug in inference script logic\n');
    }
  }

  console.log('═'.repeat(80));
  console.log('\n📈 DIAGNOSIS SUMMARY\n');
  console.log('Main reasons schools lack inferred data:\n');
  console.log('1. 🔴 Missing Metadata (acceptance_rate, state_code, school_type)');
  console.log('   → Can\'t find similar schools without metadata');
  console.log('   → Solution: Scrape/enrich metadata first\n');

  console.log('2. 🟡 Low Similarity Scores (<50% confidence)');
  console.log('   → Similar schools exist but confidence too low');
  console.log('   → Solution: Lower threshold OR improve matching algorithm\n');

  console.log('3. 🟢 Inference Script Not Run');
  console.log('   → Data is inferrable but script hasn\'t processed it');
  console.log('   → Solution: Run generateInferredData.cjs\n');

  console.log('═'.repeat(80));
  console.log('\n💡 RECOMMENDATIONS:\n');
  console.log('Option 1: Metadata Enrichment (BEST)');
  console.log('  - Scrape missing acceptance rates from College Navigator');
  console.log('  - Fill in missing state_code and school_type');
  console.log('  - Re-run inference with better metadata');
  console.log('  - Would likely get 80%+ of HIGH severity schools\n');

  console.log('Option 2: Lower Confidence Threshold');
  console.log('  - Change MIN_CONFIDENCE from 0.50 to 0.35');
  console.log('  - Would capture more schools but with lower accuracy');
  console.log('  - Trade-off: quantity vs quality\n');

  console.log('Option 3: Acceptance Rate Baseline');
  console.log('  - For schools with ONLY acceptance_rate data');
  console.log('  - Use national percentile distributions');
  console.log('  - Example: 70% acceptance → GPA ~3.0-3.5, SAT ~1000-1200');
  console.log('  - Better than nothing, 25-30% confidence\n');

  console.log('Option 4: Keep Using National Benchmarks');
  console.log('  - Current fallback system works fine');
  console.log('  - 30-35% confidence, conservative estimates');
  console.log('  - Transparent about data limitations\n');

  console.log('═'.repeat(80));
}

diagnoseMissingInferences()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('❌ Diagnosis failed:', err.message);
    console.error(err);
    process.exit(1);
  });
