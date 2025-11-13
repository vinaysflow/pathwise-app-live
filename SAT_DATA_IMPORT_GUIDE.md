# SAT/ACT Data Import Guide

This guide explains how to import SAT/ACT test score data into the PathWiz database.

## Current Status

- ✅ **ACT Data**: 75.2% coverage (285/379 schools)
- ❌ **SAT Data**: 0% coverage - needs to be imported
- ❌ **GPA Data**: 0% coverage - not available in most sources

## Data Sources

### Option 1: IPEDS (Recommended) - Official Federal Data

**Pros:**
- Official government data from National Center for Education Statistics
- Comprehensive coverage of all US colleges
- Includes SAT/ACT 25th and 75th percentiles
- Free and legally usable

**Download Instructions:**

1. Visit IPEDS Data Center: https://nces.ed.gov/ipeds/use-the-data
2. Click "Complete Data Files"
3. Select year: **2023** (most recent with complete data)
4. Find and download: **"Admissions and Test Scores" (ADM2023.zip)**
5. Extract the ZIP file - you'll get:
   - `adm2023.csv` - Main data file
   - `adm2023_dict.csv` - Data dictionary with field definitions
   - `adm2023_rv.csv` - Revised values (if any)

**Key Fields in IPEDS:**
- `UNITID` - College identifier (maps to our `college_scorecard_id`)
- `SATMT25` - SAT Math 25th percentile
- `SATMT75` - SAT Math 75th percentile
- `SATVR25` - SAT Verbal/Reading 25th percentile
- `SATVR75` - SAT Verbal/Reading 75th percentile
- `ACTCM25` - ACT Composite 25th percentile
- `ACTCM75` - ACT Composite 75th percentile

**Usage:**
```bash
# After downloading adm2023.csv to the project root:
node scripts/importIPEDSData.cjs adm2023.csv
```

### Option 2: Common Data Set (CDS) - Individual College Data

**Pros:**
- Most accurate data directly from colleges
- Includes additional context about test-optional policies
- Often more recent than IPEDS

**Cons:**
- No bulk download - must scrape individual college websites
- Labor intensive - ~379 schools to process
- Inconsistent availability (not all schools publish CDS)

**Usage:**
```bash
# Scrape CDS data for schools in database:
node scripts/scrapeCDSData.cjs

# This will:
# 1. Try to find CDS PDF/webpage for each school
# 2. Extract SAT/ACT scores from Section C9-C12
# 3. Update database with found data
# 4. Generate report of missing schools
```

### Option 3: Hybrid Approach (Best Results)

1. Start with IPEDS for bulk coverage (~90% of schools)
2. Use CDS scraper to fill gaps and update highly-selective schools
3. Manually verify top 50 schools

## Database Schema

Our database uses these field names (already configured in SchoolService.ts):

```typescript
sat_25th_math: number | null      // SAT Math 25th percentile (200-800)
sat_75th_math: number | null      // SAT Math 75th percentile (200-800)
sat_25th_reading: number | null   // SAT Reading 25th percentile (200-800)
sat_75th_reading: number | null   // SAT Reading 75th percentile (200-800)
act_25th: number | null           // ACT Composite 25th percentile (1-36)
act_75th: number | null           // ACT Composite 75th percentile (1-36)
gpa_25: number | null             // GPA 25th percentile (0-4.0)
gpa_75: number | null             // GPA 75th percentile (0-4.0)
```

## Import Scripts

### 1. IPEDS Importer
Location: `scripts/importIPEDSData.cjs`

Reads IPEDS CSV and updates database with SAT/ACT scores.

### 2. CDS Scraper
Location: `scripts/scrapeCDSData.cjs`

Web scraper that finds and extracts SAT/ACT data from Common Data Set documents.

### 3. Data Verification
Location: `scripts/verifyTestScoreData.cjs`

Checks data quality and generates coverage report.

## Estimated Time

- **IPEDS Import**: 5-10 minutes (after download)
- **CDS Scraping**: 2-4 hours (automated, but slow due to rate limiting)
- **Manual Verification**: 1 hour (for top schools)

## Next Steps

1. Download IPEDS ADM2023.zip file
2. Run IPEDS importer: `node scripts/importIPEDSData.cjs adm2023.csv`
3. Run data verification: `node scripts/verifyTestScoreData.cjs`
4. If needed, run CDS scraper for gaps: `node scripts/scrapeCDSData.cjs`
5. Rerun tests to verify MIT scoring improves
