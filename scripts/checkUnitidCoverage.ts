/**
 * Check UNITID coverage for schools table.
 *
 * Usage:
 *   npx tsx scripts/checkUnitidCoverage.ts
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment.');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkCoverage() {
  const { count: total, error: totalError } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true });

  if (totalError) {
    throw new Error(`Failed to count schools: ${totalError.message}`);
  }

  const { count: withUnitId, error: unitError } = await supabase
    .from('schools')
    .select('college_scorecard_id', { count: 'exact', head: true })
    .not('college_scorecard_id', 'is', null);

  if (unitError) {
    throw new Error(`Failed to count UNITID coverage: ${unitError.message}`);
  }

  const totalCount = total || 0;
  const unitCount = withUnitId || 0;
  const coveragePct = totalCount > 0 ? Math.round((unitCount / totalCount) * 1000) / 10 : 0;

  console.log('UNITID Coverage Report');
  console.log('----------------------');
  console.log(`Total schools: ${totalCount}`);
  console.log(`With UNITID: ${unitCount}`);
  console.log(`Coverage: ${coveragePct}%`);
}

checkCoverage().catch((error) => {
  console.error(error);
  process.exit(1);
});
