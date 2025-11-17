/**
 * Diagnose Scholarship Data - Check amounts and categorization
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI';
const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnoseScholarships() {
  try {
    console.log('🔍 Diagnosing scholarship data...\n');

    // 1. Get all scholarships
    const { data: scholarships, error } = await supabase
      .from('scholarships')
      .select('*');

    if (error) {
      console.error('❌ Error fetching scholarships:', error);
      return;
    }

    console.log(`📊 Total scholarships: ${scholarships.length}\n`);

    // 2. Check amount fields
    const withAmountMin = scholarships.filter(s => s.amount_min !== null && s.amount_min > 0);
    const withAmountMax = scholarships.filter(s => s.amount_max !== null && s.amount_max > 0);
    const withBothAmounts = scholarships.filter(s =>
      s.amount_min !== null && s.amount_min > 0 &&
      s.amount_max !== null && s.amount_max > 0
    );

    console.log('💰 Amount Fields:');
    console.log(`  - With amount_min: ${withAmountMin.length} (${(withAmountMin.length/scholarships.length*100).toFixed(1)}%)`);
    console.log(`  - With amount_max: ${withAmountMax.length} (${(withAmountMax.length/scholarships.length*100).toFixed(1)}%)`);
    console.log(`  - With both amounts: ${withBothAmounts.length} (${(withBothAmounts.length/scholarships.length*100).toFixed(1)}%)`);
    console.log(`  - Missing amounts: ${scholarships.filter(s => !s.amount_min && !s.amount_max).length}\n`);

    // 3. Check scholarship types
    const typeBreakdown = {};
    scholarships.forEach(s => {
      const type = s.scholarship_type || 'unknown';
      typeBreakdown[type] = (typeBreakdown[type] || 0) + 1;
    });

    console.log('📂 Scholarship Types:');
    Object.entries(typeBreakdown).forEach(([type, count]) => {
      console.log(`  - ${type}: ${count}`);
    });
    console.log('');

    // 4. Sample a few scholarships with amounts
    console.log('📋 Sample Scholarships with Amounts:');
    withBothAmounts.slice(0, 5).forEach((s, i) => {
      console.log(`  ${i + 1}. ${s.name}`);
      console.log(`     Amount: $${s.amount_min} - $${s.amount_max}`);
      console.log(`     Type: ${s.scholarship_type || 'N/A'}`);
      console.log('');
    });

    // 5. Calculate what totals SHOULD be
    console.log('🎯 Estimated Totals if categorized correctly:');

    // Likely Aid (federal/state/automatic)
    const likelyScholarships = scholarships.filter(s =>
      s.scholarship_type === 'federal' ||
      s.scholarship_type === 'state' ||
      s.eligibility_criteria?.automatic
    );
    const likelyTotal = likelyScholarships.reduce((sum, s) => {
      const avg = s.amount_min && s.amount_max
        ? (s.amount_min + s.amount_max) / 2
        : (s.amount_min || s.amount_max || 0);
      return sum + avg;
    }, 0);
    console.log(`  - Likely Aid: $${Math.round(likelyTotal)} (${likelyScholarships.length} scholarships)`);

    // Priority (local, institutional, external)
    const priorityScholarships = scholarships.filter(s =>
      s.scholarship_type === 'local' ||
      s.scholarship_type === 'institutional' ||
      s.scholarship_type === 'external'
    );
    const priorityTotal = priorityScholarships.reduce((sum, s) => {
      const avg = s.amount_min && s.amount_max
        ? (s.amount_min + s.amount_max) / 2
        : (s.amount_min || s.amount_max || 0);
      return sum + avg;
    }, 0);
    console.log(`  - Priority: $${Math.round(priorityTotal)} (${priorityScholarships.length} scholarships)`);

    // Reach (national, competitive)
    const reachScholarships = scholarships.filter(s =>
      s.scholarship_type === 'national' ||
      (s.amount_min && s.amount_min > 15000)
    );
    const reachTotal = reachScholarships.reduce((sum, s) => {
      const avg = s.amount_min && s.amount_max
        ? (s.amount_min + s.amount_max) / 2
        : (s.amount_min || s.amount_max || 0);
      return sum + avg;
    }, 0);
    console.log(`  - Reach: $${Math.round(reachTotal)} (${reachScholarships.length} scholarships)`);

    console.log('\n✅ Diagnosis complete!');

  } catch (err) {
    console.error('❌ Error:', err);
  }
}

diagnoseScholarships();
