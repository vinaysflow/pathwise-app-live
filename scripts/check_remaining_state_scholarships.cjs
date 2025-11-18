#!/usr/bin/env node
/**
 * Check which state scholarships still need state restrictions
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function main() {
  console.log('🔍 CHECKING REMAINING STATE SCHOLARSHIPS WITHOUT RESTRICTIONS');
  console.log('='.repeat(80));

  // Get state scholarships without state restrictions
  const { data: scholarships } = await supabase
    .from('scholarships')
    .select('*')
    .eq('scholarship_type', 'state')
    .order('name');

  const withoutStates = scholarships.filter(s => {
    const criteria = s.eligibility_criteria || {};
    return !criteria.states || criteria.states.length === 0;
  });

  console.log(`\n❌ ${withoutStates.length} scholarships still missing state restrictions:\n`);

  withoutStates.forEach((s, i) => {
    console.log(`${i + 1}. ${s.name}`);

    // Try to infer state from name
    let inferredState = 'UNKNOWN';

    // Common patterns
    const statePatterns = {
      'NC': /north carolina/i,
      'NJ': /new jersey/i,
      'VA': /virginia/i,
      'WA': /washington/i,
      'MA': /massachusetts/i,
      'AZ': /arizona/i,
      'TN': /tennessee/i,
      'MD': /maryland/i,
      'IN': /indiana/i,
      'MO': /missouri/i,
      'WI': /wisconsin/i,
      'MN': /minnesota/i,
      'SC': /south carolina/i,
      'AL': /alabama/i,
      'LA': /louisiana/i,
      'KY': /kentucky/i,
      'OR': /oregon/i,
      'OK': /oklahoma/i,
      'CT': /connecticut/i,
      'IA': /iowa/i,
      'MS': /mississippi/i,
      'AR': /arkansas/i,
      'KS': /kansas/i,
      'UT': /utah/i,
      'NV': /nevada/i,
      'NM': /new mexico/i,
      'WV': /west virginia/i,
      'NE': /nebraska/i,
      'ID': /idaho/i,
      'HI': /hawaii/i,
      'NH': /new hampshire/i,
      'ME': /maine/i,
      'MT': /montana/i,
      'RI': /rhode island/i,
      'DE': /delaware/i,
      'SD': /south dakota/i,
      'ND': /north dakota/i,
      'AK': /alaska/i,
      'VT': /vermont/i,
      'WY': /wyoming/i
    };

    for (const [code, pattern] of Object.entries(statePatterns)) {
      if (pattern.test(s.name)) {
        inferredState = code;
        break;
      }
    }

    console.log(`   Inferred state: ${inferredState}`);
  });

  // Generate SQL to fix remaining ones
  console.log('\n\n📝 SQL TO FIX REMAINING SCHOLARSHIPS:');
  console.log('='.repeat(80));

  const stateGroups = {};
  withoutStates.forEach(s => {
    let state = 'UNKNOWN';

    const statePatterns = {
      'NC': /north carolina/i,
      'NJ': /new jersey/i,
      'VA': /virginia/i,
      'WA': /washington/i,
      'MA': /massachusetts/i,
      'AZ': /arizona/i,
      'TN': /tennessee/i,
      'MD': /maryland/i,
      'IN': /indiana/i,
      'MO': /missouri/i,
      'WI': /wisconsin/i,
      'MN': /minnesota/i,
      'SC': /south carolina/i,
      'AL': /alabama/i,
      'LA': /louisiana/i,
      'KY': /kentucky/i,
      'OR': /oregon/i,
      'OK': /oklahoma/i,
      'CT': /connecticut/i,
      'IA': /iowa/i,
      'MS': /mississippi/i,
      'AR': /arkansas/i,
      'KS': /kansas/i,
      'UT': /utah/i,
      'NV': /nevada/i,
      'NM': /new mexico/i,
      'WV': /west virginia/i,
      'NE': /nebraska/i,
      'ID': /idaho/i,
      'HI': /hawaii/i,
      'NH': /new hampshire/i,
      'ME': /maine/i,
      'MT': /montana/i,
      'RI': /rhode island/i,
      'DE': /delaware/i,
      'SD': /south dakota/i,
      'ND': /north dakota/i,
      'AK': /alaska/i,
      'VT': /vermont/i,
      'WY': /wyoming/i
    };

    for (const [code, pattern] of Object.entries(statePatterns)) {
      if (pattern.test(s.name)) {
        state = code;
        break;
      }
    }

    if (!stateGroups[state]) stateGroups[state] = [];
    stateGroups[state].push(s.name);
  });

  Object.entries(stateGroups).forEach(([state, names]) => {
    console.log(`\n-- ${state} scholarships`);
    console.log(`UPDATE scholarships`);
    console.log(`SET eligibility_criteria = jsonb_set(`);
    console.log(`  COALESCE(eligibility_criteria, '{}'::jsonb),`);
    console.log(`  '{states}',`);
    console.log(`  '["${state}"]'::jsonb`);
    console.log(`)`);
    console.log(`WHERE scholarship_type = 'state'`);
    console.log(`AND name IN (${names.map(n => `'${n}'`).join(', ')});`);
  });
}

main().catch(console.error);
