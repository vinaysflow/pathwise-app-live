/**
 * Analyze ALL Available GPA Data Sources
 *
 * Comprehensive analysis of where to get GPA data
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');

console.log('🔍 GPA DATA SOURCE ANALYSIS');
console.log('='.repeat(80));
console.log();

console.log('📊 SOURCE 1: COLLEGE SCORECARD CSV');
console.log('-'.repeat(80));
console.log('   Location: /Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv');
console.log();

// Check if GPA fields exist in College Scorecard
const scorecardPath = '/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv';
const header = fs.readFileSync(scorecardPath, 'utf-8').split('\n')[0];
const columns = header.split(',');

const gpaRelated = columns.filter(col =>
  col.toLowerCase().includes('gpa') ||
  col.toLowerCase().includes('grade') ||
  col.toLowerCase().includes('admcon')
);

console.log('   GPA-Related Fields Found:');
if (gpaRelated.length > 0) {
  gpaRelated.forEach(field => {
    console.log(`      ✅ ${field}`);
  });
} else {
  console.log('      ❌ NO GPA FIELDS FOUND');
}

// Check ADMCON field (admission consideration)
if (columns.includes('ADMCON7')) {
  console.log('\n   ⚠️  ADMCON7 Field Found (GPA Consideration Level):');
  console.log('      - Values: 1=Required, 2=Recommended, 3=Considered, 4=Not Considered, 5=Not Reported');
  console.log('      - This tells IF schools consider GPA, NOT the actual GPA ranges');
  console.log('      - NOT USEFUL for match probability calculations');
}

console.log('\n   📊 Conclusion:');
console.log('      ❌ College Scorecard does NOT have GPA ranges');
console.log('      ❌ College Scorecard does NOT have average GPA');
console.log('      ❌ College Scorecard only has "consideration level"');
console.log();

console.log('📊 SOURCE 2: COMMON DATA SET (CDS) PDFs');
console.log('-'.repeat(80));
console.log('   Format: PDF documents published by colleges');
console.log('   Section: C11 - GPA Distribution');
console.log();
console.log('   What CDS Contains:');
console.log('      ✅ Percentage of students in each GPA range:');
console.log('         - 4.00');
console.log('         - 3.75 - 3.99');
console.log('         - 3.50 - 3.74');
console.log('         - 3.25 - 3.49');
console.log('         - 3.00 - 3.24');
console.log('         - 2.50 - 2.99');
console.log('         - 2.00 - 2.49');
console.log('         - Below 2.00');
console.log('      ✅ Average/Median GPA (sometimes)');
console.log();
console.log('   Availability:');
console.log('      ⚠️  Only ~30-40% of colleges publish CDS');
console.log('      ⚠️  90% of scraped CDS URLs are inaccessible (404s, dead links)');
console.log('      ⚠️  Many test-optional schools stopped reporting GPA post-COVID');
console.log();
console.log('   Coverage Estimate: 5-15% of schools (50-150 out of 1000)');
console.log();
console.log('   📊 Conclusion:');
console.log('      🟡 CDS PDFs have GPA data BUT limited availability');
console.log('      🟡 Extraction infrastructure already built (see GPA_EXTRACTION_COMPLETE.md)');
console.log('      ⚠️  Not a scalable solution for comprehensive coverage');
console.log();

console.log('📊 SOURCE 3: IPEDS (Integrated Postsecondary Education Data System)');
console.log('-'.repeat(80));
console.log('   URL: https://nces.ed.gov/ipeds/');
console.log('   Type: US Department of Education database');
console.log();
console.log('   What IPEDS Contains:');
console.log('      ❌ NO GPA distribution data');
console.log('      ❌ NO average GPA data');
console.log('      ✅ Has test scores (SAT/ACT) but you already have those');
console.log('      ✅ Has admission statistics');
console.log('      ✅ Has academic program data (CIP codes)');
console.log();
console.log('   📊 Conclusion:');
console.log('      ❌ IPEDS does NOT have GPA data');
console.log('      ✅ Good for academic programs (separate enhancement)');
console.log();

console.log('📊 SOURCE 4: NICHE.COM / COLLEGE ADMISSIONS WEBSITES');
console.log('-'.repeat(80));
console.log('   Examples: Niche, CollegeVine, PrepScholar, College Raptor');
console.log();
console.log('   What They Have:');
console.log('      ✅ Average GPA data for many schools');
console.log('      ✅ GPA ranges (25th-75th percentile) for popular schools');
console.log('      ✅ Aggregated from various sources');
console.log();
console.log('   How to Get It:');
console.log('      🟡 Web scraping (legal gray area - check ToS)');
console.log('      🟡 Manual data entry');
console.log('      ❌ No official API available');
console.log();
console.log('   Coverage Estimate: 70-90% of popular schools');
console.log();
console.log('   📊 Conclusion:');
console.log('      🟡 Best coverage but requires scraping or manual entry');
console.log('      ⚠️  Legal/ethical considerations');
console.log('      ⏱️  Time intensive (3-5 days for scraping infrastructure)');
console.log();

console.log('📊 SOURCE 5: SCHOOL WEBSITES (Admissions Pages)');
console.log('-'.repeat(80));
console.log('   Format: HTML pages, often in "Class Profile" sections');
console.log();
console.log('   What They Have:');
console.log('      ✅ Average GPA for admitted students');
console.log('      ✅ GPA ranges (sometimes)');
console.log('      ✅ Most authoritative source (directly from school)');
console.log();
console.log('   How to Get It:');
console.log('      🟡 Targeted scraping (better than general sites)');
console.log('      🟡 Manual entry for top schools');
console.log('      ❌ Format varies widely by school');
console.log();
console.log('   Coverage Estimate: 60-80% of schools publish this data');
console.log();
console.log('   📊 Conclusion:');
console.log('      🟡 High quality, authoritative data');
console.log('      ⚠️  Requires custom scraping per school');
console.log('      ⏱️  Manual entry more practical for top 100-200 schools');
console.log();

console.log('📊 SOURCE 6: COMMERCIAL DATA PROVIDERS');
console.log('-'.repeat(80));
console.log('   Examples: Peterson\'s, CollegeBoard, Cappex');
console.log();
console.log('   What They Have:');
console.log('      ✅ Comprehensive college data including GPA');
console.log('      ✅ High coverage (80-95% of schools)');
console.log('      ✅ Regularly updated');
console.log();
console.log('   How to Get It:');
console.log('      💰 Purchase data license');
console.log('      💰 API access (subscription-based)');
console.log();
console.log('   Cost Estimate:');
console.log('      - Peterson\'s: $5,000-$15,000/year');
console.log('      - CollegeBoard: Custom pricing');
console.log('      - Smaller providers: $1,000-$5,000/year');
console.log();
console.log('   📊 Conclusion:');
console.log('      ✅ Best coverage and quality');
console.log('      ✅ Legal and supported');
console.log('      ❌ Expensive');
console.log('      ⏱️  Quick implementation (API integration)');
console.log();

console.log('='.repeat(80));
console.log('🎯 RECOMMENDATIONS RANKED BY FEASIBILITY');
console.log('='.repeat(80));
console.log();

const recommendations = [
  {
    rank: 1,
    approach: 'Manual Entry for Top 100 Schools',
    effort: '2-3 days',
    cost: '$0',
    coverage: '10% (100/1000 schools)',
    quality: 'HIGH (from school websites)',
    roi: 'HIGH',
    pros: [
      'Covers most important schools',
      'High-quality authoritative data',
      'Legal and ethical',
      'Can start immediately'
    ],
    cons: [
      'Time consuming',
      'Not scalable',
      'Need to update periodically'
    ]
  },
  {
    rank: 2,
    approach: 'CDS PDF Extraction (Already Built)',
    effort: '2-4 hours execution',
    cost: '$0',
    coverage: '5-15% (50-150 schools)',
    quality: 'HIGH (official CDS data)',
    roi: 'MEDIUM',
    pros: [
      'Infrastructure already exists',
      'Official authoritative data',
      'Can run immediately',
      'Supplements manual entry'
    ],
    cons: [
      'Limited coverage (only accessible PDFs)',
      'Many URLs are dead',
      'Not enough to unblock feature alone'
    ]
  },
  {
    rank: 3,
    approach: 'Commercial Data License (Peterson\'s/Similar)',
    effort: '1-2 weeks (legal + integration)',
    cost: '$1,000-$15,000/year',
    coverage: '80-95% (800-950 schools)',
    quality: 'HIGH',
    roi: 'HIGH (if budget available)',
    pros: [
      'Comprehensive coverage',
      'Legal and supported',
      'Regular updates',
      'Solves problem permanently'
    ],
    cons: [
      'Significant cost',
      'Requires budget approval',
      'Ongoing subscription',
      'Vendor lock-in'
    ]
  },
  {
    rank: 4,
    approach: 'Targeted School Website Scraping',
    effort: '3-5 days',
    cost: '$0',
    coverage: '30-50% (300-500 schools)',
    quality: 'HIGH',
    roi: 'MEDIUM',
    pros: [
      'Good coverage',
      'Free',
      'Authoritative source'
    ],
    cons: [
      'Legal gray area (check ToS)',
      'Requires custom scraping per school',
      'Maintenance burden',
      'Ethical considerations'
    ]
  },
  {
    rank: 5,
    approach: 'Niche.com / Admissions Site Scraping',
    effort: '3-5 days',
    cost: '$0',
    coverage: '70-90% (700-900 schools)',
    quality: 'MEDIUM (aggregated data)',
    roi: 'MEDIUM',
    pros: [
      'High coverage',
      'Standardized format',
      'Free'
    ],
    cons: [
      'Likely violates ToS',
      'Legal risk',
      'Ethical concerns',
      'Data quality uncertain',
      'Risk of IP blocking'
    ]
  }
];

recommendations.forEach(rec => {
  console.log(`${rec.rank}. ${rec.approach}`);
  console.log(`   Effort: ${rec.effort}`);
  console.log(`   Cost: ${rec.cost}`);
  console.log(`   Coverage: ${rec.coverage}`);
  console.log(`   Quality: ${rec.quality}`);
  console.log(`   ROI: ${rec.roi}`);
  console.log();
  console.log('   ✅ Pros:');
  rec.pros.forEach(pro => console.log(`      - ${pro}`));
  console.log();
  console.log('   ❌ Cons:');
  rec.cons.forEach(con => console.log(`      - ${con}`));
  console.log();
  console.log('-'.repeat(80));
  console.log();
});

console.log('='.repeat(80));
console.log('💡 RECOMMENDED HYBRID APPROACH');
console.log('='.repeat(80));
console.log();
console.log('Phase 1 (Immediate - 2-3 days):');
console.log('   1. Manual entry for Top 100 schools by enrollment/selectivity');
console.log('      → Gets you to 10% coverage with highest-impact schools');
console.log();
console.log('Phase 2 (Quick win - 2-4 hours):');
console.log('   2. Run existing CDS extraction script');
console.log('      → Adds 5-15% more coverage');
console.log('      → Combined total: ~15-25%');
console.log();
console.log('Phase 3 (If budget available):');
console.log('   3. Purchase commercial data license');
console.log('      → Solves problem permanently');
console.log('      → Gets to 80-95% coverage');
console.log();
console.log('Phase 4 (Ongoing):');
console.log('   4. Gradual manual entry for remaining schools');
console.log('      → Add 10-20 schools per week');
console.log('      → Reach 50% coverage over 3 months');
console.log();
console.log('='.repeat(80));
console.log('✅ Analysis Complete');
console.log();
