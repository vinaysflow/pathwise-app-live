/**
 * Analyze Data Quality Across Schools
 *
 * Checks which schools have the most complete data across all fields
 * to identify schools suitable for testing
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

/**
 * Calculate data completeness score for a school
 */
function calculateCompletenessScore(school) {
  let score = 0;
  let maxScore = 0;

  // Critical academic fields (weight: 2)
  const academicFields = [
    'acceptance_rate',
    'gpa_lower', 'gpa_upper',
    'sat_25th', 'sat_75th',
    'act_25th', 'act_75th'
  ];

  academicFields.forEach(field => {
    maxScore += 2;
    if (school[field] !== null && school[field] !== undefined) {
      score += 2;
    }
  });

  // Program data (weight: 3 - very important for filtering)
  maxScore += 3;
  if (school.strengths && school.strengths.length > 0) {
    score += 3;
  }

  // Financial fields (weight: 2)
  const financialFields = ['tuition_in_state', 'tuition_out_of_state'];
  financialFields.forEach(field => {
    maxScore += 2;
    if (school[field] !== null && school[field] !== undefined) {
      score += 2;
    }
  });

  // Basic info fields (weight: 1)
  const basicFields = ['type', 'state_code', 'city', 'website', 'location'];
  basicFields.forEach(field => {
    maxScore += 1;
    if (school[field] !== null && school[field] !== undefined && school[field] !== '') {
      score += 1;
    }
  });

  return {
    score,
    maxScore,
    percentage: Math.round((score / maxScore) * 100)
  };
}

/**
 * Main analysis function
 */
async function analyzeDataQuality() {
  console.log('📊 Analyzing Data Quality Across Schools...\n');

  // Fetch all schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .order('name');

  if (error) {
    console.error('❌ Error fetching schools:', error);
    return;
  }

  console.log(`Total schools in database: ${schools.length}\n`);

  // Calculate completeness for each school
  const schoolsWithScores = schools.map(school => ({
    ...school,
    completeness: calculateCompletenessScore(school)
  }));

  // Sort by completeness
  schoolsWithScores.sort((a, b) => b.completeness.percentage - a.completeness.percentage);

  // Top 50 schools by data quality
  console.log('🏆 TOP 50 SCHOOLS BY DATA QUALITY:\n');
  console.log('Rank | Name | Completeness | GPA | SAT | ACT | Programs | Tuition | Location');
  console.log('-'.repeat(120));

  schoolsWithScores.slice(0, 50).forEach((school, idx) => {
    const hasGPA = school.gpa_lower && school.gpa_upper ? '✓' : '✗';
    const hasSAT = school.sat_25th && school.sat_75th ? '✓' : '✗';
    const hasACT = school.act_25th && school.act_75th ? '✓' : '✗';
    const hasPrograms = school.strengths && school.strengths.length > 0 ? `✓(${school.strengths.length})` : '✗';
    const hasTuition = school.tuition_in_state && school.tuition_out_of_state ? '✓' : '✗';
    const hasLocation = school.state_code && school.city ? '✓' : '✗';

    console.log(
      `${String(idx + 1).padStart(4)} | ` +
      `${school.name.padEnd(40).substring(0, 40)} | ` +
      `${String(school.completeness.percentage + '%').padStart(12)} | ` +
      `${hasGPA.padEnd(3)} | ` +
      `${hasSAT.padEnd(3)} | ` +
      `${hasACT.padEnd(3)} | ` +
      `${hasPrograms.padEnd(8)} | ` +
      `${hasTuition.padEnd(7)} | ` +
      `${hasLocation.padEnd(8)}`
    );
  });

  // Analyze by major coverage
  console.log('\n\n📚 PROGRAM/MAJOR COVERAGE ANALYSIS:\n');

  const programCounts = {};
  schools.forEach(school => {
    if (school.strengths && Array.isArray(school.strengths)) {
      school.strengths.forEach(program => {
        if (!programCounts[program]) {
          programCounts[program] = [];
        }
        programCounts[program].push(school.name);
      });
    }
  });

  // Sort programs by number of schools
  const sortedPrograms = Object.entries(programCounts)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 20);

  console.log('Top 20 Programs by School Count:\n');
  sortedPrograms.forEach(([program, schoolList]) => {
    console.log(`${program.padEnd(30)} : ${schoolList.length} schools`);
  });

  // Schools with 100% data completeness
  const perfectSchools = schoolsWithScores.filter(s => s.completeness.percentage === 100);
  console.log(`\n\n⭐ SCHOOLS WITH 100% DATA COMPLETENESS: ${perfectSchools.length}\n`);
  if (perfectSchools.length > 0) {
    perfectSchools.forEach(school => {
      console.log(`- ${school.name} (${school.state_code})`);
    });
  }

  // Schools with >90% completeness
  const excellentSchools = schoolsWithScores.filter(s => s.completeness.percentage >= 90 && s.completeness.percentage < 100);
  console.log(`\n\n✨ SCHOOLS WITH >90% DATA COMPLETENESS: ${excellentSchools.length}\n`);
  if (excellentSchools.length > 0 && excellentSchools.length <= 20) {
    excellentSchools.forEach(school => {
      console.log(`- ${school.name} (${school.state_code}) - ${school.completeness.percentage}%`);
    });
  } else if (excellentSchools.length > 20) {
    console.log(`(Too many to list - see top 50 table above)`);
  }

  // Analyze specific popular schools
  console.log('\n\n🎯 DATA QUALITY FOR POPULAR/WELL-KNOWN SCHOOLS:\n');

  const popularSchools = [
    'Stanford University',
    'Harvard University',
    'Massachusetts Institute of Technology',
    'University of California-Berkeley',
    'University of California-Los Angeles',
    'Yale University',
    'Princeton University',
    'Columbia University',
    'University of Michigan-Ann Arbor',
    'Cornell University',
    'University of Pennsylvania',
    'Duke University',
    'Northwestern University',
    'University of Southern California',
    'Carnegie Mellon University',
    'New York University',
    'University of Chicago',
    'Brown University'
  ];

  popularSchools.forEach(schoolName => {
    const school = schoolsWithScores.find(s => s.name === schoolName);
    if (school) {
      const rank = schoolsWithScores.indexOf(school) + 1;
      console.log(
        `${schoolName.padEnd(45)} : ${school.completeness.percentage}% complete (Rank #${rank})`
      );
    } else {
      console.log(`${schoolName.padEnd(45)} : NOT FOUND`);
    }
  });

  // Summary statistics
  console.log('\n\n📈 SUMMARY STATISTICS:\n');

  const avgCompleteness = Math.round(
    schoolsWithScores.reduce((sum, s) => sum + s.completeness.percentage, 0) / schools.length
  );

  const withAcceptanceRate = schools.filter(s => s.acceptance_rate).length;
  const withGPA = schools.filter(s => s.gpa_lower && s.gpa_upper).length;
  const withSAT = schools.filter(s => s.sat_25th && s.sat_75th).length;
  const withACT = schools.filter(s => s.act_25th && s.act_75th).length;
  const withPrograms = schools.filter(s => s.strengths && s.strengths.length > 0).length;
  const withTuition = schools.filter(s => s.tuition_in_state && s.tuition_out_of_state).length;

  console.log(`Average data completeness: ${avgCompleteness}%`);
  console.log(`Schools with acceptance rate: ${withAcceptanceRate} (${Math.round(withAcceptanceRate/schools.length*100)}%)`);
  console.log(`Schools with GPA data: ${withGPA} (${Math.round(withGPA/schools.length*100)}%)`);
  console.log(`Schools with SAT data: ${withSAT} (${Math.round(withSAT/schools.length*100)}%)`);
  console.log(`Schools with ACT data: ${withACT} (${Math.round(withACT/schools.length*100)}%)`);
  console.log(`Schools with program data: ${withPrograms} (${Math.round(withPrograms/schools.length*100)}%)`);
  console.log(`Schools with tuition data: ${withTuition} (${Math.round(withTuition/schools.length*100)}%)`);

  // Best schools for testing by category
  console.log('\n\n🧪 RECOMMENDED SCHOOLS FOR TESTING:\n');

  // High completeness + diverse programs
  const testableSchools = schoolsWithScores.filter(s =>
    s.completeness.percentage >= 85 &&
    s.strengths && s.strengths.length >= 5 &&
    s.acceptance_rate
  ).slice(0, 15);

  console.log('These schools have excellent data quality AND diverse program offerings:\n');
  testableSchools.forEach(school => {
    console.log(
      `- ${school.name.padEnd(50)} | ` +
      `${school.completeness.percentage}% complete | ` +
      `${school.strengths.length} programs | ` +
      `AR: ${school.acceptance_rate}%`
    );
  });
}

// Run analysis
analyzeDataQuality().catch(console.error);
