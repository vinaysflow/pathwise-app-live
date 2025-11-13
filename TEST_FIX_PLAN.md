# 🔧 TEST FIX PLAN - TDD APPROACH

**Current Status:** 27/46 Backend Tests Passing (58.7%), 4/22 UI Tests Passing (18%)

**Goal:** 95%+ Pass Rate Before Production Deployment

---

## 📊 FAILURE ANALYSIS

### Backend Test Failures (19 failures)

#### **Category 1: Import Errors (4 failures)**
- `calculateEnhancedMatchWithV2 is not a function`
- **Root Cause:** Function doesn't exist or wrong import path
- **Impact:** HIGH - Blocks basic matching tests
- **Priority:** P0 - FIX FIRST

#### **Category 2: Portfolio Balancer (2 failures)**
- User manual categories NOT preserved
- 3-3-3 portfolio counting wrong
- **Root Cause:** Logic regression in `calculatePortfolioBalance`
- **Impact:** HIGH - User-reported bug
- **Priority:** P0 - CRITICAL

#### **Category 3: Scoring Logic (5 failures)**
- Overall score not in 0-100 range
- Dimensions don't sum to overall score
- MIT scores not HIGH enough
- Admission probability calculation wrong
- **Root Cause:** Scoring algorithm mismatch
- **Impact:** MEDIUM - Affects match quality
- **Priority:** P1 - HIGH

#### **Category 4: Edge Cases (8 failures)**
- GPA = 0.0, 4.0
- SAT = 400, 1600
- Missing SAT, missing major, multiple majors
- Very low budget
- **Root Cause:** Missing null/boundary checks
- **Impact:** LOW - Edge cases only
- **Priority:** P2 - MEDIUM

### UI Test Failures (18 untested)

#### **Category 5: Age Modal Blocker (18 failures)**
- COPPA age verification modal blocks ALL UI interactions
- **Root Cause:** Tests don't handle modal
- **Impact:** HIGH - Blocks all UI testing
- **Priority:** P0 - FIX FIRST

---

## 🎯 FIX STRATEGY (TDD + 1% Increments)

### **PHASE 1: Fix Test Infrastructure (P0)**
**Goal:** Get tests running without import errors

#### Step 1.1: Fix `calculateEnhancedMatchWithV2` Import
- **Test:** Check if function exists in codebase
- **Dev:** Find correct function name/path OR create stub
- **QA:** Run 1 test to verify import works
- **Expected:** 4 tests pass (MIT, Stanford, dimensions, grades)

#### Step 1.2: Handle Age Modal in UI Tests
- **Test:** Check current modal behavior
- **Dev:** Add modal click handler to test setup
- **QA:** Run 1 UI test to verify modal dismissed
- **Expected:** Landing page test passes

---

### **PHASE 2: Fix Critical P0 Bugs (Production Blocking)**

#### Step 2.1: Portfolio Balancer - Manual Categories
- **Test:** Write test for manual category preservation
- **Dev:** Review `DashboardPage.jsx:141` - ensure `reclassify=false`
- **QA:** Run portfolio balancer tests
- **Expected:** 2 tests pass (manual categories, 3-3-3 portfolio)

#### Step 2.2: Verify Fashion Institute Fix
- **Test:** All Fashion Institute tests should already pass
- **Dev:** NO CHANGES - already working
- **QA:** Confirm 9/9 Fashion Institute tests passing
- **Expected:** ✅ Already passing

---

### **PHASE 3: Fix Scoring Logic (P1)**

#### Step 3.1: Overall Score Calculation
- **Test:** Check if overall score = sum of dimensions
- **Dev:** Review scoring algorithm in matching service
- **QA:** Run scoring validation tests
- **Expected:** 2 tests pass (overall range, sum validation)

#### Step 3.2: MIT Scoring Threshold
- **Test:** Check MIT programFit score for CS student
- **Dev:** Adjust threshold or scoring weights
- **QA:** Run MIT scoring test
- **Expected:** 1 test pass (MIT scores HIGH)

#### Step 3.3: Admission Probability
- **Test:** Check admission probability calculation
- **Dev:** Review percentile-based probability logic
- **QA:** Run classification tests
- **Expected:** 1 test pass (admission probability)

---

### **PHASE 4: Fix Edge Cases (P2)**

#### Step 4.1: GPA Boundaries
- **Test:** Test GPA = 0.0 and 4.0
- **Dev:** Add null checks and boundary validation
- **QA:** Run GPA edge case tests
- **Expected:** 2 tests pass

#### Step 4.2: SAT Boundaries
- **Test:** Test SAT = 400 and 1600
- **Dev:** Add SAT boundary validation
- **QA:** Run SAT edge case tests
- **Expected:** 2 tests pass

#### Step 4.3: Missing Data Handling
- **Test:** Test missing SAT, missing major
- **Dev:** Add null/undefined checks with defaults
- **QA:** Run missing data tests
- **Expected:** 3 tests pass

#### Step 4.4: Multiple Majors & Budget
- **Test:** Test multiple majors, very low budget
- **Dev:** Handle array majors, budget edge cases
- **QA:** Run remaining edge case tests
- **Expected:** 1 test pass

---

### **PHASE 5: UI Test Suite (P1)**

#### Step 5.1: Profile Creation Flow
- **Test:** Complete profile setup with modal dismissed
- **Dev:** Update test selectors to match actual UI
- **QA:** Run profile creation tests
- **Expected:** 3 tests pass

#### Step 5.2: Results Page Interactions
- **Test:** School cards, filters, "Add to App" button
- **Dev:** Fix selectors for school cards
- **QA:** Run results page tests
- **Expected:** 3 tests pass

#### Step 5.3: Dashboard & Portfolio
- **Test:** Portfolio counts, category changes, persistence
- **Dev:** Fix dashboard selectors
- **QA:** Run dashboard tests
- **Expected:** 4 tests pass

#### Step 5.4: Complete User Journey
- **Test:** Full flow from landing → results → dashboard
- **Dev:** Chain all interactions with proper waits
- **QA:** Run journey test
- **Expected:** 1 test pass

---

## 📋 EXECUTION CHECKLIST

### Phase 1: Infrastructure (30 min)
- [ ] **1.1** Find/fix `calculateEnhancedMatchWithV2` import
- [ ] **1.2** Add age modal handler to UI tests
- [ ] **QA:** Run tests, confirm infrastructure fixed

### Phase 2: Critical P0 (45 min)
- [ ] **2.1** Verify portfolio balancer `reclassify=false`
- [ ] **2.2** Confirm Fashion Institute tests passing
- [ ] **QA:** Run P0 tests, confirm 100% pass rate

### Phase 3: Scoring P1 (60 min)
- [ ] **3.1** Fix overall score calculation
- [ ] **3.2** Adjust MIT scoring threshold
- [ ] **3.3** Fix admission probability logic
- [ ] **QA:** Run scoring tests, confirm 90%+ pass rate

### Phase 4: Edge Cases P2 (45 min)
- [ ] **4.1** Add GPA boundary validation
- [ ] **4.2** Add SAT boundary validation
- [ ] **4.3** Add missing data handlers
- [ ] **4.4** Add multiple majors/budget handlers
- [ ] **QA:** Run edge case tests, confirm 90%+ pass rate

### Phase 5: UI Suite P1 (60 min)
- [ ] **5.1** Fix profile creation selectors
- [ ] **5.2** Fix results page selectors
- [ ] **5.3** Fix dashboard selectors
- [ ] **5.4** Fix complete journey test
- [ ] **QA:** Run UI tests, confirm 80%+ pass rate

---

## 🎯 SUCCESS CRITERIA

### Minimum for Production (MUST PASS)
- ✅ All P0 tests: 100% (Fashion Institute, Portfolio Balancer, Imports)
- ✅ All P1 tests: 95%+ (Scoring, Core Features)
- ✅ Critical UI paths: 90%+ (Profile → Results → Dashboard)

### Target for Production (SHOULD PASS)
- ✅ All P2 tests: 85%+ (Edge Cases)
- ✅ All UI tests: 85%+ (Complete Coverage)
- ✅ Overall pass rate: 95%+

---

## 🔄 TDD WORKFLOW (1% Dev + 1% QA)

### For Each Fix:
1. **ANALYZE** (5 min)
   - Read test failure message
   - Identify root cause
   - Plan minimal fix

2. **DEV (1% Change)** (10 min)
   - Make ONE small change
   - Fix ONE specific issue
   - No refactoring (yet)

3. **QA (1% Test)** (5 min)
   - Run ONLY affected tests
   - Verify fix works
   - Check no new failures

4. **COMMIT** (2 min)
   - Git commit with descriptive message
   - Document what was fixed

5. **REPEAT** ↻

### If Test Still Fails:
- ❌ DON'T add more code
- ❌ DON'T fix other things
- ✅ DEBUG why this specific fix didn't work
- ✅ Try smaller increment

---

## 📊 EXPECTED OUTCOMES

### After Phase 1:
- **Backend:** 31/46 passing (67%)
- **UI:** 5/22 passing (23%)

### After Phase 2:
- **Backend:** 33/46 passing (72%)
- **UI:** 5/22 passing (23%)

### After Phase 3:
- **Backend:** 38/46 passing (83%)
- **UI:** 5/22 passing (23%)

### After Phase 4:
- **Backend:** 46/46 passing (100%)
- **UI:** 5/22 passing (23%)

### After Phase 5:
- **Backend:** 46/46 passing (100%)
- **UI:** 20/22 passing (91%)

### **FINAL TARGET:**
- **Backend:** 46/46 passing (100%)
- **UI:** 20/22 passing (91%)
- **TOTAL:** 66/68 passing (97%)

---

## 🚀 DEPLOYMENT READINESS

### Before Deployment:
1. ✅ All P0 tests passing (100%)
2. ✅ All P1 tests passing (95%+)
3. ✅ Manual smoke test of critical paths
4. ✅ Fashion Institute bug verified fixed in browser
5. ✅ Portfolio balancer verified in browser
6. ✅ Production build successful (`npm run build`)
7. ✅ No console errors in production mode

---

## 🛠️ TOOLS & COMMANDS

### Run Backend Tests:
```bash
npm test -- src/tests/e2e/COMPLETE_BLACK_BOX.test.ts --reporter=verbose --no-coverage
```

### Run UI Tests:
```bash
npx playwright test e2e/complete-ui-testing.spec.ts --reporter=list
```

### Run Specific Test:
```bash
npm test -- src/tests/e2e/COMPLETE_BLACK_BOX.test.ts -t "Fashion Institute"
```

### Watch Mode (for rapid iteration):
```bash
npm test -- src/tests/e2e/COMPLETE_BLACK_BOX.test.ts --watch
```

---

## 📝 NOTES

- **DON'T** try to fix everything at once
- **DO** fix one test at a time
- **DON'T** refactor while fixing tests
- **DO** commit after each successful fix
- **DON'T** skip QA step
- **DO** verify no regressions after each change

**Remember:** Small, incremental, tested changes win the race! 🐢🏆
