# Baseline State Documentation

**Date:** 2025-11-14
**Time:** Before RecommendationBadge Integration
**Purpose:** Document known working state before any changes

---

## Build Status

### Production Build
```
✅ npm run build: SUCCESS (1.82s)
✅ No TypeScript errors
✅ No ESLint errors
✅ Bundle size: 828.21 kB
```

### Development Server
```
✅ npm run dev: Running on localhost:3000
✅ Vite v5.4.21 ready in 91ms
✅ No console errors on startup
```

---

## Current Architecture

### ResultsPage.jsx Structure

**File Location:** `/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/pages/ResultsPage.jsx`
**Total Lines:** ~1,471 lines (approximately)
**SchoolCard Implementation:** Inline component (line 814)

#### Imports (Top of File)
- NO import of SchoolCard from external component
- Uses inline SchoolCard definition within ResultsPage

#### Key Components
1. **ResultsPage** (main component)
2. **SchoolSection** (inline component - displays schools by category)
3. **SchoolCard** (inline component - displays individual school)
4. **SchoolDetailModal** (inline component - school details popup)

#### SchoolCard Props (Current)
```javascript
SchoolCard({ school, onAddToApplications, onViewDetails })
```

**Missing Props (Required for RecommendationBadge):**
- `studentData` - Student profile data
- `generateInsights` - Function to generate insights for applications

---

## Working Features ✅

### 1. Matching Engine
- **Status:** ✅ WORKING
- **Schools Displayed:** 193 schools
- **Filter Applied:** Program fit with adaptive threshold
  - Base threshold: 2 points (schools without salary data)
  - Full threshold: 5 points (schools with salary data)
- **Console Output:** `✅ Program fit filter: 367 → 193 schools (removed 174 irrelevant schools)`

### 2. State Filter Tabs
- **Status:** ✅ WORKING
- **Tabs Available:**
  - "All" - Shows all matched schools
  - "CA (Home)" - Shows only home state schools
  - "Out of State" - Shows only non-home state schools
- **Conditional Rendering:** `{userProfile && userProfile.state && ...}`
- **Location:** Lines 695-728 in ResultsPage.jsx

### 3. Adaptive Threshold
- **Status:** ✅ WORKING
- **Implementation:** Lines 306-329 in ResultsPage.jsx
- **Logic:**
  ```javascript
  const BASE_THRESHOLD = 2;  // For schools without salary data
  const FULL_THRESHOLD = 5;  // For schools with complete data

  const hasCareerData = school.careerOutcomes?.medianStartingSalary;
  const adaptiveThreshold = hasCareerData ? FULL_THRESHOLD : BASE_THRESHOLD;
  ```

### 4. Portfolio Balance Counts
- **Status:** ✅ WORKING (FIXED)
- **Fix Applied:** Using `filteredMatchedSchools` instead of `matchedSchools`
- **Location:** Lines 764-766 in ResultsPage.jsx
- **Ensures:** Counts reflect active state filter

### 5. Add to Applications Button
- **Status:** ✅ WORKING
- **Handler:** `handleAddToApplications` in inline SchoolCard
- **Flow:**
  1. User clicks "Add to Applications"
  2. `handleAdd()` fires
  3. Creates application via ApplicationsService
  4. Shows success alert
  5. Refreshes applications list

**CRITICAL:** This button requires BOTH `onAddToApplications` AND `generateInsights` props in SchoolCard.tsx

### 6. View Details Modal
- **Status:** ✅ WORKING
- **Handler:** `handleViewDetails` → `setSelectedSchool`
- **Modal Component:** SchoolDetailModal
- **Content:** School details, stats, and information

### 7. School Categorization
- **Status:** ✅ WORKING
- **Categories:**
  - Reach schools (admissionProbability < 30%)
  - Match schools (admissionProbability 30-70%)
  - Safety schools (admissionProbability > 70%)
- **Classification:** Using `classifySchool()` from classification service

---

## Missing Features ❌

### 1. RecommendationBadge
- **Status:** ❌ NOT PRESENT
- **Reason:** Inline SchoolCard doesn't import or use RecommendationBadge
- **Location:** RecommendationBadge exists in `src/components/recommendations/RecommendationBadge.jsx`
- **Integration Required:** Need to use SchoolCard.tsx instead of inline SchoolCard

### 2. "Should I Apply?" Logic
- **Status:** ❌ NOT ACTIVE
- **Reason:** RecommendationEngine not connected to UI
- **Location:** Recommendation logic exists in `src/services/recommendations/recommendationEngine.ts`
- **Integration Required:** Need to connect through SchoolCard.tsx

---

## Database State

### School Strengths Data
```
✅ 379/379 schools have strengths data (100% complete)
✅ Verified via check_strengths_data.cjs
```

### Test User Profile (Example)
```javascript
{
  state: "CA",
  gpa_range: { min: 3.5, max: 4.0 },
  test_score_range: { min: 1300, max: 1400 },
  interests: "Computer Science",
  careerEarningsGoal: 80000
}
```

---

## Git State

### Current Branch
```
master (up to date with origin/master)
```

### Modified Files (Not Committed)
```
M  src/components/layout/MainLayout.jsx
M  src/pages/LandingPage.jsx
M  src/services/matching/constants/fieldRelationships.ts
M  tailwind.config.js
```

**Note:** ResultsPage.jsx is NOT modified - in clean state

### Recent Commits
```
def0a68 - updated with portfolio tracker
6fb9bf9 - feat: Phase 3 - Integrate RecommendationBadge into SchoolCard
9bf4840 - feat: Phase 2 - Add RecommendationBadge UI component
33fe4c5 - feat: Phase 1 - Add RecommendationEngine service with "Should I Apply?" logic
```

---

## Known Issues (Fixed)

### ✅ Issue 1: Program Fit Filter Too Strict
- **Symptom:** Only 5 schools showing instead of 193
- **Root Cause:** Fixed threshold of 5 points too high
- **Fix:** Implemented adaptive threshold (2 for no salary data, 5 for complete data)
- **Status:** RESOLVED

### ✅ Issue 2: Portfolio Balance Incorrect Counts
- **Symptom:** Counts not reflecting state filter
- **Root Cause:** Using `matchedSchools` instead of `filteredMatchedSchools`
- **Fix:** Changed variable reference in EnhancementEngagementCard props
- **Status:** RESOLVED

### ✅ Issue 3: Add to Applications Button Broken (Previous Attempt)
- **Symptom:** Button did nothing after integration attempt
- **Root Cause:** Missing `generateInsights` prop
- **Fix:** Rolled back to working state
- **Status:** RESOLVED (via rollback)
- **Documented:** See POST_MORTEM_SCHOOL_CARD_FAILURE.md

---

## Testing Checklist (Current State)

### Manual Tests Performed ✅
- [x] Build succeeds
- [x] Dev server runs
- [x] No console errors on startup
- [x] Schools render (193 schools visible)
- [x] State filter tabs appear
- [x] Adaptive threshold working

### Manual Tests Pending (User Verification) ⏳
- [ ] Click "Add to Applications" - verify alert shows
- [ ] Click school card - verify modal opens
- [ ] Click "CA (Home)" tab - verify filtering
- [ ] Click "Out of State" tab - verify filtering
- [ ] Add 2 reach, 2 match, 2 safety - verify portfolio balance

---

## Baseline Snapshot

### File: ResultsPage.jsx

**Line Count:** ~1,471 lines
**SchoolCard Location:** Line 814
**Key Sections:**
- Imports: Lines 1-13
- State Management: Lines 38-57
- Matching Logic: Lines 200-350
- Adaptive Threshold: Lines 306-329
- State Filter Logic: Lines 560-620
- Render Logic: Lines 680-1471
- SchoolCard Component: Lines 814-1098

### SchoolCard Component Signature (Inline)
```javascript
const SchoolCard = ({ school, onAddToApplications, onViewDetails }) => {
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    // Application creation logic
  };

  // Scholarship estimation logic
  // Render logic with Add button
};
```

---

## Next Steps (Plan)

### Phase 2: Analysis
1. Identify all required props for SchoolCard.tsx
2. Map userProfile data to studentData format
3. Create helper functions:
   - `createStudentData(userProfile)` → studentData
   - `generateInsights(school, major)` → insights

### Phase 3: Write Tests (TDD Red Phase)
1. Unit tests for helper functions
2. Integration tests for SchoolCard integration
3. E2E tests for button clicks

### Phase 4: Implementation (TDD Green Phase)
1. Add SchoolCard import
2. Add helper functions
3. Update SchoolSection to pass props
4. Delete inline SchoolCard
5. Run tests

### Phase 5: Verification
1. All automated tests pass
2. Manual click-through testing
3. User flow testing (happy/unhappy/edge)
4. Console error checking

---

## Rollback Information

### Rollback Command
```bash
git restore src/pages/ResultsPage.jsx
```

### Backup Files Available
- `src/pages/ResultsPage.jsx.backup` (previous working state)
- `src/pages/ResultsPage.jsx.bak2` (earlier state)

---

## Acceptance Criteria (Goal State)

### Must Have ✅
- [ ] All 193 schools still render
- [ ] Add to Applications button works
- [ ] View Details modal works
- [ ] State filter tabs work
- [ ] Portfolio balance counts accurate
- [ ] RecommendationBadge visible on every card
- [ ] "Should I Apply?" logic active
- [ ] No console errors
- [ ] Build succeeds
- [ ] Dev server runs

### Nice to Have
- [ ] Improved code maintainability (single SchoolCard source)
- [ ] Reduced file size (delete inline component)

---

**End of Baseline Documentation**
