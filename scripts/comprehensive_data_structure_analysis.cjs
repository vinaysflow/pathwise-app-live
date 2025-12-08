const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function comprehensiveAnalysis() {
  console.log('🔬 COMPREHENSIVE DATA STRUCTURE ANALYSIS\n');

  const { data: schools } = await supabase
    .from('schools')
    .select('*')
    .limit(2000);

  console.log(`Total schools: ${schools.length}\n`);

  const sampleSchool = schools.find(s => s.strengths);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('SAMPLE SCHOOL: ' + sampleSchool?.name);
  console.log('═══════════════════════════════════════════════════════════\n');

  // Strengths structure
  console.log('STRENGTHS DATA STRUCTURE:');
  if (sampleSchool?.strengths) {
    console.log('  Type: OBJECT (key-value pairs)');
    const entries = Object.entries(sampleSchool.strengths);
    console.log(`  Total programs: ${entries.length}`);
    console.log('  Sample:');
    entries.slice(0, 5).forEach(([major, level]) => {
      console.log(`    "${major}": "${level}"`);
    });

    const levels = {};
    Object.values(sampleSchool.strengths).forEach(level => {
      levels[level] = (levels[level] || 0) + 1;
    });
    console.log('\n  Strength levels:', Object.keys(levels).join(', '));
    console.log('  Distribution:', levels);
  }
  console.log();

  // Career outcomes
  const schoolWithCareer = schools.find(s => s.career_outcomes);
  console.log('CAREER OUTCOMES:');
  if (schoolWithCareer) {
    console.log('  School:', schoolWithCareer.name);
    console.log('  Data:', JSON.stringify(schoolWithCareer.career_outcomes, null, 2));
  } else {
    console.log('  ⚠️  NO SCHOOLS HAVE career_outcomes');
  }
  console.log();

  // Metrics
  const m = {
    strengths: 0,
    strengthsAsArray: 0,
    careerOutcomes: 0,
    medianSalary: 0,
    earnings6yr: 0,
    earnings10yr: 0,
    acceptanceRate: 0,
    satScores: 0,
    gpaScores: 0,
    enrollment: 0,
    tuition: 0,
    publicSchools: 0,
    privateSchools: 0,
  };

  const strengthLevels = {};

  schools.forEach(school => {
    if (school.strengths && typeof school.strengths === 'object' && Object.keys(school.strengths).length > 0) {
      m.strengths++;
      Object.values(school.strengths).forEach(level => {
        strengthLevels[level] = (strengthLevels[level] || 0) + 1;
      });
    }
    if (Array.isArray(school.strengths) && school.strengths.length > 0) m.strengthsAsArray++;
    if (school.career_outcomes) {
      m.careerOutcomes++;
      if (school.career_outcomes.medianStartingSalary) m.medianSalary++;
      if (school.career_outcomes.median_earnings_6_yrs) m.earnings6yr++;
      if (school.career_outcomes.median_earnings_10_yrs) m.earnings10yr++;
    }
    if (school.acceptance_rate) m.acceptanceRate++;
    if (school.sat_25th || school.sat_75th) m.satScores++;
    if (school.gpa_lower || school.gpa_upper) m.gpaScores++;
    if (school.enrollment) m.enrollment++;
    if (school.tuition_in_state || school.tuition_out_state) m.tuition++;
    if (school.type === 'public') m.publicSchools++;
    if (school.type === 'private') m.privateSchools++;
  });

  const pct = (n) => ((n / schools.length) * 100).toFixed(1);

  console.log('═══════════════════════════════════════════════════════════');
  console.log('DATA COMPLETENESS');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log(`📚 STRENGTHS: ${m.strengths} (${pct(m.strengths)}%)`);
  console.log(`   - As OBJECT: ${m.strengths}`);
  console.log(`   - As ARRAY: ${m.strengthsAsArray}`);
  console.log('   - Strength levels found:', Object.keys(strengthLevels).join(', '));
  console.log();

  console.log(`💰 CAREER OUTCOMES: ${m.careerOutcomes} (${pct(m.careerOutcomes)}%)`);
  console.log(`   - medianStartingSalary: ${m.medianSalary}`);
  console.log(`   - median_earnings_6_yrs: ${m.earnings6yr}`);
  console.log(`   - median_earnings_10_yrs: ${m.earnings10yr}`);
  console.log();

  console.log(`📊 ACADEMIC DATA:`);
  console.log(`   - Acceptance rate: ${m.acceptanceRate} (${pct(m.acceptanceRate)}%)`);
  console.log(`   - SAT scores: ${m.satScores} (${pct(m.satScores)}%)`);
  console.log(`   - GPA ranges: ${m.gpaScores} (${pct(m.gpaScores)}%)`);
  console.log();

  console.log(`🏫 SCHOOL DATA:`);
  console.log(`   - Enrollment: ${m.enrollment} (${pct(m.enrollment)}%)`);
  console.log(`   - Tuition: ${m.tuition} (${pct(m.tuition)}%)`);
  console.log(`   - Public: ${m.publicSchools} (${pct(m.publicSchools)}%)`);
  console.log(`   - Private: ${m.privateSchools} (${pct(m.privateSchools)}%)`);
  console.log();

  console.log('═══════════════════════════════════════════════════════════');
  console.log('ENHANCEMENT OPPORTUNITIES');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log('✨ #1: FIX STRENGTHS CHECK (CRITICAL)');
  console.log('   Current: Array.isArray(school.strengths) → finds 0 schools');
  console.log('   Should be: typeof === "object" → finds ' + m.strengths + ' schools\n');

  console.log('✨ #2: USE STRENGTH LEVELS FOR WEIGHTED SCORING');
  console.log('   Levels found:', Object.keys(strengthLevels).join(', '));
  console.log('   Suggestion:');
  console.log('     "Top-Tier" → 10 points per major');
  console.log('     "Solid" → 7 points per major');
  console.log('     Others → 5 points per major\n');

  if (m.earnings6yr > 0 || m.earnings10yr > 0) {
    console.log('✨ #3: ADD CAREER OUTCOME FALLBACKS');
    console.log(`   medianStartingSalary: ${m.medianSalary} schools`);
    console.log(`   median_earnings_6_yrs: ${m.earnings6yr} schools`);
    console.log(`   median_earnings_10_yrs: ${m.earnings10yr} schools`);
    console.log('   Suggestion: Try all three in order\n');
  }

  if (m.enrollment > schools.length * 0.5) {
    console.log('✨ #4: USE ENROLLMENT AS SIGNAL');
    console.log(`   ${pct(m.enrollment)}% have enrollment data`);
    console.log('   Suggestion: Large schools (>5000) likely offer more programs\n');
  }

  console.log('═══════════════════════════════════════════════════════════');
  console.log('RECOMMENDED CHANGES');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log('1. Fix programFit.ts line 71:');
  console.log('   OLD: Array.isArray(school.strengths)');
  console.log('   NEW: typeof school.strengths === "object" && Object.keys(school.strengths).length > 0\n');

  console.log('2. Add strength level weighting (lines 76-116)');
  console.log('3. Add career outcome fallbacks (line 122)');
  console.log('4. Set thresholds: BASE=5, FULL=7');
  console.log(`   Expected: ~${m.strengths * 0.4 + 14} schools passing\n`);
}

comprehensiveAnalysis().catch(console.error);
