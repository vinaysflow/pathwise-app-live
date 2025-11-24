/**
 * Test GPA Scraper on Sample Schools
 *
 * Tests the scraper on a small sample to validate approach
 */

const axios = require('axios');
const cheerio = require('cheerio');

const CONFIG = {
  RATE_LIMIT_MS: 3000, // 3 seconds to be extra respectful
  TIMEOUT_MS: 10000,
  USER_AGENT: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
};

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function createClient() {
  return axios.create({
    timeout: CONFIG.TIMEOUT_MS,
    headers: {
      'User-Agent': CONFIG.USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Connection': 'keep-alive',
    }
  });
}

function normalizeSchoolName(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function parseGPA(text) {
  if (!text) return null;
  const match = text.toString().match(/(\d+\.\d+|\d+)/);
  if (match) {
    const gpa = parseFloat(match[1]);
    if (gpa >= 0 && gpa <= 4.0) return gpa;
  }
  return null;
}

/**
 * Try US News and World Report (more permissive)
 */
async function scrapeUSNews(school, client) {
  try {
    const slug = normalizeSchoolName(school.name);
    const url = `https://www.usnews.com/best-colleges/${slug}`;

    console.log(`  → Trying US News: ${url}`);

    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    let gpaLower = null;
    let gpaUpper = null;

    // Look for admissions statistics
    $('.stat-value, .stat-data, div, span').each((i, elem) => {
      const text = $(elem).text();

      if (text.includes('GPA') || text.includes('gpa')) {
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
        }

        const avgMatch = text.match(/(\d+\.\d+)/);
        if (avgMatch && !gpaLower) {
          const gpa = parseGPA(avgMatch[1]);
          if (gpa) {
            gpaLower = Math.max(0, gpa - 0.2);
            gpaUpper = Math.min(4.0, gpa + 0.2);
          }
        }
      }
    });

    if (gpaLower && gpaUpper) {
      return {
        gpa_lower: gpaLower,
        gpa_upper: gpaUpper,
        source: 'usnews.com',
        url: url
      };
    }

    return null;
  } catch (error) {
    console.log(`  ✗ US News: ${error.message}`);
    return null;
  }
}

/**
 * Try College Navigator (NCES - Government data, very permissive)
 */
async function scrapeCollegeNavigator(school, client) {
  try {
    // This is government data and very permissive
    console.log(`  → Trying College Navigator (NCES)`);

    // Would need to search by name first, then get details
    // Skipping for now as it requires multi-step process

    return null;
  } catch (error) {
    console.log(`  ✗ College Navigator: ${error.message}`);
    return null;
  }
}

/**
 * Try PrepScholar (seems most permissive based on robots.txt)
 */
async function scrapePrepScholar(school, client) {
  try {
    const slug = school.name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('-');

    const url = `https://www.prepscholar.com/sat/s/colleges/${slug}-admission-requirements`;

    console.log(`  → Trying PrepScholar: ${url}`);

    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    let gpaLower = null;
    let gpaUpper = null;
    let avgGPA = null;

    // Look for GPA in tables or stats sections
    $('table tr, .stat, div, p').each((i, elem) => {
      const text = $(elem).text();

      if (text.includes('GPA') || text.includes('Grade Point Average')) {
        // Look for range
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
        }

        // Look for average
        if (!gpaLower) {
          const avgMatch = text.match(/average.*?(\d+\.\d+)/i);
          if (avgMatch) {
            avgGPA = parseGPA(avgMatch[1]);
          }
        }
      }
    });

    if (gpaLower && gpaUpper) {
      return {
        gpa_lower: gpaLower,
        gpa_upper: gpaUpper,
        source: 'prepscholar.com',
        url: url
      };
    }

    if (avgGPA) {
      return {
        gpa_lower: Math.max(0, avgGPA - 0.15),
        gpa_upper: Math.min(4.0, avgGPA + 0.15),
        source: 'prepscholar.com',
        url: url
      };
    }

    return null;
  } catch (error) {
    console.log(`  ✗ PrepScholar: ${error.message}`);
    return null;
  }
}

async function testSchool(school, client) {
  console.log(`\n📚 Testing: ${school.name}`);
  console.log('-'.repeat(60));

  const sources = [
    { name: 'prepscholar', func: scrapePrepScholar },
    { name: 'usnews', func: scrapeUSNews },
  ];

  for (const source of sources) {
    try {
      const result = await source.func(school, client);

      if (result) {
        console.log(`  ✓ SUCCESS!`);
        console.log(`    Source: ${result.source}`);
        console.log(`    GPA Range: ${result.gpa_lower} - ${result.gpa_upper}`);
        console.log(`    URL: ${result.url}`);
        return result;
      }

      await sleep(CONFIG.RATE_LIMIT_MS);

    } catch (error) {
      console.log(`  ✗ ${source.name}: ${error.message}`);
    }
  }

  console.log(`  ✗ No data found from any source`);
  return null;
}

async function main() {
  console.log('🧪 Testing GPA Scraper\n');
  console.log('='.repeat(60));

  // Test schools (mix of different types)
  const testSchools = [
    { name: 'Stanford University', state_code: 'CA' },
    { name: 'Harvard University', state_code: 'MA' },
    { name: 'University of Michigan', state_code: 'MI' },
    { name: 'UCLA', state_code: 'CA' },
    { name: 'University of Texas at Austin', state_code: 'TX' }
  ];

  const client = createClient();
  const results = [];

  for (const school of testSchools) {
    const result = await testSchool(school, client);
    if (result) {
      results.push({ school: school.name, ...result });
    }
    await sleep(CONFIG.RATE_LIMIT_MS);
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Test Results Summary');
  console.log('='.repeat(60));
  console.log(`Total tested: ${testSchools.length}`);
  console.log(`Successful: ${results.length}`);
  console.log(`Failed: ${testSchools.length - results.length}`);

  if (results.length > 0) {
    console.log('\n✅ Successful extractions:');
    results.forEach(r => {
      console.log(`  ${r.school}: ${r.gpa_lower} - ${r.gpa_upper} (${r.source})`);
    });
  }

  console.log('\n='.repeat(60));
}

main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
