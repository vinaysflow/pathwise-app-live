# Debug: Why Only Safety Schools Show Up

## Problem

When testing locally, **only safety schools** appear in results. Reach and match schools are missing.

## Root Cause

This is **NOT related to programFit.v2** - it's a classification algorithm issue. Here's what's happening:

### The Flow:
```
1. calculateProgramFit() → Filters schools by major relevance ✅
2. calculateMatchScore() → Scores all schools ✅
3. classifySchool() → Classifies as reach/match/safety ❌ (issue here)
```

### Why Classification May Be Wrong:

The `classifySchool()` function calculates admission probability based on:

```typescript
// Lines 323-349 in ResultsPage.jsx
const programFit = calculateProgramFit(matchingProfile, school);
const adaptiveThreshold = hasCareerData ? 5 : 2;
const isRelevant = programFit >= adaptiveThreshold;
```

**Problem**: If programFit V2 is returning 0 for schools due to:
1. Missing `strengths` data in database
2. Threshold too high (5 points requires exact match + good salary)
3. Keyword matching too strict

Then ALL schools get filtered out except those with 95%+ acceptance rate (auto-admit safeties).

---

## Quick Diagnosis

### Step 1: Check Console Logs

Open browser console (F12) and look for these logs:

```javascript
// Good output:
✅ Program fit filter: 998 → 800 schools (removed 198 irrelevant schools)
✅ Schools categorized: { reach: 250, match: 350, safety: 200, total: 800 }

// Bad output (only safeties):
✅ Program fit filter: 998 → 150 schools (removed 848 irrelevant schools) // ❌ Too many filtered
✅ Schools categorized: { reach: 0, match: 0, safety: 150, total: 150 } // ❌ Only safeties
```

### Step 2: Check Student Profile

The issue may be with the student profile not having test scores or GPA:

```javascript
// In console, check:
console.log('Student profile:', matchingProfile);

// Expected output:
{
  gpa: 3.5,
  satScore: 1300,
  major: "Computer Science",
  homeState: "CA"
}

// Bad output (missing data):
{
  gpa: null,        // ❌ No GPA
  satScore: null,   // ❌ No test score
  major: "Computer Science",
  homeState: "CA"
}
```

**Why this matters**: If GPA/SAT are null, the admission probability calculator can't work properly and may default all schools to "safety" classification.

---

## Potential Causes & Fixes

### Cause 1: Missing GPA/SAT in Student Profile

**Check**: Open browser → Console → Look for "👤 Transformed Profile for Matching"

**Fix**: Make sure Quick Profile is saving GPA and test scores properly.

**Temporary Workaround**:
```javascript
// In browser console:
localStorage.setItem('profile', JSON.stringify({
  gpa_range: { min: 3.4, max: 3.7, display: "3.4 - 3.7" },
  test_score_range: { min: 1200, max: 1400, display: "1200 - 1400" },
  interests: "Computer Science",
  state: "CA"
}));
// Refresh page
```

---

### Cause 2: ProgramFit Filter Too Aggressive

**Check**: Look for "🚫 Filtered out" messages in console

**Fix**: Lower the threshold temporarily:

Edit `src/pages/ResultsPage.jsx` (lines 324-325):

```javascript
// Before:
const BASE_THRESHOLD = 2;  // Base minimum
const FULL_THRESHOLD = 5;  // Full threshold

// After (more lenient):
const BASE_THRESHOLD = 0;  // Allow ALL schools temporarily
const FULL_THRESHOLD = 2;  // Lower threshold
```

This will show MORE schools, including those with missing data.

---

### Cause 3: Schools Missing `strengths` Data in Database

**Check**: In console, look for schools and check their data:

```javascript
// Sample school data:
{
  name: "Stanford University",
  strengths: null,  // ❌ No strengths data
  careerOutcomes: null  // ❌ No career data
}
```

**Impact**: If most schools have `null` strengths, programFit returns 0, and they get filtered out.

**Fix**: The programFit.v2 algorithm should INCLUDE schools with missing data, but V1 (old algorithm) does NOT.

**Solution**: Enable programFit V2 to use the "INCLUDE by default" logic:

```javascript
// In browser console:
programFitV2.enable()
// Refresh page
```

---

### Cause 4: Classification Algorithm Too Conservative

**Check**: Look at admission probability calculations in console

**Symptoms**: All schools showing 95%+ admission chance (classified as safety)

**Why**: If student's GPA/SAT are not being compared properly to school's ranges, the multiplier may default to 1.0, making everything a "safety."

**Debug**:
```javascript
// In console, check a specific school:
const school = matchedSchools.safety[0];
console.log('School:', school);
console.log('Acceptance rate:', school.acceptanceRate);
console.log('Student GPA:', matchingProfile.gpa);
console.log('School GPA range:', school.gpaLower, '-', school.gpaUpper);
```

---

## Testing Checklist

### ✅ Enable programFit V2 First

```javascript
programFitV2.enable()
// Refresh page
```

**Why**: V2 has the "INCLUDE by default" fix that prevents over-filtering.

### ✅ Check Student Profile in Console

Look for this log:
```
👤 Transformed Profile for Matching: { gpa: 3.5, satScore: 1300, ... }
```

Make sure `gpa` and `satScore` are NOT null.

### ✅ Check School Filtering

Look for this log:
```
✅ Program fit filter: 998 → X schools
```

- If X < 200: **Problem** - Too many filtered out
- If X > 600: **Good** - Reasonable filtering

### ✅ Check Categorization

Look for this log:
```
✅ Schools categorized: { reach: X, match: Y, safety: Z, total: N }
```

- **Good**: Reach + Match + Safety all have schools
- **Bad**: Only Safety has schools → Classification issue

---

## Expected Behavior

### With programFit V2 ENABLED:

```
🔬 Using ProgramFit V2 (NEW algorithm)
✅ Program fit filter: 998 → 850 schools (more inclusive)
✅ Schools categorized: {
  reach: 280,
  match: 420,
  safety: 150,
  total: 850
}
```

### With programFit V1 (old):

```
📊 Using ProgramFit V1 (OLD algorithm)
✅ Program fit filter: 998 → 166 schools (83% filtered out)
✅ Schools categorized: {
  reach: 0,
  match: 0,
  safety: 166,
  total: 166
}
```

**Why V1 is worse**: It filters out schools with missing `strengths` data, leaving only high-acceptance schools (safeties).

---

## Recommended Fix

### Option 1: Enable V2 (Quick Fix)

```javascript
// Browser console:
programFitV2.enable()
// Refresh
```

This should immediately show more reach and match schools.

### Option 2: Lower Thresholds (Temporary)

Edit `ResultsPage.jsx` lines 324-325:

```javascript
const BASE_THRESHOLD = 0;  // Was: 2
const FULL_THRESHOLD = 2;  // Was: 5
```

This makes the filter more lenient, showing more schools.

### Option 3: Fix Student Profile (If Missing Data)

If the issue is missing GPA/SAT in the profile:

1. Go back to Quick Profile page
2. Re-enter GPA and test scores
3. Save and return to results

---

## Long-Term Fix

The real solution is to:

1. **Use programFit V2 by default** (after testing validates it)
2. **Ensure database has `strengths` data** for most schools
3. **Validate student profile** has GPA/SAT before matching

---

## Debug Commands

### Check Current Algorithm

```javascript
programFitV2.status()
// Should show: "V2 (NEW)" or "V1 (OLD)"
```

### Check Filtered Schools

```javascript
// See which schools were filtered out:
// (Look for console log: "🚫 Filtered out X schools")
```

### Force Include All Schools (Testing)

Edit `ResultsPage.jsx` line 327-346, comment out the filter:

```javascript
// const relevantSchools = scoredSchools.filter(...);
const relevantSchools = scoredSchools; // Show ALL schools (no filter)
```

This will show every school regardless of programFit, helping you see if classification works.

---

## Summary

**If only safety schools show up:**

1. ✅ **Enable programFit V2**: `programFitV2.enable()`
2. ✅ **Check student profile**: Make sure GPA/SAT are present
3. ✅ **Check console logs**: Look for filtering and categorization stats
4. ✅ **Lower thresholds**: Temporarily set `BASE_THRESHOLD = 0`

**Most likely cause**: programFit V1 (old algorithm) is too aggressive at filtering schools with missing data. V2 fixes this with "INCLUDE by default" logic.

**Quick solution**: Enable V2 and refresh the page.
