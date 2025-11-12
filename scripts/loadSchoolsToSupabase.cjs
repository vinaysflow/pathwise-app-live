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
// Use service role key for data loading (bypasses RLS), fallback to anon key
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ ERROR: Missing Supabase credentials');
  console.error('   Please set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env file');
  console.error('   (Or VITE_SUPABASE_ANON_KEY as fallback)');
  console.error('   See docs/SUPABASE_SETUP.md for instructions');
  process.exit(1);
}

if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.log('🔐 Using service role key (bypasses RLS)');
} else {
  console.log('⚠️  Using anon key - may hit RLS restrictions');
  console.log('   Add SUPABASE_SERVICE_ROLE_KEY to .env for full access');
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
          console.error('   ⚠️  API returned non-JSON response (possibly rate limited)');
          console.error('   Response preview:', data.substring(0, 200));
          reject(new Error('API rate limit or invalid JSON response'));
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
  // Handle flat structure from API (dot-notation keys)
  const get = (path) => apiSchool[path] !== null && apiSchool[path] !== undefined ? apiSchool[path] : null;

  const name = get('school.name');
  const city = get('school.city');
  const state = get('school.state');
  const schoolUrl = get('school.school_url');
  const ownership = get('school.ownership');
  const locale = get('school.locale');

  // Determine school size category
  const studentSize = get('latest.student.size');
  let sizeCategory = 'Medium';
  if (studentSize) {
    if (studentSize < 2000) sizeCategory = 'Small';
    else if (studentSize > 10000) sizeCategory = 'Large';
  }

  // Determine region
  const regionMap = {
    'Northeast': ['CT', 'ME', 'MA', 'NH', 'RI', 'VT', 'NJ', 'NY', 'PA'],
    'South': ['DE', 'FL', 'GA', 'MD', 'NC', 'SC', 'VA', 'DC', 'WV', 'AL', 'KY', 'MS', 'TN', 'AR', 'LA', 'OK', 'TX'],
    'Midwest': ['IL', 'IN', 'MI', 'OH', 'WI', 'IA', 'KS', 'MN', 'MO', 'NE', 'ND', 'SD'],
    'West': ['AZ', 'CO', 'ID', 'MT', 'NV', 'NM', 'UT', 'WY', 'AK', 'CA', 'HI', 'OR', 'WA'],
  };

  let region = 'Unknown';
  if (state) {
    for (const [regionName, states] of Object.entries(regionMap)) {
      if (states.includes(state)) {
        region = regionName;
        break;
      }
    }
  }

  // Match actual deployed schema columns from load_1000_schools.sql
  // Columns: id, name, city, state, country, acceptance_rate, sat_lower, sat_upper, act_lower, act_upper, ranking, majors, tuition, room_and_board, total_cost, total_students, website
  return {
    name,
    city,
    state,
    country: 'USA',
    acceptance_rate: get('latest.admissions.admission_rate.overall') ? get('latest.admissions.admission_rate.overall') * 100 : null,
    sat_lower: get('latest.admissions.sat_scores.25th_percentile.overall'),
    sat_upper: get('latest.admissions.sat_scores.75th_percentile.overall'),
    act_lower: get('latest.admissions.act_scores.25th_percentile.cumulative'),
    act_upper: get('latest.admissions.act_scores.75th_percentile.cumulative'),
    ranking: null, // Not available in API
    majors: [], // Not available in API - will be stored as empty JSON array
    tuition: get('latest.cost.tuition.out_of_state') || get('latest.cost.tuition.in_state') || 0,
    room_and_board: null, // Not available in API
    total_cost: get('latest.cost.attendance.academic_year') || 0,
    total_students: get('latest.student.size') || 0,
    website: schoolUrl,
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

      try {
        const response = await fetchSchoolsFromAPI(tier.params);

        if (response.results && response.results.length > 0) {
          const schools = response.results.slice(0, tier.target);
          console.log(`   ✅ Found ${schools.length} schools`);

          // Transform to our schema
          const transformed = schools.map(transformSchool);
          console.log(`   🔍 Before filter: ${transformed.length} schools`);
          const filtered = transformed.filter(s => s.name);
          console.log(`   🔍 After filter: ${filtered.length} schools (filtered: ${transformed.length - filtered.length})`);
          if (filtered.length < transformed.length) {
            const missing = transformed.filter(s => !s.name);
            console.log(`   ⚠️  Missing names for ${missing.length} schools`);
          }
          allSchools = allSchools.concat(filtered);
          totalFetched += filtered.length;
        } else {
          console.log(`   ⚠️ No schools found for ${tier.name}`);
        }
      } catch (err) {
        console.log(`   ❌ Error fetching ${tier.name}:`, err.message);
        console.log(`   ℹ️  Continuing with ${totalFetched} schools already fetched...`);
      }

      // Rate limiting: wait 2 seconds between requests (increased for safety)
      await new Promise(resolve => setTimeout(resolve, 2000));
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
