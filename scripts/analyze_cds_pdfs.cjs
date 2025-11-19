/**
 * Analyze CDS PDF formats to improve extraction regex
 */

const axios = require('axios');
const pdfParse = require('pdf-parse');
const fs = require('fs');

async function analyzePDF(url, schoolName) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`📄 ${schoolName}`);
  console.log(`🔗 ${url}`);
  console.log('='.repeat(80));

  try {
    // Download PDF
    console.log('⏬ Downloading...');
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: { 'User-Agent': 'MyPathWiz Data Collector' }
    });

    console.log(`✓ Downloaded ${(response.data.length / 1024).toFixed(0)} KB`);

    // Parse PDF
    console.log('📖 Parsing...');
    const data = await pdfParse(response.data);

    console.log(`✓ Extracted ${data.text.length} characters, ${data.numpages} pages\n`);

    // Find Section C1 (Admissions)
    console.log('🔍 Section C1 (Admissions):');
    console.log('-'.repeat(80));

    const c1Match = data.text.match(/C1[.\s:-]*.*?(?=C2|B2|\n\n\n)/is);
    if (c1Match) {
      const c1Text = c1Match[0].substring(0, 2000); // First 2000 chars
      console.log(c1Text);
      console.log('\n' + '-'.repeat(80));

      // Try to find numbers that look like applicant/admitted counts
      console.log('\n🔢 Looking for admission numbers:');
      const numberPattern = /(\d{1,2},?\d{3,5})/g;
      const numbers = c1Text.match(numberPattern);
      if (numbers) {
        console.log('Found numbers:', numbers.slice(0, 10));
      }
    } else {
      console.log('⚠️  Section C1 not found with pattern /C1[.\\s:-]*.*?(?=C2|B2|\\n\\n\\n)/is');

      // Try simpler pattern
      const simpleMatch = data.text.match(/C1[\s\S]{0,1000}/);
      if (simpleMatch) {
        console.log('\n📝 First 1000 chars after "C1":');
        console.log(simpleMatch[0]);
      }
    }

    // Find Section C9 (Test Scores)
    console.log('\n\n🔍 Section C9 (Test Scores):');
    console.log('-'.repeat(80));

    const c9Match = data.text.match(/C9[.\s:-]*.*?(?=C10|D1|\n\n\n)/is);
    if (c9Match) {
      const c9Text = c9Match[0].substring(0, 2000);
      console.log(c9Text);
      console.log('\n' + '-'.repeat(80));

      // Look for SAT/ACT patterns
      console.log('\n🎯 Looking for test scores:');
      const satPattern = /(SAT|Evidence|Math)[\s\S]{0,200}(25th|75th|average)[\s\S]{0,50}(\d{3,4})/gi;
      const satMatches = [...c9Text.matchAll(satPattern)];
      if (satMatches.length > 0) {
        console.log('SAT patterns found:');
        satMatches.forEach(m => console.log(`  "${m[0].substring(0, 100)}..."`));
      }

      const actPattern = /(ACT|Composite)[\s\S]{0,200}(25th|75th|average)[\s\S]{0,50}(\d{1,2})/gi;
      const actMatches = [...c9Text.matchAll(actPattern)];
      if (actMatches.length > 0) {
        console.log('\nACT patterns found:');
        actMatches.forEach(m => console.log(`  "${m[0].substring(0, 100)}..."`));
      }
    } else {
      console.log('⚠️  Section C9 not found');

      // Try simpler pattern
      const simpleMatch = data.text.match(/C9[\s\S]{0,1000}/);
      if (simpleMatch) {
        console.log('\n📝 First 1000 chars after "C9":');
        console.log(simpleMatch[0]);
      }
    }

    // Save full text for manual review
    const filename = `/tmp/cds_${schoolName.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '')}.txt`;
    fs.writeFileSync(filename, data.text);
    console.log(`\n💾 Full text saved to: ${filename}\n`);

    return { success: true, textLength: data.text.length, pages: data.numpages };

  } catch (error) {
    console.error(`\n❌ Error: ${error.message}\n`);
    return { success: false, error: error.message };
  }
}

async function main() {
  const schools = [
    {
      name: 'Yale University',
      url: 'https://oir.yale.edu/sites/default/files/yale_cds_2024-25_rmd_20250612.pdf'
    },
    {
      name: 'Harvard University',
      url: 'https://oira.harvard.edu/files/2025/06/HarvardUniversity_CDS_2024-2025.pdf'
    },
    {
      name: 'University of North Carolina at Chapel Hill',
      url: 'https://oira.unc.edu/wp-content/uploads/sites/297/2025/08/CDS_UNCCH_2024-25_20250829.pdf'
    },
    {
      name: 'Stanford University',
      url: 'https://irds.stanford.edu/sites/default/files/publications/StanfordCDS_2024-2025.pdf'
    },
    {
      name: 'MIT',
      url: 'https://ir.mit.edu/sites/default/files/CDS-2024-2025-MIT.pdf'
    }
  ];

  console.log('🔬 CDS PDF Format Analysis');
  console.log('='.repeat(80));
  console.log(`\nAnalyzing ${schools.length} schools to understand format variations...\n`);

  const results = [];

  for (const school of schools) {
    const result = await analyzePDF(school.url, school.name);
    results.push({ ...school, ...result });

    // Wait between requests
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  // Summary
  console.log('\n\n' + '='.repeat(80));
  console.log('📊 ANALYSIS SUMMARY');
  console.log('='.repeat(80));

  const successful = results.filter(r => r.success);
  console.log(`\n✅ Successfully analyzed: ${successful.length}/${results.length}`);

  successful.forEach(r => {
    console.log(`\n${r.name}:`);
    console.log(`  Pages: ${r.pages}`);
    console.log(`  Text length: ${r.textLength.toLocaleString()} chars`);
    console.log(`  Saved to: /tmp/cds_${r.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '')}.txt`);
  });

  console.log('\n\n💡 Next Steps:');
  console.log('1. Review the saved .txt files in /tmp/');
  console.log('2. Identify common patterns across different schools');
  console.log('3. Update extraction regex in cdsScraper.cjs');
  console.log('4. Test on these 5 samples before running full extraction\n');
}

main().catch(console.error);
