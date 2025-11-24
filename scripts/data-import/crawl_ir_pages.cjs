/**
 * Crawl IR pages to find actual PDF links
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

async function crawlIRPages() {
  console.log('=== CRAWLING IR PAGES FOR PDF LINKS ===\n');

  // Load bulk extraction results
  const bulkData = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../data/scrape_results/bulk_extraction_nov_2025.json'), 'utf8')
  );

  // Get schools with non-PDF URLs (IR pages)
  const irPageSchools = bulkData.results.filter(r =>
    r.cds_url && !r.cds_url.toLowerCase().endsWith('.pdf')
  );

  console.log(`Found ${irPageSchools.length} schools with IR page URLs (not direct PDFs)`);
  console.log('Crawling for PDF links...\n');

  const results = [];
  let found = 0;

  for (const school of irPageSchools) {
    try {
      console.log(`Checking: ${school.name}`);
      console.log(`  URL: ${school.cds_url}`);

      const response = await axios.get(school.cds_url, {
        timeout: 15000,
        headers: { 'User-Agent': 'MyPathWiz Data Collector (educational use)' },
        maxRedirects: 5
      });

      const $ = cheerio.load(response.data);

      // Find all PDF links
      const pdfLinks = [];
      $('a[href$=".pdf"], a[href*=".pdf"]').each((i, elem) => {
        const href = $(elem).attr('href');
        const text = $(elem).text().toLowerCase();
        const title = $(elem).attr('title')?.toLowerCase() || '';

        // Look for CDS-related PDFs
        if (
          text.includes('common data set') ||
          text.includes('cds') ||
          title.includes('common data set') ||
          title.includes('cds') ||
          href.toLowerCase().includes('cds') ||
          href.toLowerCase().includes('common')
        ) {
          // Make URL absolute
          let fullUrl = href;
          if (href.startsWith('/')) {
            const baseUrl = new URL(school.cds_url);
            fullUrl = `${baseUrl.protocol}//${baseUrl.host}${href}`;
          } else if (!href.startsWith('http')) {
            fullUrl = new URL(href, school.cds_url).toString();
          }

          pdfLinks.push({
            url: fullUrl,
            text: text.trim(),
            title: title
          });
        }
      });

      if (pdfLinks.length > 0) {
        console.log(`  ✓ Found ${pdfLinks.length} PDF link(s)`);
        found++;

        // Sort by most recent year (look for 2024, 2025)
        pdfLinks.sort((a, b) => {
          const yearA = a.url.match(/202[4-5]/)?.[0] || '0';
          const yearB = b.url.match(/202[4-5]/)?.[0] || '0';
          return yearB.localeCompare(yearA);
        });

        results.push({
          id: school.id,
          name: school.name,
          ir_page_url: school.cds_url,
          pdf_links: pdfLinks
        });

        // Show the best candidate
        console.log(`  Best: ${pdfLinks[0].url}`);
      } else {
        console.log(`  ✗ No PDF links found`);
      }

      // Delay between requests
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Limit for testing
      if (results.length >= 50) {
        console.log('\n(Stopping at 50 for initial test)');
        break;
      }

    } catch (error) {
      console.log(`  ✗ Error: ${error.message}`);
    }
  }

  console.log(`\n=== CRAWL COMPLETE ===`);
  console.log(`Schools checked: ${Math.min(irPageSchools.length, 50)}`);
  console.log(`PDFs found: ${found}`);
  console.log(`Success rate: ${Math.round(found/Math.min(irPageSchools.length, 50)*100)}%`);

  // Save results
  const outputPath = path.join(__dirname, 'data/ir_page_pdf_links.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  console.log(`\n✓ Saved to: ${outputPath}`);
}

crawlIRPages().catch(console.error);
