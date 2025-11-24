# Common Data Set (CDS) Scraper

## Overview

This scraper extracts acceptance rates and admissions data from Common Data Set (CDS) PDFs published by colleges. The CDS is a standardized format used by colleges to report institutional data, making it an authoritative source for admissions statistics.

## Problem Statement

- **635 schools (29% of database)** are missing `acceptance_rate` data
- College Scorecard API only covers ~30% of schools with acceptance rates
- CDS is published by most colleges but requires PDF parsing and web scraping

## Solution

A robust, autonomous scraper that:
1. Fetches schools missing acceptance_rate from Supabase
2. Finds CDS PDFs using multiple search strategies
3. Downloads and parses PDF files
4. Extracts admissions data (Section C1) and test scores (Section C9)
5. Saves results incrementally with checkpoints

## Files

### Core Scripts

- **`scrape_cds_data.cjs`** - Main scraper (autonomous, production-ready)
- **`import_cds_results.cjs`** - Import scraped data to Supabase (with dry-run mode)

### Output Files (in `scraped_data/`)

- **`cds_results.json`** - Main results file (successful extractions)
- **`cds_results_[timestamp].json`** - Timestamped backup
- **`cds_checkpoint_[N]_[timestamp].json`** - Incremental checkpoints
- **`cds_errors_[timestamp].json`** - Failed schools and reasons
- **`cds_stats_[timestamp].json`** - Detailed statistics

## How It Works

### 1. CDS Discovery Strategy (Multi-Tiered)

The scraper tries multiple strategies to find CDS PDFs:

#### Strategy 1: Direct URL Patterns (Fastest)
Tries common institutional research URL patterns:
```
https://[domain]/institutional-research/cds/2024-2025.pdf
https://[domain]/oir/cds/2024-25.pdf
https://oir.[domain]/cds/2024.pdf
```
~15-20 common patterns tested per school

#### Strategy 2: School Website Search
- Scrapes institutional research and about pages
- Looks for links containing "common data set" or "cds"
- Follows links to find PDF files

#### Strategy 3: Google Search (Conservative)
- Search query: `"{school name}" "common data set" 2024 filetype:pdf`
- **Very conservative rate limiting** (5 seconds between searches)
- Last resort only

### 2. PDF Data Extraction

#### Section C1 - Admissions Data
Extracts:
- Total applicants
- Number admitted
- Acceptance rate (calculated or direct)
- Number enrolled

**Patterns matched:**
```
"Total first-time, first-year applicants: 10,000"
"Number admitted: 4,500"
"Acceptance rate: 45%"
```

#### Section C9 - Test Scores
Extracts:
- SAT 25th-75th percentile
- ACT 25th-75th percentile

**Example patterns:**
```
"SAT Total: 25th: 1200, 75th: 1400"
"ACT Composite: 25th: 27, 75th: 32"
```

### 3. Resilience Features

- **Checkpoints**: Saves progress every 10 schools
- **Error handling**: Logs errors and continues
- **Rate limiting**: 2 seconds between requests (5s for Google)
- **Graceful shutdown**: CTRL+C saves current progress
- **Validation**: Data validation before extraction and import
- **Dry-run mode**: Test import before applying changes

## Usage

### Step 1: Run the Scraper

```bash
# Test with first 10 schools
node scrape_cds_data.cjs

# Full run (processes all schools missing acceptance_rate)
node scrape_cds_data.cjs
```

The scraper will:
- Query Supabase for schools missing acceptance_rate
- Process schools in ranking order (top schools first)
- Save checkpoints every 10 schools
- Save final results to `scraped_data/cds_results.json`

### Step 2: Review Results

```bash
# View statistics
cat scraped_data/cds_stats_[timestamp].json

# View errors (schools where scraping failed)
cat scraped_data/cds_errors_[timestamp].json

# View successful extractions
cat scraped_data/cds_results.json
```

### Step 3: Import to Supabase

```bash
# Dry run first (no changes to database)
node import_cds_results.cjs

# Review output, then apply changes
node import_cds_results.cjs --apply
```

## Output Format

### cds_results.json

```json
[
  {
    "school_id": "school-123456",
    "school_name": "Example University",
    "acceptance_rate": 45.3,
    "applicants": 10000,
    "admitted": 4530,
    "enrolled": 2500,
    "sat_25th": 1200,
    "sat_75th": 1400,
    "act_25th": 27,
    "act_75th": 32,
    "source_url": "https://example.edu/cds-2024.pdf",
    "extracted_at": "2025-11-19T22:30:45.123Z",
    "year": "2024-25"
  }
]
```

## Expected Performance

### Time Estimates

**Conservative estimates** (based on 2-5 second delays):

- **200 schools**: 15-30 minutes
- **635 schools**: 45-90 minutes
- **Per school**: 3-10 seconds average

**Variables affecting speed:**
- PDF download size (100KB - 5MB)
- Search strategy success rate
- Network conditions
- Number of URL patterns tried

### Success Rate Expectations

Based on analysis of CDS availability:

- **Top 200 schools**: 80-90% success rate (most have CDS)
- **Mid-tier schools**: 50-70% success rate
- **Overall**: 60-75% expected success rate

**This means:**
- Target: 635 schools missing data
- Expected: 380-475 schools with extracted data
- Remaining gap: 160-255 schools (need manual research or alternative sources)

## Configuration

Edit `scrape_cds_data.cjs` to customize:

```javascript
const CONFIG = {
  RATE_LIMIT_MS: 2000,              // 2 seconds between requests
  RATE_LIMIT_GOOGLE_MS: 5000,       // 5 seconds for Google
  TIMEOUT_MS: 30000,                // 30 second timeout
  CHECKPOINT_INTERVAL: 10,          // Save every 10 schools
  MAX_SCHOOLS_PER_RUN: null,        // null = all, or set number for testing
  PRIORITIZE_TOP_SCHOOLS: true,     // Process ranked schools first
};
```

## Error Handling

The scraper handles these error cases:

1. **No website URL** - Skip school (logged)
2. **CDS not found** - Try all strategies, then skip (logged)
3. **PDF download failed** - Retry with exponential backoff, then skip
4. **PDF parse failed** - Log error and continue
5. **Extraction failed** - Save partial data if available
6. **Network errors** - Retry, then skip and log

All errors are saved to `cds_errors_[timestamp].json` with:
- School ID and name
- Error reason
- Timestamp
- CDS URL (if found)

## Legal and Ethical Compliance

### ✅ Legal
- **Public domain data**: Admissions statistics are factual data (not copyrightable)
- **Fair use**: Educational research purpose
- **Terms of Service**: Respects robots.txt and rate limits
- **Attribution**: Tracks source URLs for transparency

### ✅ Ethical
- **Rate limiting**: 2-5 second delays (respectful of servers)
- **User agent**: Clear identification as research bot
- **Non-commercial**: Educational use only
- **No circumvention**: Does not bypass paywalls or authentication

### ⚠️ Google Search
- Google search scraping is in a gray area
- Used as **last resort only** with very conservative rate limiting
- Consider using Google Custom Search API for production
- Current implementation is for research/testing purposes

## Troubleshooting

### Issue: "No schools need CDS scraping!"

**Solution**: All schools already have acceptance_rate. Check with:
```bash
node -e "require('dotenv').config(); const { createClient } = require('@supabase/supabase-js'); const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY); supabase.from('schools').select('id').is('acceptance_rate', null).then(r => console.log('Missing acceptance_rate:', r.data.length));"
```

### Issue: Low success rate (< 40%)

**Solutions:**
1. Check error log for common failure patterns
2. Adjust URL patterns in `tryDirectCDSUrls()`
3. Verify school websites are accessible
4. Some schools may not publish CDS publicly

### Issue: Extraction returns null values

**Solutions:**
1. Check CDS PDF format variations
2. Review saved checkpoint files for patterns
3. Adjust regex patterns in `extractAdmissionsData()`
4. Some schools use non-standard CDS formats

### Issue: Import fails validation

**Check:**
- Acceptance rates are 0-100%
- SAT scores are 400-1600
- ACT scores are 1-36
- 25th percentile < 75th percentile

## Monitoring

### Real-time Progress

The scraper outputs detailed logs:
```
🏫 Example University
   ID: school-123456
   Website: https://example.edu
=================
  📋 Trying 15 direct URL patterns...
  ✓ Found PDF at: https://example.edu/oir/cds/2024-25.pdf
  ⬇️  Downloading PDF...
  ✓ Downloaded 543 KB
  ✓ Parsed 50 pages, 124532 chars
  🔍 Extracting data from CDS...
  ✓ Found Section C1 (2456 chars)
  ✓ Applicants: 10,000
  ✓ Admitted: 4,530
  ✓ Acceptance Rate (calculated): 45.3%

  ✅ SUCCESS - Extracted 3 data points
```

### Checkpoints

View checkpoints during run:
```bash
# Latest checkpoint
cat scraped_data/cds_checkpoint_*.json | tail -n 50
```

### Final Statistics

After completion:
```bash
cat scraped_data/cds_stats_[timestamp].json
```

## Next Steps After Scraping

1. **Review Results**
   ```bash
   node -e "const r = require('./scraped_data/cds_results.json'); console.log('Success rate:', (r.length / 635 * 100).toFixed(1) + '%'); console.log('With acceptance_rate:', r.filter(x => x.acceptance_rate).length);"
   ```

2. **Dry-run Import**
   ```bash
   node import_cds_results.cjs
   ```

3. **Apply Import**
   ```bash
   node import_cds_results.cjs --apply
   ```

4. **Verify in Database**
   ```sql
   -- Check imported data
   SELECT COUNT(*) FROM schools WHERE acceptance_rate IS NOT NULL;

   -- View sample
   SELECT name, acceptance_rate, sat_25, sat_75, last_updated
   FROM schools
   WHERE acceptance_rate IS NOT NULL
   ORDER BY last_updated DESC
   LIMIT 10;
   ```

5. **Handle Remaining Gaps**
   - Review schools in `cds_errors_*.json`
   - Manual research for high-priority schools
   - Consider alternative data sources

## Limitations

### Known Limitations

1. **CDS Availability**: Not all schools publish CDS publicly
2. **Format Variations**: Some schools use non-standard CDS formats
3. **PDF Quality**: Scanned PDFs may fail text extraction
4. **Year Currency**: Some schools only publish older CDS versions
5. **Google Dependency**: Google search may block if overused

### Future Improvements

1. **OCR Support**: Handle scanned PDFs with OCR
2. **Machine Learning**: Train model to recognize varied formats
3. **API Integration**: Use Google Custom Search API
4. **Multi-year Data**: Extract historical acceptance rates
5. **Verification**: Cross-check with other sources (IPEDS, College Board)

## Support

For issues or questions:
1. Check `cds_errors_[timestamp].json` for specific failures
2. Review logs for error patterns
3. Adjust configuration for your use case
4. Consider manual extraction for critical schools

## License

For internal PathWiz use only. Respects copyright and terms of service of all data sources.
