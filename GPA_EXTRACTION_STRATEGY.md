# GPA Extraction Strategy - CRITICAL PATH

## CURRENT SITUATION
- Database: 2,196 schools with `gpa_lower` and `gpa_upper` columns
- Current GPA Coverage: **0% (0/2196 schools)**
- Impact: HIGHEST - GPA is the #1 predictor for college admissions matching
- Status: BLOCKING accurate Reach/Match/Safety calculations

## DATA SOURCE ANALYSIS

### 1. College Scorecard CSV ❌
**Status:** NO GPA DATA AVAILABLE
- Analyzed: `/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv`
- Findings: ADMCON7 field exists but only indicates "consideration level" (1-5), not actual GPA ranges
- Conclusion: Cannot extract GPA from Scorecard data

### 2. IPEDS Data ⚠️
**Status:** UNKNOWN - NOT YET INVESTIGATED
- IPEDS admissions survey may contain GPA percentiles
- Need to investigate if downloadable data exists
- Action: Research IPEDS data download portal

### 3. Common Data Set (CDS) PDFs ✅
**Status:** PRIMARY SOURCE - HIGH POTENTIAL
- Database has CDS URLs for 287 schools
- Section C11: "Percent and number of first-time, first-year (freshman) students enrolled in Fall who had high school grade-point averages"
- Format: GPA ranges with percentages
  - 4.00
  - 3.75 - 3.99
  - 3.50 - 3.74
  - 3.25 - 3.49
  - 3.00 - 3.24
  - 2.50 - 2.99
  - 2.00 - 2.49
  - Below 2.00
- Conversion needed: Range percentages → 25th/75th percentile estimates

## EXTRACTION STRATEGY

### Phase 1: CDS PDF Extraction (PRIMARY)
**Target Coverage: 287 schools (13%)**

#### Section C11 GPA Distribution
Extract percentage distribution and calculate percentiles:

```
Example:
4.00:            45%  → Cumulative: 45%
3.75-3.99:       30%  → Cumulative: 75%
3.50-3.74:       15%  → Cumulative: 90%
3.25-3.49:        8%  → Cumulative: 98%
Below 3.25:       2%  → Cumulative: 100%

Calculate:
- 25th percentile: At 25% cumulative → 4.00 (midpoint of range with 25th percentile)
- 75th percentile: At 75% cumulative → 3.75-3.99 range (use 3.87 as midpoint)
```

#### Extraction Patterns
```regex
Section C11 or "C11\." or "Grade Point Average"
Followed by GPA ranges:
- /4\.00?\s+(\d+)/
- /3\.75[\s-]+3\.99\s+(\d+)/
- /3\.50[\s-]+3\.74\s+(\d+)/
- /3\.25[\s-]+3\.49\s+(\d+)/
- /3\.00[\s-]+3\.24\s+(\d+)/
- /2\.50[\s-]+2\.99\s+(\d+)/
- /Below\s+[0-9.]+\s+(\d+)/
```

### Phase 2: Average GPA Extraction (SUPPLEMENTARY)
**Target Coverage: Additional schools**

Some CDS reports include average GPA:
```regex
- /Average\s+(?:High\s+School\s+)?GPA[:\s]+([0-9.]+)/i
- /Mean\s+GPA[:\s]+([0-9.]+)/i
- /Median\s+GPA[:\s]+([0-9.]+)/i
```

If only average found, estimate bounds:
- Lower bound: avg - 0.3
- Upper bound: avg + 0.3

### Phase 3: Manual Data for Top Schools (FALLBACK)
**Target Coverage: Top 50-100 schools**

For schools without CDS or extraction failures, manually collect from:
- Admissions websites (freshman profile pages)
- Niche.com, PrepScholar, or other aggregators
- Recent admissions statistics reports

## IMPLEMENTATION PLAN

### Step 1: Enhance CDS Scraper
Add GPA extraction to `/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/data-import/scrapers/cdsScraper.cjs`:

```javascript
// Add to extractFromPDF method
async extractGPAData(cdsText) {
  const gpaData = {
    distribution: [],
    average: null,
    gpa_25th: null,
    gpa_75th: null
  };

  // Extract Section C11 distribution
  const gpaRanges = [
    { label: '4.00', midpoint: 4.00, pattern: /4\.00?\s+(\d+)/ },
    { label: '3.75-3.99', midpoint: 3.87, pattern: /3\.75[\s-]+3\.99\s+(\d+)/ },
    { label: '3.50-3.74', midpoint: 3.62, pattern: /3\.50[\s-]+3\.74\s+(\d+)/ },
    // ... more ranges
  ];

  // Calculate percentiles from distribution
  // ...

  return gpaData;
}
```

### Step 2: Create Test Suite
`/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/__tests__/gpa_extraction.test.cjs`

Test cases:
1. Parse GPA distribution with clear percentages
2. Parse GPA distribution with concatenated numbers
3. Parse average GPA only
4. Handle missing GPA data
5. Validate GPA ranges (0.0-4.0)
6. Calculate percentiles from distribution

### Step 3: Re-run CDS Extraction
Run enhanced scraper on existing CDS URLs (287 schools)

### Step 4: Supplementary Data Collection
Research additional sources for remaining schools

## SUCCESS METRICS

### Target Coverage Goals
- Phase 1 (CDS): 200+ schools (70% of 287 CDS-available schools)
- Phase 2 (Supplementary): 50+ schools
- Phase 3 (Manual): 50+ schools
- **TOTAL TARGET: 300+ schools (14% coverage minimum)**

### Quality Validation
- All GPA values between 0.0 and 4.0
- gpa_upper >= gpa_lower
- Reasonable spreads (typically 0.2-0.8 range)
- Cross-reference with known values for top schools

## ALTERNATIVE APPROACHES (IF NEEDED)

### 1. Web Scraping Admission Statistics Pages
Many schools publish freshman profiles online:
- Pattern: `{school_domain}/admissions/freshman-profile`
- Extract: "Middle 50% GPA", "Average GPA", etc.

### 2. Third-Party Aggregators
- PrepScholar.com has GPA data
- Niche.com has admissions statistics
- Note: May require permission or violate ToS

### 3. Estimated GPA from Test Scores
Last resort: Use SAT/ACT correlation:
- Research shows strong correlation between GPA and test scores
- Could estimate GPA ranges based on test score percentiles
- Accuracy: Low, but better than nothing

## TIMELINE
1. Implement GPA extraction: 2-3 hours
2. Write tests: 1 hour
3. Run on existing CDS data: 1 hour
4. Manual collection for top schools: 2-3 hours
5. Validation and import: 1 hour

**Total: 7-10 hours for 300+ schools**

## NEXT STEPS
1. ✅ Complete this strategy document
2. ⏳ Implement GPA extraction in CDS scraper
3. ⏳ Write comprehensive tests
4. ⏳ Execute extraction on 287 CDS-available schools
5. ⏳ Validate results and generate coverage report
