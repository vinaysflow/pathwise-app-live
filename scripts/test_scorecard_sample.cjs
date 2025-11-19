/**
 * Phase 2: Sample Data Analysis (TDD - RED)
 *
 * Parse and analyze first 100 rows from College Scorecard CSV
 * Understand data structure, mapping, and quality
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

const SCORECARD_PATH = '/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv';

async function analyzeScorecardSample() {
  console.log('📊 College Scorecard Sample Analysis');
  console.log('='.repeat(80));
  console.log();

  // Read first 101 lines (1 header + 100 data rows)
  console.log('1️⃣  Reading sample data...');
  const fileContent = fs.readFileSync(SCORECARD_PATH, 'utf-8');
  const lines = fileContent.split('\n').slice(0, 101);
  const sampleCSV = lines.join('\n');

  const records = parse(sampleCSV, {
    columns: true,
    skip_empty_lines: true,
    trim: true
  });

  console.log(`   ✅ Parsed ${records.length} schools`);
  console.log();

  // Identify 4-year degree-granting institutions
  console.log('2️⃣  Identifying 4-year institutions...');

  // PREDDEG: Predominant degree awarded
  // 0 = Not classified
  // 1 = Certificate
  // 2 = Associate's
  // 3 = Bachelor's
  // 4 = Graduate
  const fourYearSchools = records.filter(r =>
    r.PREDDEG === '3' || r.PREDDEG === '4'
  );

  const twoYearSchools = records.filter(r => r.PREDDEG === '2');
  const certificateSchools = records.filter(r => r.PREDDEG === '1');

  console.log(`   Bachelor's/Graduate: ${fourYearSchools.length}`);
  console.log(`   Associate's: ${twoYearSchools.length}`);
  console.log(`   Certificate: ${certificateSchools.length}`);
  console.log(`   ✅ Will focus on ${fourYearSchools.length} 4-year institutions`);
  console.log();

  // Analyze key fields for mapping
  console.log('3️⃣  Analyzing key fields...');

  const analysis = {
    total_sampled: records.length,
    four_year_count: fourYearSchools.length,
    field_mapping: {},
    sample_schools: []
  };

  // Field mapping analysis
  const fieldMappings = [
    { scorecard: 'INSTNM', our_field: 'name', description: 'Institution name' },
    { scorecard: 'UNITID', our_field: 'college_scorecard_id', description: 'Unique ID' },
    { scorecard: 'ADM_RATE', our_field: 'acceptance_rate', description: 'Admission rate (decimal)' },
    { scorecard: 'SATVR25', our_field: 'sat_25th_reading', description: 'SAT Reading 25th' },
    { scorecard: 'SATVR75', our_field: 'sat_75th_reading', description: 'SAT Reading 75th' },
    { scorecard: 'SATMT25', our_field: 'sat_25th_math', description: 'SAT Math 25th' },
    { scorecard: 'SATMT75', our_field: 'sat_75th_math', description: 'SAT Math 75th' },
    { scorecard: 'SAT_AVG', our_field: 'sat_avg', description: 'Average SAT' },
    { scorecard: 'ACTCM25', our_field: 'act_25th', description: 'ACT Composite 25th' },
    { scorecard: 'ACTCM75', our_field: 'act_75th', description: 'ACT Composite 75th' },
    { scorecard: 'UGDS', our_field: 'enrollment', description: 'Undergraduate enrollment' },
    { scorecard: 'CITY', our_field: 'city', description: 'City' },
    { scorecard: 'STABBR', our_field: 'state_code', description: 'State abbreviation' },
    { scorecard: 'CONTROL', our_field: 'type', description: 'Control (1=Public, 2=Private, 3=For-profit)' },
    { scorecard: 'TUITIONFEE_IN', our_field: 'tuition_in_state', description: 'In-state tuition' },
    { scorecard: 'TUITIONFEE_OUT', our_field: 'tuition_out_of_state', description: 'Out-of-state tuition' }
  ];

  fieldMappings.forEach(({ scorecard, our_field, description }) => {
    const nonNull = fourYearSchools.filter(r =>
      r[scorecard] && r[scorecard] !== 'NULL' && r[scorecard] !== 'PrivacySuppressed'
    );

    const percentage = (nonNull.length / fourYearSchools.length * 100).toFixed(1);

    analysis.field_mapping[scorecard] = {
      our_field,
      description,
      non_null: nonNull.length,
      total: fourYearSchools.length,
      percentage: parseFloat(percentage),
      sample_values: nonNull.slice(0, 3).map(r => r[scorecard])
    };

    const status = percentage >= 50 ? '✅' : percentage >= 25 ? '⚠️ ' : '❌';
    console.log(`   ${status} ${scorecard.padEnd(20)} → ${our_field.padEnd(25)} : ${nonNull.length}/${fourYearSchools.length} (${percentage}%)`);
  });
  console.log();

  // Sample school mapping
  console.log('4️⃣  Sample school mappings...');

  // Find a well-known school for demonstration
  const sampleSchools = fourYearSchools
    .filter(r =>
      (r.INSTNM && (
        r.INSTNM.includes('Yale') ||
        r.INSTNM.includes('Harvard') ||
        r.INSTNM.includes('Stanford') ||
        r.INSTNM.includes('Alabama')
      ))
    )
    .slice(0, 3);

  sampleSchools.forEach(school => {
    console.log(`\n   📚 ${school.INSTNM}`);
    console.log(`      UNITID: ${school.UNITID}`);
    console.log(`      Admission Rate: ${school.ADM_RATE} (${school.ADM_RATE ? (parseFloat(school.ADM_RATE) * 100).toFixed(2) + '%' : 'N/A'})`);

    // Calculate composite SAT
    const satReading25 = school.SATVR25 && school.SATVR25 !== 'NULL' ? parseInt(school.SATVR25) : null;
    const satMath25 = school.SATMT25 && school.SATMT25 !== 'NULL' ? parseInt(school.SATMT25) : null;
    const satReading75 = school.SATVR75 && school.SATVR75 !== 'NULL' ? parseInt(school.SATVR75) : null;
    const satMath75 = school.SATMT75 && school.SATMT75 !== 'NULL' ? parseInt(school.SATMT75) : null;

    if (satReading25 && satMath25) {
      const sat25th = satReading25 + satMath25;
      console.log(`      SAT 25th: ${sat25th} (R:${satReading25} + M:${satMath25})`);
    }
    if (satReading75 && satMath75) {
      const sat75th = satReading75 + satMath75;
      console.log(`      SAT 75th: ${sat75th} (R:${satReading75} + M:${satMath75})`);
    }

    console.log(`      ACT: ${school.ACTCM25}-${school.ACTCM75}`);
    console.log(`      Enrollment: ${school.UGDS ? parseInt(school.UGDS).toLocaleString() : 'N/A'}`);
    console.log(`      Location: ${school.CITY}, ${school.STABBR}`);
    console.log(`      Control: ${school.CONTROL === '1' ? 'Public' : school.CONTROL === '2' ? 'Private' : 'For-profit'}`);

    // Mapped object
    const mapped = mapScorecardToSchema(school);
    console.log(`\n      Mapped Object:`);
    console.log(`      {`);
    console.log(`        name: "${mapped.name}",`);
    console.log(`        acceptance_rate: ${mapped.acceptance_rate},`);
    console.log(`        sat_25th: ${mapped.sat_25th},`);
    console.log(`        sat_75th: ${mapped.sat_75th},`);
    console.log(`        act_25th: ${mapped.act_25th},`);
    console.log(`        act_75th: ${mapped.act_75th},`);
    console.log(`        enrollment: ${mapped.enrollment},`);
    console.log(`        city: "${mapped.city}",`);
    console.log(`        state_code: "${mapped.state_code}",`);
    console.log(`        type: "${mapped.type}"`);
    console.log(`      }`);

    analysis.sample_schools.push({
      scorecard: {
        INSTNM: school.INSTNM,
        UNITID: school.UNITID,
        ADM_RATE: school.ADM_RATE,
        SATVR25: school.SATVR25,
        SATMT25: school.SATMT25,
        SATVR75: school.SATVR75,
        SATMT75: school.SATMT75,
        ACTCM25: school.ACTCM25,
        ACTCM75: school.ACTCM75,
        UGDS: school.UGDS,
        CITY: school.CITY,
        STABBR: school.STABBR,
        CONTROL: school.CONTROL
      },
      mapped
    });
  });

  console.log('\n' + '-'.repeat(80));
  console.log();

  // Data quality assessment
  console.log('5️⃣  Data quality assessment...');

  const qualityIssues = {
    acceptance_rate_out_of_range: 0,
    sat_invalid: 0,
    act_invalid: 0,
    missing_name: 0
  };

  fourYearSchools.forEach(school => {
    // Check acceptance rate
    if (school.ADM_RATE && school.ADM_RATE !== 'NULL') {
      const rate = parseFloat(school.ADM_RATE);
      if (rate < 0 || rate > 1) {
        qualityIssues.acceptance_rate_out_of_range++;
      }
    }

    // Check SAT scores
    const satR25 = school.SATVR25 && school.SATVR25 !== 'NULL' ? parseInt(school.SATVR25) : null;
    const satM25 = school.SATMT25 && school.SATMT25 !== 'NULL' ? parseInt(school.SATMT25) : null;
    const satR75 = school.SATVR75 && school.SATVR75 !== 'NULL' ? parseInt(school.SATVR75) : null;
    const satM75 = school.SATMT75 && school.SATMT75 !== 'NULL' ? parseInt(school.SATMT75) : null;

    if ((satR25 && (satR25 < 200 || satR25 > 800)) ||
        (satM25 && (satM25 < 200 || satM25 > 800)) ||
        (satR75 && (satR75 < 200 || satR75 > 800)) ||
        (satM75 && (satM75 < 200 || satM75 > 800))) {
      qualityIssues.sat_invalid++;
    }

    if (satR25 && satR75 && satR25 > satR75) {
      qualityIssues.sat_invalid++;
    }

    // Check ACT scores
    const act25 = school.ACTCM25 && school.ACTCM25 !== 'NULL' ? parseInt(school.ACTCM25) : null;
    const act75 = school.ACTCM75 && school.ACTCM75 !== 'NULL' ? parseInt(school.ACTCM75) : null;

    if ((act25 && (act25 < 1 || act25 > 36)) ||
        (act75 && (act75 < 1 || act75 > 36))) {
      qualityIssues.act_invalid++;
    }

    if (act25 && act75 && act25 > act75) {
      qualityIssues.act_invalid++;
    }

    // Check name
    if (!school.INSTNM || school.INSTNM === 'NULL') {
      qualityIssues.missing_name++;
    }
  });

  analysis.data_quality = qualityIssues;

  console.log(`   ✅ Clean data: ${fourYearSchools.length - Object.values(qualityIssues).reduce((a, b) => a + b, 0)} schools`);
  console.log(`   ⚠️  Issues found: ${Object.values(qualityIssues).reduce((a, b) => a + b, 0)} total`);
  Object.entries(qualityIssues).forEach(([issue, count]) => {
    if (count > 0) {
      console.log(`      - ${issue}: ${count}`);
    }
  });
  console.log();

  // Save analysis
  const outputPath = path.join(__dirname, '../data/scorecard_sample_analysis.json');
  fs.writeFileSync(outputPath, JSON.stringify(analysis, null, 2));

  console.log('='.repeat(80));
  console.log('✅ SAMPLE ANALYSIS COMPLETE');
  console.log('='.repeat(80));
  console.log();
  console.log(`📁 Saved to: ${path.basename(outputPath)}`);
  console.log();
  console.log('📋 Summary:');
  console.log(`   4-Year Schools: ${fourYearSchools.length}/${records.length} (${(fourYearSchools.length/records.length*100).toFixed(1)}%)`);
  console.log(`   Data Coverage: ${analysis.field_mapping.ADM_RATE?.percentage || 0}% acceptance rate`);
  console.log(`   Data Quality: ${fourYearSchools.length - Object.values(qualityIssues).reduce((a, b) => a + b, 0)}/${fourYearSchools.length} clean`);
  console.log();
  console.log('🎯 Next Step:');
  console.log('   node scripts/test_scorecard_validation.cjs');
  console.log();

  return analysis;
}

// Helper function to map Scorecard data to our schema
function mapScorecardToSchema(scorecardRow) {
  const parseNumber = (val) => {
    if (!val || val === 'NULL' || val === 'PrivacySuppressed') return null;
    const num = parseFloat(val);
    return isNaN(num) ? null : num;
  };

  const parseInt_ = (val) => {
    if (!val || val === 'NULL' || val === 'PrivacySuppressed') return null;
    const num = parseInt(val);
    return isNaN(num) ? null : num;
  };

  // Calculate composite SAT (Reading + Math)
  const satR25 = parseInt_(scorecardRow.SATVR25);
  const satM25 = parseInt_(scorecardRow.SATMT25);
  const satR75 = parseInt_(scorecardRow.SATVR75);
  const satM75 = parseInt_(scorecardRow.SATMT75);

  const sat25th = (satR25 && satM25) ? satR25 + satM25 : null;
  const sat75th = (satR75 && satM75) ? satR75 + satM75 : null;

  // Map control to school type
  let schoolType = null;
  if (scorecardRow.CONTROL === '1') schoolType = 'Public';
  else if (scorecardRow.CONTROL === '2') schoolType = 'Private';
  else if (scorecardRow.CONTROL === '3') schoolType = 'For-profit';

  return {
    college_scorecard_id: parseInt_(scorecardRow.UNITID),
    name: scorecardRow.INSTNM || null,
    acceptance_rate: parseNumber(scorecardRow.ADM_RATE) ? parseNumber(scorecardRow.ADM_RATE) * 100 : null, // Convert to percentage
    sat_25th: sat25th,
    sat_75th: sat75th,
    sat_25th_reading: satR25,
    sat_75th_reading: satR75,
    sat_25th_math: satM25,
    sat_75th_math: satM75,
    act_25th: parseInt_(scorecardRow.ACTCM25),
    act_75th: parseInt_(scorecardRow.ACTCM75),
    enrollment: parseInt_(scorecardRow.UGDS),
    city: scorecardRow.CITY || null,
    state_code: scorecardRow.STABBR || null,
    type: schoolType,
    tuition_in_state: parseInt_(scorecardRow.TUITIONFEE_IN),
    tuition_out_of_state: parseInt_(scorecardRow.TUITIONFEE_OUT),
    net_price_public: parseNumber(scorecardRow.NPT4_PUB),
    net_price_private: parseNumber(scorecardRow.NPT4_PRIV),
    cost_of_attendance: parseNumber(scorecardRow.COSTT4_A),
    graduation_rate: parseNumber(scorecardRow.C150_4),
    pct_with_federal_loans: parseNumber(scorecardRow.PCTFLOAN)
  };
}

if (require.main === module) {
  analyzeScorecardSample()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('\n❌ Error:', error.message);
      console.error(error.stack);
      process.exit(1);
    });
}

module.exports = { analyzeScorecardSample, mapScorecardToSchema };
