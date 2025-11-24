# CDS Scraper - Quick Start Guide

## What This Does

Automatically scrapes Common Data Set (CDS) PDFs from 634+ colleges to extract:
- **Acceptance rates** (primary goal)
- SAT/ACT score ranges (bonus data)
- Applicant/admitted numbers

## Current Situation

```
Total schools in database: 2,196
Missing acceptance_rate: 634 (28.9%)
With website URL: 0 (needs investigation)
```

**Important Note**: The test shows 0 schools have website URLs, which suggests:
1. The `website` column might be named differently in the database
2. Websites might be in a different table or format
3. This needs to be addressed before running the full scraper

## Files Created

1. **`scrape_cds_data.cjs`** - Main scraper (production-ready)
2. **`import_cds_results.cjs`** - Import results to Supabase
3. **`test_cds_scraper.cjs`** - Test suite to verify setup
4. **`CDS_SCRAPER_README.md`** - Comprehensive documentation

## Pre-Flight Checklist

Before running the scraper, verify:

### ✅ Environment Setup
```bash
# Check dependencies
npm list @supabase/supabase-js axios cheerio pdf-parse

# Check environment variables
node -e "require('dotenv').config(); console.log('Supabase URL:', process.env.VITE_SUPABASE_URL ? '✓' : '✗'); console.log('Supabase Key:', process.env.VITE_SUPABASE_ANON_KEY ? '✓' : '✗');"
```

### ⚠️ Website URL Issue
The test revealed that schools missing acceptance_rate don't have website URLs. You need to:

```bash
# Check if website data exists
node -e "require('dotenv').config(); const { createClient } = require('@supabase/supabase-js'); const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY); supabase.from('schools').select('id, name, website').is('acceptance_rate', null).not('website', 'is', null).limit(10).then(r => console.log(r.data));"
```

**Options to fix:**
1. Import website URLs from another source (IPEDS, College Scorecard)
2. Modify scraper to use school name + Google search only
3. Focus on schools that do have website URLs first

### 📊 Database Schema Check
```bash
# Verify column names
node -e "require('dotenv').config(); const { createClient } = require('@supabase/supabase-js'); const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY); supabase.from('schools').select('*').limit(1).then(r => console.log('Available columns:', Object.keys(r.data[0])));"
```

## How to Run

### Step 1: Test Setup (REQUIRED)
```bash
node scripts/test_cds_scraper.cjs
```

Expected output:
```
✅ supabase          - Connection works
✅ missingData       - Found schools to scrape
✅ extraction        - Data patterns work
✅ outputDir         - Output directory ready
```

The PDF test may fail (URLs change), but that's okay.

### Step 2: Fix Website URL Issue

**Option A: Import from College Scorecard**
```bash
# Use existing import script or create new one
node scripts/importCollegeScorecard.cjs
```

**Option B: Modify Scraper (Quick Fix)**
Edit `scrape_cds_data.cjs` and change the query to skip website requirement:
```javascript
// BEFORE:
.is('acceptance_rate', null)
.not('website', 'is', null)

// AFTER (less effective but will work):
.is('acceptance_rate', null)
// Remove website filter - will use Google search only
```

**Option C: Test with Schools That Have Websites**
```bash
# Run on schools that already have acceptance_rate to test
# Modify the query to: .not('acceptance_rate', 'is', null)
```

### Step 3: Run Scraper (Small Test First)

**Test with 10 schools:**
```bash
# Edit scrape_cds_data.cjs
# Line ~940: Change MAX_SCHOOLS_PER_RUN from null to 10
```

```javascript
MAX_SCHOOLS_PER_RUN: 10,  // Test with 10 schools first
```

Then run:
```bash
node scripts/scrape_cds_data.cjs
```

Monitor the output. You should see:
- Schools being processed
- PDF discovery attempts
- Data extraction results
- Checkpoints every 10 schools

**If test works well, run full scrape:**
```bash
# Change MAX_SCHOOLS_PER_RUN back to null
MAX_SCHOOLS_PER_RUN: null,  // Process all schools
```

### Step 4: Review Results
```bash
# View statistics
cat scripts/scraped_data/cds_stats_*.json | jq .

# View successful extractions
cat scripts/scraped_data/cds_results.json | jq '. | length'

# View errors
cat scripts/scraped_data/cds_errors_*.json | jq '. | group_by(.reason) | map({reason: .[0].reason, count: length})'
```

### Step 5: Import to Database

**Always dry-run first:**
```bash
node scripts/import_cds_results.cjs
```

Review the output carefully. Check:
- Number of records to update
- Sample data looks correct
- No validation errors

**Apply changes:**
```bash
node scripts/import_cds_results.cjs --apply
```

**Verify in database:**
```bash
node -e "require('dotenv').config(); const { createClient } = require('@supabase/supabase-js'); const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY); supabase.from('schools').select('name, acceptance_rate, sat_25, sat_75').not('acceptance_rate', 'is', null).order('last_updated', {ascending: false}).limit(10).then(r => console.log(r.data));"
```

## Troubleshooting

### Issue: "0 schools with website"

This is the current blocker. Solutions:

1. **Import website URLs first:**
   ```bash
   # Check if College Scorecard has URLs
   node scripts/analyze_scorecard_coverage.cjs
   ```

2. **Use Google search only mode:**
   - Modify scraper to skip direct URL attempts
   - Rely on Google search: `"{school name}" common data set 2024 filetype:pdf`
   - Much slower but works without website URLs

3. **Manual website enrichment:**
   - Export list of schools to CSV
   - Use a website lookup service (Clearbit, Wikipedia, etc.)
   - Import back to database

### Issue: Low success rate

**Expected rates:**
- With website URLs: 60-75%
- Google search only: 30-50%
- Top 200 schools: 80-90%

**If below expected:**
- Review `cds_errors_*.json` for patterns
- Check if URLs are correct
- Adjust URL patterns in scraper
- Some schools genuinely don't publish CDS

### Issue: Extraction returns null

**Check:**
1. Is PDF actually a CDS? (Some schools call other docs "CDS")
2. Is PDF scanned vs. digital? (Scanned needs OCR)
3. Is format non-standard?

**Fix:**
- Review sample PDFs manually
- Adjust regex patterns
- Add format-specific handling

## Performance Estimates

### With Website URLs (Ideal)
- **200 schools**: 20-30 minutes
- **634 schools**: 60-90 minutes
- **Success rate**: 60-75% = 380-475 schools

### Without Website URLs (Google Only)
- **200 schools**: 40-60 minutes
- **634 schools**: 2-3 hours
- **Success rate**: 30-50% = 190-315 schools

### Rate Limits
- Direct URL: 2 seconds per request
- Google search: 5 seconds per request
- Be conservative to avoid blocking

## Next Steps After Success

1. **Validation**
   - Cross-check against IPEDS data
   - Verify outliers (acceptance rates < 5% or > 95%)
   - Check against published rankings

2. **Gap Filling**
   - Manual research for high-priority schools
   - Try alternative sources (PrepScholar, Niche, etc.)
   - Contact schools directly for official data

3. **Ongoing Maintenance**
   - Schedule annual CDS scraping (August-September)
   - Monitor for data drift
   - Update URL patterns as schools change websites

## Support Resources

- **Full Documentation**: `CDS_SCRAPER_README.md`
- **Test Suite**: `test_cds_scraper.cjs`
- **Output Files**: `scraped_data/cds_*.json`

## Important Notes

### Legal/Ethical
- ✅ Admissions statistics are public domain
- ✅ Fair use for educational research
- ✅ Respects robots.txt and rate limits
- ⚠️ Google search scraping is gray area (use sparingly)

### Data Quality
- CDS is most authoritative source for admission stats
- Data is self-reported by schools (generally accurate)
- Some schools round percentages
- Always validate against multiple sources when possible

### Limitations
- Not all schools publish CDS publicly
- Some use non-standard formats
- Scanned PDFs may fail extraction
- Historical data may not be available

## Ready to Start?

1. ✅ Run test suite: `node scripts/test_cds_scraper.cjs`
2. ⚠️ Fix website URL issue (see above)
3. ✅ Test with 10 schools first
4. ✅ Run full scrape
5. ✅ Review and import results

**Good luck!** 🚀
