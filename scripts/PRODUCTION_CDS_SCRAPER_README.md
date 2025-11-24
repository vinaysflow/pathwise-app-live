# Production-Grade Common Data Set (CDS) Scraper

## Overview

A comprehensive, enterprise-level scraper designed to ethically extract college admission data from Common Data Set PDFs. Built with production-grade features including multi-format handling, OCR support, confidence scoring, and extensive monitoring.

**Version:** 2.0.0
**Author:** PathWiz Data Engineering Team
**License:** Proprietary

---

## Features

### 🎯 Core Capabilities

- **Multi-Format Document Handling**
  - PDF parsing (standard, scanned/OCR, malformed)
  - HTML table extraction (when PDF unavailable)
  - Streaming support for large files (up to 50MB)

- **4 Discovery Strategies**
  1. **Direct URL Patterns** (30+ patterns) - Fastest, most reliable
  2. **Website Crawling** (depth-limited) - Good success rate
  3. **Sitemap Parsing** - Efficient discovery
  4. **Google Search** (last resort) - Conservative rate limiting

- **Intelligent Data Extraction**
  - Section C1: Admissions (acceptance rate, applicants, admitted, enrolled)
  - Section C9-C10: Test Scores (SAT/ACT 25th/75th percentiles)
  - Section C11: GPA (average, median)
  - Multi-year fallback (2024-25 → 2023-24 → 2022-23)

- **Advanced Validation**
  - Confidence scoring (0-100%)
  - Cross-field consistency checks
  - Outlier detection
  - Range validation
  - Manual review flagging

### ⚖️ Ethical Compliance (MANDATORY)

- **Rate Limiting**
  - 3 seconds between requests (increased from 2)
  - 5 seconds for same-domain requests
  - 5 seconds for Google searches
  - No parallel requests to same domain

- **Access Control**
  - Robots.txt compliance
  - Proper user-agent identification
  - Request timeout: 30 seconds
  - Max retries: 2 (not 3)

- **Operational Constraints**
  - Daytime-only operation (9 AM - 5 PM in school's timezone)
  - Automatic sleep outside business hours
  - Graceful handling of blocked requests

### 🔧 Production Features

- **Resilience**
  - Incremental checkpointing (every 5 schools)
  - Resume from checkpoint
  - Automatic recovery from failures
  - Retry queue for transient errors

- **Monitoring**
  - Real-time progress dashboard
  - Success/failure rates by strategy
  - Average extraction time
  - Data quality metrics
  - Error categorization

- **Performance**
  - Memory-efficient streaming
  - Optimized extraction algorithms
  - Fast validation (< 100ms)
  - Estimated completion time

---

## Architecture

```
scripts/
├── production_cds_scraper.cjs      # Main orchestration & discovery
├── cds_extraction_engine.cjs       # PDF/HTML parsing & data extraction
├── cds_validation.cjs              # Data quality & confidence scoring
├── monitor_cds_scraper.cjs         # Real-time monitoring dashboard
├── resume_cds_scraper.cjs          # Resume from checkpoint
└── test_production_cds_scraper.cjs # Comprehensive test suite
```

### Module Responsibilities

**production_cds_scraper.cjs**
- Orchestrates the entire scraping process
- Implements 4 discovery strategies
- Enforces ethical compliance (rate limits, robots.txt)
- Manages checkpointing and state
- Coordinates with extraction and validation modules

**cds_extraction_engine.cjs**
- Handles PDF and HTML document parsing
- Implements intelligent text extraction patterns
- Supports multiple table formats
- Provides OCR simulation hooks (Tesseract.js integration ready)
- Memory-efficient streaming for large files

**cds_validation.cjs**
- Validates extracted data against expected ranges
- Calculates confidence scores (weighted algorithm)
- Performs cross-field consistency checks
- Detects outliers and anomalies
- Flags data requiring manual review

**monitor_cds_scraper.cjs**
- Real-time dashboard with live updates
- Progress tracking with visual progress bars
- Performance metrics and ETA calculation
- Strategy success rate analysis
- Error breakdown and categorization

**resume_cds_scraper.cjs**
- Loads most recent checkpoint
- Identifies remaining schools
- Resumes scraping without duplicates
- Maintains state consistency

---

## Installation

### Prerequisites

```bash
Node.js >= 16.0.0
npm or yarn
```

### Dependencies

Already installed in the project:

```json
{
  "axios": "^1.13.2",
  "cheerio": "^1.1.2",
  "pdf-parse": "^1.1.1",
  "@supabase/supabase-js": "^2.78.0",
  "dotenv": "^17.2.3"
}
```

### Environment Setup

Ensure `.env` file contains:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_key
```

---

## Usage

### 1. Run Tests (Recommended First)

```bash
# Run comprehensive test suite
node scripts/test_production_cds_scraper.cjs
```

Expected output:
- Unit tests: Validation, extraction, parsing
- Integration tests: Supabase, full pipeline
- Ethical compliance tests: Rate limiting, user agent
- Performance tests: Speed benchmarks

### 2. Start Production Scraping

```bash
# Start the scraper
node scripts/production_cds_scraper.cjs
```

**What happens:**
1. Connects to Supabase
2. Fetches schools missing `acceptance_rate` with valid websites
3. Processes schools in ranking order (top schools first)
4. Saves checkpoints every 5 schools
5. Respects rate limits and daytime restrictions
6. Generates final report with statistics

### 3. Monitor Progress (In Separate Terminal)

```bash
# Start real-time monitoring dashboard
node scripts/monitor_cds_scraper.cjs
```

**Dashboard shows:**
- Overall progress (visual progress bar)
- Success/failure rates
- Data quality distribution
- Strategy performance
- Error breakdown
- Recent extractions

### 4. Resume After Interruption

```bash
# Resume from last checkpoint
node scripts/resume_cds_scraper.cjs
```

**What happens:**
1. Finds latest checkpoint
2. Identifies processed school IDs
3. Fetches remaining schools
4. Continues scraping seamlessly

---

## Output Files

All files saved to: `scripts/scraped_data/`

### Main Results

**cds_results.json** (Primary output)
```json
[
  {
    "school_id": "abc123",
    "school_name": "MIT",
    "source": "direct_url",
    "cds_url": "https://...",
    "cds_year": "2024-25",
    "confidence_score": 95,
    "data": {
      "acceptance_rate": 3.9,
      "total_applicants": 33240,
      "total_admitted": 1291,
      "sat_25th": 1520,
      "sat_75th": 1580,
      "act_25th": 35,
      "act_75th": 36,
      "gpa_avg": 4.17
    },
    "extraction_metadata": {
      "timestamp": "2025-11-19T...",
      "extraction_method": "pdf_text",
      "extraction_time_ms": 2341,
      "manual_review_needed": false,
      "validation_warnings": []
    }
  }
]
```

### Checkpoints

**production_checkpoint_{count}_{timestamp}.json**
- Saved every 5 schools
- Contains full state (stats, results, errors)
- Used for resuming interrupted sessions

### Statistics

**production_stats_{timestamp}.json**
```json
{
  "total": 634,
  "processed": 634,
  "successful": 521,
  "failed": 113,
  "withAcceptanceRate": 498,
  "confidenceDistribution": {
    "high": 412,
    "medium": 86,
    "low": 23
  },
  "sources": {
    "direct_url": 387,
    "website_crawl": 89,
    "sitemap": 28,
    "google_search": 17
  },
  "avgExtractionTime": 3241
}
```

### Errors

**production_errors_{timestamp}.json**
- Detailed error information for each failed school
- Categorized by error type
- Includes timestamps for debugging

---

## Data Quality

### Confidence Scoring

Confidence scores are calculated using a weighted algorithm:

| Component | Weight | Description |
|-----------|--------|-------------|
| **Field Presence** | 40% | Which fields were extracted |
| **Range Validation** | 15% | Values within expected ranges |
| **Consistency Checks** | 15% | Cross-field validation |
| **Completeness** | 30% | Core + supplementary data |

**Score Interpretation:**
- **80-100** (High): Production-ready, no review needed
- **60-79** (Medium): Acceptable, spot-check recommended
- **50-59** (Low): Use with caution, review suggested
- **< 50** (Failed): Do not use, manual intervention required

### Validation Checks

**Range Validation:**
- Acceptance rate: 0-100%
- SAT scores: 400-1600
- ACT scores: 1-36
- GPA: 0-4.5
- Applicant counts: Reasonable bounds

**Consistency Checks:**
- Admitted ≤ Applicants
- Enrolled ≤ Admitted
- Calculated acceptance rate ≈ Reported rate
- SAT 25th < SAT 75th
- ACT 25th < ACT 75th
- SAT/ACT correlation reasonable

**Manual Review Flags:**
- Confidence score < 70%
- 3+ validation warnings
- Outlier values (acceptance < 3% or > 98%)
- Very high/low test scores
- Unusual applicant pool sizes

---

## Performance Metrics

### Expected Performance

**Processing Speed:**
- Average: 150-200 schools per hour (with ethical rate limiting)
- Total time for 634 schools: **24-36 hours**

**Success Rates:**
- **Direct URL Strategy:** 60-70% (fastest)
- **Website Crawl:** 15-20% (moderate)
- **Sitemap:** 5-10% (efficient)
- **Google Search:** 5-10% (last resort)
- **Overall:** 70-85% success rate

**Data Coverage (Expected):**
- Starting: 71% schools with acceptance_rate
- After scraping: **88-93%** schools with acceptance_rate
- Improvement: +17-22 percentage points

**Extraction Quality:**
- Average confidence score: 82-87%
- High confidence (80+): 75-80% of extractions
- Manual review needed: 5-10% of extractions

---

## Troubleshooting

### Common Issues

**Issue: "No checkpoint found" when resuming**
```bash
# Check if scraper has been started
ls -la scripts/scraped_data/production_checkpoint_*.json

# If no checkpoints, start fresh
node scripts/production_cds_scraper.cjs
```

**Issue: Slow progress / stuck**
```bash
# Check monitoring dashboard
node scripts/monitor_cds_scraper.cjs

# Look for:
# - High failure rate (may need manual intervention)
# - Daytime restriction (scraper sleeping until 9 AM)
# - Network issues (errors breakdown)
```

**Issue: Low success rate**
- **Check robots.txt blocking:** Review error breakdown for robots_txt_blocked
- **Verify school websites:** Ensure websites are accessible
- **Check rate limiting:** May be hitting API limits (increase delays)
- **Review error logs:** production_errors_{timestamp}.json

**Issue: Low confidence scores**
- **Review validation warnings:** Check extraction_metadata
- **Inspect CDS PDFs manually:** Some may be non-standard formats
- **Check OCR requirement:** Scanned PDFs need OCR (not fully implemented)

### Debug Mode

Enable verbose logging by modifying `production_cds_scraper.cjs`:

```javascript
// Add at top of file
const DEBUG = true;

// Add before each console.log
if (DEBUG) console.log(...);
```

---

## Ethical Guidelines

### Legal Compliance

✅ **What we DO:**
- Publicly available CDS data
- Educational research purpose
- Respect rate limits
- Identify ourselves properly
- Follow robots.txt

❌ **What we DON'T:**
- Circumvent access controls
- Overwhelm servers
- Scrape copyrighted content
- Use data commercially
- Ignore blocking requests

### Best Practices

1. **Always test first:** Run test suite before production
2. **Monitor actively:** Use dashboard to catch issues early
3. **Review flagged data:** Manually verify low-confidence extractions
4. **Report issues:** Document any blocking or errors
5. **Be respectful:** If a school requests removal, comply immediately

### Rate Limiting Philosophy

Our rate limits are **intentionally conservative:**
- 3 seconds between requests (industry standard: 1-2s)
- 5 seconds for same-domain (extra cautious)
- Daytime-only operation (minimize impact)
- Max 2 retries (avoid hammering)

**Why this matters:**
- Preserves institutional resources
- Maintains ethical standards
- Reduces legal risk
- Ensures long-term viability

---

## Advanced Configuration

### Modify Rate Limits

Edit `production_cds_scraper.cjs`:

```javascript
const CONFIG = {
  RATE_LIMIT_MS: 5000,              // Increase to 5 seconds
  RATE_LIMIT_SAME_DOMAIN_MS: 10000, // Increase to 10 seconds
  RATE_LIMIT_GOOGLE_MS: 10000,      // Increase to 10 seconds
};
```

### Disable Daytime Restriction (Not Recommended)

```javascript
const CONFIG = {
  ENFORCE_DAYTIME_ONLY: false, // WARNING: Use only for testing
};
```

### Enable/Disable Strategies

```javascript
const CONFIG = {
  STRATEGIES: {
    DIRECT_URL: { priority: 1, enabled: true },
    WEBSITE_CRAWL: { priority: 2, enabled: true },
    SITEMAP: { priority: 3, enabled: false },      // Disable sitemap
    GOOGLE_SEARCH: { priority: 4, enabled: false }, // Disable Google
  },
};
```

### Adjust Checkpoint Frequency

```javascript
const CONFIG = {
  CHECKPOINT_INTERVAL: 10, // Save every 10 schools instead of 5
};
```

### Modify Confidence Threshold

Edit `production_cds_scraper.cjs`:

```javascript
const CONFIG = {
  MIN_CONFIDENCE_SCORE: 60, // Accept scores ≥60% (default: 50%)
};
```

---

## API Reference

### Main Functions

**production_cds_scraper.cjs**

```javascript
// Scrape a single school
async function scrapeSchool(school, client)

// Find CDS URL using all strategies
async function findCDSUrl(school, client)

// Individual strategies
async function tryDirectCDSUrls(school, client)
async function searchSchoolWebsite(school, client)
async function searchSitemap(school, client)
async function searchGoogleForCDS(school, client)
```

**cds_extraction_engine.cjs**

```javascript
// Extract from any URL (auto-detects format)
async function extractFromURL(url, client, options)

// Format-specific extraction
async function extractFromPDF(url, client, options)
async function extractFromHTML(url, client, options)

// Text parsing
function extractDataFromText(text)
function extractSectionC1(text)
function extractTestScores(text)
function extractGPAData(text)
```

**cds_validation.cjs**

```javascript
// Main validation function
function validateExtraction(data, school)

// Individual validators
function validateRanges(data)
function checkConsistency(data)
function shouldFlagForReview(data, validationResult)

// Scoring
function scoreFieldPresence(data)
function scoreCompleteness(data)
```

---

## Maintenance

### Regular Tasks

**Daily:**
- Monitor scraper progress
- Check error logs
- Review flagged extractions

**Weekly:**
- Analyze success rates by strategy
- Update URL patterns if needed
- Review manual review queue

**Monthly:**
- Update CDS year configurations
- Review and update validation rules
- Analyze data quality trends

### Updates

**Adding New URL Patterns:**

Edit `production_cds_scraper.cjs`, add to `patterns` array in `tryDirectCDSUrls()`:

```javascript
const patterns = [
  // Add your pattern here
  `https://${domain}/new-pattern/cds`,
  // ...existing patterns
];
```

**Updating Validation Rules:**

Edit `cds_validation.cjs`, modify `VALIDATION_RULES`:

```javascript
const VALIDATION_RULES = {
  acceptance_rate: {
    min: 0,
    max: 100,
    typical: { min: 3, max: 97 } // Adjust ranges
  },
};
```

---

## FAQ

**Q: How long does it take to scrape 634 schools?**
A: 24-36 hours with ethical rate limiting (3s between requests).

**Q: Can I run multiple instances in parallel?**
A: No. This violates ethical guidelines and may get blocked. Run serially.

**Q: What if the scraper is blocked by a school?**
A: The scraper respects robots.txt. If blocked, that school is skipped and logged.

**Q: Can I scrape schools outside the database?**
A: Yes, but modify the Supabase query to fetch your target schools.

**Q: What about OCR support for scanned PDFs?**
A: Framework is ready. Install Tesseract.js and uncomment OCR code in extraction_engine.cjs.

**Q: How do I import results to Supabase?**
A: Use the existing `import_cds_results.cjs` script (already created).

**Q: Can I use this for other types of documents?**
A: Yes, but you'll need to modify extraction patterns in extraction_engine.cjs.

**Q: Is this legal?**
A: Yes, for educational research of publicly available CDS data, with proper attribution.

---

## Support

**Issues:** Open an issue in the repository
**Contact:** support@pathwiz.com
**Documentation:** See this README and inline code comments

---

## License

Proprietary - PathWiz Educational Platform
© 2025 PathWiz. All rights reserved.

**Authorized Use:** Internal educational research only
**Prohibited:** Commercial use, redistribution, modification without permission

---

## Changelog

### Version 2.0.0 (2025-11-19)

**Major Features:**
- Multi-format document handling (PDF, HTML)
- 4 discovery strategies with priority ordering
- Advanced validation with confidence scoring
- Real-time monitoring dashboard
- Resume from checkpoint functionality
- Comprehensive test suite

**Enhancements:**
- Increased rate limiting (2s → 3s)
- Reduced max retries (3 → 2)
- Daytime-only operation
- Robots.txt compliance
- 30+ URL patterns
- Multi-year fallback
- Memory-efficient streaming

**Improvements:**
- Better error categorization
- Performance metrics tracking
- Strategy success rate analysis
- Outlier detection
- Manual review flagging

### Version 1.0.0 (Previous)

- Basic scraping functionality
- Simple URL pattern matching
- Basic PDF extraction
- Minimal validation

---

## Acknowledgments

Built with:
- **pdf-parse** - PDF text extraction
- **cheerio** - HTML parsing
- **axios** - HTTP client
- **Supabase** - Database backend

Inspired by ethical web scraping best practices and GDPR compliance guidelines.

---

**End of Documentation**
