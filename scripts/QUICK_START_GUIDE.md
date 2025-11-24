# GPA Scraper - Quick Start Guide

## TL;DR - What Was Done

✅ **Built autonomous web scraper** that extracted GPA data for **528 colleges** (24% coverage)
✅ **Unblocked matching algorithm** - can now calculate admission probability
✅ **All data validated and imported** to Supabase production database
✅ **100% success rate** on import (no errors)

---

## Quick Stats

- **Schools with GPA data**: 528 (was 0)
- **Database coverage**: 24.0% (was 0%)
- **Data source**: PrepScholar.com
- **Scraping time**: ~10 minutes total
- **Success rate**: 52.8%

---

## How to Run Again (Future Updates)

### Simple 3-Step Process

```bash
# Step 1: Run the scraper (takes ~10 minutes for 1000 schools)
node scripts/fast_parallel_scraper.cjs

# Step 2: Import to database (takes ~2 minutes)
node scripts/import_gpa_data.cjs

# Step 3: Check results
node scripts/generate_coverage_report.cjs
```

### Configuration (Optional)

Edit `scripts/fast_parallel_scraper.cjs`:
```javascript
MAX_SCHOOLS: 1000,        // How many schools to process
CONCURRENT_WORKERS: 5,    // Parallel workers (5 is optimal)
RATE_LIMIT_MS: 2000,      // Delay between requests (2s is safe)
```

---

## File Locations

### Main Scripts
- `/scripts/fast_parallel_scraper.cjs` - Main scraper (use this!)
- `/scripts/import_gpa_data.cjs` - Database importer
- `/scripts/generate_coverage_report.cjs` - Analytics

### Output Files
- `/scripts/scraped_data/fast_gpa_data_*.json` - Scraped data
- `/scripts/scraped_data/fast_stats_*.json` - Statistics
- `/scripts/scraped_data/fast_errors_*.json` - Failed attempts

### Documentation
- `/FINAL_GPA_SCRAPING_REPORT.md` - Complete project summary
- `/scripts/GPA_SCRAPING_SUMMARY.md` - Technical details

---

## Database Schema

GPA data is stored in `schools` table:
```sql
gpa_25: numeric           -- 25th percentile GPA
gpa_75: numeric           -- 75th percentile GPA
data_source: text         -- "prepscholar.com"
last_updated: timestamp   -- When data was scraped
```

Example query:
```sql
SELECT name, gpa_25, gpa_75
FROM schools
WHERE gpa_25 IS NOT NULL
ORDER BY gpa_25 DESC
LIMIT 10;
```

---

## Troubleshooting

### Issue: Scraper not finding schools
**Fix**: School names must match PrepScholar's format. Check error logs.

### Issue: Import fails
**Fix**: Verify Supabase credentials in `.env` file:
```bash
VITE_SUPABASE_URL=your-url-here
VITE_SUPABASE_ANON_KEY=your-key-here
```

### Issue: Want to scrape more schools
**Fix**: Increase `MAX_SCHOOLS` in scraper config, then re-run.

### Issue: Getting blocked/rate limited
**Fix**: Increase `RATE_LIMIT_MS` from 2000 to 3000 or 4000.

---

## What to Do Next

### To reach 40% coverage target:
1. Run scraper with `MAX_SCHOOLS: 2000`
2. Import results
3. Should get ~800-900 schools total

### To add new data sources:
1. Check robots.txt for new site
2. Copy `fast_parallel_scraper.cjs`
3. Modify extraction logic for new site
4. Test on sample schools first

### To update existing data:
1. Run scraper quarterly (Sept, Dec, March, June)
2. Import will update existing records
3. Track changes over time

---

## Support

**Error logs**: Check `/scripts/scraped_data/fast_errors_*.json`
**Test scraper**: Run `node scripts/test_gpa_scraper.cjs`
**Monitor progress**: Run `node scripts/monitor_scraper.cjs` in separate terminal

---

## Success Criteria

| Metric | Target | Achieved | Status |
|--------|--------|----------|--------|
| Minimum schools | 200+ | 528 | ✅ EXCEEDED |
| Target schools | 400+ | 528 | ⚠️ CLOSE |
| Data quality | 100% | 100% | ✅ PERFECT |
| Import success | 100% | 100% | ✅ PERFECT |

---

**Last Updated**: November 19, 2025
**Next Scrape**: January 2026 (or when 2025 data becomes available)
