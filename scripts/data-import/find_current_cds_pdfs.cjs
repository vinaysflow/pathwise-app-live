/**
 * Find current CDS PDFs using direct URL patterns and common locations
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

async function findCurrentCDSPDFs() {
  console.log('=== FINDING CURRENT CDS PDFs ===\n');

  // Load schools missing test scores
  const bulkData = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../data/scrape_results/bulk_extraction_nov_2025.json'), 'utf8')
  );

  // Get top schools by enrollment that didn't get scores
  const schoolsMissingScores = bulkData.results
    .filter(r => !r.cds_data || (!r.cds_data.sat_25th && !r.cds_data.act_25th))
    .filter(r => r.website)
    .sort((a, b) => (b.enrollment || 0) - (a.enrollment || 0))
    .slice(0, 100); // Top 100 by enrollment

  console.log(`Testing ${schoolsMissingScores.length} high-priority schools`);
  console.log('Looking for CDS PDFs using common URL patterns...\n');

  const results = [];
  let found = 0;

  for (const school of schoolsMissingScores) {
    try {
      const domain = school.website.replace(/^https?:\/\//, '').replace(/\/$/, '').replace(/^www\./, '');
      console.log(`${school.name} (${domain})`);

      // Try multiple common URL patterns
      const urlPatterns = [
        // Direct IR PDF patterns
        `https://ir.${domain}/cds/CDS_2024-2025.pdf`,
        `https://ir.${domain}/cds/cds_2024-2025.pdf`,
        `https://www.${domain}/ir/cds/CDS_2024-2025.pdf`,
        `https://${domain}/institutional-research/cds/CDS_2024-2025.pdf`,

        // IR page patterns
        `https://ir.${domain}`,
        `https://www.${domain}/ir`,
        `https://www.${domain}/institutional-research`,
        `https://www.${domain}/about/cds`,
        `https://www.${domain}/facts`,
      ];

      let pdfFound = null;

      for (const url of urlPatterns) {
        try {
          const response = await axios.head(url, {
            timeout: 5000,
            maxRedirects: 5,
            validateStatus: (status) => status < 400,
            headers: { 'User-Agent': 'MyPathWiz Data Collector (educational use)' }
          });

          if (response.status === 200) {
            if (url.endsWith('.pdf')) {
              // Direct PDF found!
              console.log(`  ✓ Found PDF: ${url}`);
              pdfFound = url;
              break;
            } else {
              // Found IR page, try to crawl for PDF
              console.log(`  Found IR page: ${url}`);
              const pageResponse = await axios.get(url, {
                timeout: 10000,
                headers: { 'User-Agent': 'MyPathWiz Data Collector (educational use)' }
              });

              const $ = cheerio.load(pageResponse.data);

              // Find CDS PDF links
              $('a[href$=".pdf"], a[href*=".pdf"]').each((i, elem) => {
                const href = $(elem).attr('href');
                const text = $(elem).text().toLowerCase();

                if ((text.includes('cds') || text.includes('common data') || href.toLowerCase().includes('cds')) &&
                    (text.includes('2024') || text.includes('2025') || href.includes('2024') || href.includes('2025'))) {

                  let fullUrl = href;
                  if (href.startsWith('/')) {
                    fullUrl = `https://${domain}${href}`;
                  } else if (!href.startsWith('http')) {
                    fullUrl = new URL(href, url).toString();
                  }

                  if (!pdfFound) {
                    pdfFound = fullUrl;
                    console.log(`  ✓ Found PDF on IR page: ${fullUrl}`);
                  }
                }
              });

              if (pdfFound) break;
            }
          }
        } catch (err) {
          // Continue trying other patterns
        }
      }

      if (pdfFound) {
        results.push({
          id: school.id,
          name: school.name,
          enrollment: school.enrollment,
          pdf_url: pdfFound
        });
        found++;
      } else {
        console.log(`  ✗ No PDF found`);
      }

      // Delay
      await new Promise(resolve => setTimeout(resolve, 500));

    } catch (error) {
      console.log(`  Error: ${error.message}`);
    }
  }

  console.log(`\n=== SEARCH COMPLETE ===`);
  console.log(`Schools checked: ${schoolsMissingScores.length}`);
  console.log(`PDFs found: ${found} (${Math.round(found/schoolsMissingScores.length*100)}%)`);

  // Save results
  const outputPath = path.join(__dirname, 'data/found_cds_pdfs.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  console.log(`\n✓ Saved to: ${outputPath}`);

  return results;
}

findCurrentCDSPDFs().catch(console.error);
