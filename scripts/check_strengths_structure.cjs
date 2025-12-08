const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkStructure() {
  const { data: schools } = await supabase
    .from('schools')
    .select('name, strengths, career_outcomes')
    .limit(10);

  schools.forEach(school => {
    console.log(`\n${school.name}:`);
    console.log('  strengths type:', typeof school.strengths);
    console.log('  strengths value:', school.strengths);
    console.log('  Is array?', Array.isArray(school.strengths));
    console.log('  Is object?', school.strengths && typeof school.strengths === 'object');
    
    if (school.strengths && typeof school.strengths === 'object') {
      console.log('  Keys:', Object.keys(school.strengths));
      console.log('  Has keys?', Object.keys(school.strengths).length > 0);
    }
    
    console.log('  career_outcomes:', school.career_outcomes);
  });
}

checkStructure().catch(console.error);
