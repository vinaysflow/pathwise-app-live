/**
 * COMPREHENSIVE SCHOOL DATA FETCHER
 *
 * Fetches ALL missing critical fields from College Scorecard API
 * Validates each field before importing
 * Updates database with complete data
 */

const { createClient } = require('@supabase/supabase-js');
const https = require('https');

// College Scorecard API Configuration
const SCORECARD_API_KEY = 'rjmPpIX71lrAy3EUF9Fif9b4zL0M13JaojHT3lWu';
const SCORECARD_BASE_URL = 'https://api.data.gov/ed/collegescorecard/v1/schools.json';

// Supabase Configuration
const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

/**
 * FIELD MAPPING - College Scorecard API → Database
 *
 * Each field includes:
 * - api: College Scorecard field name
 * - db: Our database column name
 * - required: Is this field critical for scoring?
 * - scorer: Which scorer(s) use this field
 * - validator: Function to validate the data
 */
const FIELD_MAPPINGS = {
  // ============================================
  // ACADEMIC / ADMISSIONS DATA
  // ============================================
  academic: {
    sat_math_25th: {
      api: 'latest.admissions.sat_scores.25th_percentile.math',
      db: 'sat_25th_math', // ✅ Fixed to match actual DB field name
      required: true,
      scorer: 'AcademicFit',
      validator: (val) => val !== null && val >= 200 && val <= 800,
    },
    sat_math_75th: {
      api: 'latest.admissions.sat_scores.75th_percentile.math',
      db: 'sat_75th_math', // ✅ Fixed to match actual DB field name
      required: true,
      scorer: 'AcademicFit',
      validator: (val) => val !== null && val >= 200 && val <= 800,
    },
    sat_ebrw_25th: {
      api: 'latest.admissions.sat_scores.25th_percentile.critical_reading',
      db: 'sat_25th_reading', // ✅ Fixed to match actual DB field name
      required: true,
      scorer: 'AcademicFit',
      validator: (val) => val !== null && val >= 200 && val <= 800,
    },
    sat_ebrw_75th: {
      api: 'latest.admissions.sat_scores.75th_percentile.critical_reading',
      db: 'sat_75th_reading', // ✅ Fixed to match actual DB field name
      required: true,
      scorer: 'AcademicFit',
      validator: (val) => val !== null && val >= 200 && val <= 800,
    },
    act_composite_25th: {
      api: 'latest.admissions.act_scores.25th_percentile.cumulative',
      db: 'act_25th', // ✅ Fixed to match actual DB field name
      required: false, // Optional - not all schools report ACT
      scorer: 'AcademicFit',
      validator: (val) => val !== null && val >= 1 && val <= 36,
    },
    act_composite_75th: {
      api: 'latest.admissions.act_scores.75th_percentile.cumulative',
      db: 'act_75th', // ✅ Fixed to match actual DB field name
      required: false, // Optional - not all schools report ACT
      scorer: 'AcademicFit',
      validator: (val) => val !== null && val >= 1 && val <= 36,
    },
    // GPA percentiles (if available in API)
    gpa_25th: {
      api: 'latest.admissions.admission_rate.by_gpa.25th_percentile',
      db: 'gpa_25', // ✅ Fixed to match actual DB field name
      required: false, // May not be in API
      scorer: 'AcademicFit',
      validator: (val) => val !== null && val >= 0 && val <= 4.0,
    },
    gpa_75th: {
      api: 'latest.admissions.admission_rate.by_gpa.75th_percentile',
      db: 'gpa_75', // ✅ Fixed to match actual DB field name
      required: false, // May not be in API
      scorer: 'AcademicFit',
      validator: (val) => val !== null && val >= 0 && val <= 4.0,
    },
  },

  // ============================================
  // EARNINGS / CAREER OUTCOMES
  // ✅ COMMENTED OUT - Already in database (98%+ coverage)
  // ============================================
  // earnings: {
  //   median_earnings_6_years: {
  //     api: 'latest.earnings.6_yrs_after_entry.median',
  //     db: 'median_earnings_6_yrs',
  //     required: false,
  //     scorer: 'OutcomesFit',
  //     validator: (val) => val !== null && val > 0 && val < 500000,
  //   },
  //   median_earnings_10_years: {
  //     api: 'latest.earnings.10_yrs_after_entry.median',
  //     db: 'median_earnings_10_yrs',
  //     required: false,
  //     scorer: 'OutcomesFit',
  //     validator: (val) => val !== null && val > 0 && val < 500000,
  //   },
  // },

  // ============================================
  // SCHOOL TYPE & LOCATION
  // ✅ COMMENTED OUT - Already in database
  // ============================================
  // metadata: {
  //   school_type: {
  //     api: 'latest.school.ownership',
  //     db: 'school_type',
  //     required: false,
  //     scorer: 'Multiple',
  //     validator: (val) => [1, 2, 3].includes(val),
  //     transform: (val) => {
  //       if (val === 1) return 'public';
  //       if (val === 2) return 'private';
  //       if (val === 3) return 'for-profit';
  //       return null;
  //     },
  //   },
  //   location_type: {
  //     api: 'latest.school.locale',
  //     db: 'location',
  //     required: false,
  //     scorer: 'CampusFit',
  //     validator: (val) => val >= 11 && val <= 43,
  //     transform: (val) => {
  //       if (val >= 11 && val <= 13) return 'urban';
  //       if (val >= 21 && val <= 23) return 'suburban';
  //       if (val >= 31 && val <= 33) return 'town';
  //       if (val >= 41 && val <= 43) return 'rural';
  //       return null;
  //     },
  //   },
  // },
};

/**
 * Fetch data from College Scorecard API
 */
function fetchFromScorecard(unitid) {
  return new Promise((resolve, reject) => {
    // Build fields parameter - get ALL fields we need
    const allFields = [];
    Object.values(FIELD_MAPPINGS).forEach(category => {
      Object.values(category).forEach(field => {
        allFields.push(field.api);
      });
    });

    // Also get basic identifying info
    allFields.push('id', 'school.name', 'school.state');

    const fieldsParam = allFields.join(',');
    const url = `${SCORECARD_BASE_URL}?api_key=${SCORECARD_API_KEY}&id=${unitid}&fields=${fieldsParam}`;

    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.results && parsed.results.length > 0 ? parsed.results[0] : null);
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

/**
 * Extract nested value from API response
 */
function getNestedValue(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

/**
 * Validate and transform a field value
 */
function validateAndTransform(fieldConfig, value) {
  // Check if value exists
  if (value === null || value === undefined) {
    return { valid: !fieldConfig.required, value: null };
  }

  // Validate
  if (fieldConfig.validator && !fieldConfig.validator(value)) {
    return { valid: false, value: null };
  }

  // Transform if needed
  const transformed = fieldConfig.transform ? fieldConfig.transform(value) : value;

  return { valid: true, value: transformed };
}

/**
 * Process a single school
 */
async function processSchool(school) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`Processing: ${school.name} (${school.college_scorecard_id})`); // ✅ Fixed field name
  console.log(`${'='.repeat(80)}`);

  try {
    // Fetch from College Scorecard
    console.log('📡 Fetching from College Scorecard API...');
    const apiData = await fetchFromScorecard(school.college_scorecard_id); // ✅ Fixed field name

    if (!apiData) {
      console.log('❌ School not found in College Scorecard');
      return { success: false, reason: 'not_found' };
    }

    // Extract and validate ALL fields
    const updateData = {};
    const fieldResults = {
      total: 0,
      found: 0,
      missing: 0,
      invalid: 0,
    };

    console.log('\n📊 Field Validation:');
    console.log('─'.repeat(80));

    Object.entries(FIELD_MAPPINGS).forEach(([category, fields]) => {
      console.log(`\n${category.toUpperCase()}:`);

      Object.entries(fields).forEach(([key, config]) => {
        fieldResults.total++;

        // Extract value from API
        const apiValue = getNestedValue(apiData, config.api);

        // Validate and transform
        const { valid, value } = validateAndTransform(config, apiValue);

        if (value !== null && valid) {
          updateData[config.db] = value;
          fieldResults.found++;
          console.log(`  ✅ ${config.db.padEnd(30)} ${value}`);
        } else if (config.required) {
          fieldResults.invalid++;
          console.log(`  ❌ ${config.db.padEnd(30)} MISSING/INVALID (required for ${config.scorer})`);
        } else {
          fieldResults.missing++;
          console.log(`  ⚠️  ${config.db.padEnd(30)} Not available (optional)`);
        }
      });
    });

    // Summary
    console.log('\n' + '─'.repeat(80));
    console.log(`📈 Results: ${fieldResults.found}/${fieldResults.total} fields found`);
    console.log(`   ✅ Valid: ${fieldResults.found}`);
    console.log(`   ❌ Invalid/Missing (required): ${fieldResults.invalid}`);
    console.log(`   ⚠️  Not Available (optional): ${fieldResults.missing}`);

    // Only update if we have at least some valid data
    if (fieldResults.found === 0) {
      console.log('\n❌ No valid data found, skipping update');
      return { success: false, reason: 'no_data' };
    }

    // Update database
    console.log(`\n💾 Updating database with ${Object.keys(updateData).length} fields...`);
    const { error } = await supabase
      .from('schools')
      .update(updateData)
      .eq('college_scorecard_id', school.college_scorecard_id); // ✅ Fixed field name

    if (error) {
      console.log(`❌ Database update failed: ${error.message}`);
      return { success: false, reason: 'db_error', error };
    }

    console.log('✅ Successfully updated!');
    return {
      success: true,
      fieldsUpdated: Object.keys(updateData).length,
      fieldResults,
    };

  } catch (error) {
    console.log(`❌ Error processing school: ${error.message}`);
    return { success: false, reason: 'error', error };
  }
}

/**
 * Main execution
 */
async function main() {
  console.log('🚀 COMPREHENSIVE SCHOOL DATA FETCH');
  console.log('='.repeat(80));
  console.log('Fetching ALL missing critical fields from College Scorecard API');
  console.log('='.repeat(80));

  // Get all schools from database
  console.log('\n📚 Fetching schools from database...');
  const { data: schools, error } = await supabase
    .from('schools')
    .select('college_scorecard_id, name, state') // ✅ Fixed field name
    .order('name');

  if (error) {
    console.error('❌ Error fetching schools:', error);
    process.exit(1);
  }

  console.log(`✅ Found ${schools.length} schools\n`);

  // Process each school
  const results = {
    total: schools.length,
    success: 0,
    failed: 0,
    not_found: 0,
    no_data: 0,
  };

  for (let i = 0; i < schools.length; i++) {
    const school = schools[i];
    console.log(`\n[${i + 1}/${schools.length}]`);

    const result = await processSchool(school);

    if (result.success) {
      results.success++;
    } else {
      results.failed++;
      if (result.reason === 'not_found') results.not_found++;
      if (result.reason === 'no_data') results.no_data++;
    }

    // Rate limiting - wait 200ms between requests
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  // Final summary
  console.log('\n\n' + '='.repeat(80));
  console.log('📊 FINAL SUMMARY');
  console.log('='.repeat(80));
  console.log(`Total Schools:      ${results.total}`);
  console.log(`✅ Successfully Updated: ${results.success}`);
  console.log(`❌ Failed:              ${results.failed}`);
  console.log(`   - Not in Scorecard:  ${results.not_found}`);
  console.log(`   - No Valid Data:     ${results.no_data}`);
  console.log('='.repeat(80));

  process.exit(0);
}

main();
