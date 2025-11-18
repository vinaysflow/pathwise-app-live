const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://ddrvxtyhgrvwdkfrqzwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY1OTI5MzksImV4cCI6MjA2MjE2ODkzOX0.TuhRs6T-L9rxKHaOKFg5yrx0BM0nqaUSA3mq_6VPmkc'
);

(async () => {
  try {
    console.log('🔍 Auditing tuition data quality...\n');

    const { data: schools, error } = await supabase
      .from('schools')
      .select('name, tuition, tuition_in_state, tuition_out_of_state')
      .limit(1000);

    if (error) throw error;

    const analysis = {
      total: schools.length,
      both_null: 0,
      in_state_null: 0,
      out_state_null: 0,
      both_present: 0,
      same_value: 0,
      different_value: 0,
      close_but_not_exact: 0
    };

    schools.forEach(school => {
      const inState = school.tuition_in_state;
      const outState = school.tuition_out_of_state;

      if (!inState && !outState) {
        analysis.both_null++;
      } else if (!inState) {
        analysis.in_state_null++;
      } else if (!outState) {
        analysis.out_state_null++;
      } else {
        analysis.both_present++;

        if (inState === outState) {
          analysis.same_value++;
        } else {
          analysis.different_value++;

          // Check if close (within 5%)
          const diff = Math.abs(inState - outState);
          const avg = (inState + outState) / 2;
          if (diff / avg < 0.05) {
            analysis.close_but_not_exact++;
          }
        }
      }
    });

    console.log('DATA QUALITY REPORT:');
    console.log('===================');
    console.log(`Total schools: ${analysis.total}`);
    console.log(`\nData Completeness:`);
    console.log(`  ✅ Both present: ${analysis.both_present} (${(analysis.both_present/analysis.total*100).toFixed(1)}%)`);
    console.log(`  ❌ Both null: ${analysis.both_null} (${(analysis.both_null/analysis.total*100).toFixed(1)}%)`);
    console.log(`  ⚠️  In-state null: ${analysis.in_state_null} (${(analysis.in_state_null/analysis.total*100).toFixed(1)}%)`);
    console.log(`  ⚠️  Out-state null: ${analysis.out_state_null} (${(analysis.out_state_null/analysis.total*100).toFixed(1)}%)`);

    console.log(`\nInferred Classification (when both present):`);
    console.log(`  Private (same value): ${analysis.same_value} (${(analysis.same_value/analysis.both_present*100).toFixed(1)}%)`);
    console.log(`  Public (different): ${analysis.different_value} (${(analysis.different_value/analysis.both_present*100).toFixed(1)}%)`);
    console.log(`  🚨 Close but not exact: ${analysis.close_but_not_exact} (${(analysis.close_but_not_exact/analysis.different_value*100).toFixed(1)}% of publics)`);

    // Sample some edge cases
    console.log('\n\nSAMPLE EDGE CASES:');
    console.log('==================');

    const bothNull = schools.filter(s => !s.tuition_in_state && !s.tuition_out_of_state).slice(0, 3);
    console.log('\n📋 Schools with both tuition fields null:');
    bothNull.forEach(s => console.log(`  - ${s.name}: tuition=${s.tuition}`));

    const closeButNotExact = schools.filter(s => {
      if (!s.tuition_in_state || !s.tuition_out_of_state) return false;
      const diff = Math.abs(s.tuition_in_state - s.tuition_out_of_state);
      const avg = (s.tuition_in_state + s.tuition_out_of_state) / 2;
      return diff > 0 && diff / avg < 0.05;
    }).slice(0, 3);
    console.log('\n📋 Schools with close but not exact tuition (potential data errors):');
    closeButNotExact.forEach(s => {
      console.log(`  - ${s.name}: in=$${s.tuition_in_state} out=$${s.tuition_out_of_state} diff=$${Math.abs(s.tuition_in_state - s.tuition_out_of_state)}`);
    });

  } catch (err) {
    console.error('Error:', err.message);
  }
})();
