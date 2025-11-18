# 🧪 COMPREHENSIVE PRE-DEPLOYMENT TEST CHECKLIST

## Overview
This document contains all tests that must pass before deploying the following features:
1. **School Type Badges** (Public/Private indicators)
2. **In-State/Out-of-State Tuition Display** (Residency-aware pricing)
3. **Start Fresh Feature** (Complete data reset for guest users)

**Testing Date:** 2025-11-17
**Tester:** _______________
**Environment:** http://localhost:3000

---

## ✅ AUTOMATED TESTS

### Test Suite Results
- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] Build succeeds without errors
- [ ] No TypeScript compilation errors

**Command:** `npm test --run`
**Expected:** All tests pass
**Result:** _____________

---

## 🎨 FEATURE 1: SCHOOL TYPE BADGES

### Test 1.1: Public School Badge Display
**Steps:**
1. Complete Quick Profile with **California** as home state
2. Navigate to Results page
3. Look at UC Berkeley, UCLA, or any CA public school

**Expected:**
- [ ] Blue "PUBLIC" badge visible next to school name
- [ ] Badge is in top-right corner of school card
- [ ] Badge text is uppercase and small
- [ ] Badge has blue background with border

**Result:** _______________

---

### Test 1.2: Private School Badge Display
**Steps:**
1. On Results page, look at Stanford, USC, or Biola University

**Expected:**
- [ ] Purple "PRIVATE" badge visible next to school name
- [ ] Badge styling matches design system
- [ ] Badge does not say "PUBLIC"

**Result:** _______________

---

### Test 1.3: Mixed School Types Display
**Steps:**
1. View "All States" tab on Results page
2. Scroll through all schools

**Expected:**
- [ ] Some schools show "PUBLIC" (blue)
- [ ] Some schools show "PRIVATE" (purple)
- [ ] No schools are missing badges (if type known)
- [ ] No duplicate badges on same school

**Result:** _______________

---

## 💰 FEATURE 2: IN-STATE/OUT-OF-STATE TUITION

### Test 2.1: In-State Tuition Display (CA Resident)
**Steps:**
1. Quick Profile with **California** as home state
2. Go to Results → "🏠 CA (Home)" tab
3. Look at UC Berkeley tuition

**Expected:**
- [ ] Shows "In-State Tuition: ~$14K/year"
- [ ] Has blue "In-State" badge next to tuition
- [ ] Amount is significantly lower than out-of-state
- [ ] School has blue "PUBLIC" badge

**Result:** _______________

---

### Test 2.2: Out-of-State Tuition Display (CA Resident)
**Steps:**
1. Same profile (CA resident)
2. Go to Results → "🌎 Out of State" tab
3. Look at University of Texas or other non-CA public school

**Expected:**
- [ ] Shows "Out-of-State Tuition: ~$40K/year"
- [ ] Has orange "Out-of-State" badge
- [ ] Amount is higher than in-state
- [ ] School has blue "PUBLIC" badge

**Result:** _______________

---

### Test 2.3: Private School Tuition (No Residency)
**Steps:**
1. On Results page, look at Stanford or USC

**Expected:**
- [ ] Shows "Tuition: ~$58K/year" (no in-state/out-of-state)
- [ ] NO blue or orange residency badge
- [ ] Has purple "PRIVATE" badge
- [ ] Same tuition regardless of state filter

**Result:** _______________

---

### Test 2.4: State Filter Functionality
**Steps:**
1. Click "All States" tab → Count schools
2. Click "🏠 CA (Home)" tab → Count schools
3. Click "🌎 Out of State" tab → Count schools

**Expected:**
- [ ] "CA (Home)": Only CA schools visible
- [ ] "Out of State": Only non-CA schools visible
- [ ] "All States": Both CA and non-CA schools
- [ ] Tuition badges update correctly per tab

**Result:** _______________

---

### Test 2.5: Residency Logic with Different States
**Steps:**
1. Start Fresh (clear data)
2. Complete Quick Profile with **Texas** as home state
3. View Results → Check CA schools

**Expected:**
- [ ] CA schools now show "Out-of-State" (orange badge)
- [ ] TX schools show "In-State" (blue badge)
- [ ] Tuition amounts are correct

**Result:** _______________

---

## 🧹 FEATURE 3: START FRESH

### Test 3.1: Button Visibility
**Steps:**
1. Navigate to Quick Profile page (http://localhost:3000/quick-profile)
2. Look below "Just 6 quick questions..." text

**Expected:**
- [ ] See small gray underlined text: "Start Fresh (Clear All Data)"
- [ ] Button is clickable
- [ ] Button shows hover effect

**Result:** _______________

---

### Test 3.2: Confirmation Dialog
**Steps:**
1. Click "Start Fresh (Clear All Data)" button

**Expected:**
- [ ] Confirmation dialog appears
- [ ] Dialog says "This will delete ALL your data..."
- [ ] Shows "This action cannot be undone"
- [ ] Has OK and Cancel buttons

**Result:** _______________

---

### Test 3.3: Cancel Confirmation
**Steps:**
1. Click "Start Fresh"
2. Click "Cancel" in dialog

**Expected:**
- [ ] Dialog closes
- [ ] No data is deleted
- [ ] Still on Quick Profile page
- [ ] Applications still exist

**Result:** _______________

---

### Test 3.4: Successful Data Clearing
**Steps:**
1. Add 3-5 applications to your list
2. Go to Quick Profile page
3. Click "Start Fresh" → Confirm

**Expected:**
- [ ] Page shows "🧹 Clearing data..." briefly
- [ ] Page redirects to Quick Profile
- [ ] Form is empty (no pre-filled data)
- [ ] NO splash screen shown
- [ ] NO age verification shown
- [ ] NO consent modal shown

**Result:** _______________

---

### Test 3.5: Applications Cleared
**Steps:**
1. After Start Fresh completes
2. Navigate to Applications page

**Expected:**
- [ ] Shows 0 applications
- [ ] Empty state message visible
- [ ] No old applications present

**Result:** _______________

---

### Test 3.6: Portfolio Balancer Cleared
**Steps:**
1. After Start Fresh
2. Complete Quick Profile again
3. View Results → Portfolio section

**Expected:**
- [ ] Portfolio balancer shows empty or new recommendations
- [ ] No old schools in portfolio
- [ ] Fresh matching results

**Result:** _______________

---

### Test 3.7: New UUID Generated
**Steps:**
1. Before Start Fresh: Open console, run:
   ```javascript
   console.log('Before:', sessionStorage.getItem('pathwise_guest_id'));
   ```
2. Click Start Fresh
3. After reload, run same command

**Expected:**
- [ ] UUID is different after Start Fresh
- [ ] New UUID is valid UUID format
- [ ] Console shows "NEW session UUID" message

**Result:** _______________

---

### Test 3.8: Consent Preserved
**Steps:**
1. Complete onboarding (age + consent)
2. Add applications
3. Start Fresh
4. After reload

**Expected:**
- [ ] NO age verification modal
- [ ] NO consent modal
- [ ] Goes directly to Quick Profile form
- [ ] Compliance flags preserved

**Result:** _______________

---

### Test 3.9: Console Logs Verification
**Steps:**
1. Open browser console
2. Click Start Fresh → Confirm
3. Watch console output

**Expected Logs:**
```
🧹 START FRESH initiated
   User ID: [uuid]
   Feature enabled: true
📦 Cleaning database...
  ✅ user_applications: Deleted X records
  ✅ essays: Deleted X records
  ...
🗄️ Clearing local storage...
✅ Preserved age_verified flag
✅ Preserved consent_given flag
✅ Storage cleared successfully
🧹 START FRESH completed
   ✅ Storage cleared: true
   ✅ DB tables cleaned: 10/10
   📊 Total records deleted: X
```

**Result:** _______________

---

## 🔄 REGRESSION TESTS (Existing Features)

### Test 4.1: Quick Profile Flow
**Steps:**
1. Go to landing page
2. Complete splash, age, consent
3. Fill Quick Profile form
4. Submit

**Expected:**
- [ ] All steps work as before
- [ ] No errors in console
- [ ] Redirects to Results page
- [ ] Matching algorithm runs

**Result:** _______________

---

### Test 4.2: Matching Algorithm
**Steps:**
1. Complete Quick Profile
2. View Results page

**Expected:**
- [ ] Schools categorized as Reach/Match/Safety
- [ ] Admission probability shown
- [ ] Match scores displayed
- [ ] Scholarship estimates appear

**Result:** _______________

---

### Test 4.3: Add to Applications
**Steps:**
1. On Results page
2. Click "Add to Applications" on any school

**Expected:**
- [ ] Button shows "Adding..."
- [ ] Changes to "Added ✓"
- [ ] School appears in Applications page
- [ ] No duplicate entries

**Result:** _______________

---

### Test 4.4: Applications Page
**Steps:**
1. Navigate to Applications page

**Expected:**
- [ ] All added schools visible
- [ ] School details display correctly
- [ ] Delete button works
- [ ] No missing data

**Result:** _______________

---

### Test 4.5: Portfolio Balancer
**Steps:**
1. Add 5+ schools
2. View Portfolio Balancer section

**Expected:**
- [ ] Shows reach/match/safety distribution
- [ ] Recommendations make sense
- [ ] Charts/graphs render
- [ ] No console errors

**Result:** _______________

---

## 🐛 ERROR HANDLING TESTS

### Test 5.1: Network Failure
**Steps:**
1. Open DevTools → Network tab
2. Enable "Offline" mode
3. Click Start Fresh → Confirm

**Expected:**
- [ ] Shows error message OR succeeds with storage clear only
- [ ] Doesn't crash the app
- [ ] User can retry

**Result:** _______________

---

### Test 5.2: Multiple Rapid Clicks
**Steps:**
1. Click Start Fresh button rapidly 5 times

**Expected:**
- [ ] Only one execution occurs
- [ ] Button disables during processing
- [ ] No duplicate operations

**Result:** _______________

---

### Test 5.3: Browser Refresh During Start Fresh
**Steps:**
1. Click Start Fresh → Confirm
2. Immediately refresh browser (Cmd+R)

**Expected:**
- [ ] App recovers gracefully
- [ ] Either completes or rolls back safely
- [ ] No corrupted state

**Result:** _______________

---

## 📱 RESPONSIVE DESIGN TESTS

### Test 6.1: Mobile View (375px)
**Steps:**
1. Open DevTools → Toggle device toolbar
2. Set to iPhone SE (375px width)
3. Test all features

**Expected:**
- [ ] School badges readable
- [ ] Tuition labels don't wrap awkwardly
- [ ] Start Fresh button visible
- [ ] All buttons clickable

**Result:** _______________

---

### Test 6.2: Tablet View (768px)
**Steps:**
1. Set viewport to iPad (768px)
2. Test all features

**Expected:**
- [ ] Layout adapts correctly
- [ ] School cards in 2 columns
- [ ] All features functional

**Result:** _______________

---

### Test 6.3: Desktop View (1920px)
**Steps:**
1. Set viewport to large desktop
2. Test all features

**Expected:**
- [ ] School cards in 3 columns
- [ ] No layout issues
- [ ] Text is readable

**Result:** _______________

---

## 🌐 BROWSER COMPATIBILITY

### Test 7.1: Chrome
- [ ] All features work
- [ ] No console errors
- [ ] Visual display correct

### Test 7.2: Safari
- [ ] All features work
- [ ] No console errors
- [ ] Visual display correct

### Test 7.3: Firefox
- [ ] All features work
- [ ] No console errors
- [ ] Visual display correct

---

## ✅ FINAL DEPLOYMENT CHECKLIST

Before deploying to production:

- [ ] All automated tests pass
- [ ] All manual tests pass
- [ ] No critical bugs found
- [ ] Performance is acceptable
- [ ] Console logs reviewed (no errors)
- [ ] Feature flags documented
- [ ] Rollback plan ready
- [ ] Monitoring in place
- [ ] Team has reviewed
- [ ] Stakeholder approval obtained

---

## 📊 TEST SUMMARY

**Total Tests:** 35
**Passed:** _____
**Failed:** _____
**Blocked:** _____

**Critical Issues Found:** _____________________

**Ready for Deployment:** [ ] YES  [ ] NO

**Tester Signature:** _______________
**Date:** _______________

---

## 🚨 ROLLBACK PROCEDURES

If critical issues found after deployment:

1. **Disable Start Fresh:** Change `ENABLE_START_FRESH = false`
2. **Monitor Logs:** Check for error patterns
3. **User Reports:** Track complaints about data/display
4. **Quick Fix:** If minor, patch and redeploy
5. **Full Rollback:** Revert to previous commit if major

**Rollback Command:**
```bash
git revert HEAD
npm run build
# Deploy previous version
```
