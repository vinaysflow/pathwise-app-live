/**
 * Load Schools to Supabase
 *
 * Fetches 170+ schools from the College Scorecard API and loads them into Supabase.
 *
 * Component #43.5: School Database Integration
 *
 * Usage:
 *   node scripts/loadSchoolsToSupabase.cjs
 *
 * Requirements:
 *   - .env file with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
 *   - Supabase database schema already created (see docs/SUPABASE_SETUP.md)
 *
 * Target: 200 schools total
 *   - 100 reach schools (acceptance rate < 15%)
 *   - 50 match schools (acceptance rate 15-50%)
 *   - 50 safety schools (acceptance rate > 50%)
 */

const https = require('https');
require('dotenv').config();

// College Scorecard API Configuration
const API_KEY = process.env.COLLEGE_SCORECARD_API_KEY || '1kLecHqOOdlOp6Ul2cl5VTpvSmalceKnENivrXiD';
const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1';

// Supabase Configuration
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ ERROR: Missing Supabase credentials');
  console.error('   Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env file');
  console.error('   See docs/SUPABASE_SETUP.md for instructions');
  process.exit(1);
}

/**
 * Fetch schools from College Scorecard API
 */
async function fetchSchoolsFromAPI(params) {
  return new Promise((resolve, reject) => {
    const queryParams = new URLSearchParams({
      api_key: API_KEY,
      ...params,
    });

    const url = `${API_BASE}/schools.json?${queryParams}`;

    https.get(url, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json);
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

/**
 * Insert schools into Supabase
 */
async function insertSchoolsToSupabase(schools) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${SUPABASE_URL}/rest/v1/schools`);

    const options = {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal',
      },
    };

    const req = https.request(url, options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ success: true });
        } else {
          reject(new Error(`Supabase API error: ${res.statusCode} - ${data}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(JSON.stringify(schools));
    req.end();
  });
}

/**
 * Transform College Scorecard data to our School schema
 */
function transformSchool(apiSchool) {
  const latest = apiSchool.latest || {};
  const admissions = latest.admissions || {};
  const cost = latest.cost || {};
  const student = latest.student || {};
  const earnings = latest.earnings || {};
  const school = apiSchool.school || {};

  // Determine school size category
  let sizeCategory = 'Medium';
  const size = student.size;
  if (size) {
    if (size < 2000) sizeCategory = 'Small';
    else if (size > 10000) sizeCategory = 'Large';
  }

  // Determine region
  const stateCode = school.state;
  const regionMap = {
    'Northeast': ['CT', 'ME', 'MA', 'NH', 'RI', 'VT', 'NJ', 'NY', 'PA'],
    'South': ['DE', 'FL', 'GA', 'MD', 'NC', 'SC', 'VA', 'DC', 'WV', 'AL', 'KY', 'MS', 'TN', 'AR', 'LA', 'OK', 'TX'],
    'Midwest': ['IL', 'IN', 'MI', 'OH', 'WI', 'IA', 'KS', 'MN', 'MO', 'NE', 'ND', 'SD'],
    'West': ['AZ', 'CO', 'ID', 'MT', 'NV', 'NM', 'UT', 'WY', 'AK', 'CA', 'HI', 'OR', 'WA'],
  };

  let region = 'Unknown';
  for (const [regionName, states] of Object.entries(regionMap)) {
    if (states.includes(stateCode)) {
      region = regionName;
      break;
    }
  }

  return {
    name: school.name,
    location: `${school.city}, ${school.state}`,
    state_code: school.state,
    type: school.ownership === 1 ? 'Public' : 'Private',
    region,
    urban_type: school.locale ? (
      school.locale <= 13 ? 'Urban' : school.locale <= 23 ? 'Suburban' : 'Rural'
    ) : null,
    website: school.school_url,
    tour: null,

    // Admission stats
    acceptance_rate: admissions.admission_rate?.overall ? admissions.admission_rate.overall * 100 : null,
    gpa_25: null, // Not in API
    gpa_75: null,
    sat_25: admissions.sat_scores?.['25th_percentile']?.overall,
    sat_75: admissions.sat_scores?.['75th_percentile']?.overall,
    act_25: admissions.act_scores?.['25th_percentile']?.cumulative,
    act_75: admissions.act_scores?.['75th_percentile']?.cumulative,
    test_optional: admissions.test_requirements === 5, // 5 = neither required nor recommended
    yield_rate: null, // Not in API

    // Financial info
    tuition: cost.tuition?.out_of_state,
    tuition_in_state: cost.tuition?.in_state,
    tuition_out_state: cost.tuition?.out_of_state,
    total_cost_of_attendance: cost.attendance?.academic_year,
    average_net_price: cost.avg_net_price?.overall,
    average_net_price_by_income: cost.net_price ? {
      '0-30k': cost.net_price.public?.by_income_level?.['0-30000'],
      '30k-48k': cost.net_price.public?.by_income_level?.['30001-48000'],
      '48k-75k': cost.net_price.public?.by_income_level?.['48001-75000'],
      '75k-110k': cost.net_price.public?.by_income_level?.['75001-110000'],
      '110k+': cost.net_price.public?.by_income_level?.['110001-plus'],
    } : null,
    need_blind_admissions: false, // Not in API
    merit_aid_available: true, // Assume true

    // Academic info
    ranking: null, // Not in API
    size: sizeCategory,
    strengths: [], // Not in API
    culture: [], // Not in API
    features: [], // Not in API
    student_faculty_ratio: student.faculty_ratio ? `${Math.round(student.faculty_ratio)}:1` : null,

    // Outcomes
    four_year_graduation_rate: latest.completion?.rate_suppressed?.four_year ?
      latest.completion.rate_suppressed.four_year * 100 : null,
    six_year_graduation_rate: latest.completion?.rate_suppressed?.overall ?
      latest.completion.rate_suppressed.overall * 100 : null,
    retention_rate: student.retention_rate?.four_year?.full_time ?
      student.retention_rate.four_year.full_time * 100 : null,
    percent_live_on_campus: null, // Not in API
    career_outcomes: earnings ? {
      medianSalary: earnings['10_yrs_after_entry']?.median,
      employmentRate: null, // Not in API
    } : null,
    demographics: student ? {
      firstGeneration: student.share_firstgeneration ? student.share_firstgeneration * 100 : null,
      medianFamilyIncome: student.demographics?.median_family_income,
    } : null,

    // Metadata
    data_source: 'College Scorecard API',
    data_completeness: 75, // Estimate based on available fields
    last_updated: new Date().toISOString(),
  };
}

/**
 * Main execution
 */
async function main() {
  console.log('🎓 Loading Schools to Supabase');
  console.log('================================\n');

  try {
    console.log('📊 Fetching schools from College Scorecard API...\n');

    // Fetch different tiers of schools
    const tiers = [
      {
        name: 'Reach Schools (Top 100)',
        params: {
          'latest.admissions.admission_rate.overall__range': '0.0..0.15',
          'school.degrees_awarded.predominant': '3', // Bachelor's degree
          'school.operating': '1',
          'fields': [
            'id', 'school.name', 'school.city', 'school.state', 'school.school_url',
            'school.ownership', 'school.locale',
            'latest.admissions.admission_rate.overall',
            'latest.admissions.sat_scores.25th_percentile.overall',
            'latest.admissions.sat_scores.75th_percentile.overall',
            'latest.admissions.act_scores.25th_percentile.cumulative',
            'latest.admissions.act_scores.75th_percentile.cumulative',
            'latest.admissions.test_requirements',
            'latest.cost.tuition.in_state',
            'latest.cost.tuition.out_of_state',
            'latest.cost.attendance.academic_year',
            'latest.cost.avg_net_price.overall',
            'latest.cost.net_price.public.by_income_level',
            'latest.student.size',
            'latest.student.faculty_ratio',
            'latest.student.retention_rate.four_year.full_time',
            'latest.student.share_firstgeneration',
            'latest.student.demographics.median_family_income',
            'latest.completion.rate_suppressed.four_year',
            'latest.completion.rate_suppressed.overall',
            'latest.earnings.10_yrs_after_entry.median',
          ].join(','),
          'per_page': '100',
          'page': '0',
        },
        target: 100,
      },
      {
        name: 'Match Schools',
        params: {
          'latest.admissions.admission_rate.overall__range': '0.15..0.50',
          'school.degrees_awarded.predominant': '3',
          'school.operating': '1',
          'fields': [
            'id', 'school.name', 'school.city', 'school.state', 'school.school_url',
            'school.ownership', 'school.locale',
            'latest.admissions.admission_rate.overall',
            'latest.admissions.sat_scores.25th_percentile.overall',
            'latest.admissions.sat_scores.75th_percentile.overall',
            'latest.admissions.act_scores.25th_percentile.cumulative',
            'latest.admissions.act_scores.75th_percentile.cumulative',
            'latest.admissions.test_requirements',
            'latest.cost.tuition.in_state',
            'latest.cost.tuition.out_of_state',
            'latest.cost.attendance.academic_year',
            'latest.cost.avg_net_price.overall',
            'latest.cost.net_price.public.by_income_level',
            'latest.student.size',
            'latest.student.faculty_ratio',
            'latest.student.retention_rate.four_year.full_time',
            'latest.student.share_firstgeneration',
            'latest.student.demographics.median_family_income',
            'latest.completion.rate_suppressed.four_year',
            'latest.completion.rate_suppressed.overall',
            'latest.earnings.10_yrs_after_entry.median',
          ].join(','),
          'per_page': '50',
          'page': '0',
        },
        target: 50,
      },
      {
        name: 'Safety Schools',
        params: {
          'latest.admissions.admission_rate.overall__range': '0.50..1.0',
          'school.degrees_awarded.predominant': '3',
          'school.operating': '1',
          'fields': [
            'id', 'school.name', 'school.city', 'school.state', 'school.school_url',
            'school.ownership', 'school.locale',
            'latest.admissions.admission_rate.overall',
            'latest.admissions.sat_scores.25th_percentile.overall',
            'latest.admissions.sat_scores.75th_percentile.overall',
            'latest.admissions.act_scores.25th_percentile.cumulative',
            'latest.admissions.act_scores.75th_percentile.cumulative',
            'latest.admissions.test_requirements',
            'latest.cost.tuition.in_state',
            'latest.cost.tuition.out_of_state',
            'latest.cost.attendance.academic_year',
            'latest.cost.avg_net_price.overall',
            'latest.cost.net_price.public.by_income_level',
            'latest.student.size',
            'latest.student.faculty_ratio',
            'latest.student.retention_rate.four_year.full_time',
            'latest.student.share_firstgeneration',
            'latest.student.demographics.median_family_income',
            'latest.completion.rate_suppressed.four_year',
            'latest.completion.rate_suppressed.overall',
            'latest.earnings.10_yrs_after_entry.median',
          ].join(','),
          'per_page': '50',
          'page': '0',
        },
        target: 50,
      },
    ];

    let allSchools = [];
    let totalFetched = 0;

    for (const tier of tiers) {
      console.log(`📚 Fetching ${tier.name}...`);
      const response = await fetchSchoolsFromAPI(tier.params);

      if (response.results && response.results.length > 0) {
        const schools = response.results.slice(0, tier.target);
        console.log(`   ✅ Found ${schools.length} schools`);

        // Transform to our schema
        const transformed = schools.map(transformSchool).filter(s => s.name);
        allSchools = allSchools.concat(transformed);
        totalFetched += transformed.length;
      } else {
        console.log(`   ⚠️ No schools found for ${tier.name}`);
      }

      // Rate limiting: wait 1 second between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`\n✅ Total schools fetched: ${totalFetched}`);

    if (totalFetched === 0) {
      console.log('❌ No schools to insert. Exiting.');
      process.exit(1);
    }

    console.log('\n📤 Inserting schools into Supabase...');

    // Insert in batches of 50 (Supabase limit)
    const batchSize = 50;
    let inserted = 0;

    for (let i = 0; i < allSchools.length; i += batchSize) {
      const batch = allSchools.slice(i, i + batchSize);

      try {
        await insertSchoolsToSupabase(batch);
        inserted += batch.length;
        console.log(`   ✅ Inserted batch ${Math.floor(i / batchSize) + 1}: ${batch.length} schools (Total: ${inserted}/${totalFetched})`);
      } catch (err) {
        console.error(`   ❌ Error inserting batch ${Math.floor(i / batchSize) + 1}:`, err.message);
      }

      // Rate limiting: wait 500ms between batches
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log('\n================================');
    console.log('✅ COMPLETE!');
    console.log(`   Total schools inserted: ${inserted}/${totalFetched}`);
    console.log('\nNext steps:');
    console.log('1. Verify data in Supabase dashboard: Table Editor → schools');
    console.log('2. Test the app to ensure schools load correctly');
    console.log('3. Continue with Components #44-50\n');

  } catch (err) {
    console.error('\n❌ ERROR:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
}

// Run the script
main();
