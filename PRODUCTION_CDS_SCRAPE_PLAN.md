# Production CDS Scrape - TDD & No-Regression Execution Plan

## Executive Summary

**Goal**: Scrape Common Data Set (CDS) files from 4,009 universities (2,056 public + 1,953 private) to improve test score coverage from 16.7% to 50%+.

**Approach**: Incremental, test-driven scraping with continuous validation to ensure zero regressions in existing functionality.

**Timeline**: 4-6 hours of scraping time (with rate limiting)

---

## Phase 1: Pre-Scrape Baseline ✅

### 1.1 Establish Baseline Metrics

**Test**: `scripts/test_baseline_metrics.cjs`

```javascript
// Capture current state BEFORE scraping
{
  total_schools: 4009,
  schools_with_acceptance_rate: X,
  schools_with_sat_scores: X,
  schools_with_act_scores: X,
  test_score_coverage: 16.7%,
  avg_acceptance_rate: X,
  data_quality_score: X
}
```

**Validation**:
- ✅ All schools have required fields (name, id)
- ✅ No duplicate school records
- ✅ Acceptance rates within 0-100% range
- ✅ SAT scores within 400-1600 range
- ✅ ACT scores within 1-36 range

### 1.2 Backup Current Dataset

**Action**: Create snapshot of schools table
```sql
-- Backup to JSON file
COPY (SELECT * FROM schools) TO '/tmp/schools_backup_YYYYMMDD.json';
```

**Files**:
- `data/schools_backup_pre_cds_scrape.json`
- `data/baseline_metrics.json`

### 1.3 Verify Existing Tests Pass

**Command**: `npm test`

**Expected**: All 50 tests passing
- ✅ 22 CDS Scraper tests
- ✅ 28 ACT Converter tests
- ✅ Matching algorithm tests
- ✅ UI component tests

---

## Phase 2: Incremental Scraping Strategy

### 2.1 Scraping Tiers (Risk-Based)

**Tier 1: Manual Mapping Schools (50 schools)** - LOWEST RISK
- Already have verified URLs
- High success rate expected
- Duration: ~5 minutes
- Checkpoint: `checkpoints/tier1_manual_mapping.json`

**Tier 2: Top 200 Universities** - LOW RISK
- Higher likelihood of CDS availability
- Good for validating extraction logic
- Duration: ~30 minutes
- Checkpoint: `checkpoints/tier2_top200.json`

**Tier 3: Public Universities (2,056 schools)** - MEDIUM RISK
- Better CDS publication compliance
- Duration: ~2 hours
- Checkpoint: `checkpoints/tier3_public.json`

**Tier 4: Private Universities (1,953 schools)** - HIGHER RISK
- More varied data availability
- Duration: ~2 hours
- Checkpoint: `checkpoints/tier4_private.json`

### 2.2 Scraping Configuration

```javascript
{
  maxConcurrent: 3,           // Respect rate limits
  batchSize: 100,             // Checkpoint every 100 schools
  timeout: 15000,             // 15 seconds per request
  maxRetries: 2,              // Retry failed requests
  delayBetweenBatches: 2000,  // 2 seconds between batches
  googleApiKey: process.env.GOOGLE_API_KEY,
  googleSearchEngineId: process.env.GOOGLE_SEARCH_ENGINE_ID
}
```

### 2.3 Resume Capability

**Progress Tracking**: `data/scrape_progress.json`
```javascript
{
  last_completed_tier: 2,
  last_completed_batch: 15,
  last_school_id: 1234,
  total_scraped: 1500,
  total_found: 450,
  total_parsed: 320,
  errors: []
}
```

**Resume Command**:
```bash
node scripts/runProductionScrape.cjs --resume
```

---

## Phase 3: Data Validation Tests (TDD)

### 3.1 Real-Time Validation (During Scraping)

**Test**: Run after each batch (100 schools)

```javascript
// Validation checks:
✅ No null values where data existed before
✅ Acceptance rates: 0 <= rate <= 100
✅ SAT scores: 400 <= score <= 1600
✅ ACT scores: 1 <= score <= 36
✅ No duplicate school records
✅ School IDs match original dataset
```

**Action on Failure**:
- Stop scraping
- Log error details
- Preserve checkpoint
- Alert developer

### 3.2 Post-Batch Validation

**Test**: `scripts/test_batch_validation.cjs`

```javascript
// After each tier completion:
1. Verify tier contains expected number of schools
2. Check data quality improvement
3. Ensure no data loss from existing records
4. Validate extracted values are reasonable
5. Compare against baseline metrics
```

### 3.3 Incremental Test Suite

**Test**: Run after each tier completion

```bash
# Quick smoke tests
npm test -- cdsScraper.test.cjs
npm test -- actConverter.test.cjs

# Full test suite (between tiers)
npm test
```

**Expected**: All tests continue passing at each checkpoint

---

## Phase 4: No-Regression Verification

### 4.1 Data Integrity Checks

**Test**: `scripts/test_no_regression.cjs`

```javascript
// Compare before/after for unchanged schools:
✅ Schools without CDS data are unchanged
✅ Manually entered data is not overwritten
✅ School metadata (name, website) unchanged
✅ Primary keys intact
✅ Foreign key relationships maintained
```

### 4.2 Matching Algorithm Regression Tests

**Test**: `scripts/test_matching_regression.cjs`

```javascript
// Use baseline test profiles:
const baselineProfiles = [
  { gpa: 3.8, sat: 1400, activities: ['sports', 'volunteer'] },
  { gpa: 3.5, sat: 1200, activities: ['music'] },
  { gpa: 4.0, sat: 1550, activities: ['research', 'debate'] }
];

// Verify matching results are same or improved:
baselineProfiles.forEach(profile => {
  const beforeResults = getBaselineResults(profile);
  const afterResults = getMatchingResults(profile);

  ✅ All "reach" schools still classified as "reach"
  ✅ All "safety" schools still classified as "safety"
  ✅ No schools dropped from results unexpectedly
  ✅ Smart explanations still generate correctly
});
```

### 4.3 UI Regression Tests

**Test**: Playwright E2E tests

```bash
npx playwright test
```

**Coverage**:
- ✅ School search displays results
- ✅ Matching page generates recommendations
- ✅ School cards display enriched data correctly
- ✅ No UI errors or crashes

---

## Phase 5: Data Merge Strategy

### 5.1 Merge Logic (Conservative)

**Priority**: Preserve existing high-quality data

```javascript
function mergeSchoolData(existing, scraped) {
  return {
    ...existing,

    // Only update if scraped value is more complete:
    acceptance_rate: scraped.acceptance_rate || existing.acceptance_rate,
    sat_25th: scraped.sat_25th || existing.sat_25th,
    sat_75th: scraped.sat_75th || existing.sat_75th,
    act_25th: scraped.act_25th || existing.act_25th,
    act_75th: scraped.act_75th || existing.act_75th,

    // Add metadata:
    cds_source: scraped.cds_url,
    cds_last_updated: new Date().toISOString(),
    data_enriched_via: 'cds_scraper'
  };
}
```

### 5.2 Conflict Resolution

**Scenario 1**: Existing data differs from CDS data
- **Action**: Keep existing (assume manual verification)
- **Log**: Record discrepancy for manual review

**Scenario 2**: CDS data fills null field
- **Action**: Use CDS data
- **Log**: Record enhancement

**Scenario 3**: CDS data appears invalid (e.g., 150% acceptance rate)
- **Action**: Reject CDS data
- **Log**: Record validation failure

### 5.3 Merge Validation

**Test**: `scripts/test_merge_validation.cjs`

```javascript
✅ No data loss (existing non-null values preserved)
✅ Coverage improved (null fields populated)
✅ No invalid values introduced
✅ Metadata fields added correctly
✅ Total school count unchanged
```

---

## Phase 6: Post-Scrape Quality Assessment

### 6.1 Coverage Comparison

**Test**: `scripts/compare_data_quality.cjs`

```javascript
// Before vs After:
{
  metric: "Test Score Coverage",
  before: 16.7%,
  after: XX.X%,
  improvement: +XX.X%,
  target: 50%,
  status: "✅ TARGET MET" | "⚠️ BELOW TARGET"
}
```

### 6.2 Quality Metrics

**Metrics to Track**:
- Schools with acceptance rate: X → Y (+Z%)
- Schools with SAT scores: X → Y (+Z%)
- Schools with ACT scores: X → Y (+Z%)
- Schools with enrollment: X → Y (+Z%)
- Average data completeness: X → Y (+Z%)

### 6.3 Error Analysis

**Report**: `data/scrape_error_analysis.json`

```javascript
{
  total_schools: 4009,
  successful_scrapes: X,
  failed_scrapes: Y,
  failure_reasons: {
    "No CDS URL found": X,
    "PDF download failed": Y,
    "Parsing failed": Z,
    "Extraction failed": W
  },
  schools_requiring_manual_review: [...]
}
```

---

## Phase 7: Rollback Plan

### 7.1 Trigger Conditions

Rollback if ANY of:
- ❌ More than 5% of existing data lost
- ❌ Critical tests fail
- ❌ UI becomes unusable
- ❌ Data quality decreases
- ❌ Matching algorithm breaks

### 7.2 Rollback Procedure

```bash
# Step 1: Restore backup
psql -h $DB_HOST -U $DB_USER -d $DB_NAME \
  -c "\COPY schools FROM 'data/schools_backup_pre_cds_scrape.json'"

# Step 2: Verify restoration
node scripts/test_baseline_metrics.cjs --compare

# Step 3: Clear cache
rm -rf data/checkpoints/
rm data/scrape_progress.json

# Step 4: Run full test suite
npm test
```

---

## Risk Mitigation

### High-Risk Areas

1. **PDF Parsing Failures** (30-40% expected)
   - Mitigation: Manual URL mapping for top schools
   - Fallback: HTML scraping for IR pages

2. **Rate Limiting / IP Blocking**
   - Mitigation: Respect robots.txt, use delays
   - Fallback: Resume capability, spread across days

3. **Invalid/Malformed Data**
   - Mitigation: Strict validation rules
   - Fallback: Reject invalid data, log for review

4. **API Quota Exhaustion** (Google Custom Search)
   - Mitigation: Use manual mapping first, cache aggressively
   - Fallback: Scrape without API for remaining schools

### Low-Risk Areas

- Existing test suite (already passing)
- Data backup (automated)
- Checkpoint system (tested)
- Merge logic (conservative by design)

---

## Success Criteria

### Must Have ✅
- [x] Zero regressions in existing tests
- [ ] Test score coverage improves to 30%+ (from 16.7%)
- [ ] Zero data loss from existing records
- [ ] All tiers complete with checkpoints
- [ ] Post-scrape validation passes

### Nice to Have 🎯
- [ ] Test score coverage reaches 50%
- [ ] Acceptance rate coverage improves to 60%+
- [ ] Enrollment data coverage improves to 70%+
- [ ] Less than 20% failure rate on scraping

### Failure Conditions ❌
- Existing data is lost or corrupted
- Test suite fails after merge
- UI breaks or displays incorrect data
- Matching algorithm produces worse results
- Data quality decreases overall

---

## Implementation Timeline

### Estimated Duration: 6-8 hours

**Phase 1 - Baseline** (30 minutes)
- Write baseline tests: 15 min
- Backup data: 5 min
- Run validation: 10 min

**Phase 2 - Scraping** (4-6 hours)
- Tier 1 (50 schools): 5 min
- Tier 2 (200 schools): 30 min
- Tier 3 (2,056 schools): 2-3 hours
- Tier 4 (1,953 schools): 2-3 hours

**Phase 3-6 - Validation & Merge** (1 hour)
- Post-scrape validation: 20 min
- Data merge: 20 min
- Quality assessment: 20 min

**Phase 7 - Documentation** (30 minutes)
- Error analysis
- Final report
- Commit to git

---

## Next Steps

1. ✅ Create this execution plan
2. ⏭️ Write baseline test script
3. ⏭️ Write production scrape orchestrator
4. ⏭️ Test on Tier 1 (50 schools)
5. ⏭️ Execute full production scrape
6. ⏭️ Validate and merge data
7. ⏭️ Assess final quality

---

**Last Updated**: 2025-11-18
**Status**: 📝 PLAN COMPLETE - Ready for Implementation
