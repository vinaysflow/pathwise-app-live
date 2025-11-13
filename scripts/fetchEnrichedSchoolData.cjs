/**
 * Fetch Enriched School Data from College Scorecard API
 *
 * Fetches comprehensive data including:
 * - Demographics & diversity
 * - Career earnings (6, 8, 10 years)
 * - Major programs (25+ majors)
 * - Real net prices by income
 * - Retention & graduation rates
 * - Campus characteristics
 */

const https = require('https');
const fs = require('fs');
require('dotenv').config();

const API_KEY = process.env.COLLEGE_SCORECARD_API_KEY || '1kLecHqOOdlOp6Ul2cl5VTpvSmalceKnENivrXiD';
const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1';

// All the fields we want to fetch
const FIELDS = [
  'id',
  'school.name',
  'school.locale',
  'school.carnegie_size_setting',
  'school.religious_affiliation',

  // Demographics & Diversity
  'latest.student.demographics.race_ethnicity.white',
  'latest.student.demographics.race_ethnicity.black',
  'latest.student.demographics.race_ethnicity.hispanic',
  'latest.student.demographics.race_ethnicity.asian',
  'latest.student.demographics.race_ethnicity.aian',
  'latest.student.demographics.race_ethnicity.nhpi',
  'latest.student.demographics.race_ethnicity.two_or_more',
  'latest.student.demographics.race_ethnicity.non_resident_alien',
  'latest.student.demographics.women',
  'latest.student.demographics.men',
  'latest.student.demographics.veteran',
  'latest.student.demographics.over_23_at_entry',
  'latest.student.demographics.first_generation',
  'latest.student.demographics.median_family_income',
  'latest.student.part_time_share',

  // Financial Aid
  'latest.aid.pell_grant_rate',
  'latest.aid.median_debt.completers.overall',
  'latest.cost.avg_net_price.overall',
  'latest.cost.avg_net_price.by_income_level.0-30000',
  'latest.cost.avg_net_price.by_income_level.30001-48000',
  'latest.cost.avg_net_price.by_income_level.48001-75000',
  'latest.cost.avg_net_price.by_income_level.75001-110000',
  'latest.cost.avg_net_price.by_income_level.110001-plus',
  'latest.cost.tuition.in_state',
  'latest.cost.tuition.out_of_state',

  // Student-Faculty Ratio
  'latest.student.size',
  'latest.school.faculty',

  // Career Outcomes
  'latest.earnings.6_yrs_after_entry.median',
  'latest.earnings.8_yrs_after_entry.median',
  'latest.earnings.10_yrs_after_entry.median',

  // Loan Repayment
  'latest.repayment.3_yr_repayment.overall',
  'latest.repayment.repayment_cohort.3_year_declining_balance',

  // Retention & Completion
  'latest.student.retention_rate.four_year.full_time',
  'latest.completion.rate_suppressed.overall',
  'latest.completion.rate_suppressed.four_year',
  'latest.completion.rate_suppressed.six_year',

  // Academic Programs (All 25+ majors)
  'latest.academics.program_percentage.agriculture',
  'latest.academics.program_percentage.resources',
  'latest.academics.program_percentage.architecture',
  'latest.academics.program_percentage.ethnic_cultural_gender',
  'latest.academics.program_percentage.communication',
  'latest.academics.program_percentage.communications_technology',
  'latest.academics.program_percentage.computer',
  'latest.academics.program_percentage.personal_culinary',
  'latest.academics.program_percentage.education',
  'latest.academics.program_percentage.engineering',
  'latest.academics.program_percentage.engineering_technology',
  'latest.academics.program_percentage.language',
  'latest.academics.program_percentage.family_consumer_science',
  'latest.academics.program_percentage.legal',
  'latest.academics.program_percentage.english',
  'latest.academics.program_percentage.humanities',
  'latest.academics.program_percentage.library',
  'latest.academics.program_percentage.biological',
  'latest.academics.program_percentage.mathematics',
  'latest.academics.program_percentage.military',
  'latest.academics.program_percentage.multidiscipline',
  'latest.academics.program_percentage.parks_recreation_fitness',
  'latest.academics.program_percentage.philosophy_religious',
  'latest.academics.program_percentage.theology_religious_vocation',
  'latest.academics.program_percentage.physical_science',
  'latest.academics.program_percentage.science_technology',
  'latest.academics.program_percentage.psychology',
  'latest.academics.program_percentage.security_law_enforcement',
  'latest.academics.program_percentage.public_administration_social_service',
  'latest.academics.program_percentage.social_science',
  'latest.academics.program_percentage.construction',
  'latest.academics.program_percentage.mechanic_repair_technology',
  'latest.academics.program_percentage.precision_production',
  'latest.academics.program_percentage.transportation',
  'latest.academics.program_percentage.visual_performing',
  'latest.academics.program_percentage.health',
  'latest.academics.program_percentage.business_marketing',
  'latest.academics.program_percentage.history',
].join(',');

/**
 * Fetch school data from API
 */
function fetchSchoolData(scorecardId) {
  return new Promise((resolve, reject) => {
    const url = `${API_BASE}/schools?api_key=${API_KEY}&id=${scorecardId}&_fields=${FIELDS}`;

    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.results && json.results.length > 0) {
            resolve(json.results[0]);
          } else {
            resolve(null);
          }
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

/**
 * Read existing schools from our database export
 */
function getExistingSchools() {
  // Read from the SQL file we generated
  const sql = fs.readFileSync('load_real_schools.sql', 'utf8');
  const schools = [];

  // Extract college_scorecard_id from each row
  const rows = sql.match(/\('school-(\d+)'/g);
  if (rows) {
    rows.forEach(row => {
      const match = row.match(/school-(\d+)/);
      if (match) {
        schools.push(match[1]);
      }
    });
  }

  return schools;
}

/**
 * Transform API response to our database schema
 */
function transformSchoolData(apiData) {
  const get = (path) => apiData[path] !== null && apiData[path] !== undefined ? apiData[path] : null;

  // Extract program percentages
  const programs = {};
  const programFields = [
    'agriculture', 'resources', 'architecture', 'ethnic_cultural_gender',
    'communication', 'communications_technology', 'computer', 'personal_culinary',
    'education', 'engineering', 'engineering_technology', 'language',
    'family_consumer_science', 'legal', 'english', 'humanities', 'library',
    'biological', 'mathematics', 'military', 'multidiscipline',
    'parks_recreation_fitness', 'philosophy_religious', 'theology_religious_vocation',
    'physical_science', 'science_technology', 'psychology', 'security_law_enforcement',
    'public_administration_social_service', 'social_science', 'construction',
    'mechanic_repair_technology', 'precision_production', 'transportation',
    'visual_performing', 'health', 'business_marketing', 'history'
  ];

  programFields.forEach(field => {
    const value = get(`latest.academics.program_percentage.${field}`);
    if (value !== null) {
      programs[field] = value;
    }
  });

  // Extract demographics
  const demographics = {
    race_ethnicity: {
      white: get('latest.student.demographics.race_ethnicity.white'),
      black: get('latest.student.demographics.race_ethnicity.black'),
      hispanic: get('latest.student.demographics.race_ethnicity.hispanic'),
      asian: get('latest.student.demographics.race_ethnicity.asian'),
      aian: get('latest.student.demographics.race_ethnicity.aian'),
      nhpi: get('latest.student.demographics.race_ethnicity.nhpi'),
      two_or_more: get('latest.student.demographics.race_ethnicity.two_or_more'),
      non_resident_alien: get('latest.student.demographics.race_ethnicity.non_resident_alien'),
    }
  };

  // Extract net prices by income
  const netPriceByIncome = {
    '0-30000': get('latest.cost.avg_net_price.by_income_level.0-30000'),
    '30001-48000': get('latest.cost.avg_net_price.by_income_level.30001-48000'),
    '48001-75000': get('latest.cost.avg_net_price.by_income_level.48001-75000'),
    '75001-110000': get('latest.cost.avg_net_price.by_income_level.75001-110000'),
    '110001-plus': get('latest.cost.avg_net_price.by_income_level.110001-plus'),
  };

  // Extract career outcomes
  const careerOutcomes = {
    median_earnings_6_yrs: get('latest.earnings.6_yrs_after_entry.median'),
    median_earnings_8_yrs: get('latest.earnings.8_yrs_after_entry.median'),
    median_earnings_10_yrs: get('latest.earnings.10_yrs_after_entry.median'),
  };

  // Calculate student-faculty ratio
  const studentSize = get('latest.student.size');
  const facultyCount = get('latest.school.faculty');
  let studentFacultyRatio = null;
  if (studentSize && facultyCount && facultyCount > 0) {
    studentFacultyRatio = Math.round((studentSize / facultyCount) * 10) / 10; // Round to 1 decimal
  }

  return {
    college_scorecard_id: apiData.id ? String(apiData.id) : null,
    locale: get('school.locale'),
    carnegie_size_setting: get('school.carnegie_size_setting'),
    religious_affiliation: get('school.religious_affiliation'),
    pell_grant_rate: get('latest.aid.pell_grant_rate'),
    median_family_income: get('latest.student.demographics.median_family_income'),
    first_generation_share: get('latest.student.demographics.first_generation'),
    part_time_share: get('latest.student.part_time_share'),
    over_23_share: get('latest.student.demographics.over_23_at_entry'),
    women_share: get('latest.student.demographics.women'),
    veteran_share: get('latest.student.demographics.veteran'),
    median_earnings_6_yrs: get('latest.earnings.6_yrs_after_entry.median'),
    median_earnings_8_yrs: get('latest.earnings.8_yrs_after_entry.median'),
    median_earnings_10_yrs: get('latest.earnings.10_yrs_after_entry.median'),
    median_debt_completers: get('latest.aid.median_debt.completers.overall'),
    three_year_repayment_rate: get('latest.repayment.3_yr_repayment.overall'),
    retention_rate: get('latest.student.retention_rate.four_year.full_time'),
    four_year_graduation_rate: get('latest.completion.rate_suppressed.four_year'),
    six_year_graduation_rate: get('latest.completion.rate_suppressed.six_year'),
    programs: programs,
    demographics: demographics,
    career_outcomes: careerOutcomes,
    average_net_price_by_income: netPriceByIncome,
    average_net_price: get('latest.cost.avg_net_price.overall'),
    tuition_in_state: get('latest.cost.tuition.in_state'),
    tuition_out_state: get('latest.cost.tuition.out_of_state'),
    student_faculty_ratio: studentFacultyRatio,
  };
}

/**
 * Main function
 */
async function main() {
  console.log('🎓 Fetching Enriched School Data from College Scorecard');
  console.log('=========================================================\n');

  // Get list of schools we have
  console.log('📋 Reading existing schools...');
  const schoolIds = getExistingSchools();
  console.log(`✅ Found ${schoolIds.length} schools to enrich\n`);

  const enrichedData = [];
  let fetched = 0;
  let errors = 0;

  console.log('🚀 Fetching data from API...\n');

  for (const scorecardId of schoolIds) {
    try {
      const apiData = await fetchSchoolData(scorecardId);

      if (apiData) {
        const transformed = transformSchoolData(apiData);
        enrichedData.push(transformed);
        fetched++;

        // Progress indicator
        if (fetched % 25 === 0) {
          console.log(`   ✅ Fetched ${fetched}/${schoolIds.length} schools...`);
        }
      } else {
        errors++;
        console.log(`   ⚠️  No data for school ${scorecardId}`);
      }

      // Rate limiting - be nice to the API
      await new Promise(resolve => setTimeout(resolve, 500));

    } catch (err) {
      errors++;
      console.error(`   ❌ Error fetching ${scorecardId}:`, err.message);
    }
  }

  console.log(`\n✅ Fetching complete!`);
  console.log(`   Success: ${fetched} schools`);
  console.log(`   Errors: ${errors} schools\n`);

  // Save to JSON file for inspection
  fs.writeFileSync('enriched_school_data.json', JSON.stringify(enrichedData, null, 2));
  console.log('📄 Saved enriched data to: enriched_school_data.json\n');

  // Generate data quality report
  console.log('📊 Data Quality Report:');
  console.log('========================\n');

  const fields = [
    'locale',
    'pell_grant_rate',
    'median_earnings_10_yrs',
    'retention_rate',
    'four_year_graduation_rate',
    'average_net_price',
    'tuition_in_state',
    'tuition_out_state',
    'student_faculty_ratio',
    'programs',
    'demographics',
  ];

  fields.forEach(field => {
    const nonNull = enrichedData.filter(s => s[field] &&
      (typeof s[field] !== 'object' || Object.keys(s[field]).length > 0)).length;
    const percentage = ((nonNull / enrichedData.length) * 100).toFixed(1);
    console.log(`   ${field}: ${nonNull}/${enrichedData.length} (${percentage}%)`);
  });

  console.log('\n🎉 Done! Next step: Generate UPDATE SQL to load this data.\n');
  console.log('💡 Critical fields for matching algorithm:');
  console.log('   ✅ four_year_graduation_rate (OutcomesFit scorer)');
  console.log('   ✅ average_net_price (FinancialFit & OutcomesFit scorers)');
  console.log('   ✅ tuition_in_state/out_state (FinancialFit fallback)');
  console.log('   ✅ student_faculty_ratio (CampusFit scorer)');
  console.log('   ✅ programs (ProgramFit scorer - enhanced matching)\n');
}

main().catch(console.error);
