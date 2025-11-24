/**
 * Generate Inferred Admission Data
 *
 * For schools missing GPA/SAT data, infer values from similar schools.
 * Similarity based on:
 * - Acceptance rate (±10%)
 * - School type (public/private)
 * - School size (±50%)
 * - Geographic region (same state preferred)
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Configuration
const CONFIG = {
  MIN_SIMILAR_SCHOOLS: 3,      // Need 3+ similar schools to attempt inference (lowered from 5 to increase coverage)
  MIN_DATA_POINTS: 3,           // Need 3+ data points to calculate median (can be < MIN_SIMILAR_SCHOOLS)
  MAX_SIMILAR_SCHOOLS: 15,
  IDEAL_SAMPLE_SIZE: 5,         // Ideal sample size for confidence calculation (penalize samples < 5)
  ACCEPTANCE_RATE_TOLERANCE: 0.10, // ±10%
  SIZE_TOLERANCE: 0.50, // ±50%
  MIN_CONFIDENCE: 0.50,
  BATCH_SIZE: 50, // Process schools in batches
};

/**
 * Calculate Jaccard similarity between two arrays
 */
function jaccardSimilarity(arr1, arr2) {
  if (!arr1 || !arr2 || arr1.length === 0 || arr2.length === 0) return 0;

  const set1 = new Set(arr1.map(s => s.toLowerCase()));
  const set2 = new Set(arr2.map(s => s.toLowerCase()));

  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  return intersection.size / union.size;
}

/**
 * Calculate similarity score between two schools
 */
function calculateSimilarity(targetSchool, candidateSchool) {
  let score = 0;
  let weights = 0;

  // Acceptance rate similarity (30% weight - reduced from 40% to make room for strengths)
  if (targetSchool.acceptance_rate && candidateSchool.acceptance_rate) {
    const arDiff = Math.abs(targetSchool.acceptance_rate - candidateSchool.acceptance_rate);
    const arSimilarity = Math.max(0, 1 - (arDiff / CONFIG.ACCEPTANCE_RATE_TOLERANCE));
    score += arSimilarity * 0.30;
    weights += 0.30;
  }

  // Academic strengths similarity (25% weight - NEW!)
  if (targetSchool.strengths && candidateSchool.strengths &&
      Array.isArray(targetSchool.strengths) && Array.isArray(candidateSchool.strengths) &&
      targetSchool.strengths.length > 0 && candidateSchool.strengths.length > 0) {
    const strengthSimilarity = jaccardSimilarity(targetSchool.strengths, candidateSchool.strengths);
    score += strengthSimilarity * 0.25;
    weights += 0.25;
  }

  // School type match (20% weight - reduced from 30%)
  if (targetSchool.type && candidateSchool.type) {
    if (targetSchool.type === candidateSchool.type) {
      score += 0.20;
    }
    weights += 0.20;
  }

  // Size similarity (15% weight - reduced from 20%)
  if (targetSchool.enrollment && candidateSchool.enrollment) {
    const sizeDiff = Math.abs(targetSchool.enrollment - candidateSchool.enrollment);
    const avgSize = (targetSchool.enrollment + candidateSchool.enrollment) / 2;
    const sizeRatio = sizeDiff / avgSize;
    const sizeSimilarity = Math.max(0, 1 - (sizeRatio / CONFIG.SIZE_TOLERANCE));
    score += sizeSimilarity * 0.15;
    weights += 0.15;
  }

  // Geographic proximity (10% weight - unchanged)
  if (targetSchool.state && candidateSchool.state) {
    if (targetSchool.state === candidateSchool.state) {
      score += 0.10;
    }
    weights += 0.10;
  }

  // Normalize score by actual weights used
  return weights > 0 ? score / weights : 0;
}

/**
 * Find similar schools for inference
 */
async function findSimilarSchools(targetSchool) {
  try {
    // Base query for schools with admission data
    let query = supabase
      .from('schools')
      .select('id, name, acceptance_rate, type, state, enrollment, strengths, gpa_25, gpa_75, sat_25th, sat_75th')
      .not('gpa_25', 'is', null)
      .not('sat_25th', 'is', null)
      .neq('id', targetSchool.id);

    // Filter by acceptance rate range if available
    if (targetSchool.acceptance_rate) {
      const minAr = targetSchool.acceptance_rate - CONFIG.ACCEPTANCE_RATE_TOLERANCE;
      const maxAr = targetSchool.acceptance_rate + CONFIG.ACCEPTANCE_RATE_TOLERANCE;
      query = query.gte('acceptance_rate', minAr).lte('acceptance_rate', maxAr);
    }

    // Filter by school type if available
    if (targetSchool.type) {
      query = query.eq('type', targetSchool.type);
    }

    const { data: candidates, error } = await query;

    if (error) throw error;

    if (!candidates || candidates.length === 0) {
      return { similarSchools: [], confidence: 0 };
    }

    // Calculate similarity scores
    const scoredCandidates = candidates.map(candidate => ({
      ...candidate,
      similarity: calculateSimilarity(targetSchool, candidate)
    }));

    // Sort by similarity and take top matches
    const topMatches = scoredCandidates
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, CONFIG.MAX_SIMILAR_SCHOOLS)
      .filter(s => s.similarity >= CONFIG.MIN_CONFIDENCE);

    // Calculate confidence based on number of matches and average similarity
    const avgSimilarity = topMatches.reduce((sum, s) => sum + s.similarity, 0) / topMatches.length;
    // Use IDEAL_SAMPLE_SIZE (5) for confidence calculation to penalize small samples
    // 3 schools: countFactor = 3/5 = 0.6, 5+ schools: countFactor = 1.0
    const countFactor = Math.min(topMatches.length / CONFIG.IDEAL_SAMPLE_SIZE, 1.0);
    const confidence = avgSimilarity * countFactor;

    return {
      similarSchools: topMatches,
      confidence: Math.round(confidence * 100) / 100
    };

  } catch (err) {
    console.error(`Error finding similar schools for ${targetSchool.name}:`, err.message);
    return { similarSchools: [], confidence: 0 };
  }
}

/**
 * Calculate median value from array
 */
function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Generate inferred admission data for a school
 */
function generateInferredData(targetSchool, similarSchools, confidence) {
  if (similarSchools.length < CONFIG.MIN_SIMILAR_SCHOOLS) {
    return null;
  }

  const gpa25Values = similarSchools.map(s => s.gpa_25).filter(v => v != null);
  const gpa75Values = similarSchools.map(s => s.gpa_75).filter(v => v != null);
  const sat25Values = similarSchools.map(s => s.sat_25th).filter(v => v != null);
  const sat75Values = similarSchools.map(s => s.sat_75th).filter(v => v != null);

  return {
    gpa_25_inferred: gpa25Values.length >= CONFIG.MIN_DATA_POINTS ? median(gpa25Values) : null,
    gpa_75_inferred: gpa75Values.length >= CONFIG.MIN_DATA_POINTS ? median(gpa75Values) : null,
    sat_25th_inferred: sat25Values.length >= CONFIG.MIN_DATA_POINTS ? Math.round(median(sat25Values)) : null,
    sat_75th_inferred: sat75Values.length >= CONFIG.MIN_DATA_POINTS ? Math.round(median(sat75Values)) : null,
    inference_confidence: confidence,
    inference_source: 'similar_schools',
    inference_date: new Date().toISOString(),
    similar_school_count: similarSchools.length
  };
}

/**
 * Update school with inferred data
 */
async function updateSchoolWithInferredData(schoolId, inferredData) {
  try {
    const { error } = await supabase
      .from('schools')
      .update(inferredData)
      .eq('id', schoolId);

    if (error) throw error;
    return true;
  } catch (err) {
    console.error(`Error updating school ${schoolId}:`, err.message);
    return false;
  }
}

/**
 * Main execution function
 */
async function generateInferences(options = {}) {
  const { dryRun = false, limit = null, verbose = false } = options;

  console.log('🔍 Generating Inferred Admission Data\n');
  console.log('═'.repeat(60));
  console.log('\n📊 Configuration:');
  console.log(`   Min similar schools: ${CONFIG.MIN_SIMILAR_SCHOOLS}`);
  console.log(`   Max similar schools: ${CONFIG.MAX_SIMILAR_SCHOOLS}`);
  console.log(`   Acceptance rate tolerance: ±${CONFIG.ACCEPTANCE_RATE_TOLERANCE * 100}%`);
  console.log(`   Size tolerance: ±${CONFIG.SIZE_TOLERANCE * 100}%`);
  console.log(`   Min confidence: ${CONFIG.MIN_CONFIDENCE}`);
  console.log(`   Dry run: ${dryRun ? 'YES' : 'NO'}`);
  console.log(`   Limit: ${limit || 'NONE'}`);
  console.log('\n' + '═'.repeat(60) + '\n');

  try {
    // Get schools needing inferred data (skip those already inferred)
    let query = supabase
      .from('schools')
      .select('id, name, acceptance_rate, type, state, enrollment, strengths')
      .is('gpa_25', null)
      .is('sat_25th', null)
      .is('gpa_25_inferred', null);

    if (limit) {
      query = query.limit(limit);
    }

    const { data: schoolsNeedingData, error } = await query;

    if (error) throw error;

    console.log(`✅ Found ${schoolsNeedingData.length} schools needing inferred data\n`);

    if (schoolsNeedingData.length === 0) {
      console.log('🎉 All schools already have admission data!\n');
      return { processed: 0, successful: 0, failed: 0, skipped: 0 };
    }

    const results = {
      processed: 0,
      successful: 0,
      failed: 0,
      skipped: 0
    };

    // Process schools in batches
    for (let i = 0; i < schoolsNeedingData.length; i++) {
      const school = schoolsNeedingData[i];
      results.processed++;

      if (verbose || results.processed % 10 === 0) {
        console.log(`\nProcessing ${results.processed}/${schoolsNeedingData.length}: ${school.name}`);
      }

      // Find similar schools
      const { similarSchools, confidence } = await findSimilarSchools(school);

      if (similarSchools.length < CONFIG.MIN_SIMILAR_SCHOOLS) {
        if (verbose) {
          console.log(`  ⚠️  Only found ${similarSchools.length} similar schools (need ${CONFIG.MIN_SIMILAR_SCHOOLS})`);
        }
        results.skipped++;
        continue;
      }

      // Generate inferred data
      const inferredData = generateInferredData(school, similarSchools, confidence);

      if (!inferredData) {
        if (verbose) {
          console.log(`  ⚠️  Could not generate inferred data`);
        }
        results.skipped++;
        continue;
      }

      if (verbose) {
        console.log(`  ✅ Generated inferred data (confidence: ${(confidence * 100).toFixed(0)}%, similar: ${similarSchools.length})`);
        console.log(`     GPA: ${inferredData.gpa_25_inferred?.toFixed(2)} - ${inferredData.gpa_75_inferred?.toFixed(2)}`);
        console.log(`     SAT: ${inferredData.sat_25th_inferred} - ${inferredData.sat_75th_inferred}`);
      }

      // Update database (unless dry run)
      if (!dryRun) {
        const success = await updateSchoolWithInferredData(school.id, inferredData);
        if (success) {
          results.successful++;
        } else {
          results.failed++;
        }
      } else {
        results.successful++;
      }

      // Progress indicator every 10 schools
      if (!verbose && results.processed % 10 === 0) {
        console.log(`  Progress: ${results.processed}/${schoolsNeedingData.length} (${results.successful} successful, ${results.skipped} skipped)`);
      }
    }

    console.log('\n' + '═'.repeat(60));
    console.log('\n🎉 Inference Generation Complete!\n');
    console.log('📊 Results:');
    console.log(`   Total processed: ${results.processed}`);
    console.log(`   Successful: ${results.successful} (${Math.round(results.successful / results.processed * 100)}%)`);
    console.log(`   Skipped: ${results.skipped} (${Math.round(results.skipped / results.processed * 100)}%)`);
    console.log(`   Failed: ${results.failed}`);

    if (dryRun) {
      console.log('\n⚠️  DRY RUN - No data was written to database');
      console.log('   Run without --dry-run to apply changes');
    }

    console.log('\n');

    return results;

  } catch (err) {
    console.error('\n❌ Generation failed:', err);
    throw err;
  }
}

// CLI execution
if (require.main === module) {
  const args = process.argv.slice(2);
  const options = {
    dryRun: args.includes('--dry-run'),
    verbose: args.includes('--verbose') || args.includes('-v'),
    limit: null
  };

  // Parse limit flag
  const limitIndex = args.indexOf('--limit');
  if (limitIndex !== -1 && args[limitIndex + 1]) {
    options.limit = parseInt(args[limitIndex + 1], 10);
  }

  generateInferences(options)
    .then(results => {
      process.exit(results.failed > 0 ? 1 : 0);
    })
    .catch(err => {
      console.error('❌ Unexpected error:', err);
      process.exit(1);
    });
}

module.exports = {
  generateInferences,
  calculateSimilarity,
  jaccardSimilarity,
  findSimilarSchools,
  generateInferredData,
  CONFIG
};
