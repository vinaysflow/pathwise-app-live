# Merge Plan: scholarship-matching-v2 → master

**Date:** November 30, 2025
**Branches:** Merging 38 commits from `scholarship-matching-v2` into `master`
**Risk Level:** 🔴 HIGH (significant divergence, core algorithm changes)

---

## 📋 Pre-Merge Checklist

### Phase 1: Backup & Safety (5 min)
- [ ] Create backup branch: `git branch backup-master-nov30`
- [ ] Verify current master is deployed and working
- [ ] Document current live URL: https://pathwise-app-v3.netlify.app
- [ ] Save current dist folder: `cp -r dist dist-backup-nov30`

### Phase 2: Conflict Analysis (10 min)
- [ ] Preview merge conflicts: `git merge --no-commit --no-ff feature/scholarship-matching-v2`
- [ ] Identify conflicting files
- [ ] Document expected conflicts
- [ ] Abort preview: `git merge --abort`

### Phase 3: Create Merge Branch (2 min)
- [ ] Create: `git checkout -b merge/scholarship-to-master`
- [ ] This allows testing without touching master

---

## 🔍 Expected Conflicts

Based on divergence analysis, expect conflicts in:

### High Probability Conflicts:
1. **`src/pages/ResultsPage.jsx`**
   - Master: State filter fix (line 653-660)
   - Scholarship: Multiple algorithm improvements
   - **Resolution:** Keep BOTH changes (state filter + algorithm)

2. **`src/services/schools/SchoolService.ts`**
   - Master: Basic state filtering
   - Scholarship: Enhanced filtering with inference
   - **Resolution:** Keep scholarship version, verify state filter works

3. **`src/services/matching/scorers/programFit.ts`**
   - Master: Elite bypass added
   - Scholarship: V2 algorithm with confidence scoring
   - **Resolution:** Merge both (elite bypass + V2 algorithm)

4. **`src/components/compliance/OnboardingModal.jsx`**
   - Master: Updated consent flow
   - Scholarship: May have older version
   - **Resolution:** Keep master version (investor-ready)

5. **Marketing components** (all in `src/components/marketing/`)
   - Master: New components (AppPreview, SocialProof, etc.)
   - Scholarship: Don't exist
   - **Resolution:** Keep all master marketing components

### Low Probability Conflicts:
- `package.json` - versions may differ
- `tailwind.config.js` - styling updates
- `index.html` - meta tags

---

## 🧪 Testing Strategy

### Level 1: Build Verification (CRITICAL) ⚡
**Time:** 5 minutes
**Must Pass Before Proceeding**

```bash
# 1. Clean build test
rm -rf dist node_modules/.vite
npm run build

# Expected: No TypeScript errors, build completes
# Red flag: Any build failures
```

**Success Criteria:**
- ✅ Build completes without errors
- ✅ No TypeScript compilation errors
- ✅ Bundle size reasonable (<2MB)

---

### Level 2: Core Feature Tests (CRITICAL) 🎯
**Time:** 20 minutes
**Manual Testing Required**

#### Test 1: Marketing Page (Investor Priority)
**URL:** `http://localhost:3000/`

**Test Cases:**
- [ ] Page loads in dark mode by default
- [ ] "It's Not Information — It's Execution" section visible
- [ ] Problem metrics display: $800, 180, $2B, <45 min
- [ ] 4 screenshots render (not gradient placeholders)
- [ ] Privacy link → Privacy policy page
- [ ] Terms link → Privacy policy page
- [ ] Contact link → Opens email to support@aurviaglobal.com
- [ ] "Get Started" button works

**Expected Result:** All pass (marketing must work for investors)
**Failure Impact:** 🔴 CRITICAL - Blocks deployment

---

#### Test 2: Complete User Flow (Algorithm Priority)
**Scenario:** New guest user completes full journey

**Test Cases:**

**Step 1: Onboarding**
- [ ] Click "Try it for FREE" on marketing page
- [ ] Splash screen appears (3 seconds)
- [ ] Age verification modal: "Yes, I'm 13+" works
- [ ] Consent modal: "I Accept" works
- [ ] Navigates to `/profile-setup`

**Step 2: Profile Creation**
- [ ] Select: 12th Grade ✅
- [ ] Select: State = CA ✅
- [ ] Select: GPA = 3.5-3.9 ✅
- [ ] Select: Test Score = 1200-1390 SAT ✅
- [ ] Select: Budget = Moderate ✅
- [ ] Select: Major = Technology ✅
- [ ] Click Submit
- [ ] Email modal: Click "Skip for now"
- [ ] Navigates to `/results`

**Step 3: Results Page (CRITICAL ALGORITHM TEST)**
- [ ] "Running matching algorithm..." appears briefly
- [ ] Algorithm completes (5-10 seconds max)
- [ ] Schools appear in 3 categories:
  - [ ] **Reach schools:** Stanford, MIT, Berkeley, etc. (acceptance rate < 30%)
  - [ ] **Match schools:** Mid-tier schools (acceptance rate 30-70%)
  - [ ] **Safety schools:** Less selective (acceptance rate > 70%)
- [ ] Each school card shows:
  - [ ] School name
  - [ ] Acceptance rate percentage
  - [ ] "Your Chances" badge (High/Medium/Low/Reach)
  - [ ] GPA/SAT data (if available)
  - [ ] "Add to Applications" button

**Step 4: State Filter Test (Master Branch Feature)**
- [ ] Click state filter dropdown
- [ ] Select "Home State (CA)"
- [ ] Results show ONLY California schools (Stanford, Berkeley, UCLA, Caltech, etc.)
- [ ] Select "Out of State"
- [ ] Results show NON-California schools
- [ ] Select "All States"
- [ ] Results show mix of all schools

**Step 5: Add to Applications**
- [ ] Click "Add to Applications" on Stanford
- [ ] Button changes to "Remove from Applications"
- [ ] Navigate to `/applications` page
- [ ] Stanford appears in applications list
- [ ] Navigate back to `/results`
- [ ] Stanford still shows "Remove from Applications"
- [ ] Click "Remove from Applications"
- [ ] Button changes back to "Add to Applications"

**Expected Result:** All steps pass
**Failure Impact:** 🔴 CRITICAL - Core product broken

---

#### Test 3: Advanced Algorithm Features (Scholarship Branch)
**Scenario:** Test new inference and scoring systems

**Test Cases:**

**3.1: Admission Probability (New Feature)**
- [ ] Create profile: GPA 3.9, SAT 1500, CA resident
- [ ] Go to results
- [ ] Click on Stanford card
- [ ] "Your Chances" badge shows realistic probability
- [ ] Explanation text is clear and accurate
- [ ] Numbers make sense (e.g., "10% chance" for reach)

**3.2: Schools Without Data (Inference System)**
- [ ] Profile: GPA 3.0, SAT 1100, TX resident
- [ ] Go to results
- [ ] Verify small colleges appear (even without admission data)
- [ ] These schools should show "Limited Data" badge
- [ ] Classification still works (reach/match/safety)

**3.3: Program Fit V2 (Enhanced)**
- [ ] Profile: Major = Engineering, GPA 3.7, SAT 1350
- [ ] Results should prioritize engineering-strong schools
- [ ] MIT, Caltech, Georgia Tech appear in reach/match
- [ ] Schools without engineering programs ranked lower

**3.4: Seminary Filter (New Feature)**
- [ ] Any profile
- [ ] Go to results
- [ ] Verify NO seminary or theological schools appear
- [ ] Search for "seminary" in school names → none found

**Expected Result:** All pass
**Failure Impact:** 🟡 MEDIUM - Advanced features broken (but core works)

---

### Level 3: Edge Cases & Bug Regression (HIGH PRIORITY) 🐛
**Time:** 15 minutes

#### Test 4: Stanford Bug (Previously Fixed)
**Why:** This bug was fixed in master - verify it stays fixed

**Test Case:**
- [ ] Profile: GPA 3.9, SAT 1410, CA resident
- [ ] Go to `/results`
- [ ] **CRITICAL:** Stanford MUST appear in Reach schools
- [ ] Stanford acceptance rate: ~3.9%
- [ ] State filter: Stanford appears in "Home State (CA)"
- [ ] State filter: Stanford does NOT appear in "Out of State"

**Expected Result:** Stanford appears and filters correctly
**Failure Impact:** 🔴 CRITICAL - Major regression

---

#### Test 5: Data Quality Tests
**Why:** Verify database fixes weren't undone

**Test Cases:**
- [ ] Open browser console
- [ ] Go to `/results`
- [ ] Check console for errors:
  - [ ] NO "acceptance rate > 1" errors
  - [ ] NO "invalid state field" errors
  - [ ] NO "undefined strengths" errors
- [ ] Verify schools show correct data:
  - [ ] Harvard: ~3-4% acceptance rate (not 0.00035%)
  - [ ] Berkeley: "CA" state (not "California")
  - [ ] MIT: Valid GPA/SAT ranges

**Expected Result:** All data clean
**Failure Impact:** 🟡 MEDIUM - Data quality issues

---

### Level 4: Scholarship Features (NEW) 💰
**Time:** 10 minutes

#### Test 6: Scholarship Discovery Page
**Test Cases:**
- [ ] Navigate to `/scholarships` from bottom nav
- [ ] Page loads without errors
- [ ] Scholarships display (at least 10)
- [ ] Each scholarship shows:
  - [ ] Name
  - [ ] Amount
  - [ ] Deadline
  - [ ] Eligibility
- [ ] Filter by amount works
- [ ] Filter by deadline works

**Expected Result:** Basic functionality works
**Failure Impact:** 🟢 LOW - New feature, can fix later

---

### Level 5: Performance Tests ⚡
**Time:** 10 minutes

#### Test 7: Matching Speed
**Test Cases:**
- [ ] Profile: Any valid input
- [ ] Click Submit on profile
- [ ] Start timer when algorithm message appears
- [ ] Stop timer when schools appear
- [ ] **Target:** < 10 seconds
- [ ] **Acceptable:** 10-20 seconds
- [ ] **Failure:** > 20 seconds

**Test 8: Page Load Speed**
- [ ] Clear cache
- [ ] Load marketing page
- [ ] **Target:** < 2 seconds (First Contentful Paint)
- [ ] Load results page
- [ ] **Target:** < 3 seconds

**Expected Result:** Performance acceptable
**Failure Impact:** 🟡 MEDIUM - UX degradation

---

### Level 6: Mobile Responsiveness 📱
**Time:** 10 minutes

#### Test 9: Mobile View
**Test Cases:**
- [ ] Open DevTools → Device toolbar
- [ ] Test iPhone 14 Pro (390x844)
- [ ] Marketing page:
  - [ ] Hero text readable
  - [ ] Screenshots visible
  - [ ] Buttons tappable (44x44px minimum)
- [ ] Profile setup:
  - [ ] All cards tappable
  - [ ] Dropdown works
- [ ] Results page:
  - [ ] School cards stack vertically
  - [ ] Filters accessible
  - [ ] No horizontal scroll

**Expected Result:** All responsive
**Failure Impact:** 🟡 MEDIUM - Mobile users affected

---

## 🚨 Automated Test Suite (BONUS)

If time permits, run existing tests:

```bash
# Unit tests
npm test

# E2E tests (from scholarship branch)
npm run test:e2e

# Playwright tests
npx playwright test
```

**Expected:** All pass
**Acceptable:** Minor failures in non-critical tests
**Red Flag:** Core algorithm tests failing

---

## 🎯 Success Criteria

### ✅ MUST PASS (Blocking)
1. Build completes without errors
2. Marketing page displays correctly
3. Complete user flow works (onboarding → profile → results → applications)
4. Stanford appears for CA student with GPA 3.9, SAT 1410
5. State filter works (CA schools vs out-of-state)
6. Add/Remove applications works
7. No console errors on results page

### 🟡 SHOULD PASS (Non-Blocking)
8. Advanced algorithm features work (admission probability, inference)
9. Program fit V2 improves recommendations
10. Seminary filter removes theological schools
11. Performance < 10 seconds for matching
12. Mobile responsive
13. Scholarship page works

### 🟢 NICE TO HAVE (Optional)
14. Automated tests pass
15. E2E tests pass
16. No TypeScript warnings

---

## 🔄 Merge Procedure

### Step-by-Step Process:

#### 1. Create Merge Branch (DON'T touch master yet)
```bash
# Ensure you're on master
git checkout master

# Create new branch for merge
git checkout -b merge/scholarship-to-master

# Attempt merge
git merge feature/scholarship-matching-v2
```

#### 2. Resolve Conflicts
```bash
# List conflicting files
git status

# For each conflict:
# 1. Open file in VS Code
# 2. Review <<<<<<< HEAD and >>>>>>> sections
# 3. Keep relevant changes from BOTH branches
# 4. Test after each resolution
# 5. Stage: git add <file>

# Common resolutions:
# - ResultsPage.jsx: Keep state filter + algorithm improvements
# - Marketing components: Keep ALL from master (new files)
# - SchoolService.ts: Keep scholarship version
# - OnboardingModal.jsx: Keep master version
```

#### 3. Build & Test
```bash
# Clean build
rm -rf dist node_modules/.vite
npm run build

# If build fails, fix errors before proceeding
# DO NOT continue if build broken

# Start dev server
npm run dev

# Run ALL tests from "Testing Strategy" above
# Document results in MERGE_TEST_RESULTS.md
```

#### 4. Deploy to Staging (If Available)
```bash
# Build production
npm run build

# Test dist locally
npx serve dist -p 5000

# Visit http://localhost:5000
# Run smoke tests
```

#### 5. Merge to Master (Only if ALL tests pass)
```bash
# Ensure all tests passed
# Switch to master
git checkout master

# Merge the tested merge branch
git merge merge/scholarship-to-master

# Tag the merge
git tag merge-scholarship-nov30

# Push (when ready)
# git push origin master --tags
```

#### 6. Deploy to Production
```bash
# Build
npm run build

# Deploy via Netlify CLI
netlify deploy --prod

# OR manual: Drag dist/ to Netlify dashboard
```

#### 7. Post-Deploy Verification
- [ ] Visit https://pathwise-app-v3.netlify.app
- [ ] Run smoke tests (onboarding → profile → results)
- [ ] Verify marketing page
- [ ] Test Stanford bug
- [ ] Monitor for 24 hours

---

## 🚫 Rollback Plan

If merge causes critical issues:

### Immediate Rollback (< 5 min)
```bash
# Revert merge commit
git revert -m 1 HEAD

# Force deploy old dist
cp -r dist-backup-nov30/* dist/
netlify deploy --prod

# OR restore from backup branch
git reset --hard backup-master-nov30
npm run build
netlify deploy --prod
```

### Verify Rollback
- [ ] Site loads
- [ ] Marketing page works
- [ ] User flow works

---

## 📊 Testing Checklist Summary

### Before Merge:
- [ ] Backup created
- [ ] Current site documented
- [ ] Conflicts analyzed

### During Merge:
- [ ] Build passes ✅
- [ ] Level 1: Build verification ✅
- [ ] Level 2: Core features ✅
- [ ] Level 3: Bug regression ✅
- [ ] Level 4: New features ✅
- [ ] Level 5: Performance ✅
- [ ] Level 6: Mobile ✅

### After Merge:
- [ ] Deployed to production
- [ ] Smoke tests on live site
- [ ] 24-hour monitoring
- [ ] User feedback collected

---

## ⏱️ Time Estimate

| Phase | Time | Priority |
|-------|------|----------|
| Backup & Analysis | 15 min | 🔴 CRITICAL |
| Merge & Resolve Conflicts | 30-60 min | 🔴 CRITICAL |
| Level 1-3 Tests | 40 min | 🔴 CRITICAL |
| Level 4-6 Tests | 30 min | 🟡 MEDIUM |
| Deploy & Verify | 20 min | 🔴 CRITICAL |
| **Total** | **2-3 hours** | |

**Schedule:** Block 3 hours uninterrupted
**Best Time:** When you can monitor for 24h after

---

## 📞 Emergency Contacts

If critical issues occur:
1. **Rollback immediately** (don't wait)
2. Document error messages
3. Check Netlify logs
4. Restore from backup

---

## ✅ Final Checklist

Before declaring merge successful:

- [ ] All MUST PASS tests passed
- [ ] No console errors
- [ ] Marketing page perfect (investor priority)
- [ ] User flow works end-to-end
- [ ] Stanford bug stays fixed
- [ ] State filter works
- [ ] Performance acceptable
- [ ] Deployed to production
- [ ] Live site verified
- [ ] Backup plan documented

---

**Created by:** Claude Code
**Date:** November 30, 2025
**Purpose:** Safe merge of scholarship-matching-v2 into master
