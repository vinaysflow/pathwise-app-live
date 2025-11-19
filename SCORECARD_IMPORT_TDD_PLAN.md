# College Scorecard Import - TDD Execution Plan

**Date**: 2025-11-19
**Approach**: Test-Driven Development with Surgical Precision
**Status**: 🎯 READY TO EXECUTE

---

## TDD Principles

1. **Red → Green → Refactor**: Write failing test, make it pass, optimize
2. **No Code Without Tests**: Every import step has verification
3. **Incremental Progress**: Sample → Validate → Scale
4. **No Regressions**: Existing 379 schools must not break
5. **Rollback Ready**: Can undo at any point

---

## Phase 1: Baseline Capture (RED)

### Test 1.1: Capture Current Database State
**File**: `scripts/test_scorecard_import_baseline.cjs`

**What to Test**:
```javascript
✅ Current school count: 379
✅ Schema validation: All required columns exist
✅ Sample data: Capture 5 schools for regression check
✅ Data ranges: Min/max values for acceptance_rate, SAT, ACT
✅ Null counts: How many schools have missing data
```

**Expected Output**:
```json
{
  "timestamp": "2025-11-19T...",
  "total_schools": 379,
  "sample_schools": [
    { "id": 1, "name": "Yale University", "acceptance_rate": 3.9, ... },
    ...
  ],
  "field_coverage": {
    "acceptance_rate": { "non_null": 50, "null": 329 },
    "sat_25th": { "non_null": 100, "null": 279 },
    ...
  },
  "data_ranges": {
    "acceptance_rate": { "min": 0.5, "max": 99.9 },
    "sat_25th": { "min": 400, "max": 1600 }
  }
}
```

**Success Criteria**: Baseline captured to `data/scorecard_import_baseline.json`

---

## Phase 2: Sample Data Analysis (RED)

### Test 2.1: Parse Sample Scorecard Data
**File**: `scripts/test_scorecard_sample.cjs`

**What to Test**:
```javascript
✅ Read first 100 lines from MERGED2023_24_PP.csv
✅ Parse CSV correctly (handle commas, quotes)
✅ Identify 4-year degree-granting institutions
✅ Map Scorecard columns → Our schema
✅ Validate data types and ranges
✅ Handle NULL/PrivacySuppressed values
```

**Expected Output**:
```json
{
  "total_rows_sampled": 100,
  "four_year_institutions": 85,
  "two_year_institutions": 15,
  "field_mapping": {
    "INSTNM → name": "✅ 100/100 valid",
    "ADM_RATE → acceptance_rate": "✅ 75/100 non-null",
    "SATVR25 + SATMT25 → sat_25th": "✅ 60/100 non-null",
    ...
  },
  "data_quality": {
    "acceptance_rate_out_of_range": 2,
    "sat_scores_invalid": 1,
    "missing_name": 0
  },
  "sample_schools": [
    {
      "scorecard": { "INSTNM": "Yale University", "ADM_RATE": 0.039, ... },
      "mapped": { "name": "Yale University", "acceptance_rate": 3.9, ... }
    },
    ...
  ]
}
```

**Success Criteria**: Sample parsing works, mapping verified

---

## Phase 3: Data Validation Tests (RED)

### Test 3.1: Validation Rules
**File**: `scripts/test_scorecard_validation.cjs`

**What to Test**:
```javascript
✅ Acceptance rate: 0.1% - 99.9% (reject outliers)
✅ SAT scores: 400-1600, 25th < 75th
✅ ACT scores: 1-36, 25th < 75th
✅ Enrollment: > 0
✅ School name: Non-empty, max 255 chars
✅ State: Valid 2-letter code
✅ School type: Public/Private/For-profit mapping
```

**Test Cases**:
```javascript
describe('Scorecard Validation', () => {
  test('rejects acceptance rate > 100%', () => {
    expect(validateAcceptanceRate(1.5)).toBe(false);
  });

  test('rejects SAT 25th > SAT 75th', () => {
    expect(validateSATRange(1500, 1400)).toBe(false);
  });

  test('accepts valid data', () => {
    const school = { acceptance_rate: 15.5, sat_25th: 1200, sat_75th: 1450 };
    expect(validateSchool(school)).toBe(true);
  });
});
```

**Success Criteria**: All validation rules pass with test data

---

## Phase 4: Import Script with Dry-Run (GREEN)

### Test 4.1: Create Import Script
**File**: `scripts/importCollegeScorecard.cjs`

**Features**:
```javascript
✅ --dry-run flag: No database changes
✅ --limit N: Import only N schools (for testing)
✅ --filter-type: bachelor, associate, all
✅ --batch-size: Process in batches (default 100)
✅ Progress tracking: Real-time stats
✅ Error handling: Continue on failure, log errors
✅ Upsert logic: Insert new, update existing by UNITID
```

**Architecture**:
```javascript
class ScorecardImporter {
  constructor(config) {
    this.csvPath = config.csvPath;
    this.dryRun = config.dryRun;
    this.batchSize = config.batchSize;
  }

  async parseCSV() { /* Read and parse CSV */ }
  async filterSchools(schools) { /* 4-year institutions only */ }
  async mapToSchema(school) { /* Scorecard → Our schema */ }
  async validateSchool(school) { /* Run validation rules */ }
  async upsertBatch(schools) { /* Batch insert/update */ }
  async importAll() { /* Orchestrate full import */ }
}
```

**Success Criteria**: Dry-run shows what would be imported, no DB changes

---

## Phase 5: Sample Import Test (GREEN)

### Test 5.1: Import 10 Schools
**Command**:
```bash
node scripts/importCollegeScorecard.cjs --limit 10 --dry-run=false
```

**What to Test**:
```javascript
✅ 10 schools inserted/updated successfully
✅ No existing schools broken
✅ Data matches Scorecard CSV
✅ All fields populated correctly
✅ Validation rules enforced
```

**Verification Script**: `scripts/test_sample_import.cjs`
```javascript
// Query the 10 imported schools
const imported = await supabase
  .from('schools')
  .select('*')
  .in('unitid', [100654, 100663, ...])
  .order('unitid');

// Verify each field matches Scorecard
imported.forEach((school, i) => {
  expect(school.name).toBe(scorecardData[i].INSTNM);
  expect(school.acceptance_rate).toBeCloseTo(scorecardData[i].ADM_RATE * 100);
  expect(school.sat_25th).toBe(
    scorecardData[i].SATVR25 + scorecardData[i].SATMT25
  );
});
```

**Success Criteria**: All 10 schools imported correctly, tests pass

---

## Phase 6: Full Import with Checkpoints (GREEN)

### Test 6.1: Import All 6,429 Schools
**Command**:
```bash
node scripts/importCollegeScorecard.cjs \
  --filter-type=bachelor \
  --batch-size=100 \
  --checkpoint-every=500
```

**Features**:
```javascript
✅ Process in batches of 100
✅ Save checkpoint every 500 schools
✅ Resume capability if interrupted
✅ Real-time progress: "Processing 500/6429 (7.8%)"
✅ Statistics tracking: inserted/updated/failed counts
✅ Error logging: Save failed schools to JSON
```

**Progress Output**:
```
🚀 Starting College Scorecard Import
================================================================================
📁 Source: MERGED2023_24_PP.csv
📊 Total Rows: 6,429
🎯 Filter: 4-year bachelor degree-granting institutions

⏳ Parsing CSV... Done (2.3s)
✅ Found 3,847 bachelor degree institutions

📦 Processing Batch 1/39 (100 schools)...
  ✅ Inserted: 95
  ✅ Updated: 5
  ⚠️  Failed: 0
  💾 Checkpoint saved

📦 Processing Batch 2/39 (100 schools)...
  ✅ Inserted: 98
  ✅ Updated: 2
  ⚠️  Failed: 0
  💾 Checkpoint saved

[...]

================================================================================
✅ IMPORT COMPLETE
================================================================================
Total Processed: 3,847
  ✅ Inserted: 3,468
  ✅ Updated: 379
  ⚠️  Failed: 0
Duration: 18.4 minutes
Database Schools: 379 → 3,847 (+3,468)
```

**Success Criteria**: All schools imported, database grows from 379 → ~3,800+

---

## Phase 7: Post-Import Validation (GREEN)

### Test 7.1: Data Quality Verification
**File**: `scripts/test_scorecard_import_complete.cjs`

**What to Test**:
```javascript
✅ School count increased: 379 → ~3,800+
✅ No existing schools broken (check sample from baseline)
✅ Data coverage improved:
  - Acceptance rate: 50 → ~3,000 schools
  - SAT scores: 100 → ~2,500 schools
  - ACT scores: 80 → ~2,000 schools
✅ Data ranges valid:
  - Acceptance rate: 0.1% - 99.9%
  - SAT 25th: 400-1600
  - SAT 25th < SAT 75th
✅ No duplicate schools (check by name similarity)
✅ Yale/Harvard/MIT data correct (spot check)
```

**Validation Queries**:
```sql
-- Check school count
SELECT COUNT(*) FROM schools; -- Should be ~3,800+

-- Check data coverage
SELECT
  COUNT(*) as total,
  COUNT(acceptance_rate) as has_acceptance,
  COUNT(sat_25th) as has_sat,
  COUNT(act_25th) as has_act
FROM schools;

-- Check data ranges
SELECT
  MIN(acceptance_rate) as min_acc,
  MAX(acceptance_rate) as max_acc,
  MIN(sat_25th) as min_sat,
  MAX(sat_75th) as max_sat
FROM schools
WHERE acceptance_rate IS NOT NULL;

-- Verify sample schools not broken
SELECT * FROM schools WHERE name IN (
  'Yale University',
  'Harvard University',
  'Stanford University'
);
```

**Success Criteria**: All validation checks pass, no regressions

---

## Phase 8: Comparison & Documentation (REFACTOR)

### Test 8.1: Before/After Comparison
**File**: `scripts/test_scorecard_import_comparison.cjs`

**Generate Report**:
```markdown
# College Scorecard Import - Results

## Summary
- **Schools Before**: 379
- **Schools After**: 3,847
- **New Schools Added**: 3,468
- **Existing Schools Updated**: 379
- **Duration**: 18.4 minutes

## Data Coverage Improvement

| Field | Before | After | Improvement |
|-------|--------|-------|-------------|
| Acceptance Rate | 50 (13%) | 3,012 (78%) | +2,962 (+65%) |
| SAT Scores | 100 (26%) | 2,543 (66%) | +2,443 (+40%) |
| ACT Scores | 80 (21%) | 2,187 (57%) | +2,107 (+36%) |
| Enrollment | 200 (53%) | 3,654 (95%) | +3,454 (+42%) |

## Top Schools Verified ✅
- Yale University: 3.9% acceptance, SAT 1480-1560
- Harvard University: 3.2% acceptance, SAT 1460-1580
- Stanford University: 3.7% acceptance, SAT 1470-1570

## Data Quality
- ✅ No outliers detected
- ✅ All validation rules passed
- ✅ No duplicate schools
- ✅ No existing schools broken
```

**Success Criteria**: Documentation generated, commit ready

---

## Rollback Plan

If anything goes wrong at any phase:

1. **Before Import**: No rollback needed (no DB changes yet)
2. **During Sample Import (10 schools)**:
   ```sql
   DELETE FROM schools WHERE unitid IN (100654, 100663, ...);
   ```
3. **During Full Import**:
   ```bash
   # Stop the import (Ctrl+C)
   # Run rollback script
   node scripts/rollback_scorecard_import.cjs
   ```
   Rollback script:
   ```javascript
   // Read baseline
   const baseline = require('../data/scorecard_import_baseline.json');

   // Delete all schools with unitid (Scorecard identifier)
   await supabase.from('schools').delete().not('unitid', 'is', null);

   // Restore original 379 schools
   await supabase.from('schools').insert(baseline.sample_schools);
   ```

---

## Execution Checklist

- [x] Phase 1: Capture baseline (test_scorecard_import_baseline.cjs)
- [x] Phase 2: Sample 100 rows (test_scorecard_sample.cjs)
- [x] Phase 3: Validation tests (test_scorecard_validation.cjs)
- [x] Phase 4: Import script with dry-run (importCollegeScorecard.cjs --dry-run)
- [x] Phase 4.1: Fix RLS issue - Add service role key support
- [ ] Phase 5: Import 10 schools (--limit 10)
- [ ] Phase 6: Full import (~3,800 schools)
- [ ] Phase 7: Post-import validation (test_scorecard_import_complete.cjs)
- [ ] Phase 8: Generate comparison report
- [ ] Commit: "feat: import 3,800+ schools from College Scorecard"

---

## Ready to Start?

**First Command**:
```bash
node scripts/test_scorecard_import_baseline.cjs
```

This will capture the current database state and we'll proceed from there.
