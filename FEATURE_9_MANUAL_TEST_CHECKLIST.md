# Feature #9: "Should I Apply?" Decision Helper
## Manual Browser Testing Checklist

**Date:** 2025-11-13
**Tester:** Claude
**Browser:** Chrome (Playwright)
**Environment:** http://localhost:3000

---

## 🎯 HAPPY PATH Testing

### Test 1: Profile Setup → Results Page
- [ ] Navigate to http://localhost:3000
- [ ] Fill out profile form completely
  - [ ] Grade: 12th
  - [ ] State: MA
  - [ ] GPA: 3.7
  - [ ] SAT: 1450
  - [ ] Major: Computer Science
  - [ ] Budget: Medium
- [ ] Click "Find Schools" or navigate to results
- [ ] **VERIFY:** Results page loads with school cards

### Test 2: Recommendation Badges Display
- [ ] **VERIFY:** At least one school card shows a recommendation badge
- [ ] **VERIFY:** Badge is positioned correctly (top of Smart Analytics section)
- [ ] **VERIFY:** Badge has correct styling:
  - [ ] Rounded corners (`rounded-lg`)
  - [ ] Border (`border-2`)
  - [ ] Padding (`p-3`)
  - [ ] Correct color (red/green/blue/yellow)

### Test 3: Badge Content Accuracy
- [ ] **VERIFY:** Badge shows valid label:
  - [ ] "Lottery Ticket" (red) for reach schools
  - [ ] "Strong Recommend" (green) for safeties with high fit
  - [ ] "Good Fit" (blue) for matches
  - [ ] "Consider Carefully" (yellow) for others
- [ ] **VERIFY:** Badge shows message text
- [ ] **VERIFY:** Message text makes sense for that school

### Test 4: Different Schools = Different Badges
- [ ] Scroll through multiple school cards
- [ ] **VERIFY:** Different schools show different badge types
- [ ] **VERIFY:** Badge logic is correct:
  - [ ] MIT/Stanford (low admission) → "Lottery Ticket"
  - [ ] State schools (high fit) → "Strong Recommend" or "Good Fit"
  - [ ] Mid-tier schools → "Good Fit" or "Consider Carefully"

---

## 🔄 INTEGRATION Testing

### Test 5: Existing Features Still Work
- [ ] **"Add to Applications" button:**
  - [ ] Click on a school card's "Add to Applications"
  - [ ] **VERIFY:** School gets added (no errors)
  - [ ] **VERIFY:** Badge doesn't interfere with button

- [ ] **School card info intact:**
  - [ ] **VERIFY:** School name visible
  - [ ] **VERIFY:** Location visible
  - [ ] **VERIFY:** Tuition display works
  - [ ] **VERIFY:** Admission % visible
  - [ ] **VERIFY:** Metrics (GPA/SAT percentiles) visible
  - [ ] **VERIFY:** Smart explanation section intact

- [ ] **Filtering/sorting:**
  - [ ] Change filters (if available)
  - [ ] **VERIFY:** Badges update with new schools
  - [ ] **VERIFY:** No console errors

### Test 6: Navigation Flow
- [ ] Navigate to Dashboard
- [ ] **VERIFY:** Applications show correctly
- [ ] Navigate back to Results
- [ ] **VERIFY:** Badges still display
- [ ] **VERIFY:** No visual glitches

---

## ❌ UNHAPPY PATH Testing

### Test 7: Missing Profile Data
- [ ] Clear browser localStorage
- [ ] Navigate directly to http://localhost:3000/results
- [ ] **VERIFY:** App redirects to profile setup (expected behavior)
- [ ] **VERIFY:** No crash or white screen

### Test 8: Partial Profile Data
- [ ] Fill profile with incomplete data:
  - [ ] GPA: 3.5
  - [ ] SAT: (leave blank)
  - [ ] Major: Computer Science
- [ ] Navigate to results
- [ ] **VERIFY:** Page loads
- [ ] **VERIFY:** Badges still display (or gracefully handle missing data)

### Test 9: Invalid Data
- [ ] Fill profile with edge case data:
  - [ ] GPA: 5.0 (invalid)
  - [ ] SAT: 2000 (out of range)
- [ ] **VERIFY:** App validates or handles gracefully
- [ ] **VERIFY:** Badges don't crash with invalid inputs

---

## 🎨 VISUAL REGRESSION Testing

### Test 10: Design/UX Preservation
- [ ] **VERIFY:** Badges don't overlap other content
- [ ] **VERIFY:** Card layout isn't broken
- [ ] **VERIFY:** Spacing is consistent
- [ ] **VERIFY:** Colors match design system:
  - [ ] Red: `border-red-400`, `text-red-400`, `bg-red-900/10`
  - [ ] Green: `border-green-400`, `text-green-400`, `bg-green-900/10`
  - [ ] Blue: `border-blue-400`, `text-blue-400`, `bg-blue-900/10`
  - [ ] Yellow: `border-yellow-400`, `text-yellow-400`, `bg-yellow-900/10`

### Test 11: Responsive Design
- [ ] Resize browser to mobile width (375px)
- [ ] **VERIFY:** Badges still visible
- [ ] **VERIFY:** Text doesn't overflow
- [ ] **VERIFY:** Layout remains usable

### Test 12: Accessibility
- [ ] Open browser DevTools → Elements
- [ ] Inspect recommendation badge
- [ ] **VERIFY:** Has `role="status"`
- [ ] **VERIFY:** Has `aria-label="Application recommendation: [label]"`
- [ ] **VERIFY:** Text is readable

---

## 🧪 EDGE CASES Testing

### Test 13: No Schools with smartExplanation
- [ ] Profile: Major = "Underwater Basket Weaving" (obscure)
- [ ] **VERIFY:** Results page loads
- [ ] **VERIFY:** No badges show (expected - only show with smartExplanation)
- [ ] **VERIFY:** No console errors

### Test 14: School with Missing admissionProbability
- [ ] Find a school card that might have missing data
- [ ] **VERIFY:** Badge shows fallback recommendation
- [ ] **VERIFY:** Message still makes sense

### Test 15: All Schools are Lottery Tickets
- [ ] Profile: GPA = 2.0, SAT = 900
- [ ] Major: "Pre-Med" (competitive)
- [ ] **VERIFY:** Most schools show "Lottery Ticket" badge
- [ ] **VERIFY:** Badge messages are helpful (not discouraging)

---

## 📊 RESULTS

### Happy Path: ___/4 passed
### Integration: ___/6 passed
### Unhappy Path: ___/3 passed
### Visual Regression: ___/3 passed
### Edge Cases: ___/3 passed

**Total: ___/19 passed**

---

## 🚨 BLOCKERS FOUND

(List any critical issues that prevent production deployment)

---

## ✅ PRODUCTION READINESS

- [ ] All happy path tests pass
- [ ] All integration tests pass
- [ ] No visual regressions
- [ ] Edge cases handled gracefully
- [ ] No console errors
- [ ] Performance acceptable (no lag)

**Final Verdict:** ☐ APPROVED FOR PRODUCTION | ☐ NEEDS FIXES

---

## NOTES

(Any observations, suggestions, or follow-up items)
