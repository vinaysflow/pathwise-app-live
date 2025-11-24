/**
 * Generate list of top schools needing manual CDS PDF search
 */

const fs = require('fs');
const path = require('path');

function generateSearchList() {
  console.log('=== TOP SCHOOLS NEEDING MANUAL CDS PDF SEARCH ===\n');

  // Load bulk extraction results
  const bulkData = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../data/scrape_results/bulk_extraction_nov_2025.json'), 'utf8')
  );

  // Get schools missing scores, sorted by enrollment
  const schoolsMissingScores = bulkData.results
    .filter(r => !r.cds_data || (!r.cds_data.sat_25th && !r.cds_data.act_25th))
    .sort((a, b) => (b.enrollment || 0) - (a.enrollment || 0))
    .slice(0, 50); // Top 50

  console.log(`TOP 50 SCHOOLS BY ENROLLMENT MISSING TEST SCORES:\n`);

  const searchList = schoolsMissingScores.map((s, idx) => {
    const domain = s.website ? s.website.replace(/^https?:\/\//, '').replace(/\/$/, '') : 'N/A';
    const enrollmentStr = s.enrollment ? s.enrollment.toLocaleString() : 'Unknown';

    console.log(`${idx + 1}. ${s.name}`);
    console.log(`   Enrollment: ${enrollmentStr}`);
    console.log(`   Website: ${s.website || 'N/A'}`);
    console.log(`   Search: "${s.name} common data set 2024-2025 PDF"`);
    console.log(`   IR Page: https://www.google.com/search?q=site:${domain}+common+data+set+filetype:pdf`);
    console.log('');

    return {
      rank: idx + 1,
      id: s.id,
      name: s.name,
      enrollment: s.enrollment,
      website: s.website,
      search_query: `${s.name} common data set 2024-2025 PDF`,
      google_site_search: `site:${domain} common data set filetype:pdf`
    };
  });

  // Save for reference
  const outputPath = path.join(__dirname, 'data/manual_search_list.json');
  fs.writeFileSync(outputPath, JSON.stringify(searchList, null, 2));
  console.log(`\n✓ Search list saved to: ${outputPath}`);

  // Generate summary stats
  console.log(`\n=== CURRENT STATUS ===`);
  const totalSchools = bulkData.results.length;
  const withScores = bulkData.results.filter(r => r.cds_data && (r.cds_data.sat_25th || r.cds_data.act_25th)).length;
  const withoutScores = totalSchools - withScores;

  console.log(`Total schools with CDS URLs: ${totalSchools}`);
  console.log(`Successfully extracted scores: ${withScores} (${Math.round(withScores/totalSchools*100)}%)`);
  console.log(`Missing scores: ${withoutScores} (${Math.round(withoutScores/totalSchools*100)}%)`);
  console.log(`\nNeed to find ~${Math.max(0, Math.ceil(totalSchools * 0.85) - withScores)} more schools to reach 85% coverage`);
}

generateSearchList();
