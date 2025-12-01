require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

(async () => {
  const { data } = await supabase
    .from('schools')
    .select('name, strengths')
    .not('strengths', 'is', null)
    .limit(3);

  console.log('ACTUAL STRENGTHS DATA FORMAT:\n');
  data.forEach(school => {
    console.log(`School: ${school.name}`);
    console.log(`Type: ${typeof school.strengths}`);
    console.log(`Is Array: ${Array.isArray(school.strengths)}`);
    console.log(`Value:`, JSON.stringify(school.strengths, null, 2));
    console.log();
  });
})();
