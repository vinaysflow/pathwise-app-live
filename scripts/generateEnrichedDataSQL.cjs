/**
 * Generate SQL to update schools with enriched data
 */

const fs = require('fs');

// Load enriched data
const enrichedData = JSON.parse(fs.readFileSync('enriched_school_data.json', 'utf8'));

console.log('🎓 Generating SQL to Update Schools with Enriched Data');
console.log('========================================================\n');
console.log(`📊 Processing ${enrichedData.length} schools\n`);

/**
 * Escape SQL strings
 */
function escapeSQLString(str) {
  if (str === null || str === undefined) return 'NULL';
  if (typeof str === 'object') return `'${JSON.stringify(str).replace(/'/g, "''")}'::jsonb`;
  if (typeof str === 'boolean') return str ? 'true' : 'false';
  if (typeof str === 'number') return str;
  return `'${String(str).replace(/'/g, "''")}'`;
}

/**
 * Map Carnegie size setting to our size categories
 * Carnegie Classification:
 * 11-13 = Small (< 5,000 students)
 * 14-16 = Medium (5,000 - 15,000 students)
 * 17-18 = Large (> 15,000 students)
 */
function mapCarnegieToSize(carnegie) {
  if (carnegie === null || carnegie === undefined) return null;
  if (carnegie >= 11 && carnegie <= 13) return 'small';
  if (carnegie >= 14 && carnegie <= 16) return 'medium';
  if (carnegie >= 17 && carnegie <= 18) return 'large';
  return null;
}

/**
 * Generate UPDATE statement for a school
 */
function generateUpdateSQL(school) {
  const updates = [];

  // Simple fields
  if (school.locale !== null) updates.push(`locale = ${escapeSQLString(school.locale)}`);
  if (school.carnegie_size_setting !== null) updates.push(`carnegie_size_setting = ${escapeSQLString(school.carnegie_size_setting)}`);

  // Map Carnegie size to our size enum
  const sizeCategory = mapCarnegieToSize(school.carnegie_size_setting);
  if (sizeCategory !== null) updates.push(`size = ${escapeSQLString(sizeCategory)}`);

  if (school.religious_affiliation !== null) updates.push(`religious_affiliation = ${escapeSQLString(school.religious_affiliation)}`);
  if (school.pell_grant_rate !== null) updates.push(`pell_grant_rate = ${school.pell_grant_rate}`);
  if (school.median_family_income !== null) updates.push(`median_family_income = ${school.median_family_income}`);
  if (school.first_generation_share !== null) updates.push(`first_generation_share = ${school.first_generation_share}`);
  if (school.part_time_share !== null) updates.push(`part_time_share = ${school.part_time_share}`);
  if (school.over_23_share !== null) updates.push(`over_23_share = ${school.over_23_share}`);
  if (school.women_share !== null) updates.push(`women_share = ${school.women_share}`);
  if (school.veteran_share !== null) updates.push(`veteran_share = ${school.veteran_share}`);

  // Earnings
  if (school.median_earnings_6_yrs !== null) updates.push(`median_earnings_6_yrs = ${school.median_earnings_6_yrs}`);
  if (school.median_earnings_8_yrs !== null) updates.push(`median_earnings_8_yrs = ${school.median_earnings_8_yrs}`);
  if (school.median_earnings_10_yrs !== null) updates.push(`median_earnings_10_yrs = ${school.median_earnings_10_yrs}`);

  // Debt/Repayment
  if (school.median_debt_completers !== null) updates.push(`median_debt_completers = ${school.median_debt_completers}`);
  if (school.three_year_repayment_rate !== null) updates.push(`three_year_repayment_rate = ${school.three_year_repayment_rate}`);

  // Retention & Graduation
  if (school.retention_rate !== null) updates.push(`retention_rate = ${school.retention_rate}`);
  if (school.four_year_graduation_rate !== null) updates.push(`four_year_graduation_rate = ${school.four_year_graduation_rate}`);
  if (school.six_year_graduation_rate !== null) updates.push(`six_year_graduation_rate = ${school.six_year_graduation_rate}`);

  // CRITICAL FIELDS FOR MATCHING ALGORITHM
  // Average Net Price (FinancialFit + OutcomesFit)
  // Schema uses avg_net_price (not average_net_price)
  if (school.average_net_price !== null) updates.push(`avg_net_price = ${school.average_net_price}`);

  // Tuition (FinancialFit fallback)
  // Schema uses tuition_out_of_state (not tuition_out_state)
  if (school.tuition_in_state !== null) updates.push(`tuition_in_state = ${school.tuition_in_state}`);
  if (school.tuition_out_state !== null) updates.push(`tuition_out_of_state = ${school.tuition_out_state}`);

  // Student-Faculty Ratio (CampusFit)
  if (school.student_faculty_ratio !== null) updates.push(`student_faculty_ratio = ${escapeSQLString(school.student_faculty_ratio)}`);

  // JSONB fields
  if (school.programs && Object.keys(school.programs).length > 0) {
    updates.push(`programs = ${escapeSQLString(school.programs)}`);
  }
  if (school.demographics && Object.keys(school.demographics).length > 0) {
    updates.push(`demographics = ${escapeSQLString(school.demographics)}`);
  }
  if (school.career_outcomes && Object.keys(school.career_outcomes).length > 0) {
    updates.push(`career_outcomes = ${escapeSQLString(school.career_outcomes)}`);
  }
  if (school.average_net_price_by_income && Object.keys(school.average_net_price_by_income).length > 0) {
    updates.push(`average_net_price_by_income = ${escapeSQLString(school.average_net_price_by_income)}`);
  }

  if (updates.length === 0) {
    return null; // No updates for this school
  }

  return `UPDATE public.schools SET ${updates.join(', ')} WHERE college_scorecard_id = '${school.college_scorecard_id}';`;
}

// Generate SQL
const sqlLines = [
  '-- Update Schools with Enriched College Scorecard Data',
  `-- Generated: ${new Date().toISOString()}`,
  `-- Total Schools: ${enrichedData.length}`,
  '',
  '-- This updates existing schools with:',
  '-- - Demographics (race/ethnicity, gender, first-gen %)',
  '-- - Career earnings (6, 8, 10 years after graduation)',
  '-- - Major programs (25+ categories)',
  '-- - Real net prices by income bracket',
  '-- - Retention & graduation rates',
  '-- - Campus characteristics',
  '',
  '-- CRITICAL FIELDS FOR MATCHING ALGORITHM:',
  '-- - avg_net_price (FinancialFit + OutcomesFit scorers)',
  '-- - tuition_in_state / tuition_out_of_state (FinancialFit fallback)',
  '-- - four_year_graduation_rate (OutcomesFit scorer)',
  '-- - size (mapped from carnegie_size_setting, CampusFit scorer)',
  '-- - programs JSONB (ProgramFit scorer - enhanced matching)',
  '-- - demographics JSONB (CampusFit scorer)',
  '',
  'BEGIN;',
  '',
];

let updated = 0;
let skipped = 0;

enrichedData.forEach((school, index) => {
  const sql = generateUpdateSQL(school);
  if (sql) {
    sqlLines.push(sql);
    updated++;
  } else {
    skipped++;
  }

  // Progress
  if ((index + 1) % 50 === 0) {
    console.log(`   Generated SQL for ${index + 1}/${enrichedData.length} schools...`);
  }
});

sqlLines.push('');
sqlLines.push('COMMIT;');
sqlLines.push('');
sqlLines.push(`-- Successfully generated UPDATE statements for ${updated} schools`);
sqlLines.push(`-- Skipped ${skipped} schools (no data to update)`);

// Write to file
const sqlContent = sqlLines.join('\n');
const filename = 'update_schools_enriched_data.sql';
fs.writeFileSync(filename, sqlContent);

console.log(`\n✅ SQL file generated: ${filename}`);
console.log(`\n📊 Summary:`);
console.log(`   Updated: ${updated} schools`);
console.log(`   Skipped: ${skipped} schools (no data)`);
console.log(`\n📋 Next steps:`);
console.log(`   1. Review the SQL file if desired`);
console.log(`   2. Run in Supabase SQL Editor`);
console.log(`   3. Verify enriched data is loaded`);
console.log('\n🎉 Done!\n');
