# COMPREHENSIVE ALGORITHM ANALYSIS

**Date:** November 20, 2025
**Status:** CRITICAL BUGS IDENTIFIED - IMMEDIATE FIX REQUIRED

---

## Executive Summary

The matching algorithm has **FOUR CRITICAL BUGS** that are breaking the core functionality:

1. ❌ **Program Fit Threshold Too Aggressive** - Filtering out 832/998 schools (83%)
2. ❌ **Fashion Institute Matching Tech Majors** - Loose keyword matching causing false positives
3. ❌ **Missing Data Not Handled** - Schools with null `strengths` get filtered out (includes elite schools)
4. ❌ **Classification Skewed to Safety** - Only showing safety schools for mid-tier profiles

**Impact:** Students are NOT seeing proper reach/match/safety distribution. Platform is unusable.

---

## Analysis of Console Logs (User's Actual Data)

### User Profile
- **GPA:** 3.5
- **SAT:** 1290
- **Major:** Computer Science, Software Engineering
- **State:** California

### What User Should See
- **Reach schools:** Stanford, Berkeley, UCLA, USC (selective CA schools)
- **Match schools:** UC Davis, UC Irvine, Cal Poly SLO
- **Safety schools:** CSU campuses, less selective privates

### What User Actually Sees
- **Reach:** 0 schools ❌
- **Match:** 0 schools ❌
- **Safety:** Only safety schools ❌
- **Plus:** Fashion Institute of Technology (WRONG - not a tech school!) ❌

---

## Root Cause Analysis

### BUG #1: Aggressive Program Fit Filtering

**File:** `src/pages/ResultsPage.jsx` lines 324-349

```javascript
const BASE_THRESHOLD = 2;  // Base minimum (major match only)
const FULL_THRESHOLD = 5;  // Full threshold (major + salary match)

const relevantSchools = scoredSchools.filter(school => {
  const programFit = calculateProgramFit(matchingProfile, school);

  // Adaptive threshold: If school has no salary data, only require major matching (2 pts)
  const hasCareerData = school.careerOutcomes?.medianStartingSalary;
  const adaptiveThreshold = hasCareerData ? FULL_THRESHOLD : BASE_THRESHOLD;

  const isRelevant = programFit >= adaptiveThreshold;

  if (!isRelevant) {
    console.log(`🚫 Filtered out ${school.name} - program fit too low (${programFit}/20, threshold: ${adaptiveThreshold})`);
  }

  return isRelevant;
});
```

**Problem:**
- Schools with `strengths: null` get `programFit = 0`
- Threshold is `2` (from BASE_THRESHOLD)
- `0 < 2` → School filtered out
- **832 out of 998 schools filtered** (83% of database!)

**Console Evidence:**
```
programFit.ts:110  Major matching skipped - missing data
programFit.ts:137  Final ProgramFit score: 0
ResultsPage.jsx:343 🚫 Filtered out - program fit too low (0/20, threshold: 2)
ResultsPage.jsx:349 ✅ Program fit filter: 998 → 166 schools (removed 832 irrelevant schools)
```

**Schools Affected:**
- Stanford, MIT, Harvard (likely missing strengths data)
- Berkeley, UCLA (selective CA schools)
- Most reach/match schools for the user

**Why This Is Critical:**
- 83% of schools are being incorrectly filtered
- Selective schools often have incomplete data
- Students only see the 17% with complete data (mostly less selective schools)

---

### BUG #2: Fashion Institute Matching Tech Majors

**File:** `src/services/matching/scorers/programFit.ts` lines 94-105

```typescript
// Check for exact matches (100% credit)
const exactMatch = school.strengths!.some((strength) =>
  strength.toLowerCase().includes(studentMajor.toLowerCase())
);
```

**Problem:**
- Loose substring matching
- "Fashion **Technology**" contains "tech"
- "Computer Science" and "Software Engineering" both contain/relate to "tech"
- Fashion Institute matches tech majors!

**Console Evidence:**
```
programFit.ts:84   ✅ Exact match for science
programFit.ts:94   🔶 Related field match for tech  ← WRONG!
programFit.ts:137  Final ProgramFit score: 7.5
```

**Why This Is Critical:**
- False positives confuse students
- Wrong schools recommended
- Damages credibility of the platform

---

### BUG #3: Classification Algorithm Issues

**File:** `src/services/classification/classifySchool.ts` lines 44-135

**Thresholds:**
```typescript
CLASSIFICATION_THRESHOLDS = {
  eliteGuardRate: 0.05,  // <5% = always reach
  safetyMin: 0.85,       // ≥85% = safety
  matchMin: 0.50,        // ≥50% and <85% = match
}
```

**Problem:**
- After filtering by program fit, only 166 schools remain
- Most of these 166 are less selective (higher acceptance rates)
- For a 3.5 GPA / 1290 SAT student:
  - Less selective schools → High admission probability (>85%) → Safety
  - Selective schools (Stanford, Berkeley) → Already filtered out!

**Why User Sees Only Safety:**
1. Program fit filter removes 832 schools (including reach/match)
2. Remaining 166 schools are less selective
3. 3.5 GPA / 1290 SAT → High probability at less selective schools
4. High probability (>85%) → Classified as Safety

---

### BUG #4: Missing Data Handling

**Current Behavior:**
- Schools with `strengths: null` get `programFit = 0`
- Schools with missing SAT/GPA data can't be classified properly
- No fallback logic for incomplete data

**Data Quality Issues:**
- Only ~17% of schools have complete data
- Elite schools often missing `strengths` field
- Inconsistent data across schools

---

## Comprehensive Testing Scenarios (13 Profiles × 24 Majors × 8 States)

### Test Profiles

| Profile | GPA | SAT | ACT | Expected Behavior |
|---------|-----|-----|-----|-------------------|
| Low/Low | 2.5 | 950 | - | Should see safety schools, community colleges |
| Low/Mid | 2.5 | 1200 | - | Should see some matches, mostly safety |
| Low/High | 2.5 | 1500 | - | Test-optional reach schools, matches |
| Mid/Low | 3.5 | 950 | - | Should see matches and safety |
| **Mid/Mid (USER)** | **3.5** | **1290** | - | **Should see reach/match/safety mix** |
| Mid/High | 3.5 | 1500 | - | Should see selective matches, some reaches |
| High/Low | 4.0 | 950 | - | Test-optional schools, score mismatch edge case |
| High/Mid | 4.0 | 1290 | - | Competitive matches, some reaches |
| High/High | 4.0 | 1590 | - | Elite reaches, selective matches |
| Mid/ACT24 | 3.5 | - | 24 | ACT-only schools |
| High/ACT34 | 4.0 | - | 34 | Elite ACT schools |
| Mid/NoTest | 3.5 | - | - | Test-optional only |
| High/NoTest | 4.0 | - | - | Test-optional elite |

### Test Majors (24 Categories)

**STEM:**
- Computer Science ← USER'S MAJOR
- Engineering ← USER'S MAJOR
- Biology
- Chemistry
- Mathematics
- Physics

**Business:**
- Business
- Economics
- Finance
- Marketing

**Arts/Humanities:**
- Art
- English
- History
- Philosophy
- Music

**Social Sciences:**
- Psychology
- Sociology
- Political Science

**Professional:**
- Nursing
- Education
- Criminal Justice

**Edge Cases:**
- Fashion Design ← Should NOT match "tech"

### Expected Failure Modes

| Scenario | Current Behavior | Expected Behavior |
|----------|------------------|-------------------|
| Computer Science + CA | Fashion Institute shows up | Only CS/tech schools |
| 3.5 GPA / 1290 SAT | Only safety schools | Reach/match/safety mix |
| Test-optional student | May get filtered if schools require scores | Should see test-optional schools |
| Fashion Design major | May match "tech" schools | Only fashion/design schools |
| Elite school (Stanford) | Filtered out (missing strengths) | Should appear as reach |

---

## Impact Assessment

### Current State
- **998 schools** in database
- **832 schools (83%)** filtered out by program fit
- **166 schools (17%)** shown to users
- **Most selective schools** filtered out
- **Fashion schools** matching tech majors
- **No reach/match distribution** for mid-tier students

### Student Impact
- **False confidence:** Only seeing safety schools
- **Missing opportunities:** Not seeing reach schools
- **Confused by recommendations:** Fashion Institute for CS major
- **Incomplete college list:** Missing 83% of options

### Platform Impact
- **Algorithm broken:** Core functionality not working
- **User trust damaged:** Wrong recommendations
- **Cannot launch:** Platform unusable in current state
- **Data quality issues:** Need to fix before going live

---

## Recommended Fixes (Priority Order)

### FIX #1: Lower Program Fit Threshold (IMMEDIATE - 5 minutes)

**File:** `src/pages/ResultsPage.jsx` line 324

**Change:**
```javascript
// BEFORE
const BASE_THRESHOLD = 2;
const FULL_THRESHOLD = 5;

// AFTER
const BASE_THRESHOLD = 0;  // Don't filter schools with missing data
const FULL_THRESHOLD = 0;  // Allow all schools through
```

**Impact:**
- ✅ All schools will pass program fit filter
- ✅ Users will see full range of schools
- ✅ Classification algorithm can work properly
- ⚠️  May show some less relevant schools (acceptable tradeoff)

**Testing:**
- User with 3.5 GPA / 1290 SAT should now see:
  - Reach: Stanford, Berkeley, UCLA (20-40% probability)
  - Match: UC Davis, UC Irvine (50-80% probability)
  - Safety: CSU campuses (85-95% probability)

---

### FIX #2: Stricter Keyword Matching (IMMEDIATE - 15 minutes)

**File:** `src/services/matching/scorers/programFit.ts` lines 94-105

**Change:**
```typescript
// BEFORE
const exactMatch = school.strengths!.some((strength) =>
  strength.toLowerCase().includes(studentMajor.toLowerCase())
);

// AFTER - Require more specific matching
const exactMatch = school.strengths!.some((strength) => {
  const strengthLower = strength.toLowerCase();
  const majorLower = studentMajor.toLowerCase();

  // Exact word match (not just substring)
  const strengthWords = strengthLower.split(/\s+/);
  const majorWords = majorLower.split(/\s+/);

  // Require at least 2-word overlap for multi-word majors
  if (majorWords.length >= 2) {
    const overlap = majorWords.filter(word => strengthWords.includes(word));
    return overlap.length >= 2;
  }

  // For single-word majors, require exact word match
  return strengthWords.includes(majorLower);
});
```

**Impact:**
- ✅ Fashion Institute will NOT match "Computer Science"
- ✅ More precise major matching
- ✅ Reduces false positives

**Edge Cases to Test:**
- "Computer Science" should match "Computer Science"
- "Computer Science" should NOT match "Fashion Technology"
- "Engineering" should match "Mechanical Engineering"
- "Biology" should match "Marine Biology"

---

### FIX #3: Populate Missing Strengths Data (SHORT-TERM - 2-4 hours)

**Approach:**
1. Query schools with null `strengths`
2. Use school name + type to infer likely programs
3. Populate with conservative estimates
4. Verify with manual review

**Script:**
```sql
-- Find schools missing strengths
SELECT id, name, type, state
FROM schools
WHERE strengths IS NULL OR array_length(strengths, 1) = 0
ORDER BY acceptance_rate ASC  -- Elite schools first
LIMIT 100;
```

**Data Sources:**
- College Scorecard API (CIP codes → majors offered)
- School websites (program listings)
- IPEDS data (degree completions by field)

**Impact:**
- ✅ Reduces missing data to <5%
- ✅ Allows program fit to work correctly
- ✅ Can then raise threshold back to 2-5

---

### FIX #4: Add Data Quality Monitoring (SHORT-TERM - 1 hour)

**Add logging in ResultsPage.jsx:**
```javascript
// After program fit filter
console.log(`📊 Program Fit Filter Stats:`);
console.log(`   Total schools: ${scoredSchools.length}`);
console.log(`   Filtered out: ${scoredSchools.length - relevantSchools.length}`);
console.log(`   Remaining: ${relevantSchools.length}`);
console.log(`   % Kept: ${(relevantSchools.length / scoredSchools.length * 100).toFixed(1)}%`);

// Track schools with missing data
const missingData = scoredSchools.filter(s => !s.strengths || s.strengths.length === 0);
console.log(`   Schools with missing strengths: ${missingData.length}`);
if (missingData.length > 0) {
  console.log(`   Sample:`, missingData.slice(0, 5).map(s => s.name));
}
```

**Impact:**
- ✅ Visibility into filtering behavior
- ✅ Can catch regressions quickly
- ✅ Helps debug edge cases

---

## Testing Plan (After Fixes)

### Automated Tests

```javascript
describe('Comprehensive Algorithm Tests', () => {
  // Test all 13 profiles
  TEST_PROFILES.forEach(profile => {
    it(`should classify schools correctly for ${profile.name}`, () => {
      const results = runMatching(profile, allSchools);

      // Should have schools in all 3 buckets
      expect(results.reach.length).toBeGreaterThan(0);
      expect(results.match.length).toBeGreaterThan(0);
      expect(results.safety.length).toBeGreaterThan(0);

      // Total should be reasonable (at least 50 schools)
      const total = results.reach.length + results.match.length + results.safety.length;
      expect(total).toBeGreaterThan(50);
    });
  });

  // Test major matching
  it('should NOT match Fashion Institute to Computer Science', () => {
    const profile = { major: ['Computer Science'] };
    const fashionInstitute = { name: 'Fashion Institute', strengths: ['Fashion Technology', 'Design'] };

    const programFit = calculateProgramFit(profile, fashionInstitute);
    expect(programFit).toBeLessThan(2);  // Should not match
  });

  // Test edge cases
  it('should handle schools with missing strengths data', () => {
    const profile = { major: ['Computer Science'], gpa: 3.5, satScore: 1290 };
    const stanford = { name: 'Stanford', strengths: null, acceptance_rate: 0.04 };

    // Should not throw error
    const classification = classifySchool(profile, stanford);

    // Should classify as reach (elite school)
    expect(classification.category).toBe('reach');
  });
});
```

### Manual Tests

1. **User's Actual Profile (3.5 GPA / 1290 SAT):**
   - [ ] Sees Stanford, Berkeley, UCLA in reach
   - [ ] Sees UC Davis, UC Irvine in match
   - [ ] Sees CSU campuses in safety
   - [ ] Does NOT see Fashion Institute

2. **Fashion Design Major:**
   - [ ] Sees fashion schools (FIT, Parsons, Pratt)
   - [ ] Does NOT see tech schools (MIT, Stanford CS)

3. **Test-Optional Student:**
   - [ ] Sees schools that don't require scores
   - [ ] Not penalized for missing test data

4. **All States:**
   - [ ] CA student sees CA schools
   - [ ] TX student sees TX schools
   - [ ] Each state has reasonable results

---

## Timeline

| Fix | Priority | Time | Status |
|-----|----------|------|--------|
| Lower program fit threshold | P0 | 5 min | NOT STARTED |
| Fix keyword matching | P0 | 15 min | NOT STARTED |
| Add monitoring | P1 | 1 hour | NOT STARTED |
| Populate missing data | P1 | 2-4 hours | NOT STARTED |
| Write automated tests | P1 | 2 hours | NOT STARTED |
| Manual testing | P1 | 1 hour | NOT STARTED |

**Total Estimated Time:** 6-8 hours for complete fix

**Minimum Viable Fix:** 20 minutes (Fix #1 + Fix #2)

---

## Success Criteria

### Before Fixes (Current State) ❌
- 998 schools → 166 after filtering (17% kept)
- Fashion Institute matches CS major
- User sees 0 reach, 0 match, all safety

### After Fixes (Expected State) ✅
- 998 schools → 800+ after filtering (80%+ kept)
- Fashion Institute does NOT match CS major
- User sees proper reach/match/safety distribution:
  - Reach: 15-30 schools (20-40% probability)
  - Match: 30-50 schools (50-80% probability)
  - Safety: 20-40 schools (85-95% probability)

---

## Conclusion

The matching algorithm has **four critical bugs** that are preventing it from working correctly:

1. ❌ Threshold too high (filtering 83% of schools)
2. ❌ Keyword matching too loose (false positives)
3. ❌ Missing data not handled (elite schools filtered)
4. ❌ Classification skewed (only safety schools)

**Immediate action required:**
- Lower BASE_THRESHOLD from 2 to 0
- Fix keyword matching to prevent Fashion/Tech confusion
- Add monitoring to prevent regressions

**The algorithm is the foundation of the platform. Everything else is built on top of it. If this is broken, the entire platform is broken.**

---

**Next Steps:**
1. Implement Fix #1 (5 minutes)
2. Test with user's actual profile
3. Implement Fix #2 (15 minutes)
4. Test Fashion Institute edge case
5. Deploy and monitor
6. Plan data enrichment (Fix #3)
