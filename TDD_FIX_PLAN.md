# 🧪 TDD FIX PLAN - PathWiz Integration & Design Fixes

**Created:** November 3, 2025
**Approach:** Test-Driven Development (RED → GREEN → REFACTOR)
**Standards:** 1% Developer + 1% QA (Comprehensive Testing)

---

## PHASE 1: RESEARCH FINDINGS ✅

### Issue #1: Profile Creation Flow - BROKEN 🔴
**Status:** Critical
**Impact:** Users cannot input complete profile data needed for matching

**Current State:**
- `ProfileSetupPage.jsx` (lines 21-26): Only collects 4 fields
  - full_name
  - grade
  - graduation_year
  - high_school

**Database Schema** (from `supabase/migrations/20251102_simple_final.sql`):
```sql
CREATE TABLE public.users (
  id uuid PRIMARY KEY,
  email text,
  full_name text,
  grade text,
  gpa numeric(3,2),              -- ❌ NOT COLLECTED
  sat_score integer,              -- ❌ NOT COLLECTED
  act_score integer,              -- ❌ NOT COLLECTED
  high_school text,
  graduation_year integer,
  location_preferences text[],    -- ❌ NOT COLLECTED
  school_size_preference text,    -- ❌ NOT COLLECTED
  intended_majors text[],         -- ❌ NOT COLLECTED
  ...
);
```

**Built But NOT Used:**
- ✅ `Step1BasicInfo.tsx` (293 lines, 39 tests passing)
- ✅ `Step2Academic.tsx` (172 lines, 47 tests passing)
- ✅ `Step3Preferences.tsx` (217 lines, 41 tests passing)
- ✅ **Total: 127 tests passing, 100% coverage**
- ❌ **NOT integrated into ProfileSetupPage**

---

### Issue #2: College Matching - BYPASSED 🔴
**Status:** Critical
**Impact:** Every user gets random recommendations

**Current Code** (`src/pages/ResultsPage.jsx:166-208`):
```javascript
// TEMPORARY FIX: Random matching since we don't have user profile data
const allSchools = await schoolsService.getSchools();
const shuffled = allSchools.sort(() => Math.random() - 0.5);

// Randomly split into thirds
const reachSchools = shuffled.slice(0, Math.floor(shuffled.length / 3));
const matchSchools = shuffled.slice(...);
const safetySchools = shuffled.slice(...);
```

**Built But NOT Used:**
- ✅ `MatchingService.ts` - 5-dimension scoring algorithm
- ✅ `calculateEnhancedMatch()` - Returns 100-point breakdown
- ✅ Classification service - Safety/Match/Reach logic
- ✅ All with comprehensive test suites
- ❌ **Replaced by random shuffle**

---

### Issue #3: Scholarship Matching - NON-PERSONALIZED 🟡
**Status:** Medium Priority
**Impact:** Users see all 142 scholarships without filtering

**Current State** (`src/pages/ScholarshipsPage.tsx`):
- Shows all scholarships
- Generic search only (no eligibility)

**Built But NOT Used:**
- ✅ `ScholarshipMatcher.ts` - Full eligibility engine
- ✅ 10+ criteria: GPA, SAT/ACT, major, state, demographics
- ✅ `getRecommendedScholarships()` - Ranking by fit
- ❌ **Generic display only**

---

### Issue #4: Design System - BROKEN 🔴
**Status:** Critical UI Issue
**Impact:** Profile form components visually broken

**Problem:**
Profile form CSS (`src/styles/profile-form.css`) uses **light theme**:
```css
.step-container {
  background: white;          /* ❌ White background */
  color: #111827;            /* ❌ Dark text */
}
```

**Rest of App** uses **glass morphism dark theme**:
```css
.glass {
  background: rgba(255, 255, 255, 0.1);  /* ✅ Transparent white */
  backdrop-filter: blur(10px);            /* ✅ Blur effect */
  color: white;                           /* ✅ White text */
}
```

**Files Using Dark Theme:**
- `ProfileSetupPage.jsx` - Uses `.glass` class
- `SchoolCard.tsx` - Uses `bg-white/5`, `text-white`
- `Modal.jsx` - Uses `.glass` class
- All other pages

**Result:** Step1/2/3 forms would appear with white boxes and dark text on dark gradient background (unreadable).

---

## PHASE 2: ANALYSIS & PRIORITIZATION

### Priority Matrix

| Issue | Severity | Effort | User Impact | TDD Cycles |
|-------|----------|--------|-------------|------------|
| #1 Profile Creation | 🔴 Critical | Medium (8-12h) | High | 3 cycles |
| #4 Design System | 🔴 Critical | Low (2-4h) | High | 1 cycle |
| #2 College Matching | 🔴 Critical | Low (3-5h) | High | 1 cycle |
| #3 Scholarship Matching | 🟡 Medium | Low (2-3h) | Medium | 1 cycle |

---

## PHASE 3: TDD RECOMMENDATIONS

### Fix Order (Following TDD Principles)

#### **FIX #1: Design System (FIRST - Blocks Profile Integration)**
**Why First:** Must fix styling before integrating Step1/2/3 into ProfileSetupPage

**TDD Approach:**
1. **RED**: Write visual regression tests
2. **GREEN**: Update CSS to glass morphism
3. **REFACTOR**: Create reusable form component styles

**Tests to Write:**
- Visual: Step components render with glass styling
- Visual: Forms readable on gradient background
- Accessibility: Color contrast meets WCAG AA standards
- Responsive: Works on mobile (user mentioned mobile-first)

---

#### **FIX #2: Profile Creation Integration**
**TDD Approach:**
1. **RED**: Write integration tests (Profile → Database)
2. **GREEN**: Replace ProfileSetupPage with Step1/2/3
3. **REFACTOR**: Clean up ProfileSetupPage wrapper

**Tests to Write:**
- Integration: Step1 → Step2 → Step3 navigation
- Integration: Form data persists between steps
- Integration: Submit saves all 15+ fields to database
- Integration: Profile completion triggers matching
- Unit: Each step validates correctly
- E2E: Complete profile flow from signup to results

---

#### **FIX #3: College Matching Integration**
**TDD Approach:**
1. **RED**: Write tests expecting personalized results
2. **GREEN**: Replace random shuffle with MatchingService
3. **REFACTOR**: Optimize algorithm performance

**Tests to Write:**
- Integration: Profile data → Matching algorithm
- Unit: Match scoring is deterministic
- Unit: Classification (Safety/Match/Reach) is accurate
- E2E: Same user gets same results (no randomness)
- Performance: Matches 1,050 schools in < 500ms

---

#### **FIX #4: Scholarship Matching**
**TDD Approach:**
1. **RED**: Write tests for eligibility filtering
2. **GREEN**: Wire up ScholarshipMatcher
3. **REFACTOR**: Add ranking and highlighting

**Tests to Write:**
- Unit: Eligibility checker works for all criteria
- Integration: Profile → Scholarship matches
- Unit: Ranking by fit percentage
- E2E: Ineligible scholarships hidden or marked

---

## PHASE 4: EXECUTION PLAN

### Sprint 1: Design System Fix (2-4 hours)
**Goal:** Make Step1/2/3 components match app design

**TDD Cycle 1:**
```
RED:   Write visual/accessibility tests
GREEN: Update profile-form.css to glass morphism
TEST:  Run visual regression, accessibility tests
```

**Deliverables:**
- Updated `src/styles/profile-form.css`
- Visual regression tests passing
- Accessibility tests passing (WCAG AA)
- Screenshot comparisons

---

### Sprint 2: Profile Integration (8-12 hours)
**Goal:** Replace ProfileSetupPage with Step1/2/3 components

**TDD Cycle 1: Navigation**
```
RED:   Write tests for step navigation
GREEN: Create ProfileSetupContainer wrapper
TEST:  Navigation tests pass
```

**TDD Cycle 2: Data Flow**
```
RED:   Write tests for data persistence
GREEN: Wire up onChange handlers and state management
TEST:  Data flow tests pass
```

**TDD Cycle 3: Database Integration**
```
RED:   Write tests for save to Supabase
GREEN: Implement save functionality with all fields
TEST:  Database integration tests pass
```

**Deliverables:**
- New `ProfileSetupContainer.tsx` (wraps Step1/2/3)
- Updated `ProfileSetupPage.jsx` to use container
- Database saves 15+ fields
- All 127 existing tests still passing
- New integration tests passing (10-15 tests)

---

### Sprint 3: Matching Integration (3-5 hours)
**Goal:** Replace random shuffle with real matching

**TDD Cycle:**
```
RED:   Write tests expecting personalized results
GREEN: Remove random code, wire up MatchingService
TEST:  Matching integration tests pass
```

**Deliverables:**
- Updated `ResultsPage.jsx` (remove lines 166-208)
- Wire to `MatchingService.calculateEnhancedMatch()`
- Deterministic results (same input = same output)
- Performance: < 500ms for 1,050 schools

---

### Sprint 4: Scholarship Integration (2-3 hours)
**Goal:** Add personalized scholarship matching

**TDD Cycle:**
```
RED:   Write tests for eligibility filtering
GREEN: Wire ScholarshipMatcher to ScholarshipsPage
TEST:  Scholarship matching tests pass
```

**Deliverables:**
- Updated `ScholarshipsPage.tsx`
- Eligibility badges on cards
- Fit percentage rankings
- Filter controls

---

## QA STANDARDS (1% QA Level)

### Test Coverage Requirements

**Unit Tests:**
- ✅ All business logic functions
- ✅ All utility functions
- ✅ All React components
- Target: > 90% line coverage

**Integration Tests:**
- ✅ Profile creation → Database save
- ✅ Profile data → Matching algorithm
- ✅ Matching results → Results display
- ✅ Scholarship eligibility → Filtering
- Target: All user flows covered

**E2E Tests:**
- ✅ Complete signup → profile → matching → results
- ✅ Guest mode → authenticated migration
- ✅ Profile update → re-matching
- Target: All critical paths

**Performance Tests:**
- ✅ Matching 1,050 schools < 500ms
- ✅ Page load time < 2s
- ✅ Time to interactive < 3s

**Accessibility Tests:**
- ✅ WCAG 2.1 AA compliance
- ✅ Keyboard navigation
- ✅ Screen reader compatibility
- ✅ Color contrast ratios

**Visual Regression Tests:**
- ✅ Forms on gradient background
- ✅ Cards and modals
- ✅ Mobile responsiveness

---

## SUCCESS CRITERIA

### Definition of Done

**Each Fix Must Have:**
1. ✅ Tests written FIRST (RED phase)
2. ✅ Implementation makes tests pass (GREEN phase)
3. ✅ Code refactored and clean (REFACTOR phase)
4. ✅ All existing tests still pass (no regressions)
5. ✅ New integration tests added
6. ✅ Documentation updated
7. ✅ Code review completed
8. ✅ Deployed to staging
9. ✅ Manual QA verification

### Final Integration Test Checklist

- [ ] User can create complete profile (15+ fields)
- [ ] Profile data saves to database correctly
- [ ] Matching algorithm uses real profile data
- [ ] Results are personalized and deterministic
- [ ] Scholarship matching filters by eligibility
- [ ] All UI components follow glass morphism design
- [ ] Mobile-first responsive design works
- [ ] No console errors or warnings
- [ ] Page load performance < 2s
- [ ] Accessibility: keyboard navigation works
- [ ] Accessibility: screen reader compatible
- [ ] Accessibility: WCAG AA color contrast
- [ ] All 127 existing tests pass
- [ ] All new integration tests pass (estimated 25+)
- [ ] Visual regression tests pass
- [ ] Build succeeds with no errors

---

## RISK MITIGATION

### Known Risks

**Risk #1: Database Schema Mismatch**
- **Mitigation:** Migration file shows schema supports all fields
- **Backup Plan:** Add missing columns if needed

**Risk #2: Breaking Existing Functionality**
- **Mitigation:** All 127 existing tests must still pass
- **Backup Plan:** Feature flag rollback

**Risk #3: Performance Degradation**
- **Mitigation:** Performance tests for matching algorithm
- **Backup Plan:** Optimize or add caching

**Risk #4: Design Inconsistencies**
- **Mitigation:** Visual regression tests
- **Backup Plan:** Design review before merge

---

## TIMELINE ESTIMATE

**Total Effort:** 15-24 hours (1% developer standards)

| Sprint | Duration | Tests | Implementation |
|--------|----------|-------|----------------|
| Sprint 1: Design | 2-4h | 5 tests | CSS updates |
| Sprint 2: Profile | 8-12h | 15 tests | Integration |
| Sprint 3: Matching | 3-5h | 8 tests | Wire up service |
| Sprint 4: Scholarships | 2-3h | 5 tests | Wire up matcher |
| **TOTAL** | **15-24h** | **33+ tests** | **4 integrations** |

---

## NEXT STEPS

**Ready to Execute?**

1. Start with Sprint 1 (Design System) - Quickest win
2. Follow TDD strictly: RED → GREEN → REFACTOR
3. Run tests after every change
4. No shortcuts - 1% QA standards apply
5. Document as we go

**Command to start:**
```bash
npm test -- --watch  # Keep tests running
```

---

**Document Status:** Ready for Phase 4 (Execution)
**Last Updated:** November 3, 2025
