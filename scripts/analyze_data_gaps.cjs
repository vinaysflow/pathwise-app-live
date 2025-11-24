/**
 * Analyze Data Gaps for College Matching
 *
 * Identifies the biggest data deltas that impact matching quality
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function analyzeDataGaps() {
  console.log('🔍 Analyzing Data Gaps for College Matching');
  console.log('='.repeat(80));
  console.log();

  // Fetch all schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .order('id');

  if (error) {
    console.error('Error fetching schools:', error.message);
    process.exit(1);
  }

  console.log(`📊 Total Schools: ${schools.length}`);
  console.log();

  // Critical matching fields grouped by category
  const matchingFields = {
    'Admissions Data (for match probability)': [
      { field: 'acceptance_rate', name: 'Acceptance Rate', weight: 'CRITICAL' },
      { field: 'sat_25th', name: 'SAT 25th Percentile', weight: 'CRITICAL' },
      { field: 'sat_75th', name: 'SAT 75th Percentile', weight: 'CRITICAL' },
      { field: 'act_25th', name: 'ACT 25th Percentile', weight: 'HIGH' },
      { field: 'act_75th', name: 'ACT 75th Percentile', weight: 'HIGH' },
      { field: 'gpa_lower', name: 'GPA Lower Bound', weight: 'CRITICAL' },
      { field: 'gpa_upper', name: 'GPA Upper Bound', weight: 'CRITICAL' },
    ],
    'Financial Data (for affordability)': [
      { field: 'tuition_in_state', name: 'In-State Tuition', weight: 'CRITICAL' },
      { field: 'tuition_out_of_state', name: 'Out-of-State Tuition', weight: 'CRITICAL' },
      { field: 'net_price_public', name: 'Net Price (Public)', weight: 'HIGH' },
      { field: 'net_price_private', name: 'Net Price (Private)', weight: 'HIGH' },
      { field: 'cost_of_attendance', name: 'Cost of Attendance', weight: 'HIGH' },
      { field: 'net_price_0_30k', name: 'Net Price $0-30k', weight: 'MEDIUM' },
      { field: 'net_price_30_48k', name: 'Net Price $30-48k', weight: 'MEDIUM' },
      { field: 'net_price_48_75k', name: 'Net Price $48-75k', weight: 'MEDIUM' },
      { field: 'net_price_75_110k', name: 'Net Price $75-110k', weight: 'MEDIUM' },
      { field: 'net_price_110k_plus', name: 'Net Price $110k+', weight: 'MEDIUM' },
    ],
    'Outcomes Data (for quality assessment)': [
      { field: 'graduation_rate', name: 'Graduation Rate', weight: 'HIGH' },
      { field: 'retention_rate', name: 'Retention Rate', weight: 'MEDIUM' },
      { field: 'pct_with_federal_loans', name: '% with Federal Loans', weight: 'MEDIUM' },
    ],
    'Academic Programs (for major matching)': [
      { field: 'top_majors', name: 'Top Majors', weight: 'HIGH' },
      { field: 'academic_programs', name: 'Academic Programs', weight: 'HIGH' },
      { field: 'strengths', name: 'School Strengths', weight: 'MEDIUM' },
    ],
    'Basic School Info': [
      { field: 'type', name: 'School Type (Public/Private)', weight: 'CRITICAL' },
      { field: 'location', name: 'Location', weight: 'HIGH' },
      { field: 'state', name: 'State', weight: 'CRITICAL' },
      { field: 'size', name: 'School Size', weight: 'MEDIUM' },
      { field: 'setting', name: 'Campus Setting', weight: 'LOW' },
    ]
  };

  console.log('📈 Data Coverage by Matching Category:');
  console.log('='.repeat(80));

  const categoryGaps = [];

  for (const [category, fields] of Object.entries(matchingFields)) {
    console.log();
    console.log(`\n📂 ${category}`);
    console.log('-'.repeat(80));

    let categoryTotal = 0;
    let categoryCount = 0;

    for (const { field, name, weight } of fields) {
      const nonNull = schools.filter(s => {
        const value = s[field];
        if (value === null || value === undefined) return false;
        if (typeof value === 'string' && value.trim() === '') return false;
        if (Array.isArray(value) && value.length === 0) return false;
        return true;
      }).length;

      const pct = (nonNull / schools.length * 100);
      const missing = schools.length - nonNull;
      const bar = '█'.repeat(Math.floor(pct / 5));
      const weightIcon = weight === 'CRITICAL' ? '🔴' : weight === 'HIGH' ? '🟡' : weight === 'MEDIUM' ? '🟢' : '⚪';

      console.log(`  ${weightIcon} ${name.padEnd(35)} ${nonNull.toString().padStart(4)} / ${schools.length} (${pct.toFixed(1).padStart(5)}%) ${bar}`);

      categoryTotal += pct;
      categoryCount++;

      // Track gaps for critical/high fields
      if ((weight === 'CRITICAL' || weight === 'HIGH') && pct < 90) {
        categoryGaps.push({
          category,
          field,
          name,
          weight,
          coverage: pct,
          missing,
          impact: weight === 'CRITICAL' ? (100 - pct) * 2 : (100 - pct)
        });
      }
    }

    const categoryAvg = categoryTotal / categoryCount;
    console.log(`  ${'─'.repeat(78)}`);
    console.log(`  Category Average: ${categoryAvg.toFixed(1)}%`);
  }

  console.log();
  console.log('='.repeat(80));
  console.log();
  console.log('🎯 TOP DATA GAPS (Highest Impact on Matching):');
  console.log('='.repeat(80));

  // Sort by impact score
  categoryGaps.sort((a, b) => b.impact - a.impact);

  console.log();
  categoryGaps.slice(0, 10).forEach((gap, idx) => {
    const weightIcon = gap.weight === 'CRITICAL' ? '🔴' : '🟡';
    console.log(`${(idx + 1).toString().padStart(2)}. ${weightIcon} ${gap.name.padEnd(35)} ${gap.coverage.toFixed(1).padStart(5)}% coverage (${gap.missing.toString().padStart(4)} missing)`);
    console.log(`    Category: ${gap.category}`);
    console.log(`    Impact Score: ${gap.impact.toFixed(1)}`);
    console.log();
  });

  console.log('='.repeat(80));
  console.log();
  console.log('💡 RECOMMENDATIONS:');
  console.log('='.repeat(80));
  console.log();

  // Analyze what would have biggest impact
  const admissionsGaps = categoryGaps.filter(g => g.category === 'Admissions Data (for match probability)');
  const financialGaps = categoryGaps.filter(g => g.category === 'Financial Data (for affordability)');
  const programGaps = categoryGaps.filter(g => g.category === 'Academic Programs (for major matching)');
  const basicGaps = categoryGaps.filter(g => g.category === 'Basic School Info');

  if (admissionsGaps.length > 0) {
    const avgAdmissionsCoverage = admissionsGaps.reduce((sum, g) => sum + g.coverage, 0) / admissionsGaps.length;
    console.log(`1. 🎓 ADMISSIONS DATA (Avg: ${avgAdmissionsCoverage.toFixed(1)}%)`);
    console.log(`   Missing: ${admissionsGaps.map(g => g.name).join(', ')}`);
    console.log(`   Impact: Affects match probability calculations (Reach/Match/Safety)`);
    console.log(`   Source: CDS PDFs, IPEDS, Common Data Set`);
    console.log();
  }

  if (financialGaps.length > 0) {
    const avgFinancialCoverage = financialGaps.reduce((sum, g) => sum + g.coverage, 0) / financialGaps.length;
    console.log(`2. 💰 FINANCIAL DATA (Avg: ${avgFinancialCoverage.toFixed(1)}%)`);
    console.log(`   Missing: ${financialGaps.map(g => g.name).join(', ')}`);
    console.log(`   Impact: Affects affordability filtering and recommendations`);
    console.log(`   Source: College Scorecard (already imported), IPEDS`);
    console.log();
  }

  if (programGaps.length > 0) {
    const avgProgramCoverage = programGaps.reduce((sum, g) => sum + g.coverage, 0) / programGaps.length;
    console.log(`3. 📚 ACADEMIC PROGRAMS (Avg: ${avgProgramCoverage.toFixed(1)}%)`);
    console.log(`   Missing: ${programGaps.map(g => g.name).join(', ')}`);
    console.log(`   Impact: Affects major-based matching and recommendations`);
    console.log(`   Source: School websites, IPEDS, Peterson's`);
    console.log();
  }

  if (basicGaps.length > 0) {
    const avgBasicCoverage = basicGaps.reduce((sum, g) => sum + g.coverage, 0) / basicGaps.length;
    console.log(`4. ℹ️  BASIC SCHOOL INFO (Avg: ${avgBasicCoverage.toFixed(1)}%)`);
    console.log(`   Missing: ${basicGaps.map(g => g.name).join(', ')}`);
    console.log(`   Impact: Affects basic filtering and school profiles`);
    console.log(`   Source: College Scorecard, IPEDS, school websites`);
    console.log();
  }

  console.log('='.repeat(80));
  console.log();
  console.log('🎯 NEXT STEPS:');
  console.log('   1. Prioritize data sources based on impact scores above');
  console.log('   2. Focus on CRITICAL fields (🔴) first');
  console.log('   3. Consider ROI: coverage gain vs. extraction effort');
  console.log();
}

analyzeDataGaps()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
