# Comprehensive Testing Plan - SchoolCard Badge Integration
**Date:** 2025-11-14
**Approach:** TDD + E2E + Manual Testing with Complete User Flow Coverage
**Status:** ⏳ AWAITING APPROVAL

---

## Overview

This plan ensures we add RecommendationBadge to school cards WITHOUT breaking any existing functionality. Every line of code will be tested before and after changes.

---

## Phase 1: Pre-Implementation Testing (Baseline)

### 1.1 Document Current Working State
**Goal:** Capture what works NOW so we can verify it still works AFTER

**Tests:**
```javascript
✅ Matching engine returns 193 schools
✅ State filter tabs visible and functional
✅ Add to Applications button works
✅ View Details modal opens
✅ Portfolio balance shows correct counts
✅ Schools render in all 3 categories
```

**Manual Checklist:**
- [ ] Open http://localhost:3000/results
- [ ] Count visible schools (should be 50+)
- [ ] Click "Add to Applications" on 3 schools
- [ ] Verify alert shows each time
- [ ] Click school card - verify modal opens
- [ ] Click "CA (Home)" tab - verify filtering
- [ ] Click "Out of State" tab - verify filtering
- [ ] Go to /dashboard
- [ ] Verify portfolio balance shows correct counts
- [ ] Screenshot everything working

### 1.2 Create Baseline E2E Test
```javascript
// tests/e2e/baseline-functionality.spec.ts
test('BASELINE: Add to Applications works', async ({ page }) => {
  await page.goto('/results');
  await page.waitForSelector('.school-card');

  // Find first "Add to Applications" button
  const addButton = page.locator('text=Add to Applications').first();

  // Click it
  await addButton.click();

  // Verify alert appears
  await expect(page.locator('text=added to applications')).toBeVisible();
});
```

**Acceptance Criteria:**
- ✅ Test MUST pass before we change anything
- ✅ If test fails, fix environment first

---

## Phase 2: Analyze Required Changes

### 2.1 Identify Missing Props
**From failure post-mortem:**

SchoolCard.tsx REQUIRES:
```typescript
interface SchoolCardProps {
  school: School;                    // ✅ Have
  studentData: StudentData;          // ❌ Need to create
  onCardClick?: (school) => void;    // ✅ Have (handleViewDetails)
  onAddToApplications?: (school, insights) => void;  // ✅ Have (handleAddToApplications)
  generateInsights?: (school, major) => any;  // ❌ MISSING - THIS BROKE IT LAST TIME
  getScholarshipsCount?: (name, data) => number;  // ⚠️ Optional
  computePercentiles?: (student, school) => Percentiles;  // ⚠️ Optional
}
```

### 2.2 Required Functions to Create

**Function 1: createStudentData**
```javascript
const createStudentData = (profile) => {
  return {
    homeState: profile.state || '',
    gpa: profile.gpa_range ? (profile.gpa_range.min + profile.gpa_range.max) / 2 : profile.gpa || 0,
    satScore: profile.test_score_range ? (profile.test_score_range.min + profile.test_score_range.max) / 2 : profile.satScore || 0,
    actScore: profile.actScore || 0,
    major: profile.interests || profile.major || ''
  };
};
```

**Function 2: generateInsights** (CRITICAL - missing last time)
```javascript
const generateInsights = (school, major) => {
  return {
    school_name: school.name,
    major: major,
    admission_probability: school.admissionProbability,
    match_score: school.matchScore,
    category: school.category,
    state: school.state,
    acceptance_rate: school.acceptance_rate
  };
};
```

**Function 3: getScholarshipsCount** (Optional but improves UX)
```javascript
const getScholarshipsCount = (schoolName, studentData) => {
  // Simple implementation - can enhance later
  return 0; // Placeholder
};
```

**Function 4: computePercentiles** (Optional)
```javascript
const computePercentiles = (student, school) => {
  if (!school.sat_25th || !school.sat_75th) return null;

  const satPercentile = ((student.satScore - school.sat_25th) / (school.sat_75th - school.sat_25th)) * 100;
  const gpaPercentile = school.gpa_25th && school.gpa_75th
    ? ((student.gpa - school.gpa_25th) / (school.gpa_75th - school.gpa_25th)) * 100
    : null;

  return {
    satPercentile: Math.max(0, Math.min(100, satPercentile)),
    gpaPercentile: gpaPercentile ? Math.max(0, Math.min(100, gpaPercentile)) : null
  };
};
```

---

## Phase 3: Write Tests (TDD Red Phase)

### 3.1 Unit Tests

**File:** `src/pages/__tests__/ResultsPage.helpers.test.js`

```javascript
describe('Helper Functions', () => {
  describe('createStudentData', () => {
    it('converts gpa_range to single value', () => {
      const profile = { gpa_range: { min: 3.5, max: 4.0 } };
      const result = createStudentData(profile);
      expect(result.gpa).toBe(3.75);
    });

    it('handles missing gpa_range', () => {
      const profile = {};
      const result = createStudentData(profile);
      expect(result.gpa).toBe(0);
    });

    it('maps interests to major', () => {
      const profile = { interests: 'Computer Science' };
      const result = createStudentData(profile);
      expect(result.major).toBe('Computer Science');
    });
  });

  describe('generateInsights', () => {
    it('creates insights object with all required fields', () => {
      const school = {
        name: 'Stanford',
        admissionProbability: 15,
        matchScore: 85,
        category: 'reach'
      };
      const result = generateInsights(school, 'CS');
      expect(result.school_name).toBe('Stanford');
      expect(result.major).toBe('CS');
    });

    it('handles missing fields gracefully', () => {
      const school = { name: 'Test' };
      const result = generateInsights(school, 'Math');
      expect(result).toBeDefined();
      expect(result.school_name).toBe('Test');
    });
  });
});
```

### 3.2 Integration Tests

**File:** `src/pages/__tests__/ResultsPage.SchoolCard.integration.test.jsx`

```javascript
describe('SchoolCard Integration', () => {
  it('passes all required props to SchoolCard', () => {
    const { container } = render(<ResultsPage />);

    // Wait for schools to load
    await waitFor(() => {
      expect(screen.getAllByTestId('school-card').length).toBeGreaterThan(0);
    });

    // Verify SchoolCard was called with required props
    expect(mockSchoolCard).toHaveBeenCalledWith(
      expect.objectContaining({
        school: expect.any(Object),
        studentData: expect.any(Object),
        onCardClick: expect.any(Function),
        onAddToApplications: expect.any(Function),
        generateInsights: expect.any(Function)  // ✅ CRITICAL
      }),
      expect.anything()
    );
  });

  it('Add to Applications button calls handler', async () => {
    const { container } = render(<ResultsPage />);

    await waitFor(() => {
      expect(screen.getAllByText('Add to Applications').length).toBeGreaterThan(0);
    });

    const addButton = screen.getAllByText('Add to Applications')[0];
    fireEvent.click(addButton);

    // Verify handler was called
    await waitFor(() => {
      expect(mockOnAddToApplications).toHaveBeenCalled();
    });
  });
});
```

### 3.3 E2E Tests

**File:** `tests/e2e/school-card-functionality.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test.describe('SchoolCard Functionality', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());

    // Create test profile
    await page.goto('/quick-profile');
    // Fill out form...
    await page.goto('/results');
    await page.waitForLoadState('networkidle');
  });

  test('Add to Applications button works', async ({ page }) => {
    // Wait for schools to load
    await page.waitForSelector('button:has-text("Add to Applications")');

    // Get initial application count
    const initialApps = await page.evaluate(() => {
      return JSON.parse(localStorage.getItem('applications') || '[]').length;
    });

    // Click first "Add to Applications" button
    await page.click('button:has-text("Add to Applications")');

    // Wait for alert or success indicator
    await page.waitForTimeout(1000);

    // Verify application was added
    const newApps = await page.evaluate(() => {
      return JSON.parse(localStorage.getItem('applications') || '[]').length;
    });

    expect(newApps).toBe(initialApps + 1);
  });

  test('View Details modal opens', async ({ page }) => {
    // Click first school card
    await page.click('.school-card');

    // Verify modal is visible
    await expect(page.locator('[role="dialog"]')).toBeVisible();
  });

  test('RecommendationBadge is visible', async ({ page }) => {
    // Wait for schools
    await page.waitForSelector('.school-card');

    // Look for recommendation badge
    const badges = await page.locator('[data-testid="recommendation-badge"]').count();
    expect(badges).toBeGreaterThan(0);
  });

  test('State filter works', async ({ page }) => {
    // Click "CA Home" tab
    await page.click('button:has-text("CA (Home)")');
    await page.waitForTimeout(500);

    // Verify only CA schools visible
    const schoolStates = await page.$$eval('.school-card', cards =>
      cards.map(card => card.textContent)
    );

    // All should mention CA
    schoolStates.forEach(text => {
      expect(text).toContain('CA');
    });
  });
});
```

---

## Phase 4: Implementation (TDD Green Phase)

### 4.1 Change Sequence

**Change 1:** Add import
```javascript
import { SchoolCard } from '../components/schools/SchoolCard';
```

**Change 2:** Add helper functions (before SchoolSection)
- createStudentData
- generateInsights
- getScholarshipsCount (optional)
- computePercentiles (optional)

**Change 3:** Update SchoolSection props
```javascript
const SchoolSection = ({
  title,
  description,
  schools,
  showMore,
  setShowMore,
  onAddToApplications,
  onViewDetails,
  color,
  userProfile  // ADD THIS
}) => {
  const studentData = createStudentData(userProfile);

  // ...rest of component

  {displayedSchools.map((school) => (
    <SchoolCard
      key={school.id}
      school={school}
      studentData={studentData}
      onCardClick={onViewDetails}
      onAddToApplications={onAddToApplications}
      generateInsights={generateInsights}  // ✅ CRITICAL!
      getScholarshipsCount={getScholarshipsCount}  // Optional
      computePercentiles={computePercentiles}  // Optional
    />
  ))}
}
```

**Change 4:** Update SchoolSection calls
Add `userProfile={userProfile}` to all 3 calls

**Change 5:** Delete inline SchoolCard (lines 912-1098)

### 4.2 Verification After Each Change

After EACH change above:
1. ✅ Run `npm run build` - must succeed
2. ✅ Run unit tests - must pass
3. ✅ Check dev server - must load
4. ✅ Open browser - must not crash

---

## Phase 5: Test Execution (Green Phase Verification)

### 5.1 Automated Tests

```bash
# Run all tests
npm test

# Expected results:
# ✅ Unit tests: ALL PASS
# ✅ Integration tests: ALL PASS

# Run E2E tests
npx playwright test

# Expected results:
# ✅ Add to Applications: PASS
# ✅ View Details modal: PASS
# ✅ RecommendationBadge visible: PASS
# ✅ State filter: PASS
```

### 5.2 Manual Click-Through Checklist

**Test 1: Schools Render**
- [ ] Navigate to /results
- [ ] Verify 50+ schools visible
- [ ] Verify schools in all 3 categories
- [ ] Screenshot

**Test 2: Add to Applications (CRITICAL)**
- [ ] Click "Add to Applications" on school 1
- [ ] Verify alert/success message
- [ ] Click "Add to Applications" on school 2
- [ ] Verify alert/success message
- [ ] Click "Add to Applications" on school 3
- [ ] Verify alert/success message
- [ ] Go to /applications
- [ ] Verify 3 schools added
- [ ] Screenshot

**Test 3: View Details Modal**
- [ ] Click on school card
- [ ] Verify modal opens
- [ ] Verify school details show
- [ ] Close modal
- [ ] Screenshot

**Test 4: RecommendationBadge**
- [ ] Look at first school card
- [ ] Verify badge/recommendation visible
- [ ] Check 5 different cards
- [ ] Verify all have badges
- [ ] Screenshot

**Test 5: State Filters**
- [ ] Click "All States" - count schools
- [ ] Click "CA (Home)" - verify only CA schools
- [ ] Count schools (should be less)
- [ ] Click "Out of State" - verify no CA schools
- [ ] Count schools
- [ ] Click "All States" - back to full count
- [ ] Screenshot each tab

**Test 6: Portfolio Balance**
- [ ] Add 2 reach schools
- [ ] Add 2 match schools
- [ ] Add 2 safety schools
- [ ] Go to /dashboard
- [ ] Verify portfolio shows 2/2/2
- [ ] Screenshot

---

## Phase 6: User Flow Testing

### 6.1 Happy Path

**Flow:** New user → Profile → Results → Applications → Dashboard

Steps:
1. Clear localStorage
2. Go to /quick-profile
3. Fill: CA, GPA 3.8-4.0, SAT 1400-1600, CS major
4. Submit
5. Should redirect to /results
6. Verify 50+ schools
7. Add 6 schools (2 reach, 2 match, 2 safety)
8. Go to /applications
9. Verify 6 schools listed
10. Go to /dashboard
11. Verify portfolio balance correct
12. **All steps must work**

### 6.2 Unhappy Paths

**Edge Case 1: Missing Profile Data**
- [ ] Profile with no GPA
- [ ] Profile with no test scores
- [ ] Profile with no major
- [ ] Verify no crashes

**Edge Case 2: Missing School Data**
- [ ] School with no matchScore
- [ ] School with no admissionProbability
- [ ] School with no acceptance_rate
- [ ] Verify graceful handling

**Edge Case 3: Duplicate Adds**
- [ ] Add same school twice
- [ ] Verify proper handling
- [ ] Verify no duplicate in applications

**Edge Case 4: Empty Results**
- [ ] Profile that matches 0 schools
- [ ] Verify error message
- [ ] Verify no crash

### 6.3 Console Error Check

At ALL times during testing:
- [ ] Dev console open (F12)
- [ ] Monitor for red errors
- [ ] Monitor for React warnings
- [ ] Monitor for prop type warnings
- [ ] **Zero tolerance for errors**

---

## Phase 7: Acceptance Criteria

### All Must Pass:

**Build:**
- ✅ `npm run build` succeeds
- ✅ No TypeScript errors
- ✅ No ESLint warnings
- ✅ Build time < 5 seconds

**Tests:**
- ✅ 100% of unit tests pass
- ✅ 100% of integration tests pass
- ✅ 100% of E2E tests pass
- ✅ No flaky tests

**Manual:**
- ✅ Add to Applications works on ALL cards
- ✅ View Details works on ALL cards
- ✅ State filters work
- ✅ Portfolio balance accurate
- ✅ RecommendationBadge visible on ALL cards
- ✅ No console errors
- ✅ No console warnings

**Performance:**
- ✅ Page loads in < 2 seconds
- ✅ Filtering instant (< 100ms)
- ✅ No lag when clicking buttons

---

## Phase 8: Rollback Plan

### If ANY test fails:

**Option A: Fix Forward**
- Identify issue
- Fix code
- Re-run ALL tests
- Must pass before proceeding

**Option B: Rollback**
```bash
git restore src/pages/ResultsPage.jsx
npm run build
# Verify original functionality works
```

### Rollback Triggers:
- ❌ Any test fails
- ❌ Any button stops working
- ❌ Any console error appears
- ❌ User reports any issue

---

## Phase 9: Documentation

After ALL tests pass:
- [ ] Update SCHOOL_CARD_INTEGRATION_COMPLETE.md
- [ ] Document all test results
- [ ] Screenshot working features
- [ ] Create video walkthrough (optional)
- [ ] Update README with new features

---

## Time Estimates

| Phase | Time | Checkpoints |
|-------|------|-------------|
| 1. Baseline Testing | 15 min | Manual clicks |
| 2. Analysis | 10 min | Document required props |
| 3. Write Tests | 45 min | All tests written |
| 4. Implementation | 30 min | Code changes |
| 5. Test Execution | 20 min | All automated tests |
| 6. User Flow Testing | 30 min | Happy + unhappy paths |
| 7. Acceptance | 15 min | Final verification |
| **TOTAL** | **2.75 hours** | **With full confidence** |

---

## Success Criteria

### Definition of Done:

1. ✅ All automated tests pass
2. ✅ All manual tests pass
3. ✅ All buttons work
4. ✅ No console errors
5. ✅ RecommendationBadge visible
6. ✅ All existing features preserved
7. ✅ User flow tested end-to-end
8. ✅ Edge cases handled
9. ✅ Documentation updated
10. ✅ **User approval obtained**

---

## Approval Required

**Before I execute this plan, I need your approval on:**

1. ✅ Testing approach (unit + integration + E2E + manual)
2. ✅ Time estimate (~3 hours total)
3. ✅ Acceptance criteria (all tests must pass)
4. ✅ Rollback triggers (any failure = rollback)
5. ✅ User flow coverage (happy + unhappy + edge)

**Your approval needed to proceed:** YES / NO / CHANGES REQUESTED

---

**End of Testing Plan**
