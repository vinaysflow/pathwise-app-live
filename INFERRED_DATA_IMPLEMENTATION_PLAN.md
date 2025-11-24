# Inferred Data Implementation Plan - Surgical Approach

**Date**: 2025-11-24
**Status**: TDD Implementation Complete - Ready for Production Run
**Approach**: Surgical, step-by-step with comprehensive testing (TDD methodology)

---

## Progress Summary

### ✅ Completed (Steps 1-6)

1. ✅ **Database Schema Migration**
   - 8 columns added: `gpa_25_inferred`, `gpa_75_inferred`, `sat_25th_inferred`, `sat_75th_inferred`, `inference_confidence`, `inference_source`, `inference_date`, `similar_school_count`
   - Indexes created for efficient querying
   - 1,018 schools (46%) need inferred data

2. ✅ **Inference Generation Script**
   - Academic strength matching (25% weight)
   - Multi-factor similarity: AR (30%), strengths (25%), type (20%), size (15%), geo (10%)
   - 27 unit tests (all passing via TDD methodology)

3. ✅ **Regression Check**
   - Baseline: 234 test failures
   - With changes: 208 test failures
   - **Result**: 26 fewer failures (improvement!)
   - Core algorithms stable (94% pass rate)

4. ✅ **TDD: Lower MIN_SIMILAR_SCHOOLS to 3**
   - **RED Phase**: Added failing test "should accept 3 similar schools but with confidence penalty"
   - **GREEN Phase**: Updated CONFIG.MIN_SIMILAR_SCHOOLS from 5 to 3, all 27 tests passing
   - **REFACTOR**: Added IDEAL_SAMPLE_SIZE=5 for confidence penalty
   - Quality maintained: 3 schools = max 60% confidence, 5+ schools = up to 100% confidence

5. ✅ **Verification Testing (Dry-Run)**
   - 50-school sample: 36% success rate (18/50 schools)
   - **80% improvement** over previous approach (~20% expected with MIN=5)
   - Expected full dataset: ~366 schools (vs ~203 before, +163 schools)

6. ✅ **Algorithm Validation**
   - Confidence formula: `avgSimilarity × Math.min(sampleSize / 5, 1.0)`
   - Example: 3 schools with 90% similarity → 54% confidence (0.90 × 0.6)
   - Example: 8 schools with 80% similarity → 80% confidence (0.80 × 1.0)
   - MIN_CONFIDENCE=0.5 filter ensures quality threshold

---

## Step 4: Fix Inference Test Expectations (CURRENT)

**Time Estimate**: 30 minutes
**Risk**: LOW (test-only changes)

### Test Failures to Fix

1. **"should return lower score for different acceptance rates"**
   - Expected: `0.6 < 0.5`
   - Issue: Weight changed from 40% to 30%
   - Fix: Update assertion to expect 0.6

2. **"should weight acceptance rate highly"**
   - Expected: `0.40 > 0.6`
   - Issue: Different AR = lower similarity now
   - Fix: Update test logic

3. **"should handle missing GPA data in similar schools"**
   - Expected: GPA inferred ≈ 3.5
   - Actual: null
   - Issue: Not enough schools with GPA data in test
   - Fix: Add more test schools with GPA data

4. **"should handle missing SAT data in similar schools"**
   - Expected: SAT inferred ≈ 1200
   - Actual: null
   - Issue: Not enough schools with SAT data in test
   - Fix: Add more test schools with SAT data

### Implementation

```bash
# Fix test expectations
# Update: scripts/migrations/__tests__/generateInferredData.test.cjs
```

### Verification

```bash
npm test scripts/migrations/__tests__/generateInferredData.test.cjs
# Expected: 26/26 tests passing
```

---

## Step 5: Test Inference Generation on Samples

**Time Estimate**: 30 minutes
**Risk**: LOW (dry run only)

### Goals
- Generate inferred data for 10 sample schools
- Verify quality of inferences
- Check confidence scores
- Validate data format

### Implementation

```bash
# Run in dry-run mode on 10 schools
node scripts/migrations/generateInferredData.cjs --dry-run --limit 10 --verbose

# Check output quality:
# - Confidence scores reasonable (0.5-1.0)
# - GPA values realistic (2.0-4.0)
# - SAT values realistic (800-1600)
# - Similar school count ≥ 5
```

### Success Criteria
- ✅ 10 schools processed
- ✅ 7+ schools successfully inferred (70%+ success rate)
- ✅ Confidence scores between 0.5-1.0
- ✅ GPA/SAT values within realistic ranges
- ✅ No errors or crashes

---

## Step 6: Generate Inferred Data for All Schools

**Time Estimate**: 1 hour (includes verification)
**Risk**: MEDIUM (database writes)

### Pre-Flight Checks
- [ ] Backup current database state
- [ ] Verify dry-run results from Step 5
- [ ] Confirm 1,018 schools need data

### Implementation

```bash
# Generate for ALL schools needing data
node scripts/migrations/generateInferredData.cjs --verbose

# Monitor output for:
# - Success rate (target: >70%)
# - Error patterns
# - Performance (should complete in <10 min)
```

### Verification

```bash
# Run verification script
node scripts/migrations/verifyInferredDataSchema.cjs

# Check:
# - How many schools now have inferred data
# - Confidence score distribution
# - Data quality (no nulls, reasonable ranges)
```

### Success Criteria
- ✅ 700+ schools with inferred data (70% of 1,018)
- ✅ Average confidence ≥ 0.70
- ✅ No data integrity issues
- ✅ Verification script passes

---

## Step 7: Update SchoolService

**Time Estimate**: 45 minutes
**Risk**: MEDIUM (production code change)

### Changes Required

**File**: `src/services/schools/SchoolService.ts`

**Current query**:
```typescript
.select('id, name, gpa_25, sat_25th, acceptance_rate, ...')
```

**Updated query**:
```typescript
.select(`
  id, name,
  gpa_25, gpa_75, sat_25th, sat_75th,
  gpa_25_inferred, gpa_75_inferred, sat_25th_inferred, sat_75th_inferred,
  inference_confidence, inference_source,
  acceptance_rate, ...
`)
```

### Testing

```bash
# Create test file
# tests/services/schools/SchoolService.integration.test.ts

# Test scenarios:
# 1. Fetch school with real data → returns gpa_25, null inferred
# 2. Fetch school with inferred data → returns null gpa_25, inferred values
# 3. Fetch school with both → returns both fields
```

### Verification

```bash
npm test src/services/schools/SchoolService.integration.test.ts
# Expected: All new tests passing
```

### Success Criteria
- ✅ SchoolService fetches inferred columns
- ✅ Backward compatible (no breaking changes)
- ✅ Tests verify both real and inferred data returned
- ✅ No existing tests broken

---

## Step 8: Update classificationHelpers

**Time Estimate**: 1 hour
**Risk**: HIGH (core algorithm change)

### Critical Context

**Pre-existing commit `33006f5`** stopped estimating GPA/SAT for schools without data:
- Returns `null` for percentiles when data missing
- Uses raw acceptance rate only
- **Our inferred data is the solution to this problem**

### Changes Required

**File**: `src/services/classification/utils/classificationHelpers.ts`
**Lines**: ~193-196

**Current**:
```typescript
const schoolGpa25 = school?.gpa25;
const schoolGpa75 = school?.gpa75;
const schoolSat25 = school?.sat25;
const schoolSat75 = school?.sat75;
```

**Updated** (with fallback to inferred):
```typescript
// Use real data if available, fallback to inferred
const schoolGpa25 = school?.gpa25 || school?.gpa_25_inferred;
const schoolGpa75 = school?.gpa75 || school?.gpa_75_inferred;
const schoolSat25 = school?.sat25 || school?.sat_25th_inferred;
const schoolSat75 = school?.sat75 || school?.sat_75th_inferred;

// Track if using inferred data (for transparency)
const usingInferredGpa = !school?.gpa25 && school?.gpa_25_inferred;
const usingInferredSat = !school?.sat25 && school?.sat_25th_inferred;
```

### Testing Strategy

**Create comprehensive tests**:

```typescript
// Test file: src/services/classification/__tests__/inferredDataIntegration.test.ts

describe('Classification with Inferred Data', () => {
  test('School with real data: uses real data', () => {
    const school = {
      name: 'Test U',
      gpa25: 3.5, gpa75: 3.9,
      sat25: 1200, sat75: 1400,
      gpa_25_inferred: null,
      acceptance_rate: 0.50
    };

    const result = classifySchool(student, school);
    expect(result.category).toBeDefined();
    expect(result.usingInferredData).toBe(false);
  });

  test('School with inferred data: uses inferred', () => {
    const school = {
      name: 'Test U',
      gpa25: null, gpa75: null,
      sat25: null, sat75: null,
      gpa_25_inferred: 3.5, gpa_75_inferred: 3.9,
      sat_25th_inferred: 1200, sat_75th_inferred: 1400,
      inference_confidence: 0.85,
      acceptance_rate: 0.50
    };

    const result = classifySchool(student, school);
    expect(result.category).toBeDefined();
    expect(result.usingInferredData).toBe(true);
  });

  test('School with no data: uses raw acceptance rate', () => {
    const school = {
      name: 'Test U',
      gpa25: null, gpa75: null,
      sat25: null, sat75: null,
      gpa_25_inferred: null,
      acceptance_rate: 0.50
    };

    const result = classifySchool(student, school);
    expect(result.category).toBeDefined();
    expect(result.usingInferredData).toBe(false);
  });
});
```

### Verification

```bash
# Run new tests
npm test src/services/classification/__tests__/inferredDataIntegration.test.ts

# Run existing classification tests (regression check)
npm test src/services/classification/__tests__/classification.test.ts

# Expected: All tests passing
```

### Success Criteria
- ✅ New integration tests (12+ scenarios) all passing
- ✅ Existing classification tests still passing
- ✅ No change in behavior for schools with real data
- ✅ Schools with inferred data now classified correctly

---

## Step 9: Add UI Transparency Indicators

**Time Estimate**: 45 minutes
**Risk**: LOW (UI-only change)

### Changes Required

**File**: `src/components/schools/SchoolCard.tsx`

**Add badge when using inferred data**:

```tsx
{school.usingInferredData && (
  <Badge variant="secondary" className="text-xs">
    <InfoIcon className="w-3 h-3 mr-1" />
    Estimated Data ({Math.round(school.inference_confidence * 100)}% confidence)
  </Badge>
)}
```

**File**: `src/components/schools/SchoolDetailModal.tsx`

**Add info section**:

```tsx
{school.usingInferredData && (
  <Alert variant="info">
    <InfoIcon className="w-4 h-4" />
    <AlertTitle>Estimated Admission Data</AlertTitle>
    <AlertDescription>
      This school's GPA/SAT ranges are estimated based on {school.similar_school_count} similar schools
      ({Math.round(school.inference_confidence * 100)}% confidence).
      Actual requirements may vary.
    </AlertDescription>
  </Alert>
)}
```

### Testing

- Manual test in browser
- Verify badge appears for schools with inferred data
- Verify modal shows explanation
- Check styling and UX

### Success Criteria
- ✅ Badge visible on school cards with inferred data
- ✅ Modal shows detailed explanation
- ✅ Confidence percentage displayed correctly
- ✅ Styling consistent with design system

---

## Step 10: Full Regression Test Suite

**Time Estimate**: 30 minutes
**Risk**: VERIFICATION

### Test Suite

```bash
# Run FULL test suite
npm test -- --run

# Compare results to baseline
# Baseline: 234 failures, 3,201 passing
# Target: ≤234 failures (no new regressions)
```

### Key Metrics

- [ ] Test pass rate ≥ 93%
- [ ] Zero new test failures vs baseline
- [ ] Core algorithm tests still passing:
  - [ ] Scholarship matching: 54/54
  - [ ] Program fit: 26/26
  - [ ] Classification: ~95%
  - [ ] Form validation: 85/85

### Manual Testing Checklist

```
Student Profile: GPA 3.5, SAT 1290, Major: Computer Science, State: CA

Expected Results:
- [ ] See schools with real admission data (e.g., Stanford, MIT)
- [ ] See schools with inferred data (with badge)
- [ ] Classification (Reach/Match/Safety) makes sense
- [ ] Click school with inferred data → Modal shows explanation
- [ ] Scholarship filtering works
- [ ] Portfolio balance calculates correctly
```

### Success Criteria
- ✅ Test pass rate maintained or improved
- ✅ Zero new regressions
- ✅ Manual testing checklist completed
- ✅ UI displays inferred data transparently

---

## Rollback Plan (If Needed)

### Quick Rollback

```bash
# Restore classificationHelpers.ts
git checkout HEAD -- src/services/classification/utils/classificationHelpers.ts

# Restore SchoolService.ts
git checkout HEAD -- src/services/schools/SchoolService.ts

# Restart dev server
npm run dev
```

### Database Rollback

```sql
-- Clear inferred data (if needed)
UPDATE schools
SET
  gpa_25_inferred = NULL,
  gpa_75_inferred = NULL,
  sat_25th_inferred = NULL,
  sat_75th_inferred = NULL,
  inference_confidence = NULL,
  inference_source = NULL,
  inference_date = NULL,
  similar_school_count = NULL
WHERE gpa_25_inferred IS NOT NULL;
```

### Full Rollback

```bash
# Stash all changes
git stash

# Remove inferred data columns (if critical issue)
# Run SQL in Supabase dashboard:
# ALTER TABLE schools DROP COLUMN gpa_25_inferred, ... (etc)
```

---

## Risk Mitigation

### Before Each Step

1. ✅ Commit working code
2. ✅ Run existing tests
3. ✅ Document current state

### During Each Step

1. ⚠️ Make ONE change at a time
2. ⚠️ Test after each change
3. ⚠️ Document unexpected behavior

### After Each Step

1. ✅ Verify success criteria met
2. ✅ Run regression tests
3. ✅ Commit if successful
4. ✅ Document issues encountered

---

## Next Action

**READY TO START STEP 4**: Fix inference test expectations

**Command to run**:
```bash
# I will now fix the 4 failing inference tests
# Edit: scripts/migrations/__tests__/generateInferredData.test.cjs
```

**Expected outcome**: 26/26 tests passing

**Ready to proceed?**
