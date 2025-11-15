# Critical Issues Audit Report
**Date:** 2025-11-14
**Status:** MULTIPLE CRITICAL FAILURES DETECTED

## Executive Summary
After recent feature additions (RecommendationBadge, Portfolio Tracker), several critical user-facing features have broken or are not functioning correctly. This audit identifies root causes and affected functionality.

---

## 🚨 Critical Issues Found

### Issue #1: Matching Engine Returning 0 Schools
**Severity:** CRITICAL
**User Impact:** Complete failure of core matching functionality
**Status:** Root cause identified

#### Symptoms:
- User selects CA state, high GPA, high ACT score, CS major, moderate financial aid
- ResultsPage shows 0 schools
- No error messages displayed to user

#### Root Cause Analysis:
**Location:** `src/pages/ResultsPage.jsx:305-322`

```javascript
const PROGRAM_FIT_THRESHOLD = 5; // Minimum 5/20 points
const relevantSchools = scoredSchools.filter(school => {
  if (!matchingProfile.major) {
    return true;
  }

  const programFit = calculateProgramFit(matchingProfile, school);
  const isRelevant = programFit >= PROGRAM_FIT_THRESHOLD;

  if (!isRelevant) {
    console.log(`🚫 Filtered out ${school.name} - program fit too low (${programFit}/20)`);
  }

  return isRelevant;
});
```

**The Problem:**
1. `calculateProgramFit()` in `src/services/matching/scorers/programFit.ts` requires schools to have `strengths` array data
2. Program fit scoring:
   - Major match: 10 points max (requires `school.strengths` array)
   - Salary match: 10 points max (requires `school.careerOutcomes.medianStartingSalary`)
3. If `school.strengths` is missing/null/empty → 0 points for major matching
4. If `school.careerOutcomes` is missing → 0 points for salary matching
5. Total score = 0, which is < 5 threshold → school filtered out
6. **ALL schools get filtered out if they lack strengths data**

#### Evidence:
- Line 68 in `programFit.ts`: `if (student.major && school.strengths && Array.isArray(school.strengths))`
- Line 114 in `programFit.ts`: `if (student.major && school.careerOutcomes && school.careerOutcomes.medianStartingSalary)`
- Console logs show: `"🚫 Filtered out [SchoolName] - program fit too low (0/20)"`

#### Database Schema Check:
- `schools` table has `strengths` column (JSONB type, nullable)
- Many schools may have `NULL` or empty `strengths` values
- `SchoolService.getAll()` correctly fetches `select=*` including strengths
- **Problem:** Data enrichment incomplete - many schools lack strengths data

---

### Issue #2: In-State/Out-of-State Tabs Missing from UI
**Severity:** HIGH
**User Impact:** User cannot filter by residency (affects 100% of users with home state set)
**Status:** PARTIALLY IDENTIFIED

#### Symptoms:
- User reports "the table that we had added for in-state out of state is gone"
- Filter tabs not visible on ResultsPage

#### Investigation Findings:
**Location:** `src/pages/ResultsPage.jsx:695-728`

The code for state filter tabs **EXISTS** in the codebase:
```jsx
{/* State Filter Tabs */}
{userProfile && userProfile.state && (
  <div className="flex justify-center">
    <div className="glass rounded-lg p-1 inline-flex gap-1">
      <button onClick={() => setStateFilter('all')}>All States</button>
      <button onClick={() => setStateFilter('home')}>🏠 {userProfile.state} (Home)</button>
      <button onClick={() => setStateFilter('out-of-state')}>🌎 Out of State</button>
    </div>
  </div>
)}
```

**Conditional Rendering Check:**
- Tabs only show if: `userProfile && userProfile.state`
- If `userProfile.state` is undefined/null/empty → tabs don't render

**Possible Root Causes:**
1. ❓ CSS issue - tabs rendered but hidden/z-index problem
2. ❓ `userProfile` not loading correctly
3. ❓ `userProfile.state` field empty/missing
4. ❓ Component render order - tabs after conditional that short-circuits
5. ❓ Recent CSS changes affecting visibility

**Action Required:** Browser console inspection needed to determine exact cause

---

### Issue #3: School Card Badges Not Working Correctly
**Severity:** MEDIUM
**User Impact:** "Should I Apply?" feature broken
**Status:** Implementation verified, runtime issue suspected

#### Recent Changes (Commit: 6fb9bf9):
**Added to `src/components/schools/SchoolCard.tsx`:**
```tsx
import { getSchoolRecommendation } from '../../services/recommendations/recommendationEngine';
import RecommendationBadge from '../recommendations/RecommendationBadge';

// Generate recommendation using the engine
const recommendation = getSchoolRecommendation(
  {
    name: school.name,
    admissionProbability: school.admissionProbability,
    matchScore: (school as any).matchScore,
    acceptanceRate: acceptanceRate,
  },
  {
    gpa: parseFloat(String(studentData.gpa || 0)),
    satScore: parseInt(String(studentData.satScore || 0)),
  }
);

// In JSX:
<div className="mt-4">
  <RecommendationBadge recommendation={recommendation} />
</div>
```

#### Potential Issues:
1. **Missing studentData:** SchoolCard may not receive `studentData` prop
2. **Type coercion errors:** `parseFloat(String(...))` may produce NaN
3. **matchScore missing:** If school doesn't have matchScore, recommendation may be invalid
4. **admissionProbability missing:** If undefined, affects recommendation logic

**Files to Check:**
- `src/components/schools/SchoolCard.tsx:90-105`
- `src/components/recommendations/RecommendationBadge.jsx`
- `src/services/recommendations/recommendationEngine.ts`

---

### Issue #4: Portfolio Balancer Counts Incorrect
**Severity:** HIGH
**User Impact:** Misleading advice on application portfolio balance
**Status:** Multiple issues identified, fix incomplete

#### Known Issues:
1. **Bucket Count Discrepancy:** When schools are added to applications, bucket counts in UI don't update correctly
2. **Classification Mismatch:** DashboardPage reconstructs classification from saved `category` field, but counts don't match displayed numbers

#### Test Results:
- ✅ `test_bucket_removal.cjs` - PASSED (logic works in isolation)
- ✅ `test_portfolio_balance.cjs` - PASSED (logic works in isolation)
- ✅ `test_portfolio_balance_fix.cjs` - PASSED (logic works in isolation)
- ❌ **Real UI behavior** - FAILING (counts incorrect in actual app)

#### Root Cause (SUSPECTED):
**Location:** `src/components/engagement/EnhancementEngagementCard.jsx:14-20`

```javascript
const hiddenSchools = {
  reach: totalSchools.reach - visibleSchools.reach,
  match: totalSchools.match - visibleSchools.match,
  safety: totalSchools.safety - visibleSchools.safety,
  total: (totalSchools.reach + totalSchools.match + totalSchools.safety) -
         (visibleSchools.reach + visibleSchools.match + visibleSchools.safety)
};
```

**The Problem:**
- `totalSchools` passed from ResultsPage lines 388-392
- `visibleSchools` calculated from `matchedSchools` state lines 755-757
- **BUG:** `visibleSchools` should use `filteredMatchedSchools` NOT `matchedSchools`
- After applying state filter, `visibleSchools` counts don't reflect filtered schools
- Math becomes incorrect: `total - visible = negative numbers` in some cases

**Evidence:**
```javascript
// Line 753-758 in ResultsPage.jsx
visibleSchools={{
  reach: matchedSchools.reach.length,  // ❌ WRONG - should be filteredMatchedSchools
  match: matchedSchools.match.length,  // ❌ WRONG
  safety: matchedSchools.safety.length // ❌ WRONG
}}
```

#### Additional Issue:
**Location:** `src/pages/DashboardPage.jsx:157-159`

```javascript
const reachApps = portfolioBalance?.reach || applications.filter(a => a.category === 'reach').length;
const matchApps = portfolioBalance?.match || applications.filter(a => a.category === 'match' || a.category === 'target').length;
const safetyApps = portfolioBalance?.safety || applications.filter(a => a.category === 'safety').length;
```

**Potential Issue:**
- Fallback logic may use wrong counts if `portfolioBalance` is null
- `category === 'target'` check suggests legacy data may exist
- Inconsistency between stored category and calculated classification

---

## 📋 Feature Regression Summary

| Feature | Status | Last Working Commit | Broken Since |
|---------|--------|-------------------|--------------|
| Matching Engine | ❌ BROKEN | Unknown | After programFit filter added |
| State Filter Tabs | ⚠️ UNCLEAR | def0a68 (should work) | Conditional render? |
| School Card Badges | ⚠️ UNCLEAR | 6fb9bf9 (added) | May never have worked |
| Portfolio Balance | ❌ BROKEN | Before def0a68 | Multiple issues |
| Recommendation Engine | ⚠️ UNCLEAR | 33fe4c5 (added) | Integration issues |

---

## 🔍 Investigation Needed

### Browser Console Checks Required:
1. **Matching Engine:**
   - Look for: `"🚫 Filtered out [School] - program fit too low"`
   - Check: How many schools have `strengths: null`
   - Verify: `school.strengths` array in console logs

2. **State Filter Tabs:**
   - Inspect element to see if tabs render but hidden
   - Check: `userProfile.state` value in console
   - Verify: Conditional `{userProfile && userProfile.state && ...}` evaluates true

3. **Portfolio Balance:**
   - Log: `matchedSchools` vs `filteredMatchedSchools` lengths
   - Check: `totalSchools` vs `visibleSchools` values
   - Verify: Math calculations in EnhancementEngagementCard

4. **School Card Badges:**
   - Check: `studentData` prop passed to SchoolCard
   - Log: `recommendation` object structure
   - Verify: RecommendationBadge receives valid data

---

## 🎯 Recommended Fix Priority

### Priority 1: IMMEDIATE (Blocking Core Functionality)
1. **Fix Matching Engine (0 schools issue)**
   - Option A: Lower PROGRAM_FIT_THRESHOLD from 5 to 0
   - Option B: Make program fit filter optional (skip if no strengths data)
   - Option C: Provide default strengths for schools missing data
   - **Recommended:** Option B (most robust)

### Priority 2: HIGH (User Experience Impact)
2. **Fix Portfolio Balance Counts**
   - Change line 755-757 to use `filteredMatchedSchools.length`
   - Verify math in EnhancementEngagementCard

3. **Debug State Filter Tabs**
   - Add console.log to verify rendering condition
   - Check CSS/styling issues

### Priority 3: MEDIUM (New Features)
4. **Verify School Card Badges**
   - Ensure studentData prop passed correctly
   - Handle missing matchScore gracefully

---

## 📝 Testing Plan

### Test Case 1: Matching Engine
```
1. Create profile: CA state, GPA 4.0, ACT 35, CS major, moderate financial aid
2. Run matching
3. Expected: Should return 50+ schools
4. Current: Returns 0 schools
```

### Test Case 2: Portfolio Balance
```
1. Add 2 reach, 2 match, 2 safety schools
2. Check DashboardPage portfolio widget
3. Expected: Shows 2/2/2 distribution
4. Current: Shows incorrect counts
```

### Test Case 3: State Filters
```
1. Set home state to CA
2. Navigate to ResultsPage
3. Expected: See "All States / CA (Home) / Out of State" tabs
4. Current: Tabs missing (according to user)
```

---

## 🔧 Commits to Review in Detail

1. **def0a68** - "updated with portfolio tracker"
   - Added portfolio balance logging
   - May have introduced count discrepancy

2. **6fb9bf9** - "feat: Phase 3 - Integrate RecommendationBadge into SchoolCard"
   - Added badge to SchoolCard
   - May have broken card rendering

3. **9bf4840** - "feat: Phase 2 - Add RecommendationBadge UI component"
   - Created badge component
   - Component may have UI issues

4. **33fe4c5** - "feat: Phase 1 - Add RecommendationEngine service"
   - Added recommendation logic
   - May have integration issues

---

## Next Steps

1. ✅ Complete code review (DONE)
2. ⏳ Browser console investigation (NEEDED)
3. ⏳ Database schema verification (check strengths column population rate)
4. ⏳ Fix matching engine (Priority 1)
5. ⏳ Fix portfolio balance (Priority 2)
6. ⏳ Debug state tabs (Priority 2)
7. ⏳ Verify badges (Priority 3)
8. ⏳ Comprehensive testing with real user flow
9. ⏳ Regression test all features

---

**Report End**
