/**
 * Generate SQL file for loading schools
 *
 * Fetches schools from College Scorecard API and generates INSERT SQL
 * that can be run directly in Supabase SQL Editor (bypasses RLS)
 */

const https = require('https');
const fs = require('fs');
require('dotenv').config();

const API_KEY = process.env.COLLEGE_SCORECARD_API_KEY || '1kLecHqOOdlOp6Ul2cl5VTpvSmalceKnENivrXiD';
const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1';

/**
 * Fetch schools from College Scorecard API
 */
function fetchSchoolsFromAPI(params) {
  return new Promise((resolve, reject) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE}/schools?api_key=${API_KEY}&${queryString}`;

    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json);
        } catch (err) {
          console.error('   ⚠️  API returned non-JSON response');
          reject(new Error('API rate limit or invalid JSON response'));
        }
      });
    }).on('error', reject);
  });
}

/**
 * Transform API school data to match database schema
 */
function transformSchool(apiSchool) {
  const get = (path) => apiSchool[path] !== null && apiSchool[path] !== undefined ? apiSchool[path] : null;

  const schoolId = get('id'); // College Scorecard ID
  const name = get('school.name');
  const city = get('school.city');
  const state = get('school.state');
  const schoolUrl = get('school.school_url');
  const ownership = get('school.ownership');

  // Get acceptance rate as decimal (0-1) from API
  const acceptanceRate = get('latest.admissions.admission_rate.overall');

  return {
    id: schoolId ? `school-${schoolId}` : null, // Format: school-123456
    college_scorecard_id: String(schoolId),
    name,
    city,
    state,
    state_code: state,
    type: ownership === 1 ? 'Public' : ownership === 2 ? 'Private' : null,
    acceptance_rate: acceptanceRate, // Keep as decimal (0-1) for database
    sat_25th: get('latest.admissions.sat_scores.25th_percentile.overall'),
    sat_75th: get('latest.admissions.sat_scores.75th_percentile.overall'),
    act_25th: get('latest.admissions.act_scores.25th_percentile.cumulative'),
    act_75th: get('latest.admissions.act_scores.75th_percentile.cumulative'),
    gpa_25: null, // College Scorecard doesn't provide GPA data - we'll estimate
    gpa_75: null, // College Scorecard doesn't provide GPA data - we'll estimate
    enrollment: get('latest.student.size') || 0,
    tuition_in_state: get('latest.cost.tuition.in_state'),
    tuition_out_of_state: get('latest.cost.tuition.out_of_state'),
    avg_net_price: get('latest.cost.avg_net_price.overall'),
    website: schoolUrl,
  };
}

/**
 * Escape SQL strings
 */
function escapeSQLString(str) {
  if (str === null || str === undefined) return 'NULL';
  return `'${String(str).replace(/'/g, "''")}'`;
}

/**
 * Generate SQL INSERT statement for a school
 */
function generateInsertSQL(school) {
  const values = [
    escapeSQLString(school.id),
    escapeSQLString(school.college_scorecard_id),
    escapeSQLString(school.name),
    escapeSQLString(school.city),
    escapeSQLString(school.state),
    escapeSQLString(school.state_code),
    escapeSQLString(school.type),
    school.acceptance_rate || 'NULL',
    school.sat_25th || 'NULL',
    school.sat_75th || 'NULL',
    school.act_25th || 'NULL',
    school.act_75th || 'NULL',
    school.gpa_25 || 'NULL',
    school.gpa_75 || 'NULL',
    school.enrollment || 0,
    school.tuition_in_state || 'NULL',
    school.tuition_out_of_state || 'NULL',
    school.avg_net_price || 'NULL',
    escapeSQLString(school.website),
  ];

  return `(${values.join(', ')})`;
}

/**
 * Main function
 */
async function main() {
  console.log('🎓 Generating School Data SQL');
  console.log('================================\n');
  console.log('📊 Fetching schools from College Scorecard API...\n');

  const tiers = [
    {
      name: 'Highly Selective Schools (0-10% acceptance)',
      params: {
        'school.operating': 1,
        'latest.admissions.admission_rate.overall__range': '0.0..0.10',
        'latest.student.size__range': '1000..',
        '_fields': 'id,school.name,school.city,school.state,school.school_url,school.ownership,latest.admissions.admission_rate.overall,latest.admissions.sat_scores.25th_percentile.overall,latest.admissions.sat_scores.75th_percentile.overall,latest.admissions.act_scores.25th_percentile.cumulative,latest.admissions.act_scores.75th_percentile.cumulative,latest.cost.tuition.in_state,latest.cost.tuition.out_of_state,latest.cost.avg_net_price.overall,latest.student.size',
        '_per_page': 100,
        '_sort': 'latest.admissions.admission_rate.overall:asc',
      }
    },
    {
      name: 'Very Selective Schools (10-25% acceptance)',
      params: {
        'school.operating': 1,
        'latest.admissions.admission_rate.overall__range': '0.10..0.25',
        'latest.student.size__range': '1000..',
        '_fields': 'id,school.name,school.city,school.state,school.school_url,school.ownership,latest.admissions.admission_rate.overall,latest.admissions.sat_scores.25th_percentile.overall,latest.admissions.sat_scores.75th_percentile.overall,latest.admissions.act_scores.25th_percentile.cumulative,latest.admissions.act_scores.75th_percentile.cumulative,latest.cost.tuition.in_state,latest.cost.tuition.out_of_state,latest.cost.avg_net_price.overall,latest.student.size',
        '_per_page': 100,
        '_sort': 'latest.admissions.admission_rate.overall:asc',
      }
    },
    {
      name: 'Selective Schools (25-50% acceptance)',
      params: {
        'school.operating': 1,
        'latest.admissions.admission_rate.overall__range': '0.25..0.50',
        'latest.student.size__range': '1000..',
        '_fields': 'id,school.name,school.city,school.state,school.school_url,school.ownership,latest.admissions.admission_rate.overall,latest.admissions.sat_scores.25th_percentile.overall,latest.admissions.sat_scores.75th_percentile.overall,latest.admissions.act_scores.25th_percentile.cumulative,latest.admissions.act_scores.75th_percentile.cumulative,latest.cost.tuition.in_state,latest.cost.tuition.out_of_state,latest.cost.avg_net_price.overall,latest.student.size',
        '_per_page': 200,
        '_sort': 'latest.admissions.admission_rate.overall:asc',
      }
    },
    {
      name: 'Moderately Selective Schools (50-70% acceptance)',
      params: {
        'school.operating': 1,
        'latest.admissions.admission_rate.overall__range': '0.50..0.70',
        'latest.student.size__range': '1000..',
        '_fields': 'id,school.name,school.city,school.state,school.school_url,school.ownership,latest.admissions.admission_rate.overall,latest.admissions.sat_scores.25th_percentile.overall,latest.admissions.sat_scores.75th_percentile.overall,latest.admissions.act_scores.25th_percentile.cumulative,latest.admissions.act_scores.75th_percentile.cumulative,latest.cost.tuition.in_state,latest.cost.tuition.out_of_state,latest.cost.avg_net_price.overall,latest.student.size',
        '_per_page': 200,
        '_sort': 'latest.admissions.admission_rate.overall:asc',
      }
    },
    {
      name: 'Less Selective Schools (70%+ acceptance)',
      params: {
        'school.operating': 1,
        'latest.admissions.admission_rate.overall__range': '0.70..1.0',
        'latest.student.size__range': '1000..',
        '_fields': 'id,school.name,school.city,school.state,school.school_url,school.ownership,latest.admissions.admission_rate.overall,latest.admissions.sat_scores.25th_percentile.overall,latest.admissions.sat_scores.75th_percentile.overall,latest.admissions.act_scores.25th_percentile.cumulative,latest.admissions.act_scores.75th_percentile.cumulative,latest.cost.tuition.in_state,latest.cost.tuition.out_of_state,latest.cost.avg_net_price.overall,latest.student.size',
        '_per_page': 150,
        '_sort': 'latest.admissions.admission_rate.overall:asc',
      }
    }
  ];

  const allSchools = [];

  for (const tier of tiers) {
    console.log(`📚 Fetching ${tier.name}...`);
    try {
      const response = await fetchSchoolsFromAPI(tier.params);
      const schools = response.results || [];

      // Filter out schools without names
      const validSchools = schools.filter(s => {
        const name = s['school.name'];
        return name && name.trim().length > 0;
      });

      console.log(`   ✅ Found ${validSchools.length} schools`);

      // Transform schools
      const transformed = validSchools.map(transformSchool);
      allSchools.push(...transformed);

      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (err) {
      console.log(`   ❌ Error: ${err.message}`);
    }
  }

  console.log(`\n✅ Total schools fetched: ${allSchools.length}`);
  console.log('\n📝 Generating SQL file...\n');

  // Generate SQL
  const sqlLines = [
    '-- Real School Data from College Scorecard API',
    `-- Generated: ${new Date().toISOString()}`,
    `-- Total Schools: ${allSchools.length}`,
    '',
    '-- First, delete existing schools (optional - comment out if you want to keep existing data)',
    '-- DELETE FROM schools;',
    '',
    '-- Insert real school data with correct column names',
    'INSERT INTO schools (id, college_scorecard_id, name, city, state, state_code, type, acceptance_rate, sat_25th, sat_75th, act_25th, act_75th, gpa_25, gpa_75, enrollment, tuition_in_state, tuition_out_of_state, avg_net_price, website)',
    'VALUES',
  ];

  // Add school values
  const schoolValues = allSchools.map(school => generateInsertSQL(school));
  sqlLines.push(schoolValues.join(',\n'));
  sqlLines.push('ON CONFLICT DO NOTHING;');
  sqlLines.push('');
  sqlLines.push(`-- Successfully loaded ${allSchools.length} schools!`);

  // Write to file
  const sqlContent = sqlLines.join('\n');
  const filename = 'load_real_schools.sql';
  fs.writeFileSync(filename, sqlContent);

  console.log(`✅ SQL file generated: ${filename}`);
  console.log(`\n📋 Next steps:`);
  console.log(`   1. Open Supabase Dashboard → SQL Editor`);
  console.log(`   2. Copy the contents of ${filename}`);
  console.log(`   3. Paste and run in SQL Editor`);
  console.log(`   4. Verify ${allSchools.length} schools were inserted`);
  console.log('\n🎉 Done!\n');
}

main().catch(console.error);
