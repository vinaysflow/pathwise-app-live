/**
 * Analyze College Scorecard Fields
 *
 * Explores what additional data points we can extract from the full dataset
 */

const fs = require('fs');
const { parse } = require('csv-parse/sync');

const csvPath = '/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv';

console.log('📊 Analyzing College Scorecard Available Fields');
console.log('='.repeat(80));
console.log();

// Read just the header
const fileContent = fs.readFileSync(csvPath, 'utf-8');
const lines = fileContent.split('\n');
const header = lines[0];
const columns = header.split(',');

console.log(`Total Columns: ${columns.length}`);
console.log();

// Categorize interesting fields
const categories = {
  'Costs & Financial Aid': [],
  'Student Outcomes (Earnings)': [],
  'Student Outcomes (Debt)': [],
  'Student Outcomes (Completion)': [],
  'Demographics & Diversity': [],
  'Academic Programs': [],
  'Retention & Graduation': [],
  'Student Body Characteristics': [],
  'Other Useful': []
};

columns.forEach(col => {
  const lower = col.toLowerCase();

  // Costs & Financial Aid
  if (lower.match(/cost|tuition|price|npt|netprice|avgcost|fee/)) {
    categories['Costs & Financial Aid'].push(col);
  }
  // Earnings
  else if (lower.match(/earn|md_earn|gt_|salary|income/)) {
    categories['Student Outcomes (Earnings)'].push(col);
  }
  // Debt
  else if (lower.match(/debt|loan|grad_debt|cuml_debt/)) {
    categories['Student Outcomes (Debt)'].push(col);
  }
  // Completion
  else if (lower.match(/comp_|c150|c200|completion/)) {
    categories['Student Outcomes (Completion)'].push(col);
  }
  // Demographics
  else if (lower.match(/ugds_|pcip|demographics|race|ethnicity|asian|black|white|hispanic|aian|nhpi|2mor|nra|unkn|whitenh/)) {
    categories['Demographics & Diversity'].push(col);
  }
  // Programs
  else if (lower.match(/pcip[0-9]|cip[0-9]|program/)) {
    categories['Academic Programs'].push(col);
  }
  // Retention & Graduation
  else if (lower.match(/ret_|rpy_|grad_|compl_rpy/)) {
    categories['Retention & Graduation'].push(col);
  }
  // Student Body
  else if (lower.match(/pct_|ugds|ftftug|pptug|female|male|age|veteran|married|dependent/)) {
    categories['Student Body Characteristics'].push(col);
  }
  // Other useful
  else if (lower.match(/rank|carnegie|locale|region|religious|hbcu|pbi|tribal|women|men/)) {
    categories['Other Useful'].push(col);
  }
});

// Print categories
Object.entries(categories).forEach(([category, fields]) => {
  if (fields.length > 0) {
    console.log(`📁 ${category} (${fields.length} fields)`);
    console.log('-'.repeat(80));

    // Show first 20 fields
    const preview = fields.slice(0, 20);
    preview.forEach((field, idx) => {
      console.log(`   ${(idx + 1).toString().padStart(2)}. ${field}`);
    });

    if (fields.length > 20) {
      console.log(`   ... and ${fields.length - 20} more`);
    }
    console.log();
  }
});

// Now sample actual data for key fields
console.log('='.repeat(80));
console.log('📝 Sample Data from First 3 Schools');
console.log('='.repeat(80));
console.log();

const records = parse(fileContent, {
  columns: true,
  skip_empty_lines: true,
  trim: true,
  to_line: 5 // Just first 3 schools
});

const keyFields = [
  'INSTNM',
  'COSTT4_A',  // Average cost of attendance
  'TUITIONFEE_IN',  // In-state tuition
  'TUITIONFEE_OUT', // Out-of-state tuition
  'NPT4_PUB',  // Net price for public schools
  'NPT4_PRIV', // Net price for private schools
  'MD_EARN_WNE_P10', // Median earnings 10 years after entry
  'GRAD_DEBT_MDN', // Median debt at graduation
  'C150_4', // Completion rate (150% time for 4-year)
  'RET_FT4', // Retention rate full-time 4-year
  'PCTFLOAN', // Percent with federal loans
  'UGDS_WHITE', // % White students
  'UGDS_BLACK', // % Black students
  'UGDS_HISP', // % Hispanic students
  'UGDS_ASIAN' // % Asian students
];

records.forEach((school, idx) => {
  if (idx >= 3) return;

  console.log(`🎓 ${school.INSTNM}`);
  console.log('-'.repeat(80));

  keyFields.slice(1).forEach(field => {
    const value = school[field];
    const display = value && value !== 'NULL' && value !== 'PrivacySuppressed' ? value : 'N/A';
    console.log(`   ${field.padEnd(20)}: ${display}`);
  });
  console.log();
});

console.log('='.repeat(80));
console.log('✅ Analysis complete');
console.log();
console.log('💡 Key Insights:');
console.log('   - Cost of Attendance data available');
console.log('   - Post-graduation earnings data available');
console.log('   - Student debt data available');
console.log('   - Completion/graduation rates available');
console.log('   - Demographics/diversity data available');
console.log('   - Retention rates available');
console.log();
console.log('🎯 Recommended fields to add to our database:');
console.log('   1. Net Price (for financial fit calculations)');
console.log('   2. Median Earnings (for ROI calculations)');
console.log('   3. Graduation Rate (for student success metrics)');
console.log('   4. Retention Rate (for quality indicators)');
console.log('   5. Demographics (for diversity matching)');
console.log('   6. Student Debt (for financial planning)');
