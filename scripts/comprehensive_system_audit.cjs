/**
 * COMPREHENSIVE SYSTEM AUDIT
 *
 * Maps:
 * 1. Database schema (what fields exist)
 * 2. Data coverage (% of schools with each field)
 * 3. Code expectations (what fields code tries to use)
 * 4. Mismatches and gaps
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function auditDatabase() {
  console.log('════════════════════════════════════════════════════════════');
  console.log('PART 1: DATABASE SCHEMA & DATA COVERAGE');
  console.log('════════════════════════════════════════════════════════════\n');

  // Get sample school to see all fields
  const { data: sample } = await supabase
    .from('schools')
    .select('*')
    .limit(1)
    .single();

  const allFields = Object.keys(sample).sort();

  // Get all CA schools for coverage analysis
  const { data: caSchools } = await supabase
    .from('schools')
    .select('*')
    .eq('state_code', 'CA');

  console.log(`Total CA Schools: ${caSchools.length}\n`);
  console.log('Field Coverage Analysis:\n');
  console.log('Field Name | Type | Coverage | Sample Value');
  console.log('-'.repeat(80));

  const coverage = {};

  allFields.forEach(field => {
    const sampleValue = sample[field];
    const type = Array.isArray(sampleValue) ? 'array' : typeof sampleValue;

    // Count non-null values
    const nonNull = caSchools.filter(s => {
      const val = s[field];
      if (val === null || val === undefined) return false;
      if (typeof val === 'string' && val.trim() === '') return false;
      if (Array.isArray(val) && val.length === 0) return false;
      return true;
    }).length;

    const pct = ((nonNull / caSchools.length) * 100).toFixed(1);

    coverage[field] = {
      type,
      coverage: parseFloat(pct),
      count: nonNull,
      sampleValue: JSON.stringify(sampleValue).substring(0, 50)
    };

    // Only show fields with >0% coverage or critical fields
    const criticalFields = ['id', 'name', 'state_code', 'sat_25th', 'sat_75th', 'gpa_lower', 'gpa_upper', 'strengths', 'tuition_in_state', 'acceptance_rate'];
    if (nonNull > 0 || criticalFields.includes(field)) {
      const icon = pct >= 90 ? '✅' : pct >= 50 ? '⚠️' : pct > 0 ? '🔸' : '❌';
      console.log(`${icon} ${field.padEnd(30)} | ${type.padEnd(8)} | ${pct.padEnd(5)}% | ${JSON.stringify(sampleValue).substring(0, 30)}`);
    }
  });

  return { allFields, coverage, caSchools };
}

async function auditMatchingCode() {
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('PART 2: MATCHING CODE FIELD USAGE');
  console.log('════════════════════════════════════════════════════════════\n');

  const matchingFiles = [
    'src/services/matching/MatchingService.ts',
    'src/services/matching/scorers/academicFit.ts',
    'src/services/matching/scorers/programFit.ts',
    'src/services/matching/scorers/financialFit.ts',
    'src/services/matching/scorers/campusFit.ts',
    'src/services/matching/scorers/outcomesFit.ts',
    'src/services/matching/scorers/activityFit.ts',
    'src/services/classification/classifySchool.ts',
    'src/pages/ResultsPage.jsx'
  ];

  const fieldUsage = {};

  for (const file of matchingFiles) {
    const filePath = path.join(process.cwd(), file);
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  File not found: ${file}`);
      continue;
    }

    const content = fs.readFileSync(filePath, 'utf8');

    console.log(`\n📄 ${file}:`);

    // Find school.* and student.* field accesses
    const schoolFieldRegex = /school\.(\w+)/g;
    const studentFieldRegex = /student\.(\w+)/g;

    let match;
    const schoolFields = new Set();
    const studentFields = new Set();

    while ((match = schoolFieldRegex.exec(content)) !== null) {
      schoolFields.add(match[1]);
    }

    while ((match = studentFieldRegex.exec(content)) !== null) {
      studentFields.add(match[1]);
    }

    if (schoolFields.size > 0) {
      console.log('  School fields used:', Array.from(schoolFields).slice(0, 10).join(', '));
      schoolFields.forEach(f => {
        if (!fieldUsage[f]) fieldUsage[f] = [];
        fieldUsage[f].push(file);
      });
    }

    if (studentFields.size > 0) {
      console.log('  Student fields used:', Array.from(studentFields).slice(0, 10).join(', '));
    }
  }

  return fieldUsage;
}

async function findMismatches(coverage, fieldUsage) {
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('PART 3: MISMATCHES & CRITICAL GAPS');
  console.log('════════════════════════════════════════════════════════════\n');

  console.log('🔴 CRITICAL ISSUES:\n');

  let issueCount = 0;

  // Check fields used by code but don't exist in DB
  for (const [field, files] of Object.entries(fieldUsage)) {
    if (!coverage[field]) {
      issueCount++;
      console.log(`${issueCount}. Field "${field}" used in code but DOESN'T EXIST in database`);
      console.log(`   Used in: ${files[0]}`);
      console.log('');
    }
  }

  // Check fields with low coverage that are required by matching
  const criticalFields = {
    'strengths': { threshold: 80, used: 'programFit.ts' },
    'sat_25th': { threshold: 80, used: 'academicFit.ts' },
    'sat_75th': { threshold: 80, used: 'academicFit.ts' },
    'gpa_lower': { threshold: 80, used: 'academicFit.ts' },
    'gpa_upper': { threshold: 80, used: 'academicFit.ts' },
    'acceptance_rate': { threshold: 80, used: 'classifySchool.ts' },
    'tuition_in_state': { threshold: 80, used: 'financialFit.ts' }
  };

  for (const [field, config] of Object.entries(criticalFields)) {
    if (coverage[field]) {
      if (coverage[field].coverage < config.threshold) {
        issueCount++;
        console.log(`${issueCount}. Field "${field}" has LOW coverage: ${coverage[field].coverage}%`);
        console.log(`   Required by: ${config.used}`);
        console.log(`   Threshold: ${config.threshold}%`);
        console.log(`   Impact: Will filter out ${100 - coverage[field].coverage}% of schools`);
        console.log('');
      }
    }
  }

  // Check for field name variations
  console.log('🔸 FIELD NAME VARIATIONS:\n');

  const variations = [
    { code: 'school_type', db: 'type' },
    { code: 'undergrad_enrollment', db: 'enrollment / total_students' },
    { code: 'room_board', db: 'room_and_board' },
    { code: 'median_earnings', db: 'median_earnings_10_yrs' },
    { code: 'stateCode', db: 'state_code' },
    { code: 'careerOutcomes', db: 'career_outcomes (JSON)' }
  ];

  variations.forEach(v => {
    console.log(`- Code uses: "${v.code}" → DB has: "${v.db}"`);
  });

  return issueCount;
}

async function analyzeDataFlow() {
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('PART 4: DATA FLOW ANALYSIS');
  console.log('════════════════════════════════════════════════════════════\n');

  console.log('Current Flow:\n');
  console.log('1. SchoolService.getAll()');
  console.log('   → Fetches from database');
  console.log('   → Calls transformToSchool()');
  console.log('   → Returns School[] objects\n');

  console.log('2. ResultsPage.runMatching()');
  console.log('   → Filters out existing applications');
  console.log('   → [DISABLED] Applies relevance filters');
  console.log('   → calculateMatchScore() for each school');
  console.log('   → [BROKEN] Filters by programFit >= threshold');
  console.log('   → classifySchool() for reach/match/safety');
  console.log('   → Sort by matchScore');
  console.log('   → Bucket by category\n');

  console.log('3. calculateMatchScore()');
  console.log('   → academicFit (30 pts): GPA + SAT + acceptance rate');
  console.log('   → financialFit (20 pts): Budget vs tuition');
  console.log('   → programFit (20 pts): Major vs strengths [BROKEN]');
  console.log('   → campusFit (15 pts): Size, type, location');
  console.log('   → outcomesFit (10 pts): Career outcomes');
  console.log('   → activityFit (5 pts): ECAs/sports\n');

  console.log('4. classifySchool()');
  console.log('   → Checks student GPA/SAT vs school ranges');
  console.log('   → Assigns reach/match/safety');
  console.log('   → Uses acceptance rate for probability\n');

  console.log('🔴 BREAKING POINTS:\n');
  console.log('1. Line 453-473 (ResultsPage): programFit filter removes 83% of schools');
  console.log('2. Line 394 (ResultsPage): Relevance filters disabled');
  console.log('3. transformToSchool(): Field name mismatches');
  console.log('4. calculateProgramFit(): Returns 0 for schools without strengths');
  console.log('');
}

async function generateReport() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║        COMPREHENSIVE SYSTEM AUDIT REPORT                   ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  const { allFields, coverage, caSchools } = await auditDatabase();
  const fieldUsage = await auditMatchingCode();
  const issueCount = await findMismatches(coverage, fieldUsage);
  await analyzeDataFlow();

  console.log('════════════════════════════════════════════════════════════');
  console.log('EXECUTIVE SUMMARY');
  console.log('════════════════════════════════════════════════════════════\n');

  console.log(`Total database fields: ${allFields.length}`);
  console.log(`Critical issues found: ${issueCount}`);
  console.log('');

  console.log('High Coverage (>90%):');
  Object.entries(coverage)
    .filter(([_, v]) => v.coverage > 90)
    .forEach(([field, v]) => console.log(`  ✅ ${field} (${v.coverage}%)`));

  console.log('\nLow Coverage (<50%):');
  Object.entries(coverage)
    .filter(([_, v]) => v.coverage > 0 && v.coverage < 50)
    .slice(0, 10)
    .forEach(([field, v]) => console.log(`  ⚠️  ${field} (${v.coverage}%)`));

  console.log('\nMissing but Critical:');
  const missingCritical = ['strengths', 'sat_25th', 'acceptance_rate']
    .filter(f => coverage[f] && coverage[f].coverage < 50);
  missingCritical.forEach(field =>
    console.log(`  ❌ ${field} (${coverage[field].coverage}%)`)
  );

  console.log('\n════════════════════════════════════════════════════════════');
  console.log('RECOMMENDATIONS WILL BE IN SEPARATE DOCUMENT');
  console.log('════════════════════════════════════════════════════════════\n');

  // Write detailed report to file
  const report = {
    timestamp: new Date().toISOString(),
    database: {
      totalFields: allFields.length,
      coverage: coverage
    },
    codeUsage: fieldUsage,
    issues: issueCount
  };

  fs.writeFileSync(
    path.join(process.cwd(), 'AUDIT_REPORT.json'),
    JSON.stringify(report, null, 2)
  );

  console.log('✅ Detailed report saved to: AUDIT_REPORT.json\n');
}

generateReport().catch(console.error);
