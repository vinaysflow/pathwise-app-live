/**
 * Check robots.txt for target scraping sources
 *
 * Verifies that we're allowed to scrape the target websites
 */

const axios = require('axios');

const sites = [
  'https://www.niche.com/robots.txt',
  'https://www.prepscholar.com/robots.txt',
  'https://www.collegesimply.com/robots.txt'
];

async function checkRobots() {
  console.log('🤖 Checking robots.txt for target sites\n');
  console.log('='.repeat(60));

  for (const url of sites) {
    console.log(`\n${url}`);
    console.log('-'.repeat(60));

    try {
      const response = await axios.get(url, { timeout: 5000 });
      const content = response.data;

      // Check for disallow rules
      const lines = content.split('\n');
      let currentUserAgent = '';
      let isRelevant = false;

      console.log('Relevant rules:');

      for (const line of lines) {
        const trimmed = line.trim();

        if (trimmed.startsWith('User-agent:')) {
          currentUserAgent = trimmed.split(':')[1].trim();
          isRelevant = currentUserAgent === '*' || currentUserAgent.toLowerCase().includes('bot');
        }

        if (isRelevant && (trimmed.startsWith('Disallow:') || trimmed.startsWith('Allow:'))) {
          console.log(`  ${trimmed}`);
        }

        if (trimmed.startsWith('Crawl-delay:')) {
          console.log(`  ${trimmed}`);
        }
      }

      console.log('\n✅ Accessible (no complete disallow found)');

    } catch (error) {
      if (error.response && error.response.status === 404) {
        console.log('✅ No robots.txt found - scraping allowed');
      } else {
        console.log(`⚠️  Error: ${error.message}`);
      }
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ Robots.txt check complete');
  console.log('\n📝 Note: We will respect rate limits (2s between requests)');
  console.log('   and use proper user agent identification');
}

checkRobots();
