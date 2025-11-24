# Production CDS Scraper - Quick Start Guide

## 5-Minute Setup & Launch

### Step 1: Test the System (2 minutes)

```bash
# Run comprehensive tests
node scripts/test_production_cds_scraper.cjs
```

✅ **Expected:** All tests pass (or minimal failures)

### Step 2: Start the Scraper (30 seconds)

```bash
# Start production scraping
node scripts/production_cds_scraper.cjs
```

✅ **What happens:**
- Connects to Supabase
- Fetches 634 schools missing acceptance_rate
- Begins scraping with ethical rate limiting
- Saves checkpoints every 5 schools

### Step 3: Monitor Progress (30 seconds)

Open a **second terminal** and run:

```bash
# Start real-time dashboard
node scripts/monitor_cds_scraper.cjs
```

✅ **You'll see:**
- Live progress bar
- Success/failure rates
- Data quality metrics
- Recent extractions
- ETA to completion

### Step 4: Wait & Review (24-36 hours)

The scraper runs automatically:
- ⏰ **9 AM - 5 PM only** (daytime restriction)
- ⏱️ **3 seconds** between requests (ethical rate limit)
- 💾 **Auto-saves** every 5 schools
- 🔄 **Resumes** automatically if interrupted

---

## Resume After Interruption

If the scraper stops (Ctrl+C, crash, etc.):

```bash
# Resume from last checkpoint
node scripts/resume_cds_scraper.cjs
```

✅ **What happens:**
- Loads latest checkpoint
- Identifies remaining schools
- Continues seamlessly

---

## Check Results

After completion:

```bash
# View main results
cat scripts/scraped_data/cds_results.json

# View statistics
cat scripts/scraped_data/production_stats_*.json

# View errors
cat scripts/scraped_data/production_errors_*.json
```

---

## Import to Database

```bash
# Import results to Supabase
node scripts/import_cds_results.cjs
```

✅ **Updates:** acceptance_rate, SAT, ACT, GPA for all successful extractions

---

## Troubleshooting

**Scraper not starting?**
```bash
# Check environment variables
cat .env | grep SUPABASE

# Test Supabase connection
node scripts/test_production_cds_scraper.cjs
```

**Low success rate?**
```bash
# Check monitoring dashboard
node scripts/monitor_cds_scraper.cjs

# Review errors
cat scripts/scraped_data/production_errors_*.json | grep "reason"
```

**Need to stop scraping?**
- Press `Ctrl+C` (safe - checkpoint auto-saves)
- Resume later with `node scripts/resume_cds_scraper.cjs`

---

## Expected Results

**Processing Time:** 24-36 hours
**Success Rate:** 70-85%
**Final Coverage:** 88-93% of schools with acceptance_rate
**Confidence:** 75-80% extractions have high confidence (80+)

---

## Key Commands Reference

| Command | Purpose |
|---------|---------|
| `test_production_cds_scraper.cjs` | Run tests |
| `production_cds_scraper.cjs` | Start scraping |
| `monitor_cds_scraper.cjs` | Monitor progress |
| `resume_cds_scraper.cjs` | Resume from checkpoint |
| `import_cds_results.cjs` | Import to database |

---

## Need Help?

📖 **Full Documentation:** `PRODUCTION_CDS_SCRAPER_README.md`
📧 **Support:** support@pathwiz.com

---

**Ready?** Run the first command and you're off! 🚀
