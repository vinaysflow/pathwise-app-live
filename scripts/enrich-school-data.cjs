/**
 * COLLEGE SCORECARD DATA ENRICHMENT SCRIPT
 *
 * One-time (or periodic) script that batch-fetches financial, outcomes, culture,
 * and geographic data from the College Scorecard API and updates existing school
 * records in Supabase.
 *
 * Strategy: Bulk pagination by ID batches (90 IDs per request) instead of one
 * API call per school. ~45 requests for 4000 schools vs ~4000 requests.
 *
 * Usage:
 *   node scripts/enrich-school-data.cjs
 *   node scripts/enrich-school-data.cjs --dry-run     # Preview without writing
 *   node scripts/enrich-school-data.cjs --limit=10    # Process only first N schools
 *
 * Requires .env with:
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY for RLS bypass)
 *   VITE_COLLEGE_SCORECARD_API_KEY
 */

const { createClient } = require('@supabase/supabase-js');
const https = require('https');
require('dotenv').config();

// ─── Configuration ─────────────────────────────────────────────────────────────

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const API_KEY = process.env.VITE_COLLEGE_SCORECARD_API_KEY || process.env.COLLEGE_SCORECARD_API_KEY;

const SCORECARD_BASE = 'https://api.data.gov/ed/collegescorecard/v1/schools.json';
const BATCH_SIZE = 90;        // IDs per API request (keeps URL under limits)
const DELAY_MS = 1000;        // 1 second between batch requests
const RATE_LIMIT_WAITS = [30000, 60000, 120000]; // Exponential backoff on 429

// ─── Validate Environment ──────────────────────────────────────────────────────

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env');
  process.exit(1);
}
if (!API_KEY) {
  console.error('Missing VITE_COLLEGE_SCORECARD_API_KEY in .env');
  console.error('Get a free key at https://api.data.gov/signup/');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ─── CLI Arguments ─────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const limitArg = args.find((a) => a.startsWith('--limit='));
const LIMIT = limitArg ? parseInt(limitArg.split('=')[1], 10) : null;

const fieldsArg = args.find((a) => a.startsWith('--fields='));
const SELECTED_FIELDS = fieldsArg
  ? fieldsArg.split('=')[1].split(',').map((f) => f.trim())
  : null;

if (DRY_RUN) console.log('\n*** DRY RUN MODE — no database writes ***\n');
if (LIMIT) console.log(`*** LIMITED TO ${LIMIT} SCHOOLS ***\n`);
if (SELECTED_FIELDS) console.log(`*** SELECTIVE FIELDS: ${SELECTED_FIELDS.join(', ')} ***\n`);

// ─── DB Column → Scorecard API Field(s) Registry ──────────────────────────────

const DB_TO_API = {
  avg_net_price: ['latest.cost.net_price.consumer.overall'],
  average_net_price_by_income: [
    'latest.cost.net_price.consumer.by_income_level.0-30000',
    'latest.cost.net_price.consumer.by_income_level.30001-48000',
    'latest.cost.net_price.consumer.by_income_level.48001-75000',
    'latest.cost.net_price.consumer.by_income_level.75001-110000',
    'latest.cost.net_price.consumer.by_income_level.110001-plus',
  ],
  six_year_graduation_rate: ['latest.completion.consumer_rate'],
  median_earnings_10_yrs: ['latest.earnings.10_yrs_after_entry.median'],
  median_earnings_8_yrs: ['latest.earnings.8_yrs_after_entry.median'],
  median_earnings_6_yrs: ['latest.earnings.6_yrs_after_entry.median'],
  median_debt_completers: ['latest.aid.median_debt.completers.overall'],
  enrollment: ['latest.student.size'],
  locale: ['school.locale'],
  urban_type: ['school.locale'],
  pell_grant_rate: ['latest.student.share_lowincome.0_30000'],
  latitude: ['location.lat'],
  longitude: ['location.lon'],
  carnegie_size_setting: ['school.carnegie_basic'],
  region: ['school.region_id'],
};

// ─── College Scorecard API Fields ──────────────────────────────────────────────

const ALL_API_FIELDS = [
  'id',
  'school.name',
  // Financial
  'latest.cost.net_price.consumer.overall',
  'latest.cost.net_price.consumer.by_income_level.0-30000',
  'latest.cost.net_price.consumer.by_income_level.30001-48000',
  'latest.cost.net_price.consumer.by_income_level.48001-75000',
  'latest.cost.net_price.consumer.by_income_level.75001-110000',
  'latest.cost.net_price.consumer.by_income_level.110001-plus',
  // Outcomes
  'latest.completion.consumer_rate',
  'latest.earnings.10_yrs_after_entry.median',
  'latest.earnings.8_yrs_after_entry.median',
  'latest.earnings.6_yrs_after_entry.median',
  'latest.aid.median_debt.completers.overall',
  // Enrollment
  'latest.student.size',
  // Culture / Campus
  'school.locale',
  'latest.student.share_lowincome.0_30000',
  // Geographic
  'school.region_id',
  'location.lat',
  'location.lon',
  // Classification
  'school.carnegie_basic',
];

// When --fields is set, only request the API fields needed for those DB columns
const API_FIELDS = SELECTED_FIELDS
  ? ['id', 'school.name', ...new Set(SELECTED_FIELDS.flatMap((f) => DB_TO_API[f] || []))].join(',')
  : ALL_API_FIELDS.join(',');

// ─── API-to-DB Field Mapping ───────────────────────────────────────────────────

/**
 * Map a single Scorecard API result object to a Supabase update payload.
 * Only includes fields that have non-null values (to avoid overwriting existing data).
 *
 * NOTE: The Scorecard API returns FLAT keys with literal dots in the names,
 * e.g. { "latest.cost.net_price.consumer.overall": 22000 }
 * NOT nested objects. Use bracket notation: result['key.with.dots']
 */
function mapScorecardToDb(result) {
  const update = {};

  // Helper: only add to update if value is present
  function add(dbField, value) {
    if (value !== null && value !== undefined) {
      update[dbField] = value;
    }
  }

  // Direct flat-key access (Scorecard returns dot-separated keys as literals)
  function val(key) {
    const v = result[key];
    return v !== null && v !== undefined ? v : null;
  }

  // --- Financial ---
  add('avg_net_price', val('latest.cost.net_price.consumer.overall'));

  // Net price by income bracket (assemble jsonb)
  const bracket0_30 = val('latest.cost.net_price.consumer.by_income_level.0-30000');
  const bracket30_48 = val('latest.cost.net_price.consumer.by_income_level.30001-48000');
  const bracket48_75 = val('latest.cost.net_price.consumer.by_income_level.48001-75000');
  const bracket75_110 = val('latest.cost.net_price.consumer.by_income_level.75001-110000');
  const bracket110_plus = val('latest.cost.net_price.consumer.by_income_level.110001-plus');

  // Only write the jsonb if at least one bracket has data
  const hasBracketData = [bracket0_30, bracket30_48, bracket48_75, bracket75_110, bracket110_plus]
    .some((v) => v !== null);
  if (hasBracketData) {
    update.average_net_price_by_income = {
      '0-30000': bracket0_30,
      '30001-48000': bracket30_48,
      '48001-75000': bracket48_75,
      '75001-110000': bracket75_110,
      '110001-plus': bracket110_plus,
    };
  }

  // --- Outcomes ---
  const completionRate = val('latest.completion.consumer_rate');
  if (completionRate !== null) {
    // Scorecard returns as decimal (0.75), DB stores as percentage-like number
    // The normalizer multiplies by 100 if < 1, so store as decimal
    add('six_year_graduation_rate', completionRate);
  }

  add('median_earnings_10_yrs', val('latest.earnings.10_yrs_after_entry.median'));
  add('median_earnings_8_yrs', val('latest.earnings.8_yrs_after_entry.median'));
  add('median_earnings_6_yrs', val('latest.earnings.6_yrs_after_entry.median'));
  add('median_debt_completers', val('latest.aid.median_debt.completers.overall'));

  // --- Enrollment ---
  add('enrollment', val('latest.student.size'));

  // --- Culture / Campus ---
  const locale = val('school.locale');
  if (locale !== null) {
    add('locale', String(locale));
    // Also derive human-readable urban_type
    const localeNum = Number(locale);
    if (localeNum >= 11 && localeNum <= 13) add('urban_type', 'urban');
    else if (localeNum >= 21 && localeNum <= 23) add('urban_type', 'suburban');
    else if (localeNum >= 31 && localeNum <= 33) add('urban_type', 'town');
    else if (localeNum >= 41 && localeNum <= 43) add('urban_type', 'rural');
  }

  add('pell_grant_rate', val('latest.student.share_lowincome.0_30000'));

  // --- Geographic ---
  add('latitude', val('location.lat'));
  add('longitude', val('location.lon'));

  // --- Classification ---
  add('carnegie_size_setting', val('school.carnegie_basic'));

  // --- Region (only if we can map it) ---
  const regionId = val('school.region_id');
  if (regionId !== null) {
    const REGION_MAP = {
      0: 'US Service Schools',
      1: 'New England',
      2: 'Mid East',
      3: 'Great Lakes',
      4: 'Plains',
      5: 'Southeast',
      6: 'Southwest',
      7: 'Rocky Mountains',
      8: 'Far West',
      9: 'Outlying Areas',
    };
    if (REGION_MAP[regionId]) {
      add('region', REGION_MAP[regionId]);
    }
  }

  // Timestamp
  if (Object.keys(update).length > 0) {
    update.last_updated = new Date().toISOString();
  }

  return update;
}

// ─── HTTP Fetch Helper ─────────────────────────────────────────────────────────

/**
 * Fetch a URL via https.get and return the parsed JSON.
 * Handles 429 rate limiting by returning a sentinel object.
 */
function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { timeout: 30000 }, (res) => {
      if (res.statusCode === 429) {
        resolve({ _rateLimited: true });
        return;
      }
      if (res.statusCode !== 200) {
        let body = '';
        res.on('data', (c) => { body += c; });
        res.on('end', () => {
          reject(new Error(`HTTP ${res.statusCode}: ${body.slice(0, 200)}`));
        });
        return;
      }
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(new Error(`JSON parse error: ${err.message}`));
        }
      });
    }).on('error', reject)
      .on('timeout', () => reject(new Error('Request timed out after 30s')));
  });
}

// ─── Batch API Fetch ───────────────────────────────────────────────────────────

/**
 * Fetch a batch of schools from the Scorecard API by their IPEDS IDs.
 * Returns an array of API result objects.
 */
async function fetchBatchFromScorecard(ids) {
  const idParam = ids.join(',');
  const url = `${SCORECARD_BASE}?api_key=${API_KEY}&id=${idParam}&_fields=${API_FIELDS}&per_page=100`;

  let response = null;
  let retries = 0;

  while (retries <= RATE_LIMIT_WAITS.length) {
    try {
      response = await fetchJson(url);
    } catch (err) {
      console.error(`  API request error: ${err.message}`);
      return [];
    }

    if (response._rateLimited) {
      if (retries >= RATE_LIMIT_WAITS.length) {
        console.error('  Rate limited — max retries exhausted. Stopping.');
        return [];
      }
      const waitMs = RATE_LIMIT_WAITS[retries];
      console.warn(`  Rate limited (429). Waiting ${waitMs / 1000}s before retry ${retries + 1}...`);
      await sleep(waitMs);
      retries++;
      continue;
    }

    break;
  }

  if (!response || !response.results) {
    console.warn('  No results in API response');
    return [];
  }

  return response.results;
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('='.repeat(70));
  console.log('  College Scorecard Data Enrichment');
  console.log('  Fields: financial, outcomes, enrollment, culture, geographic');
  console.log('='.repeat(70));

  // 1. Fetch all school IDs from Supabase (paginated — default row limit is 1,000)
  console.log('\nFetching schools from Supabase (paginated)...');

  let schools;
  if (LIMIT) {
    // Small explicit limit — single query is fine
    const { data, error } = await supabase
      .from('schools')
      .select('college_scorecard_id, name')
      .not('college_scorecard_id', 'is', null)
      .order('name')
      .limit(LIMIT);
    if (error) {
      console.error(`Failed to fetch schools: ${error.message}`);
      process.exit(1);
    }
    schools = data || [];
    console.log(`  Fetched ${schools.length} schools (limited to ${LIMIT})`);
  } else {
    // Paginate in 1,000-row pages to get all 4,000+ schools
    const PAGE_SIZE = 1000;
    schools = [];
    let page = 0;
    let hasMore = true;

    while (hasMore) {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error } = await supabase
        .from('schools')
        .select('college_scorecard_id, name')
        .not('college_scorecard_id', 'is', null)
        .order('name')
        .range(from, to);

      if (error) {
        console.error(`Failed to fetch schools (page ${page + 1}): ${error.message}`);
        process.exit(1);
      }

      if (data) schools = schools.concat(data);
      hasMore = data && data.length === PAGE_SIZE;
      page++;
      console.log(`  Fetched page ${page}: ${data?.length || 0} schools (${schools.length} total)`);
    }
  }

  // Filter out any with empty/invalid scorecard IDs
  const validSchools = schools.filter(
    (s) => s.college_scorecard_id && String(s.college_scorecard_id).trim().length > 0
  );

  console.log(`Found ${schools.length} schools total, ${validSchools.length} with valid Scorecard IDs`);

  if (validSchools.length === 0) {
    console.log('No schools to process. Exiting.');
    return;
  }

  // 2. Chunk into batches
  const batches = [];
  for (let i = 0; i < validSchools.length; i += BATCH_SIZE) {
    batches.push(validSchools.slice(i, i + BATCH_SIZE));
  }
  console.log(`Processing in ${batches.length} batches of up to ${BATCH_SIZE}\n`);

  // Counters
  let updated = 0;
  let failed = 0;
  let notFoundInScorecard = 0;
  let noNewData = 0;
  const errors = [];

  // 3. Process each batch
  for (let batchIdx = 0; batchIdx < batches.length; batchIdx++) {
    const batch = batches[batchIdx];
    const ids = batch.map((s) => String(s.college_scorecard_id).trim());
    const nameMap = {};
    batch.forEach((s) => {
      nameMap[String(s.college_scorecard_id).trim()] = s.name;
    });

    const batchStart = batchIdx * BATCH_SIZE + 1;
    const batchEnd = Math.min(batchStart + batch.length - 1, validSchools.length);
    process.stdout.write(
      `Batch ${batchIdx + 1}/${batches.length} (schools ${batchStart}-${batchEnd})... `
    );

    // Fetch from Scorecard API
    const results = await fetchBatchFromScorecard(ids);

    // Build a lookup of returned results by ID
    const resultMap = {};
    for (const r of results) {
      if (r.id != null) {
        resultMap[String(r.id)] = r;
      }
    }

    let batchUpdated = 0;
    let batchNotFound = 0;
    let batchNoData = 0;

    // 4. Process each school in the batch
    for (const id of ids) {
      const scorecardResult = resultMap[id];
      if (!scorecardResult) {
        notFoundInScorecard++;
        batchNotFound++;
        continue;
      }

      // Map API fields to DB columns
      const updatePayload = mapScorecardToDb(scorecardResult);

      // If --fields is set, strip update payload to only requested columns
      if (SELECTED_FIELDS) {
        const allowed = new Set([...SELECTED_FIELDS, 'last_updated']);
        for (const key of Object.keys(updatePayload)) {
          if (!allowed.has(key)) delete updatePayload[key];
        }
      }

      // Skip if nothing to update
      if (Object.keys(updatePayload).length <= 1) {
        // Only has last_updated, no actual data
        noNewData++;
        batchNoData++;
        continue;
      }

      if (DRY_RUN) {
        const fieldCount = Object.keys(updatePayload).length - 1; // minus last_updated
        console.log(`  [DRY RUN] Would update ${nameMap[id] || id}: ${fieldCount} fields`);
        updated++;
        batchUpdated++;
        continue;
      }

      // Write to Supabase
      const { error: updateError } = await supabase
        .from('schools')
        .update(updatePayload)
        .eq('college_scorecard_id', id);

      if (updateError) {
        failed++;
        errors.push({ id, name: nameMap[id], error: updateError.message });
      } else {
        updated++;
        batchUpdated++;
      }
    }

    console.log(
      `updated: ${batchUpdated}, not found: ${batchNotFound}, no data: ${batchNoData}`
    );

    // Rate limit delay between batches
    if (batchIdx < batches.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  // ─── Summary ───────────────────────────────────────────────────────────────
  console.log('\n' + '='.repeat(70));
  console.log('  ENRICHMENT SUMMARY');
  console.log('='.repeat(70));
  console.log(`  Schools processed:      ${validSchools.length}`);
  console.log(`  Successfully updated:   ${updated}`);
  console.log(`  Failed DB writes:       ${failed}`);
  console.log(`  Not found in Scorecard: ${notFoundInScorecard}`);
  console.log(`  No new data available:  ${noNewData}`);
  console.log('='.repeat(70));

  if (errors.length > 0) {
    console.log('\nFailed updates:');
    for (const e of errors.slice(0, 20)) {
      console.log(`  - ${e.name} (${e.id}): ${e.error}`);
    }
    if (errors.length > 20) {
      console.log(`  ... and ${errors.length - 20} more`);
    }
  }

  if (DRY_RUN) {
    console.log('\n*** DRY RUN COMPLETE — no changes written ***');
  }
}

main().catch((err) => {
  console.error('\nFatal error:', err);
  process.exit(1);
});
