# Comprehensive Testing Checklist - Every Step

**Purpose**: Ensure zero regressions at every commit
**Run After**: Every code change, before every commit

---

## 🔍 Pre-Implementation Check

Before writing any code:
- [ ] Baseline captured (106 test files passing)
- [ ] Tests written first (TDD RED phase)
- [ ] Module directory created
- [ ] Build log updated

---

## ✅ Step 1: Unit Tests (After Implementation)

```bash
# Run specific module tests
npm test src/services/matching/admissionProbability.test.js

# Expected: All new tests pass
# Target: 30/30 passing for Phase 1.1
```

**Checklist**:
- [ ] All unit tests pass (30/30)
- [ ] No test warnings
- [ ] Test duration <5 seconds
- [ ] Coverage 100% for new module

---

## ✅ Step 2: All Unit Tests (Regression Check)

```bash
# Run ALL tests to ensure no regressions
npm test -- --run

# Expected: Same baseline PLUS new tests
# Target: 107 test files passing (106 + 1 new)
```

**Checklist**:
- [ ] Baseline maintained: 106 original test files still pass
- [ ] New test file passes: +1 = 107 total
- [ ] Total tests: 3024 baseline + 30 new = 3054 passing
- [ ] No new failures introduced
- [ ] Duration <180 seconds

**If ANY test fails**:
```bash
# Identify failure
npm test -- --run 2>&1 | grep "FAIL"

# Fix immediately before proceeding
# DO NOT commit with failing tests
```

---

## ✅ Step 3: Build Check

```bash
# Verify production build succeeds
npm run build

# Expected: Build completes without errors
```

**Checklist**:
- [ ] Build succeeds (exit code 0)
- [ ] No TypeScript errors
- [ ] No build warnings
- [ ] Bundle size reasonable (<500KB increase)

---

## ✅ Step 4: Lint Check

```bash
# Check code quality
npm run lint

# Expected: No lint errors
```

**Checklist**:
- [ ] No lint errors
- [ ] No lint warnings
- [ ] Code follows project style guide
- [ ] All imports used

---

## ✅ Step 5: Type Check (if TypeScript)

```bash
# Check types
npx tsc --noEmit

# Expected: No type errors
```

**Checklist**:
- [ ] No type errors
- [ ] Interfaces defined correctly
- [ ] Return types specified

---

## ✅ Step 6: Integration Tests (Phase 1.2+)

```bash
# Run integration tests with database
npm test -- --run src/services/financial-engine/

# Expected: Database connections work
```

**Checklist**:
- [ ] Database tests pass
- [ ] Supabase connection stable
- [ ] Test data cleanup works
- [ ] No orphaned records

---

## ✅ Step 7: Component Tests (Phase 2+)

```bash
# Run component tests
npm test -- --run src/components/financial-engine/

# Expected: React components render correctly
```

**Checklist**:
- [ ] Components render without errors
- [ ] Props validated
- [ ] User interactions work
- [ ] Accessibility checks pass

---

## ✅ Step 8: E2E Tests (Critical - Run Every Time)

```bash
# Run ALL Playwright tests
npx playwright test --reporter=list

# Expected: All E2E tests pass
# Target: Maintain baseline passing E2E tests
```

**Checklist**:
- [ ] All E2E tests pass
- [ ] No flaky tests
- [ ] Page loads work
- [ ] Navigation functional
- [ ] Forms submit correctly

**If E2E tests fail**:
```bash
# Run in headed mode to debug
npx playwright test --headed --debug

# Check specific test
npx playwright test deployment-verification.spec.ts
```

---

## ✅ Step 9: Manual Smoke Test

Start dev server and manually verify:

```bash
npm run dev
# Open http://localhost:3000
```

**Checklist**:
- [ ] App loads without errors
- [ ] Console has no errors
- [ ] Navigation works
- [ ] Existing features functional
- [ ] No visual regressions

**Pages to Check**:
1. `/` - Landing page
2. `/auth` - Auth page
3. `/dashboard` - Dashboard (logged in)
4. `/schools` - School search
5. `/applications` - Applications page

---

## ✅ Step 10: Feature Flag Verification

```bash
# Set feature flag OFF
localStorage.setItem('devFeatureFlags', '{}')

# Verify app works WITHOUT new features
# Expected: Identical to before implementation
```

**Checklist**:
- [ ] App works with feature OFF
- [ ] No console errors
- [ ] No broken UI
- [ ] No missing imports
- [ ] Performance unchanged

```bash
# Set feature flag ON
localStorage.setItem('devFeatureFlags', JSON.stringify({
  financial_engine: true
}))

# Verify new features appear
# Expected: New functionality visible
```

**Checklist**:
- [ ] New features appear
- [ ] Features work correctly
- [ ] No console errors
- [ ] Styling correct

---

## ✅ Step 11: Coverage Check

```bash
# Generate coverage report
npm test -- --coverage

# Expected: >95% coverage for new code
```

**Checklist**:
- [ ] Line coverage >95%
- [ ] Branch coverage >90%
- [ ] Function coverage 100%
- [ ] Statement coverage >95%

---

## ✅ Step 12: Bundle Size Check

```bash
# Build and check bundle size
npm run build
ls -lh dist/assets/*.js | awk '{print $5, $9}'

# Expected: <10% increase from baseline
```

**Checklist**:
- [ ] Main bundle <500KB gzip
- [ ] No duplicate dependencies
- [ ] Tree shaking working
- [ ] Lazy loading implemented

---

## 🚨 Critical Regression Checks

### Must Pass Before Any Commit:

1. **Unit Tests**: 107 files passing (106 baseline + 1 new)
2. **E2E Tests**: All Playwright tests pass
3. **Build**: Production build succeeds
4. **Console**: No errors in browser console
5. **Feature Flag OFF**: App works identically to before

### If ANY Check Fails:

```
⛔ DO NOT COMMIT
⛔ DO NOT PROCEED TO NEXT PHASE
⛔ FIX IMMEDIATELY

Steps:
1. Identify root cause
2. Revert changes if needed
3. Fix the issue
4. Re-run full checklist
5. Only commit when ALL checks pass
```

---

## 📊 Testing Matrix by Phase

| Phase | Unit | Integration | Component | E2E | Manual |
|-------|------|-------------|-----------|-----|--------|
| 1.1 Core | ✅ 30 | ❌ | ❌ | ✅ All | ✅ |
| 1.2 Service | ✅ 42 | ✅ 12 | ❌ | ✅ All | ✅ |
| 2.1 Hooks | ✅ 50 | ✅ 12 | ❌ | ✅ All | ✅ |
| 2.2 UI | ✅ 65 | ✅ 12 | ✅ 15 | ✅ All | ✅ |
| 3 Integration | ✅ 65 | ✅ 12 | ✅ 15 | ✅ All | ✅ |
| 4 E2E | ✅ 65 | ✅ 12 | ✅ 15 | ✅ +8 new | ✅ |

---

## 🎯 Quick Verification Script

Create this helper script:

```bash
#!/bin/bash
# test-all.sh - Run complete test suite

echo "🧪 Running Complete Test Suite..."
echo ""

echo "Step 1: Unit Tests"
npm test -- --run || exit 1
echo "✅ Unit tests passed"
echo ""

echo "Step 2: Build Check"
npm run build || exit 1
echo "✅ Build succeeded"
echo ""

echo "Step 3: Lint Check"
npm run lint || exit 1
echo "✅ Lint passed"
echo ""

echo "Step 4: E2E Tests"
npx playwright test --reporter=list || exit 1
echo "✅ E2E tests passed"
echo ""

echo "🎉 ALL CHECKS PASSED - Safe to commit!"
```

**Usage**:
```bash
chmod +x test-all.sh
./test-all.sh
```

---

## 📝 Commit Checklist

Before running `git commit`:

- [ ] All tests pass (unit + E2E)
- [ ] Build succeeds
- [ ] Lint passes
- [ ] Feature flag OFF works
- [ ] Manual smoke test done
- [ ] No console errors
- [ ] Documentation updated
- [ ] Build log updated

**Only commit if ALL boxes checked ✅**

---

## 🚀 Phase-Specific Checks

### Phase 1.1 (Core Algorithm):
- [ ] 30 unit tests pass
- [ ] Pure functions (no side effects)
- [ ] 100% coverage
- [ ] No database dependencies
- [ ] Performance <50ms per calculation

### Phase 1.2 (Service Layer):
- [ ] 12 integration tests pass
- [ ] Supabase connection works
- [ ] Caching implemented
- [ ] Error handling robust
- [ ] Test data cleanup

### Phase 2.1 (React Hooks):
- [ ] 8 hook tests pass
- [ ] React Testing Library used
- [ ] Loading states handled
- [ ] Error states handled
- [ ] Cleanup in useEffect

### Phase 2.2 (UI Components):
- [ ] 15 component tests pass
- [ ] Accessibility (a11y) checks
- [ ] Responsive design verified
- [ ] Loading skeletons work
- [ ] Error boundaries present

### Phase 3 (Integration):
- [ ] Feature flag system works
- [ ] Dashboard unchanged (flag OFF)
- [ ] Dashboard enhanced (flag ON)
- [ ] No regressions in existing pages
- [ ] Performance maintained

### Phase 4 (E2E):
- [ ] 8 new E2E tests pass
- [ ] Full user flows work
- [ ] Animations smooth
- [ ] Cross-page persistence
- [ ] Mobile responsive

---

**Last Updated**: November 19, 2025
**Version**: 1.0
**Enforced**: Every commit, no exceptions
