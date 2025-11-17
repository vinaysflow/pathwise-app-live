# 🧪 Manual Test Plan: Welcome Back Widget & Last Visit Tracking

## 📋 Overview
This document provides a comprehensive test plan for the newly implemented Welcome Back Widget and Last Visit Tracking features.

**Implementation Date:** November 16, 2025
**Dev Server:** http://localhost:3002/
**Components Tested:**
- `/src/utils/storage.js` - Last visit tracking methods
- `/src/components/dashboard/WelcomeBackWidget.jsx` - Welcome widget component
- `/src/pages/DashboardPage.jsx` - Dashboard integration

---

## ✅ Pre-Test Setup

### 1. Clear localStorage
```javascript
// Open browser console and run:
localStorage.clear();
```

### 2. Verify Dev Server Running
- Navigate to http://localhost:3002/
- Confirm app loads without errors
- Check browser console for errors

### 3. Prepare Test Data
- Have at least 2-3 schools ready to add to applications
- Have test profile data ready

---

## 🧪 Test Scenarios

### **TEST 1: First Visit (Widget Should NOT Appear)**

    **Steps:**
    1. Clear localStorage completely
    2. Navigate to `/` (landing page)
    3. Complete onboarding (age verification, consent)
    4. Fill out Quick Profile (6 fields)
    5. Navigate to Dashboard

**Expected Results:**
- ✅ Welcome Back Widget should **NOT** appear
- ✅ Only GuestModeBanner, Summary Banner, and other widgets visible
- ✅ Console shows: "👋 First visit - Welcome Back Widget will not render"
- ✅ localStorage now contains `pathwise-last-visit` with timestamp

**Verification:**
```javascript
// Check in console:
localStorage.getItem('pathwise-last-visit');
// Should return JSON with timestamp, applications_count, scholarships_count
```

---

### **TEST 2: Returning User - Immediate Return (Shows "just now")**

**Steps:**
1. After completing TEST 1, navigate away from Dashboard (e.g., to Results page)
2. Wait 2-3 seconds
3. Navigate back to Dashboard

**Expected Results:**
- ✅ Welcome Back Widget **APPEARS**
- ✅ Shows: "Welcome back!"
- ✅ Shows: "Last visit: just now"
- ✅ Shows: "All caught up! 🎯" (no new applications or scholarships)
- ✅ Blue border around widget (border-blue-500/30)
- ✅ Glass morphism effect visible
- ✅ Smooth fade-in animation

**Visual Check:**
- Widget positioned between GuestModeBanner and Summary Banner
- Mobile responsive (check on narrow browser window)
- Emoji (👋) displays correctly
- Text is readable (white text on glass background)

---

### **TEST 3: Returning User - 5 Minutes Later**

**Steps:**
1. Manually set last visit to 5 minutes ago:
```javascript
// In browser console:
const lastVisit = {
  timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  applications_count: 0,
  scholarships_count: 0
};
localStorage.setItem('pathwise-last-visit', JSON.stringify(lastVisit));
```
2. Refresh Dashboard page

**Expected Results:**
- ✅ Widget shows: "Last visit: 5 minutes ago"
- ✅ Widget appears correctly
- ✅ "All caught up! 🎯" message displays (no changes)

---

### **TEST 4: New Applications Added**

**Steps:**
1. Set last visit to 1 hour ago:
```javascript
const lastVisit = {
  timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  applications_count: 0,
  scholarships_count: 50
};
localStorage.setItem('pathwise-last-visit', JSON.stringify(lastVisit));
```
2. Navigate to Results page
3. Add 2 schools to applications (click "Add to Applications")
4. Navigate back to Dashboard

**Expected Results:**
- ✅ Widget shows: "Last visit: 1 hour ago"
- ✅ Widget shows: "+2" in green (text-green-400)
- ✅ Shows: "New Apps" label
- ✅ "All caught up!" message replaced with stat counters
- ✅ Console logs: "👋 Welcome Back Stats" with newApps: 2

**Visual Check:**
- Green number is bold and prominent
- Layout adjusts properly with stats visible
- Stats align to the right on desktop
- Stats align to bottom-right on mobile

---

### **TEST 5: New Scholarships Detected**

**Steps:**
1. Set last visit with fewer scholarships:
```javascript
const lastVisit = {
  timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  applications_count: 2,
  scholarships_count: 45  // Less than current
};
localStorage.setItem('pathwise-last-visit', JSON.stringify(lastVisit));
```
2. Ensure profile is enhanced (more scholarships matched)
3. Refresh Dashboard

**Expected Results:**
- ✅ Widget shows: "Last visit: 2 hours ago"
- ✅ Widget shows scholarship count difference in purple (text-purple-400)
- ✅ Shows: "+5" (or actual difference)
- ✅ Shows: "Scholarships" label
- ✅ Both apps and scholarships stats may appear if both changed

---

### **TEST 6: Multiple Updates (Apps + Scholarships)**

**Steps:**
1. Set last visit to yesterday:
```javascript
const lastVisit = {
  timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  applications_count: 1,
  scholarships_count: 40
};
localStorage.setItem('pathwise-last-visit', JSON.stringify(lastVisit));
```
2. Add 3 more schools to applications
3. Enhance profile to get more scholarship matches
4. Refresh Dashboard

**Expected Results:**
- ✅ Widget shows: "Last visit: yesterday"
- ✅ Widget shows: "+3 New Apps" (green)
- ✅ Widget shows: "+X Scholarships" (purple, X = difference)
- ✅ Both stats displayed side-by-side
- ✅ Proper spacing between stats (gap-3 md:gap-4)

---

### **TEST 7: Long Time Absent (Days/Weeks)**

**Steps:**
Test various time intervals:

**3 days ago:**
```javascript
const lastVisit = {
  timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  applications_count: 2,
  scholarships_count: 50
};
localStorage.setItem('pathwise-last-visit', JSON.stringify(lastVisit));
```

**2 weeks ago:**
```javascript
const lastVisit = {
  timestamp: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
  applications_count: 2,
  scholarships_count: 50
};
localStorage.setItem('pathwise-last-visit', JSON.stringify(lastVisit));
```

**Expected Results:**
- ✅ "3 days ago" displays correctly
- ✅ "2 weeks ago" displays correctly
- ✅ Grammar is correct (1 week vs 2 weeks)
- ✅ Widget still renders properly

---

### **TEST 8: Mobile Responsiveness**

**Steps:**
1. Ensure Welcome Back Widget is visible on Dashboard
2. Open browser DevTools
3. Toggle device toolbar (mobile view)
4. Test various screen sizes:
   - iPhone SE (375px)
   - iPhone 12 Pro (390px)
   - iPad (768px)
   - Desktop (1024px+)

**Expected Results:**

**Mobile (< 768px):**
- ✅ Widget stacks vertically (flex-col)
- ✅ Emoji is 3xl (text-3xl)
- ✅ Title is lg (text-lg)
- ✅ Stats align to bottom-right (self-end)
- ✅ Padding is p-4
- ✅ No horizontal overflow

**Desktop (≥ 768px):**
- ✅ Widget is horizontal (md:flex-row)
- ✅ Emoji is 4xl (md:text-4xl)
- ✅ Title is xl (md:text-xl)
- ✅ Stats align center vertically (md:self-auto)
- ✅ Padding is p-5 (md:p-5)
- ✅ Stats have more spacing (md:gap-4)

---

### **TEST 9: Edge Cases**

#### 9A. Invalid Last Visit Data
**Steps:**
1. Set corrupted data:
```javascript
localStorage.setItem('pathwise-last-visit', 'invalid json{');
```
2. Refresh Dashboard

**Expected Results:**
- ✅ Widget does not appear (returns null gracefully)
- ✅ Console shows error but app doesn't crash
- ✅ New valid last visit is saved after load

#### 9B. Missing Timestamp
**Steps:**
1. Set data without timestamp:
```javascript
const lastVisit = {
  applications_count: 5,
  scholarships_count: 50
};
localStorage.setItem('pathwise-last-visit', JSON.stringify(lastVisit));
```
2. Refresh Dashboard

**Expected Results:**
- ✅ Widget does not appear
- ✅ Console warns: "⚠️ Invalid last visit data (missing timestamp)"
- ✅ App continues to function

#### 9C. Future Timestamp (Clock Skew)
**Steps:**
1. Set future timestamp:
```javascript
const lastVisit = {
  timestamp: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  applications_count: 0,
  scholarships_count: 50
};
localStorage.setItem('pathwise-last-visit', JSON.stringify(lastVisit));
```
2. Refresh Dashboard

**Expected Results:**
- ✅ Widget shows: "Last visit: just now"
- ✅ Handles gracefully (no negative time)

#### 9D. No Applications Created
**Steps:**
1. Fresh profile with 0 applications
2. Set last visit to 1 day ago
3. Don't add any applications
4. Refresh Dashboard

**Expected Results:**
- ✅ Widget appears
- ✅ Shows: "Last visit: yesterday"
- ✅ Shows: "All caught up! 🎯"
- ✅ No stat counters displayed

---

### **TEST 10: Animation & Polish**

**Steps:**
1. Clear localStorage
2. Complete first visit (widget should not show)
3. Navigate away and back to Dashboard
4. Widget should now appear with animation

**Expected Results:**
- ✅ Widget fades in smoothly (initial opacity: 0 → 1)
- ✅ Widget slides down slightly (initial y: -20 → 0)
- ✅ Animation duration is 0.5s
- ✅ Animation easing is easeOut (smooth deceleration)
- ✅ No visual "pop" or jarring appearance
- ✅ framer-motion AnimatePresence works correctly

**Visual Polish Checks:**
- ✅ Glass morphism effect (backdrop-filter: blur)
- ✅ Blue border is subtle but visible (border-blue-500/30)
- ✅ Rounded corners (rounded-xl)
- ✅ Proper spacing from other elements (space-y-4 md:space-y-6)

---

### **TEST 11: Console Logging & Debugging**

**Steps:**
1. Open browser DevTools console
2. Navigate to Dashboard as returning user

**Expected Console Logs:**
```
📅 Last visit saved: { timestamp: "...", applications_count: X, scholarships_count: Y }
```

When widget renders:
```
👋 Welcome Back Stats: {
  timeSince: "5 minutes ago",
  newApps: 2,
  newScholarships: 3,
  hasUpdates: true,
  lastVisitTimestamp: "..."
}
```

When widget doesn't render (first visit):
```
👋 First visit - Welcome Back Widget will not render
```

**Verification:**
- ✅ All logs present and informative
- ✅ No error logs
- ✅ Emoji logging works (📅 👋)
- ✅ Data structure is readable

---

### **TEST 12: Integration with Existing Dashboard**

**Steps:**
1. Ensure Dashboard has multiple components:
   - GuestModeBanner (conditional)
   - Welcome Back Widget (NEW)
   - Summary Banner (conditional)
   - Stats Cards (4 cards)
   - Portfolio Balance Card
   - Upcoming Deadlines (conditional)
   - Quick Actions (3 buttons)

2. Navigate to Dashboard with various states:
   - 0 applications
   - 1-3 applications
   - 10+ applications
   - With/without deadlines

**Expected Results:**
- ✅ Welcome Back Widget positioned correctly (between GuestModeBanner and Summary Banner)
- ✅ Proper spacing maintained (space-y-4 md:space-y-6)
- ✅ No layout shifts or overlaps
- ✅ Widget doesn't interfere with Summary Banner visibility logic
- ✅ Scrolling works smoothly
- ✅ All other Dashboard features still functional

---

## 📊 Test Results Summary

### Test Execution Checklist

| Test # | Test Name | Status | Notes |
|--------|-----------|--------|-------|
| 1 | First Visit | ⬜ Not Run | Widget should NOT appear |
| 2 | Immediate Return | ⬜ Not Run | "just now" |
| 3 | 5 Minutes Later | ⬜ Not Run | "5 minutes ago" |
| 4 | New Applications | ⬜ Not Run | +X New Apps (green) |
| 5 | New Scholarships | ⬜ Not Run | +X Scholarships (purple) |
| 6 | Multiple Updates | ⬜ Not Run | Both stats |
| 7 | Long Time Absent | ⬜ Not Run | Days/weeks formatting |
| 8 | Mobile Responsive | ⬜ Not Run | All breakpoints |
| 9A | Invalid Data | ⬜ Not Run | Graceful handling |
| 9B | Missing Timestamp | ⬜ Not Run | Warning message |
| 9C | Future Timestamp | ⬜ Not Run | Clock skew |
| 9D | No Applications | ⬜ Not Run | "All caught up!" |
| 10 | Animation | ⬜ Not Run | Smooth fade-in |
| 11 | Console Logs | ⬜ Not Run | Debugging info |
| 12 | Dashboard Integration | ⬜ Not Run | No conflicts |

---

## 🐛 Known Issues / Bugs Found

_(Document any issues discovered during testing)_

---

## ✨ Enhancements / Future Improvements

1. **Real-time Updates:** Use Supabase subscriptions to detect new applications in real-time
2. **Notifications Integration:** Link widget stats to NotificationsService for persistent notifications
3. **More Granular Stats:** Break down by application status (submitted, in progress, etc.)
4. **Personalized Messages:** Vary welcome message based on time of day or user progress
5. **Dismissible Widget:** Allow users to dismiss if they don't want to see it
6. **Historical Tracking:** Show visit streak (e.g., "5 days in a row!")
7. **Comparison View:** "You've added 10 schools this week vs. 3 last week"

---

## 📖 Testing Notes

**Tester Name:** _________________
**Testing Date:** _________________
**Browser/Device:** _________________
**App Version:** 2.31.8

**Additional Observations:**
_____________________________________________________________________________
_____________________________________________________________________________
_____________________________________________________________________________

---

## ✅ Sign-Off

- [ ] All tests passed
- [ ] No critical bugs found
- [ ] Mobile responsiveness verified
- [ ] Console logs clean
- [ ] Ready for production

**Approved By:** _________________
**Date:** _________________
