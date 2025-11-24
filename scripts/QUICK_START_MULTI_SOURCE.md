# Quick Start Guide - Multi-Source GPA Scraper

## TL;DR - Get Started in 5 Minutes

### 1. Prerequisites Check

```bash
cd /Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts
node --version  # Must be v14+
```

### 2. Verify Dependencies

```bash
# Check if axios and cheerio are installed
npm list axios cheerio

# If missing, install:
npm install axios cheerio
```

### 3. Test with Sample Schools

Create a test file with 5 schools:

```bash
cat > test_schools.json << 'EOF'
[
  {
    "id": "school-test-1",
    "name": "Stanford University",
    "state_code": "CA"
  },
  {
    "id": "school-test-2",
    "name": "Harvard University",
    "state_code": "MA"
  },
  {
    "id": "school-test-3",
    "name": "MIT",
    "state_code": "MA"
  },
  {
    "id": "school-test-4",
    "name": "University of California Berkeley",
    "state_code": "CA"
  },
  {
    "id": "school-test-5",
    "name": "Yale University",
    "state_code": "CT"
  }
]
EOF
```

### 4. Modify Scraper for Test

Edit `option_b_multi_source_scraper.cjs`, line 441:

```javascript
// Change from:
const schoolsPath = '/Users/.../schools_to_scrape.json';

// To:
const schoolsPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/test_schools.json';
```

### 5. Run Test

```bash
node option_b_multi_source_scraper.cjs
```

### 6. Check Results

```bash
# View results
ls -lh scraped_data/

# Check tier 1 results
cat scraped_data/tier_1_verified_*.json | head -50

# Check statistics
cat scraped_data/stats_*.json
```

## Expected Output

```
🚀 OPTION B: MULTI-SOURCE GPA SCRAPER
======================================================================
Sources: Niche → Google → Reddit → Estimation
Workers: 3 concurrent
Rate Limit: 3000ms between requests
Checkpoint: Every 25 schools
======================================================================

📚 Loaded 5 schools to process

[1/5] Stanford University
    → Niche.com...
    ✓ Niche: 3.9 - 4.0
  ✓ SUCCESS [tier_1_verified] high confidence

[2/5] Harvard University
    → Niche.com...
    ✓ Niche: 3.88 - 4.0
  ✓ SUCCESS [tier_1_verified] high confidence

[3/5] MIT
    → Niche.com...
    ✗ Niche error: 404
    → Google Search...
    ✓ Google: 3.85 - 3.98 (3 mentions)
  ✓ SUCCESS [tier_2_web_research] medium confidence

[4/5] University of California Berkeley
    → Niche.com...
    ✓ Niche: 3.7 - 3.95
  ✓ SUCCESS [tier_1_verified] high confidence

[5/5] Yale University
    → Niche.com...
    ✓ Niche: 3.9 - 4.0
  ✓ SUCCESS [tier_1_verified] high confidence

======================================================================
📊 FINAL RESULTS - MULTI-SOURCE GPA SCRAPER
======================================================================
Total Schools: 5
Processed: 5
Success Rate: 100.0%

📦 QUALITY BUCKETS:
  Tier 1 (Verified):      4 (80.0%)
  Tier 2 (Web Research):  1 (20.0%)
  Tier 3 (Estimated):     0 (0.0%)
  Tier 4 (No Data):       0 (0.0%)

🔍 SOURCES:
  Niche:     4
  Google:    1
  Reddit:    0
  Estimated: 0

🎯 CONFIDENCE:
  High:   4
  Medium: 1
  Low:    0

✅ SCRAPING COMPLETE!
```

## Full Production Run

### 1. Prepare Full Input File

```bash
# Use the actual schools_to_scrape.json
ls -lh schools_to_scrape.json
```

### 2. Revert Scraper Path

Edit `option_b_multi_source_scraper.cjs`, line 441:

```javascript
const schoolsPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/schools_to_scrape.json';
```

### 3. Run Full Scraper

```bash
# Run in background with logging
nohup node option_b_multi_source_scraper.cjs > scraper.log 2>&1 &

# Monitor progress
tail -f scraper.log

# Or run in foreground
node option_b_multi_source_scraper.cjs
```

### 4. Monitor Progress

```bash
# Check how many processed
grep "^\[" scraper.log | wc -l

# Check success rate
grep "SUCCESS" scraper.log | wc -l

# Watch checkpoints
ls -lt scraped_data/checkpoint_*.json
```

### 5. Handle Interruption

If you need to stop (Ctrl+C):

```bash
# Scraper will save current progress automatically
# Check latest checkpoint
cat scraped_data/checkpoint_*.json | jq '.stats'

# Extract successfully scraped school IDs
cat scraped_data/checkpoint_*.json | jq -r '.results[].school_id' > scraped_ids.txt

# Remove from input file (using Python)
python3 << 'EOF'
import json

# Load original schools
with open('schools_to_scrape.json') as f:
    schools = json.load(f)

# Load scraped IDs
with open('scraped_ids.txt') as f:
    scraped = set(f.read().strip().split('\n'))

# Filter remaining
remaining = [s for s in schools if s['id'] not in scraped]

# Save remaining
with open('schools_remaining.json', 'w') as f:
    json.dump(remaining, f, indent=2)

print(f"Remaining: {len(remaining)} schools")
EOF

# Resume with remaining schools
# (Update scraper to use schools_remaining.json)
```

## Common Issues & Quick Fixes

### Issue: Module not found

```bash
Error: Cannot find module 'axios'
```

**Fix:**
```bash
cd /Users/vinaytripathi/Documents/MyPathWiz/pathwise-app
npm install axios cheerio
```

### Issue: Permission denied

```bash
Error: EACCES: permission denied, mkdir 'scraped_data'
```

**Fix:**
```bash
chmod +w /Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts
mkdir scraped_data
```

### Issue: Rate limited by website

```bash
✗ Niche error: Request failed with status code 429
```

**Fix:**

Edit scraper config:
```javascript
RATE_LIMIT_MS: 5000,  // Increase to 5 seconds
```

### Issue: No Reddit data

```bash
[10/50] All schools show: ✗ Reddit: Insufficient data
```

**Fix:**

This is normal. Reddit data is sparse. The scraper will:
1. Try Niche first (usually succeeds)
2. Fall back to Google if needed
3. Reddit is a bonus source

Don't worry if Reddit finds nothing - it's a supplementary source.

## Output Files Cheat Sheet

```bash
# All results combined
cat scraped_data/multi_source_gpa_*.json

# Best quality (Niche.com only)
cat scraped_data/tier_1_verified_*.json

# Web research (Google + Reddit)
cat scraped_data/tier_2_web_research_*.json

# Estimated data (lowest quality)
cat scraped_data/tier_3_estimated_*.json

# Failed schools
cat scraped_data/errors_*.json

# Statistics summary
cat scraped_data/stats_*.json

# Checkpoints (during run)
cat scraped_data/checkpoint_*.json
```

## Quality Filtering

### Get High-Confidence Results Only

```bash
# Using jq to filter
cat scraped_data/multi_source_gpa_*.json | \
  jq '.[] | select(.confidence == "high")'
```

### Get Niche + Reddit Only

```bash
cat scraped_data/multi_source_gpa_*.json | \
  jq '.[] | select(.source == "niche" or .source == "reddit_aggregated")'
```

### Count by Source

```bash
cat scraped_data/multi_source_gpa_*.json | \
  jq -r '.[].source' | sort | uniq -c
```

## Performance Tips

### Speed Up Scraping

1. **Increase concurrent workers** (if rate limits allow):
   ```javascript
   CONCURRENT_WORKERS: 5,
   RATE_LIMIT_MS: 2000,
   ```

2. **Skip low-priority sources** (disable Google/Reddit):
   ```javascript
   const sources = [
     { name: 'Niche', func: scrapeNiche, tier: 1 },
     // Comment out others
   ];
   ```

3. **Use smaller chunks** for testing:
   ```bash
   head -50 schools_to_scrape.json > schools_batch1.json
   ```

### Reduce Rate Limiting

If you keep getting blocked:

```javascript
RATE_LIMIT_MS: 5000,      // Slower but safer
TIMEOUT_MS: 20000,        // More patient
MAX_RETRIES: 5,           // More persistent
```

## Next Steps

1. **Review results** in `tier_1_verified_*.json`
2. **Spot check** 10-20 schools manually
3. **Import to database** using provided script
4. **Archive results** for future reference

## Time Estimates

- **100 schools**: ~5-7 minutes
- **500 schools**: ~25-35 minutes
- **1000 schools**: ~50-70 minutes

With 3-second rate limiting per school.

## Success Criteria

Good run = 80%+ success rate with:
- 30%+ Tier 1 (Niche)
- 30%+ Tier 2 (Google/Reddit)
- <20% Tier 3 (Estimated)
- <10% Tier 4 (No data)

## Done!

You now have a production-ready multi-source GPA scraper. Run it, verify results, and integrate with your database.

For detailed documentation, see: `MULTI_SOURCE_SCRAPER_README.md`
