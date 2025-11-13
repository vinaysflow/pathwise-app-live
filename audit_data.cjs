/**
 * COMPREHENSIVE DATA AUDIT
 * Check EVERY critical field across ALL schools in the database
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function auditData() {
  console.log('🔍 COMPREHENSIVE DATA AUDIT - CHECKING ALL FIELDS\n');
  console.log('='.repeat(80));

  // Fetch ALL schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .order('name');

  if (error) {
    console.error('❌ Error fetching schools:', error);
    process.exit(1);
  }

  console.log(`\n📊 Total Schools in Database: ${schools.length}\n`);

  // Define critical fields for scoring
  const criticalFields = {
    // Academic/Admissions Data (for AcademicFit scorer)
    academic: [
      'acceptance_rate',
      'sat_math_25th',
      'sat_math_75th',
      'sat_ebrw_25th',
      'sat_ebrw_75th',
      'act_composite_25th',
      'act_composite_75th',
      'gpa_25th',
      'gpa_75th',
    ],

    // Financial Data (for FinancialFit scorer)
    financial: [
      'avg_net_price',
      'tuition_in_state',
      'tuition_out_of_state',
      'average_net_price_by_income', // JSONB
    ],

    // Outcomes Data (for OutcomesFit scorer)
    outcomes: [
      'four_year_graduation_rate',
      'retention_rate',
      'median_earnings_6_years',
      'median_earnings_8_years',
      'median_earnings_10_years',
    ],

    // Program Data (for ProgramFit scorer)
    programs: [
      'programs', // JSONB from College Scorecard
      'strengths', // Array - manually populated
    ],

    // Demographics (for DiversityFit scorer)
    demographics: [
      'demographics', // JSONB
    ],

    // Basic Info
    basic: [
      'name',
      'state',
      'city',
      'school_type',
      'size',
      'location',
    ],
  };

  // Count missing data for each field
  const fieldStats = {};

  Object.keys(criticalFields).forEach(category => {
    fieldStats[category] = {};
    criticalFields[category].forEach(field => {
      const missing = schools.filter(s => {
        if (field === 'programs' || field === 'demographics' || field === 'average_net_price_by_income') {
          // JSONB fields - check if null or empty object
          return !s[field] || (typeof s[field] === 'object' && Object.keys(s[field]).length === 0);
        } else if (field === 'strengths') {
          // Array field
          return !s[field] || s[field].length === 0;
        } else {
          // Regular fields
          return s[field] === null || s[field] === undefined;
        }
      }).length;

      const present = schools.length - missing;
      const percentage = ((present / schools.length) * 100).toFixed(1);

      fieldStats[category][field] = {
        present,
        missing,
        percentage,
      };
    });
  });

  // Print results by category
  console.log('\n' + '━'.repeat(80));
  console.log('📊 DATA COMPLETENESS BY CATEGORY');
  console.log('━'.repeat(80));

  Object.keys(fieldStats).forEach(category => {
    console.log(`\n${category.toUpperCase()}:`);
    console.log('─'.repeat(80));

    Object.keys(fieldStats[category]).forEach(field => {
      const stats = fieldStats[category][field];
      const icon = stats.percentage >= 90 ? '✅' : stats.percentage >= 50 ? '⚠️ ' : '❌';
      console.log(`${icon} ${field.padEnd(35)} ${stats.present.toString().padStart(3)}/${schools.length} (${stats.percentage}%)`);
    });
  });

  // Check MIT specifically
  console.log('\n' + '━'.repeat(80));
  console.log('🔬 MIT SPECIFIC AUDIT (unitid: 166683)');
  console.log('━'.repeat(80));

  const mit = schools.find(s => s.unitid === '166683');
  if (mit) {
    console.log('\nField Name                          Value');
    console.log('─'.repeat(80));

    // Check all critical fields for MIT
    Object.keys(criticalFields).forEach(category => {
      console.log(`\n${category.toUpperCase()}:`);
      criticalFields[category].forEach(field => {
        const value = mit[field];
        let display;

        if (value === null || value === undefined) {
          display = '❌ NULL';
        } else if (Array.isArray(value)) {
          display = value.length > 0 ? `✅ Array[${value.length}]` : '❌ Empty Array';
        } else if (typeof value === 'object') {
          display = Object.keys(value).length > 0 ? `✅ Object{${Object.keys(value).length} keys}` : '❌ Empty Object';
        } else {
          display = `✅ ${value}`;
        }

        console.log(`  ${field.padEnd(35)} ${display}`);
      });
    });
  } else {
    console.log('❌ MIT NOT FOUND in database!');
  }

  // Identify schools with most complete data
  console.log('\n' + '━'.repeat(80));
  console.log('🏆 TOP 10 SCHOOLS WITH MOST COMPLETE DATA');
  console.log('━'.repeat(80));

  const schoolCompleteness = schools.map(school => {
    let totalFields = 0;
    let presentFields = 0;

    Object.keys(criticalFields).forEach(category => {
      criticalFields[category].forEach(field => {
        totalFields++;
        const value = school[field];

        if (field === 'programs' || field === 'demographics' || field === 'average_net_price_by_income') {
          if (value && typeof value === 'object' && Object.keys(value).length > 0) {
            presentFields++;
          }
        } else if (field === 'strengths') {
          if (value && value.length > 0) {
            presentFields++;
          }
        } else {
          if (value !== null && value !== undefined) {
            presentFields++;
          }
        }
      });
    });

    return {
      name: school.name,
      unitid: school.unitid,
      presentFields,
      totalFields,
      percentage: ((presentFields / totalFields) * 100).toFixed(1),
    };
  }).sort((a, b) => b.presentFields - a.presentFields);

  console.log('\nRank  School Name                                  Fields Present  Completeness');
  console.log('─'.repeat(80));
  schoolCompleteness.slice(0, 10).forEach((school, i) => {
    console.log(`${(i + 1).toString().padStart(2)}    ${school.name.padEnd(45)} ${school.presentFields}/${school.totalFields}         ${school.percentage}%`);
  });

  // Identify schools with least complete data
  console.log('\n' + '━'.repeat(80));
  console.log('⚠️  BOTTOM 10 SCHOOLS WITH LEAST COMPLETE DATA');
  console.log('━'.repeat(80));

  console.log('\nRank  School Name                                  Fields Present  Completeness');
  console.log('─'.repeat(80));
  schoolCompleteness.slice(-10).reverse().forEach((school, i) => {
    console.log(`${(i + 1).toString().padStart(2)}    ${school.name.padEnd(45)} ${school.presentFields}/${school.totalFields}         ${school.percentage}%`);
  });

  // Critical gaps summary
  console.log('\n' + '━'.repeat(80));
  console.log('🚨 CRITICAL DATA GAPS (< 50% coverage)');
  console.log('━'.repeat(80));

  const criticalGaps = [];
  Object.keys(fieldStats).forEach(category => {
    Object.keys(fieldStats[category]).forEach(field => {
      const stats = fieldStats[category][field];
      if (parseFloat(stats.percentage) < 50) {
        criticalGaps.push({
          category,
          field,
          ...stats,
        });
      }
    });
  });

  if (criticalGaps.length > 0) {
    console.log('\nField Name                          Category      Present  Percentage');
    console.log('─'.repeat(80));
    criticalGaps.sort((a, b) => parseFloat(a.percentage) - parseFloat(b.percentage)).forEach(gap => {
      console.log(`❌ ${gap.field.padEnd(35)} ${gap.category.padEnd(12)} ${gap.present.toString().padStart(3)}/${schools.length}  ${gap.percentage}%`);
    });
  } else {
    console.log('✅ No critical data gaps found!');
  }

  console.log('\n' + '━'.repeat(80));
  console.log('✅ AUDIT COMPLETE');
  console.log('━'.repeat(80));

  process.exit(0);
}

auditData();
