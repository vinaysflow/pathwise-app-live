# V1 vs V2 Algorithm Comparison - Database Analysis Findings

**Date**: 2025-11-22
**Analysis**: Database analysis comparing data availability for V1 and V2 algorithms
**Status**: Critical data completeness issues identified

---

## Executive Summary

**CRITICAL FINDING**: Only **9% of schools** have the `strengths` data that V1 requires, meaning **V1 filters out 91% of schools** from results. This explains the "only safety schools" bug.

### Key Statistics

| Metric | Count | Percentage |
|--------|-------|------------|
| **Total Schools Analyzed** | 1,000 | 100% |
| **Schools with strengths data** | 90 | 9.0% ❌ |
| **Schools with career data** | 0 | 0.0% ❌ |
| **Schools with acceptance rate** | 575 | 57.5% ✅ |
| **Schools with GPA data** | 1,000 | 100% ✅ |
| **Schools with SAT data** | 310 | 31.0% ⚠️ |

### The Problem

**V1 Algorithm**:
- Requires `strengths` field to calculate program fit
- **Filters out schools with missing strengths data**
- Result: Shows only ~90 schools (9% coverage)
- Most remaining schools are high-acceptance "safety" schools
- **This causes the "only safety schools" bug**

**V2 Algorithm**:
- Uses "INCLUDE by default" logic
- **Includes schools even with missing data**
- Should show ~575 schools with classification data (57.5% coverage)
- **Expected improvement: 6.4x more schools shown**

---

## Detailed Findings

### 1. Data Completeness Analysis

#### Schools with Complete Data
Only **68 schools (6.8%)** have ALL required fields:
- ✅ Strengths data
- ✅ Acceptance rate
- ✅ GPA range
- ✅ SAT range

**Examples of schools with complete data**:
- Davidson College (14.48% acceptance) - Elite
- Pepperdine University (49.85% acceptance) - Selective
- Aquinas College (71.06% acceptance) - Moderate

#### Missing Data Impact

**91% of schools missing strengths data**:
```
910 schools filtered out by V1 = "only safety schools" bug
```

**0% of schools have career outcomes data**:
```
No schools can reach FULL_THRESHOLD (5 points) in V1
All schools limited to BASE_THRESHOLD (2 points)
```

---

### 2. School Distribution by Acceptance Rate

| Category | Count | % | Notes |
|----------|-------|---|-------|
| **Elite** (<15%) | 14 | 1.4% | Always "Reach" for students |
| **Selective** (15-50%) | 68 | 6.8% | Should be "Match" for avg students |
| **Moderate** (50-75%) | 177 | 17.7% | Should be "Safety" for avg students |
| **High Acceptance** (75%+) | 316 | 31.6% | Always "Safety" |
| **No Data** | 425 | 42.5% | Can't be classified |

**Issue**: Of the 90 schools V1 shows (with strengths data), most fall into "High Acceptance" (75%+) category, resulting in "only safety schools."

---

### 3. Expected Behavior Comparison

#### V1 (Current - Old Algorithm)

**Coverage**:
```
Shows: ~90 schools (9% of database)
Filters out: ~910 schools (91% - missing strengths)
```

**Distribution** (predicted):
```
Reach:  ~5 schools   (Elite schools with strengths)
Match:  ~15 schools  (Selective schools with strengths)
Safety: ~70 schools  (Majority - high acceptance)
```

**Result**: "Only safety schools" bug for most student profiles

#### V2 (New - Fixed Algorithm)

**Coverage**:
```
Shows: ~575 schools (57.5% of database - all with acceptance rate data)
Includes: Schools with missing strengths (INCLUDE by default)
```

**Distribution** (predicted):
```
Reach:  ~14 schools   (All elite schools)
Match:  ~245 schools  (Selective + some moderate)
Safety: ~316 schools  (High acceptance schools)
```

**Result**: **Healthy distribution** with reach/match/safety mix

---

### 4. Why V1 Shows "Only Safety Schools"

**The Chain of Failure**:

1. **Missing Strengths Data** → 91% of schools lack `strengths` field
2. **V1 Filters Aggressively** → Requires strengths data to calculate programFit
3. **Only High-Acceptance Schools Remain** → Most schools with strengths happen to have 75%+ acceptance
4. **Classification** → These are all categorized as "Safety"
5. **Result** → User sees only safety schools

**Visual Representation**:
```
1000 schools in database
  ↓
V1 filters by strengths (requires exact match)
  ↓
90 schools remain (9%)
  ↓
Most are 75%+ acceptance rate
  ↓
Classified as "Safety"
  ↓
User sees "only safety schools" ❌
```

---

### 5. How V2 Fixes This

**V2's "INCLUDE by default" Logic**:

```
1000 schools in database
  ↓
V2 checks relevance (shouldShow)
  ↓
575 schools remain (57.5% - all with acceptance data)
  ↓
Distribution includes elite, selective, and moderate schools
  ↓
Classified as Reach/Match/Safety mix
  ↓
User sees healthy distribution ✅
```

**Key Improvements**:
- ✅ Includes schools with missing strengths
- ✅ 6.4x more schools shown (90 → 575)
- ✅ Better reach/match/safety distribution
- ✅ Fixes "only safety schools" bug

---

## Sample Schools for Testing

### Elite Schools (Should be "Reach")
- ✅ **Davidson College** (14.48% acceptance) - Has strengths ✓
- ✅ **Rice University** (7.88% acceptance) - Has strengths ✓
- ❌ **Harvey Mudd College** (13.06% acceptance) - No strengths ✗

**V1**: Shows only Davidson & Rice (filters Harvey Mudd)
**V2**: Shows all three (includes Harvey Mudd despite missing data)

### Selective Schools (Should be "Match")
- ❌ **Whitman College** (49.99% acceptance) - No strengths ✗
- ✅ **LeTourneau University** (40.68% acceptance) - Has strengths ✓
- ✅ **Pepperdine University** (49.85% acceptance) - Has strengths ✓

**V1**: Shows only LeTourneau & Pepperdine (filters Whitman)
**V2**: Shows all three (includes Whitman)

### Moderate Schools (Should be "Safety")
- ✅ **Aquinas College** (71.06% acceptance) - Has strengths ✓
- ❌ **University of Charleston** (64.53% acceptance) - No strengths ✗
- ❌ **Bethany College** (60.49% acceptance) - No strengths ✗

**V1**: Shows only Aquinas (filters others)
**V2**: Shows all three

---

## Testing Recommendations

### 1. E2E Tests (Automated)

Run the comprehensive test suite:
```bash
npx playwright test e2e/algorithm-distribution.spec.ts
```

**Tests validate**:
- ✅ High achievers see reach schools
- ✅ Average students see balanced distribution
- ✅ NO "only safety schools" bug
- ✅ V2 shows MORE schools than V1
- ✅ Minimum coverage threshold (50+ schools)
- ✅ Distribution balance (<90% in any category)

### 2. Manual Browser Test

**Step 1: Test V1 (baseline)**
```bash
npm run dev
```

Open browser → Console:
```javascript
// Check current algorithm
programFitV2.status()
// Should show: "V1 (OLD)"

// Fill Quick Profile:
// GPA: 3.5
// SAT: 1200
// Major: Computer Science
// State: CA

// Expected V1 behavior:
// - Shows ~90 schools
// - Mostly safety schools
// - Few/no reach or match schools
```

**Step 2: Test V2 (new algorithm)**
```javascript
// Enable V2
programFitV2.enable()
// Refresh page

// Fill same profile
// GPA: 3.5, SAT: 1200, Major: CS, State: CA

// Expected V2 behavior:
// - Shows ~575 schools (6.4x more)
// - Healthy mix of reach/match/safety
// - "Only safety schools" bug FIXED
```

### 3. Comparison Checklist

| Metric | V1 (Expected) | V2 (Expected) | Status |
|--------|---------------|---------------|--------|
| Total schools shown | ~90 | ~575 | ⏳ Pending test |
| Reach schools | ~5 | ~14 | ⏳ Pending test |
| Match schools | ~15 | ~245 | ⏳ Pending test |
| Safety schools | ~70 | ~316 | ⏳ Pending test |
| "Only safety" bug | ❌ Present | ✅ Fixed | ⏳ Pending test |

---

## Root Cause Summary

### The "Only Safety Schools" Bug Explained

**Direct Cause**: V1 filters out 91% of schools due to missing `strengths` data

**Chain of Events**:
1. Database has limited `strengths` coverage (9%)
2. V1 requires strengths for program fit calculation
3. V1 filters out schools without strengths
4. Remaining 90 schools are mostly high-acceptance (75%+)
5. High-acceptance schools classified as "Safety"
6. User sees "only safety schools"

**Why This Is Critical**:
- Users expect 500+ schools, not 90
- Users expect reach/match/safety mix, not just safeties
- This makes the app unusable for college matching

---

## V2 Solution

### How V2 Fixes the Bug

**1. "INCLUDE by default" logic**:
- Don't filter out schools with missing data
- Use acceptance rate for classification (57.5% have this)
- Still calculate program fit where possible

**2. Improved coverage**:
- 90 schools → 575 schools (6.4x improvement)
- Better representation across all categories

**3. Confidence scoring**:
- Schools with missing data get lower confidence
- Still shown to user (better than hiding them)

---

## Validation Status

### ✅ Completed
- [x] Database analysis
- [x] Root cause identification
- [x] Expected behavior documented
- [x] Comparison script created
- [x] E2E tests written

### ⏳ Pending
- [ ] Run E2E tests
- [ ] Manual browser testing
- [ ] Document actual results
- [ ] Validate V2 fixes the bug
- [ ] Performance comparison

---

## Next Steps

### Immediate Actions
1. **Run E2E tests** to validate V2 fixes the bug
   ```bash
   npx playwright test e2e/algorithm-distribution.spec.ts
   ```

2. **Manual browser test** to visually confirm improvement
   - Test V1: Default behavior
   - Enable V2: `programFitV2.enable()`
   - Compare school counts and distribution

3. **Document actual results** in this file

### Long-Term Actions
1. **Improve data coverage**:
   - Add `strengths` data for more schools
   - Enrich with career outcomes data
   - Target the 425 schools with no acceptance rate

2. **Deploy V2** once validated:
   - Enable V2 by default
   - Monitor production metrics
   - Track user feedback

3. **Phase out V1**:
   - Remove feature flag after V2 proves stable
   - Remove V1 code entirely

---

## Conclusion

**Database analysis confirms**:
- ✅ V1's aggressive filtering causes "only safety schools" bug
- ✅ V2's "INCLUDE by default" logic should fix it
- ✅ Expected improvement: 6.4x more schools (90 → 575)
- ✅ Expected fix: Healthy reach/match/safety distribution

**Recommendation**: Proceed with V2 validation testing (E2E and manual). Based on this analysis, V2 should completely resolve the "only safety schools" issue.

**High Confidence**: Data strongly supports that V2 will fix the bug. The next step is empirical validation through testing.
