/**
 * Backfill Program Data from College Scorecard API — PERSISTENT BULK
 *
 * Strategy:
 *   1. Fetches ALL schools from Scorecard API using pagination (100/page)
 *   2. Caches results to a local JSON file so progress survives rate limits
 *   3. On re-run, resumes from the last page fetched (no wasted API calls)
 *   4. Matches cached data against Supabase schools and writes updates
 *
 * This makes the script fully re-runnable and rate-limit-proof:
 *   - Run once → fetches pages 0-N, hits rate limit, saves cache
 *   - Run again → skips pages 0-N, fetches N+1 onward
 *   - Repeat until all 65 pages are cached
 *   - Then matches and writes to Supabase
 *
 * Usage:
 *   node scripts/backfillProgramData.cjs            # fetch + write
 *   node scripts/backfillProgramData.cjs --dry-run  # fetch only
 *   node scripts/backfillProgramData.cjs --reset    # clear cache, start fresh
 */

const { createClient } = require('@supabase/supabase-js');
const https = require('https');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// ─── Configuration ───────────────────────────────────────────────────────────

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const API_KEY = process.env.SCORECARD_API_KEY || process.env.VITE_COLLEGE_SCORECARD_API_KEY || 'DEMO_KEY';
const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1';
const DRY_RUN = process.argv.includes('--dry-run');
const RESET = process.argv.includes('--reset');
const PER_PAGE = 100;
const API_DELAY_MS = 2000;
const RATE_LIMIT_PAUSE_MS = 5 * 60 * 1000; // 5 min

const CACHE_FILE = path.join(__dirname, '.scorecard_programs_cache.json');

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const PROGRAM_FIELDS = [
  'agriculture', 'resources', 'architecture', 'ethnic_cultural_gender',
  'communication', 'communications_technology', 'computer', 'personal_culinary',
  'education', 'engineering', 'engineering_technology', 'language',
  'family_consumer_science', 'legal', 'english', 'humanities', 'library',
  'biological', 'mathematics', 'military', 'multidiscipline',
  'parks_recreation_fitness', 'philosophy_religious', 'theology_religious_vocation',
  'physical_science', 'science_technology', 'psychology', 'security_law_enforcement',
  'public_administration_social_service', 'social_science', 'construction',
  'mechanic_repair_technology', 'precision_production', 'transportation',
  'visual_performing', 'health', 'business_marketing', 'history',
];

const SCORECARD_FIELDS = [
  'id', 'school.name',
  ...PROGRAM_FIELDS.map(f => `latest.academics.program_percentage.${f}`),
].join(',');

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ts = () => new Date().toLocaleTimeString('en-US', { hour12: false });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ─── Local cache ─────────────────────────────────────────────────────────────

function loadCache() {
  if (RESET && fs.existsSync(CACHE_FILE)) {
    fs.unlinkSync(CACHE_FILE);
    console.log('   🗑️  Cache cleared (--reset)');
  }
  if (fs.existsSync(CACHE_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
      console.log(`   📂 Loaded cache: ${Object.keys(raw.programs).length} schools, pages 0-${raw.lastPage} of ${raw.totalPages - 1}`);
      return raw;
    } catch { /* corrupt cache, start fresh */ }
  }
  return { programs: {}, lastPage: -1, totalPages: null, totalSchools: null };
}

function saveCache(cache) {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
}

// ─── Scorecard API ───────────────────────────────────────────────────────────

function fetchPage(page) {
  return new Promise((resolve, reject) => {
    const url = `${API_BASE}/schools?api_key=${API_KEY}&_fields=${SCORECARD_FIELDS}&per_page=${PER_PAGE}&page=${page}`;
    https.get(url, (res) => {
      let body = '';
      res.on('data', c => (body += c));
      res.on('end', () => {
        try {
          if (res.statusCode === 429) { resolve({ _rateLimited: true }); return; }
          if (res.statusCode !== 200) { resolve({ metadata: { total: 0 }, results: [] }); return; }
          resolve(JSON.parse(body));
        } catch (err) { reject(err); }
      });
    }).on('error', reject);
  });
}

function extractPrograms(schoolData) {
  const programs = {};
  let count = 0;
  for (const field of PROGRAM_FIELDS) {
    const v = schoolData[`latest.academics.program_percentage.${field}`];
    if (v !== null && v !== undefined) { programs[field] = v; count++; }
  }
  return count > 0 ? programs : null;
}

/**
 * Fetch from Scorecard, resuming from cache.lastPage + 1.
 * On rate limit, saves cache and exits so the user can re-run.
 */
async function fetchScorecardData(cache) {
  // Determine total pages
  if (cache.totalPages === null) {
    console.log(`\n🌐 [${ts()}] Fetching page 0 to determine total count...`);
    let first = await fetchPage(0);

    // Handle rate limit on first page
    let retries = 0;
    while (first._rateLimited && retries < 6) {
      retries++;
      const waitMin = Math.min(5 * retries, 15);
      console.log(`   ⏸️  [${ts()}] Rate limited — waiting ${waitMin} min (attempt ${retries}/6)...`);
      await sleep(waitMin * 60 * 1000);
      first = await fetchPage(0);
    }
    if (first._rateLimited) {
      console.log(`   🚫 Rate limit persisted. Run again later.`);
      return false;
    }

    cache.totalSchools = first.metadata?.total || 0;
    cache.totalPages = Math.ceil(cache.totalSchools / PER_PAGE);
    console.log(`   Total in Scorecard: ${cache.totalSchools} schools (${cache.totalPages} pages)`);

    // Process page 0
    let pageFound = 0;
    for (const school of (first.results || [])) {
      const progs = extractPrograms(school);
      if (progs) {
        cache.programs[String(school.id)] = progs;
        pageFound++;
      }
    }
    cache.lastPage = 0;
    saveCache(cache);
    console.log(`   📄 [${ts()}] Page 0: +${pageFound} schools with programs (total cached: ${Object.keys(cache.programs).length})`);
  }

  // Resume from next unprocessed page
  const startPage = cache.lastPage + 1;
  if (startPage >= cache.totalPages) {
    console.log(`\n   ✅ All ${cache.totalPages} pages already cached!`);
    return true;
  }

  console.log(`\n🌐 [${ts()}] Resuming from page ${startPage}/${cache.totalPages - 1}...\n`);

  for (let page = startPage; page < cache.totalPages; page++) {
    await sleep(API_DELAY_MS);
    let pageData = await fetchPage(page);

    // Handle rate limit
    if (pageData._rateLimited) {
      // Save what we have before waiting
      saveCache(cache);
      let retries = 0;
      while (pageData._rateLimited && retries < 5) {
        retries++;
        const waitMin = Math.min(5 * retries, 15);
        console.log(`   ⏸️  [${ts()}] Rate limited at page ${page} — waiting ${waitMin} min (retry ${retries}/5)...`);
        console.log(`      Progress saved: ${Object.keys(cache.programs).length} schools cached through page ${cache.lastPage}`);
        await sleep(waitMin * 60 * 1000);
        pageData = await fetchPage(page);
      }

      if (pageData._rateLimited) {
        saveCache(cache);
        console.log(`\n   ⏹️  [${ts()}] Rate limit persists. Saved progress through page ${cache.lastPage}.`);
        console.log(`      Run this script again to resume from page ${page}.`);
        return false; // Incomplete but saved
      }
    }

    // Process page
    let pageFound = 0;
    for (const school of (pageData.results || [])) {
      const progs = extractPrograms(school);
      if (progs) {
        cache.programs[String(school.id)] = progs;
        pageFound++;
      }
    }
    cache.lastPage = page;

    // Save cache every 5 pages
    if ((page + 1) % 5 === 0 || page === cache.totalPages - 1) {
      saveCache(cache);
    }

    // Progress every 10 pages
    if ((page + 1) % 10 === 0 || page === cache.totalPages - 1) {
      console.log(`   📄 [${ts()}] Page ${page}/${cache.totalPages - 1}: total cached: ${Object.keys(cache.programs).length} schools`);
    }
  }

  saveCache(cache);
  console.log(`\n   ✅ All ${cache.totalPages} pages fetched! ${Object.keys(cache.programs).length} schools with program data cached.`);
  return true;
}

// ─── Supabase helpers ────────────────────────────────────────────────────────

async function getSchoolsMissingPrograms() {
  console.log('📋 Querying Supabase for schools missing program data...');
  const allSchools = [];
  let offset = 0;
  const PAGE = 500;
  while (true) {
    const { data, error } = await supabase
      .from('schools').select('id, name, college_scorecard_id, programs')
      .order('name').range(offset, offset + PAGE - 1);
    if (error) { console.error('❌ Supabase error:', error.message); process.exit(1); }
    if (!data || data.length === 0) break;
    allSchools.push(...data);
    if (data.length < PAGE) break;
    offset += PAGE;
  }
  console.log(`   Total schools in DB: ${allSchools.length}`);

  const missing = allSchools.filter(s => {
    const p = s.programs;
    return !p || Array.isArray(p) || typeof p !== 'object' || Object.keys(p).length === 0;
  });

  return { allSchools, missing };
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('  Backfill School Program Data — Persistent Bulk Fetch');
  console.log('  Caches API results locally. Re-run to resume after rate limit.');
  console.log('═══════════════════════════════════════════════════════════════');
  if (DRY_RUN) console.log('  *** DRY RUN — no DB writes ***');
  console.log(`  Started: ${new Date().toLocaleString()}`);
  console.log(`  API Key: ${API_KEY === 'DEMO_KEY' ? 'DEMO_KEY' : '***' + API_KEY.slice(-6)}\n`);

  // Step 1: DB state
  const { allSchools, missing } = await getSchoolsMissingPrograms();
  console.log(`   Missing programs: ${missing.length} / ${allSchools.length}`);

  if (missing.length === 0) {
    console.log('\n✅ All schools already have program data!');
    return;
  }

  // Step 2: Load / build Scorecard cache
  const cache = loadCache();
  const complete = await fetchScorecardData(cache);

  // Step 3: Match and write (even if cache is partial — write what we have)
  const programMap = cache.programs;
  const cached = Object.keys(programMap).length;
  console.log(`\n🔗 Matching ${cached} cached Scorecard entries to ${missing.length} DB schools...\n`);

  const updates = [];
  let matched = 0, noMatch = 0, noId = 0;

  for (const school of missing) {
    const sid = school.college_scorecard_id || (String(school.id).match(/^school-(\d+)$/) || [])[1];
    if (!sid) { noId++; continue; }
    if (programMap[sid]) {
      updates.push({ id: school.id, name: school.name, programs: programMap[sid] });
      matched++;
    } else {
      noMatch++;
    }
  }

  console.log(`   Matched:            ${matched}`);
  console.log(`   No Scorecard data:  ${noMatch}${complete ? ' (genuine — grad/specialized schools)' : ' (may improve on next run)'}`);
  if (noId > 0) console.log(`   No scorecard ID:    ${noId}`);

  if (updates.length === 0) {
    console.log('\n⚠️  No updates to apply.');
    if (!complete) console.log('   Run again after rate limit resets to fetch more pages.');
    return;
  }

  // Samples
  console.log('\n📋 Sample updates:');
  for (const u of updates.slice(0, 3)) {
    const top = Object.entries(u.programs).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([k, v]) => `${k}: ${(v * 100).toFixed(1)}%`).join(', ');
    console.log(`   ${u.name}: { ${top}, ... }`);
  }

  // Write
  if (DRY_RUN) {
    console.log(`\n   [DRY RUN] Would update ${updates.length} schools`);
    return;
  }

  console.log(`\n💾 [${ts()}] Writing ${updates.length} updates to Supabase...`);
  let written = 0, errors = 0;
  for (let i = 0; i < updates.length; i++) {
    const { id, programs } = updates[i];
    const { error } = await supabase.from('schools').update({ programs }).eq('id', id);
    if (error) { errors++; if (errors <= 5) console.error(`   ❌ ${id}: ${error.message}`); }
    else written++;
    if ((i + 1) % 100 === 0) console.log(`   💾 [${ts()}] ${i + 1}/${updates.length}...`);
  }

  // Final count
  const { allSchools: finalAll, missing: finalMissing } = await getSchoolsMissingPrograms();
  const finalWith = finalAll.length - finalMissing.length;

  console.log('\n══════════════════════════════');
  console.log('  SUMMARY');
  console.log('══════════════════════════════');
  console.log(`  Finished:       ${new Date().toLocaleString()}`);
  console.log(`  Cache:          ${cached} Scorecard schools (pages 0-${cache.lastPage}/${(cache.totalPages || '?') - 1})`);
  console.log(`  Matched:        ${matched}`);
  console.log(`  Written to DB:  ${written}`);
  console.log(`  Write errors:   ${errors}`);
  console.log(`  DB coverage:    ${finalWith}/${finalAll.length} schools have programs (${((finalWith/finalAll.length)*100).toFixed(1)}%)`);
  console.log(`  Still missing:  ${finalMissing.length}`);

  if (!complete) {
    console.log(`\n  ⚡ Cache is partial (${cache.lastPage + 1}/${cache.totalPages} pages).`);
    console.log('     Run this script again to fetch more pages and improve coverage.');
  }

  console.log('\n✅ Done!');
}

main().catch(err => { console.error('💥 Fatal:', err); process.exit(1); });
