# CDS Extraction Master Plan

**Date**: 2025-11-19
**Status**: 🎯 READY TO EXECUTE

---

## The Real Problem

We have **6,429 schools** in College Scorecard data (IPEDS-based) that should be in our database, but we only have **379 schools** with invalid data values (0.5% acceptance rate, NaN for SAT).

**Root Cause**: College Scorecard data was never imported into the production database.

---

## Two-Track Strategy

### Track 1: Import College Scorecard Data (PRIORITY 1)
**Impact**: Gets us from 379 → 6,429 schools with **high-quality, validated data** from IPEDS
**Time**: ~1-2 hours
**Success Rate**: ~80-90% data coverage (what College Scorecard provides)

### Track 2: Improve CDS PDF Extraction (PRIORITY 2)
**Impact**: Enriches data for schools where College Scorecard is incomplete
**Time**: ~4-6 hours
**Success Rate**: Target 50%+ (from current 5%)

---

## Track 1: College Scorecard Import (DO THIS FIRST)

### Phase 1A: Analyze Scorecard Data Structure
**File**: `/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv`
**Schools**: 6,429 (including header)

**Key Columns**:
- `INSTNM` - Institution name
- `ADM_RATE` - Admission rate (acceptance rate as decimal)
- `SATVR25`, `SATVR75` - SAT Verbal 25th/75th percentile
- `SATMT25`, `SATMT75` - SAT Math 25th/75th percentile
- `SAT_AVG` - Average SAT score
- `ACTCM25`, `ACTCM75` - ACT Composite 25th/75th percentile
- `UGDS` - Undergraduate enrollment
- `TUITIONFEE_IN`, `TUITIONFEE_OUT` - In-state/Out-of-state tuition
- `CITY`, `STABBR` - Location
- `CONTROL` - Public/Private/For-profit

**Tasks**:
1. ✅ Identify relevant columns for our schema
2. Create mapping script: Scorecard → Our Database
3. Handle data type conversions (SAT scores, percentages)
4. Filter for 4-year degree-granting institutions

### Phase 1B: Import Scorecard Data
**Script**: `scripts/importCollegeScorecard.cjs`

**Steps**:
1. Parse CSV (6,429 schools)
2. Filter for 4-year institutions (~3,000-4,000 schools)
3. Map columns to our schema:
   ```javascript
   {
     name: row.INSTNM,
     acceptance_rate: parseFloat(row.ADM_RATE) * 100, // Convert to percentage
     sat_25th: calculateSATComposite(row.SATVR25, row.SATMT25),
     sat_75th: calculateSATComposite(row.SATVR75, row.SATMT75),
     act_25th: parseInt(row.ACTCM25),
     act_75th: parseInt(row.ACTCM75),
     total_enrollment: parseInt(row.UGDS),
     city: row.CITY,
     state: row.STABBR,
     school_type: mapControlToType(row.CONTROL)
   }
   ```
4. Upsert to Supabase (insert new, update existing by UNITID match)
5. Validate imported data (sanity checks)

**Expected Outcome**:
- Database grows from 379 → ~3,500-4,000 schools
- Data coverage: ~80-90% for key fields
- Data quality: Validated by U.S. Department of Education

---

## Track 2: Classify CDS PDF Formats

### Phase 2A: Systematic PDF Format Classification
**Goal**: Analyze the 272 failed PDFs to identify format patterns

**Current Formats Identified**:
- **Format A**: Space-separated table (Yale, Brown) - **Working ✅**
- **Format B**: Concatenated columns (UNC) - **Working ✅**
- **Format C**: Alternative labeled format - **Partial ✅**

**Classification Script**: `scripts/classifyPDFFormats.cjs`

**Process**:
1. Download all 287 PDFs (we have URLs from previous scrape)
2. Extract text from each PDF
3. For each PDF, test which pattern matches:
   - Pattern A: `SAT\s+(?:Composite|Evidence|Total)[\s\S]{0,50}?(\d{3,4})\s+(\d{3,4})?\s+(\d{3,4})`
   - Pattern B: `(\d{12})` (concatenated)
   - Pattern C: `SAT.*?25th.*?(\d{3,4})`
   - Pattern D: ??? (discover from failures)
   - Pattern E: ??? (discover from failures)
4. Group PDFs by detected format
5. Manually review 3-5 samples from each unmatched group
6. Define new patterns for each group

**Output**:
```javascript
{
  "formatA_spaced_table": ["Yale", "Brown", ...],    // 15 schools
  "formatB_concatenated": ["UNC", ...],              // 5 schools
  "formatC_labeled": ["Harvard", ...],               // 10 schools
  "formatD_???": ["School1", ...],                   // ??? schools
  "formatE_???": ["School2", ...],                   // ??? schools
  "unclassified": ["School3", ...]                   // ??? schools
}
```

### Phase 2B: Build Format-Specific Extractors
**File**: `scripts/data-import/scrapers/cdsScraper.cjs:225-492`

**Current Implementation**: 3 fallback strategies (all in one method)
**New Implementation**: Format-specific extractor classes

```javascript
class CDSExtractorFactory {
  static detectFormat(pdfText) {
    // Test each format's signature
    if (this.isFormatA(pdfText)) return 'formatA';
    if (this.isFormatB(pdfText)) return 'formatB';
    // ...
  }

  static createExtractor(format) {
    switch(format) {
      case 'formatA': return new SpacedTableExtractor();
      case 'formatB': return new ConcatenatedExtractor();
      // ...
    }
  }
}

class SpacedTableExtractor extends CDSExtractor {
  extractAdmissionRate(text) { /* Format A specific logic */ }
  extractSATScores(text) { /* Format A specific logic */ }
  extractACTScores(text) { /* Format A specific logic */ }
}

class ConcatenatedExtractor extends CDSExtractor {
  extractSATScores(text) {
    // Handle "140014701530" → 1400, 1470, 1530
  }
}
```

**Benefits**:
- Cleaner code (one class per format)
- Easier to add new formats
- Better testability
- Higher success rate

### Phase 2C: Re-run Extraction with Format-Specific Extractors
**Script**: `scripts/rerun_cds_extraction_v2.cjs`

**Process**:
1. Load 287 CDS URLs from previous scrape
2. For each PDF:
   - Download and parse
   - Detect format using CDSExtractorFactory
   - Use format-specific extractor
   - Extract data with high confidence
3. Report statistics by format

**Expected Outcome**:
- Success rate: 50-70% (from current 5%)
- Format breakdown showing which formats work best
- Identified PDFs that still need manual review

---

## Expected Final State

### After Track 1 (College Scorecard Import):
```
Database Schools: 3,500-4,000
Data Coverage:
  ✅ Acceptance Rate: ~85%
  ✅ SAT Scores: ~75%
  ✅ ACT Scores: ~70%
  ✅ Enrollment: ~90%
  ✅ Location: ~100%
  ✅ School Type: ~100%
```

### After Track 2 (Improved CDS Extraction):
```
CDS Enhancement (overlaid on Scorecard data):
  ✅ Additional 100-150 schools with CDS data
  ✅ More precise admission stats (CDS is more current)
  ✅ Validation of Scorecard data
  ✅ Enrichment for schools with incomplete Scorecard data
```

### Combined Result:
```
Total Schools: ~3,500-4,000 (from 379)
Data Quality: High (validated government data)
Coverage: 80-90% (much better than current 5%)
User Experience: ✅ Complete school matching
```

---

## Execution Order

1. **FIRST**: Import College Scorecard data (Track 1)
   - This immediately fixes the "only 379 schools" problem
   - Provides baseline data for all schools
   - Takes ~1-2 hours

2. **SECOND**: Classify PDF formats (Track 2A)
   - Analyze the 272 failed extractions
   - Identify 5-10 distinct format patterns
   - Takes ~2-3 hours

3. **THIRD**: Build format-specific extractors (Track 2B)
   - Implement one class per format
   - Test on format samples
   - Takes ~1-2 hours

4. **FOURTH**: Re-run CDS extraction (Track 2C)
   - Use new extractors on all 287 PDFs
   - Achieve 50-70% success rate
   - Takes ~30 minutes

---

## Why This Approach?

### College Scorecard FIRST:
- ✅ Immediate impact: 379 → 3,500+ schools
- ✅ High-quality validated data (U.S. Dept of Education)
- ✅ No PDF parsing complexity
- ✅ Solves the "where are the 6K schools" question

### CDS PDF Extraction SECOND:
- ✅ Enrichment layer on top of Scorecard
- ✅ More current data (CDS published annually)
- ✅ Validation of Scorecard data
- ✅ Format-specific approach = higher success rate

### Combined Strategy:
- ✅ Best of both worlds: broad coverage + precision data
- ✅ Fallback: If CDS fails, we still have Scorecard
- ✅ Confidence: Multiple data sources validate each other

---

## Next Steps

**Ready to execute Track 1?**
1. Create `scripts/importCollegeScorecard.cjs`
2. Parse and import 6,429 schools
3. Validate data quality
4. See database grow from 379 → 3,500+ schools

**Or prefer Track 2 first?**
1. Create `scripts/classifyPDFFormats.cjs`
2. Analyze 272 failed PDFs
3. Identify distinct format patterns
4. Build format-specific extractors

**Your call!** Which track should we execute first?
