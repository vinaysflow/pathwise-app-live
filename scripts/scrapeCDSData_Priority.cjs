/**
 * Common Data Set (CDS) SAT/ACT Scraper - Priority Version
 *
 * Same as scrapeCDSData.cjs but prioritizes highly selective schools first
 * This ensures we get data for MIT, Stanford, Harvard, etc. before less selective schools
 *
 * Usage: node scripts/scrapeCDSData_Priority.cjs
 */

const { createClient } = require('@supabase/supabase-js');
const https = require('https');
const http = require('http');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

/**
 * Generate possible CDS URLs for a school
 */
function generateCDSUrls(school) {
  const name = school.name.toLowerCase();
  const urls = [];

  // Specific known patterns for top schools
  if (name.includes('mit') || name.includes('massachusetts institute')) {
    urls.push('https://ir.mit.edu/common-data-set');
  }
  if (name.includes('stanford')) {
    urls.push('https://ucomm.stanford.edu/cds/');
  }
  if (name.includes('harvard')) {
    urls.push('https://oir.harvard.edu/fact-book/common-data-set');
  }
  if (name.includes('yale')) {
    urls.push('https://oir.yale.edu/common-data-set');
  }
  if (name.includes('princeton')) {
    urls.push('https://registrar.princeton.edu/university_enrollment_statistics/common_data_set.pdf');
  }
  if (name.includes('caltech') || name.includes('california institute of technology')) {
    urls.push('https://www.admissions.caltech.edu/apply/first-year-applicant-pool-profile');
    urls.push('https://www.caltech.edu/about/facts-figures');
  }
  if (name.includes('columbia')) {
    urls.push('https://opir.columbia.edu/content/common-data-set');
  }
  if (name.includes('chicago')) {
    urls.push('https://collegecatalog.uchicago.edu/thecollege/collegeadmissions/');
  }
  if (name.includes('cornell')) {
    urls.push('https://irp.dpb.cornell.edu/university-factbook/common-data-set');
  }
  if (name.includes('duke')) {
    urls.push('https://oira.duke.edu/university-statistics/common-data-set/');
  }

  // Common CDS URL patterns
  const patterns = [
    // Direct CDS pages
    `https://www.${slugify(name)}.edu/common-data-set`,
    `https://www.${slugify(name)}.edu/institutional-research/common-data-set`,
    `https://${slugify(name)}.edu/about/common-data-set`,
    `https://${slugify(name)}.edu/ir/cds`,

    // PDF patterns
    `https://www.${slugify(name)}.edu/sites/default/files/common-data-set-2024.pdf`,
    `https://www.${slugify(name)}.edu/files/cds_2024.pdf`,
  ];

  return urls.concat(patterns);
}

/**
 * Simple slug generator
 */
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .replace(/university|college|institute|of|the/g, '')
    .slice(0, 20);
}

/**
 * Fetch URL content
 */
function fetchURL(url) {
  return new Promise((resolve) => {
    const protocol = url.startsWith('https') ? https : http;

    const req = protocol.get(url, { timeout: 5000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // Follow redirect
        return fetchURL(res.headers.location).then(resolve);
      }

      if (res.statusCode !== 200) {
        return resolve(null);
      }

      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve(data));
    });

    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
  });
}

/**
 * Extract SAT/ACT scores from HTML content
 * Looks for Section C patterns in Common Data Set
 */
function extractScores(html) {
  if (!html) return null;

  const scores = {};

  // Patterns for SAT scores (Section C9)
  const satPatterns = {
    sat_25th_math: /SAT Math.*?25th percentile.*?(\d{3})/i,
    sat_75th_math: /SAT Math.*?75th percentile.*?(\d{3})/i,
    sat_25th_reading: /SAT (?:Evidence-Based Reading and Writing|Critical Reading|Verbal).*?25th percentile.*?(\d{3})/i,
    sat_75th_reading: /SAT (?:Evidence-Based Reading and Writing|Critical Reading|Verbal).*?75th percentile.*?(\d{3})/i,
  };

  // Patterns for ACT scores (Section C9)
  const actPatterns = {
    act_25th: /ACT Composite.*?25th percentile.*?(\d{1,2})/i,
    act_75th: /ACT Composite.*?75th percentile.*?(\d{1,2})/i,
  };

  // Try to extract scores
  Object.entries({ ...satPatterns, ...actPatterns }).forEach(([key, pattern]) => {
    const match = html.match(pattern);
    if (match && match[1]) {
      const value = parseInt(match[1]);
      if (!isNaN(value)) {
        scores[key] = value;
      }
    }
  });

  // Alternative: Look for table format
  // C9. Math 25th: 750 | 75th: 800
  const tableMatch = html.match(/Math.*?25.*?(\d{3}).*?75.*?(\d{3})/i);
  if (tableMatch) {
    scores.sat_25th_math = parseInt(tableMatch[1]);
    scores.sat_75th_math = parseInt(tableMatch[2]);
  }

  return Object.keys(scores).length > 0 ? scores : null;
}

/**
 * Try to find CDS data for a school
 */
async function findCDSData(school) {
  console.log(`\n🔍 ${school.name}`);

  const urls = generateCDSUrls(school);

  for (const url of urls) {
    console.log(`   Trying: ${url}`);
    const content = await fetchURL(url);

    if (content) {
      const scores = extractScores(content);

      if (scores) {
        console.log(`   ✅ Found scores!`);
        Object.entries(scores).forEach(([key, value]) => {
          console.log(`      ${key}: ${value}`);
        });
        return scores;
      }
    }
  }

  console.log(`   ❌ No CDS data found`);
  return null;
}

/**
 * Main scraper function
 */
async function scrapeData() {
  console.log('📚 Common Data Set SAT/ACT Scraper (Priority Version)');
  console.log('='.repeat(80));
  console.log('\n⚠️  This will take 2-4 hours due to rate limiting\\n');
  console.log('🎯 Prioritizing highly selective schools first\\n');
  console.log('Press Ctrl+C to stop at any time. Progress is saved continuously.\\n');

  await new Promise(resolve => setTimeout(resolve, 3000));

  // Get schools that don't have SAT data yet, ordered by selectivity (acceptance rate)
  console.log('🔍 Fetching schools without SAT data (by selectivity)...');
  const { data: schools, error } = await supabase
    .from('schools')
    .select('college_scorecard_id, name, sat_25th_math, acceptance_rate')
    .is('sat_25th_math', null)
    .not('acceptance_rate', 'is', null)  // Must have acceptance rate data
    .order('acceptance_rate', { ascending: true })  // Most selective first
    .limit(50); // Process top 50 most selective

  if (error) {
    console.error('❌ Database error:', error);
    process.exit(1);
  }

  console.log(`✅ Found ${schools.length} schools without SAT data\\n`);
  console.log('📊 Top 10 schools to be processed:');
  schools.slice(0, 10).forEach((school, i) => {
    const acceptRate = (school.acceptance_rate * 100).toFixed(1);
    console.log(`   ${i + 1}. ${school.name} (${acceptRate}% acceptance)`);
  });
  console.log('\\n' + '='.repeat(80));

  const stats = {
    total: schools.length,
    found: 0,
    notFound: 0,
    updated: 0,
    errors: 0,
  };

  for (let i = 0; i < schools.length; i++) {
    const school = schools[i];
    const acceptRate = school.acceptance_rate ? (school.acceptance_rate * 100).toFixed(1) : 'N/A';
    console.log(`\\n[${i + 1}/${schools.length}] (${acceptRate}% acceptance)`);

    const scores = await findCDSData(school);

    if (scores) {
      stats.found++;

      // Update database
      const { error: updateError } = await supabase
        .from('schools')
        .update(scores)
        .eq('college_scorecard_id', school.college_scorecard_id);

      if (updateError) {
        console.error(`   ❌ Update failed: ${updateError.message}`);
        stats.errors++;
      } else {
        console.log(`   ✅ Database updated`);
        stats.updated++;
      }
    } else {
      stats.notFound++;
    }

    // Rate limiting: 5 seconds between requests
    if (i < schools.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }

  // Final summary
  console.log('\\n\\n' + '='.repeat(80));
  console.log('📊 SCRAPING SUMMARY');
  console.log('='.repeat(80));
  console.log(`Total schools processed:       ${stats.total}`);
  console.log(`CDS data found:                ${stats.found} (${((stats.found / stats.total) * 100).toFixed(1)}%)`);
  console.log(`Successfully updated:          ${stats.updated}`);
  console.log(`No CDS data found:             ${stats.notFound}`);
  console.log(`Update errors:                 ${stats.errors}`);
  console.log('='.repeat(80));

  if (stats.updated > 0) {
    console.log('\\n✅ Scraping complete!');
    console.log('\\nNext steps:');
    console.log('1. Run verification: node scripts/check_existing_sat_data.cjs');
    console.log('2. Rerun tests to check MIT scoring improvement');
  }

  process.exit(0);
}

// Main
console.log('Starting in 3 seconds...\\n');
setTimeout(() => {
  scrapeData();
}, 3000);
