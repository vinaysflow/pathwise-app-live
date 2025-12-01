# Manual Testing Checklist - Magic Link Email Gates

**Branch:** `feature/magic-link-email-gate`
**Date:** November 30, 2025
**Changes:** Switched from email+password to passwordless magic links

---

## 🚀 How to Test Locally

### **Start Dev Server**

```bash
# Make sure you're on the feature branch
git checkout feature/magic-link-email-gate

# Start dev server
npm run dev

# Visit: http://localhost:5173
```

---

## ✅ Test Cases (8 Required)

### **Test Case 1: Calculate EFC Gate ⏱️ 2 minutes**

**Steps:**
1. Open http://localhost:5173
2. Complete basic profile as guest
3. View results page
4. Click "Financial Aid" tab
5. Click "Calculate My EFC" button

**✅ Expected Results:**
- Email gate modal appears
- Modal shows: "Save Your College List"
- Only 1 field visible: Email (no password field)
- Note says: "✨ No password needed - we'll email you a login link"
- Button says: "Save My List →"

**Continue:**
6. Enter your email
7. Click "Save My List →"

**✅ Expected Results:**
- Button changes to "Sending Link..."
- Toast appears: "✅ Check your email for a login link!"
- Modal shows success state: "📧 Check Your Email!"
- Shows your email address
- "Continue Browsing" button appears
- EFC calculator still works (action executes)

**✅ Pass Criteria:**
- [ ] Modal appears
- [ ] No password field visible
- [ ] Only email field shown
- [ ] Magic link note visible
- [ ] Button text correct
- [ ] Success state appears
- [ ] EFC calculator works
- [ ] No console errors

---

### **Test Case 2: Add to Applications Gate ⏱️ 2 minutes**

**Steps:**
1. Navigate to School Search page (Results page, School Search tab)
2. Find any school (e.g., "Stanford")
3. Click "Add to Applications" button

**✅ Expected Results:**
- Email gate modal appears
- Shows school name you're adding
- Only email field (no password)

**Continue:**
4. Enter email
5. Click "Save My List →"

**✅ Expected Results:**
- Success toast appears
- School is added to Applications tab
- Modal shows success state
- Can continue browsing

**✅ Pass Criteria:**
- [ ] Modal appears
- [ ] School name shown
- [ ] Email captured
- [ ] School added successfully
- [ ] No console errors

---

### **Test Case 3: Authenticated User Bypass ⏱️ 1 minute**

**Steps:**
1. Sign in with a real account (go to /auth)
2. Try "Calculate EFC" button
3. Try "Add to Applications" button

**✅ Expected Results:**
- NO email gate modal appears for either action
- Actions execute immediately
- User is already authenticated, so no gate needed

**✅ Pass Criteria:**
- [ ] No modal for authenticated users
- [ ] Actions work directly
- [ ] No console errors

---

### **Test Case 4: Email Validation ⏱️ 1 minute**

**Steps:**
1. Open email gate modal
2. Leave email field empty
3. Click "Save My List →"

**✅ Expected Results:**
- HTML5 validation shows: "Please fill out this field"

**Continue:**
4. Enter invalid email: "notanemail"
5. Click submit

**✅ Expected Results:**
- HTML5 validation shows: "Please include '@' in the email"

**Continue:**
6. Enter valid email: "test@example.com"
7. Click submit

**✅ Expected Results:**
- Form submits successfully
- Magic link sent

**✅ Pass Criteria:**
- [ ] Empty email blocked
- [ ] Invalid format blocked
- [ ] Valid email accepted
- [ ] No console errors

---

### **Test Case 5: Magic Link Email Arrives ⏱️ 2 minutes**

**Steps:**
1. Enter YOUR REAL email in gate
2. Click "Save My List →"
3. Check your email inbox (should arrive within 1 minute)

**✅ Expected Results:**
- Email arrives from Supabase (noreply@mail.app.supabase.io)
- Subject: "Confirm Your Signup" or "Magic Link"
- Email contains a clickable link
- Link looks like: `https://ddrvxtyhgrvwdkfrqzwk.supabase.co/auth/v1/verify?token=...`

**Continue:**
4. Click the magic link in email

**✅ Expected Results:**
- Redirects to: http://localhost:5173/results (or production URL)
- User is now authenticated
- Can use app without gates

**✅ Pass Criteria:**
- [ ] Email arrives within 1 minute
- [ ] Magic link works
- [ ] Redirects correctly
- [ ] User authenticated
- [ ] No console errors

---

### **Test Case 6: Double Submission Prevention ⏱️ 30 seconds**

**Steps:**
1. Open email gate modal
2. Enter email
3. Click "Save My List →" button rapidly (5-10 times)

**✅ Expected Results:**
- Button disables after first click
- Shows "Sending Link..." text
- Only ONE request sent to Supabase (check Network tab)
- User cannot spam submit button

**✅ Pass Criteria:**
- [ ] Button disables during submission
- [ ] Only one request sent
- [ ] No duplicate emails
- [ ] No console errors

---

### **Test Case 7: Modal Dismissal ⏱️ 1 minute**

**Steps:**
1. Open email gate modal
2. Click outside the modal (on dark background)

**✅ Expected Results:**
- Modal closes
- Returns to previous state
- No action executed

**Continue:**
3. Open modal again
4. Click X button (if visible) or ESC key

**✅ Expected Results:**
- Modal closes
- Can open modal again successfully

**✅ Pass Criteria:**
- [ ] Click outside closes modal
- [ ] ESC key closes modal
- [ ] Can reopen modal
- [ ] No console errors

---

### **Test Case 8: Mobile Responsive ⏱️ 2 minutes**

**Steps:**
1. Open Chrome DevTools (F12)
2. Click device toolbar icon (Ctrl+Shift+M)
3. Select "iPhone SE" (375px width)
4. Open email gate modal

**✅ Expected Results:**
- Modal fits on small screen
- Email input is large enough to tap
- Button is tappable (not cut off)
- Text is readable
- No horizontal scroll

**Continue:**
5. Select "iPad" (768px width)
6. Check modal appearance

**✅ Expected Results:**
- Modal looks good on tablet
- Layout is centered
- Text is not too large or too small

**✅ Pass Criteria:**
- [ ] Works on iPhone SE (375px)
- [ ] Works on iPad (768px)
- [ ] No layout issues
- [ ] No console errors

---

## 🔍 Console Error Check

**After completing all tests:**

1. Open Chrome DevTools Console (F12)
2. Filter for errors (click "Errors" in console)

**✅ Expected Results:**
- ZERO red error messages
- No "undefined" errors
- No Supabase auth errors
- No React hydration errors

**Common Issues to Watch For:**
- ❌ `Cannot read property 'password' of undefined` - means password removal incomplete
- ❌ `supabase.auth.signUp is not a function` - means auth import broken
- ❌ `Uncaught TypeError` - means state management broken

---

## 🌐 Network Tab Verification

**Steps:**
1. Open Chrome DevTools → Network tab
2. Submit email in gate
3. Watch network requests

**✅ Expected Requests:**

**Request 1: Supabase OTP**
- URL: `https://ddrvxtyhgrvwdkfrqzwk.supabase.co/auth/v1/otp`
- Method: POST
- Status: 200 OK
- Payload: `{ email: "your@email.com", ... }`

**Request 2: Beta Signups Insert**
- URL: `https://ddrvxtyhgrvwdkfrqzwk.supabase.co/rest/v1/beta_signups`
- Method: POST
- Status: 201 Created
- Payload: `{ email: "your@email.com", source: "email_gate_magic_link" }`

**Request 3: Admin Notification (Optional)**
- URL: `https://api.web3forms.com/submit`
- Method: POST
- Status: 200 OK

**✅ Pass Criteria:**
- [ ] OTP request succeeds (200)
- [ ] Beta signups insert succeeds (201)
- [ ] No 4xx or 5xx errors
- [ ] Response times < 2 seconds

---

## 💾 Database Verification

**Check Supabase Dashboard:**

1. Go to https://supabase.com/dashboard
2. Select PathWiz project
3. Navigate to Authentication → Users

**✅ Expected Results:**
- NO new user created yet (magic link doesn't create account until clicked)
- User created only after clicking magic link email

**Continue:**
4. Navigate to Table Editor → beta_signups

**✅ Expected Results:**
- New row with your email
- `source` = `'email_gate_magic_link'`
- `role` = `'student'`
- `created_at` = recent timestamp

**✅ Pass Criteria:**
- [ ] Email saved to beta_signups
- [ ] Source field correct
- [ ] Timestamp recent
- [ ] No duplicate entries

---

## 📊 Quick Summary Checklist

**Before Deploying to Production:**

- [ ] ✅ Test Case 1: Calculate EFC gate
- [ ] ✅ Test Case 2: Add to Applications gate
- [ ] ✅ Test Case 3: Authenticated bypass
- [ ] ✅ Test Case 4: Email validation
- [ ] ✅ Test Case 5: Magic link arrives
- [ ] ✅ Test Case 6: Double submission prevention
- [ ] ✅ Test Case 7: Modal dismissal
- [ ] ✅ Test Case 8: Mobile responsive
- [ ] ✅ No console errors
- [ ] ✅ Network requests succeed
- [ ] ✅ Database saves correctly
- [ ] ✅ Build succeeds: `npm run build`

---

## 🚨 If Tests Fail

### **Rollback Plan A: Git Revert**

```bash
# Undo the commit
git revert HEAD

# Rebuild
npm run build

# Deploy
netlify deploy --prod
```

**Time: 30 seconds**

---

### **Rollback Plan B: Restore Backup**

```bash
# Restore original file
cp src/components/auth/EmailGateModal.backup.jsx src/components/auth/EmailGateModal.jsx

# Rebuild
npm run build

# Deploy
netlify deploy --prod
```

**Time: 2 minutes**

---

## 📈 Success Metrics (After Deployment)

**Track these in Supabase:**

1. **Email Capture Rate**
   - Target: 15-25% (vs current 0%)
   - Query: `SELECT COUNT(*) FROM beta_signups WHERE source = 'email_gate_magic_link' AND created_at > NOW() - INTERVAL '7 days'`

2. **Magic Link Click Rate**
   - Target: 40-60% of emails sent
   - Query: `SELECT COUNT(*) FROM auth.users WHERE email_confirmed_at IS NOT NULL AND created_at > NOW() - INTERVAL '7 days'`

3. **Time to Email Arrival**
   - Target: < 1 minute
   - Manual test: Time from submit to inbox

4. **Bounce Rate**
   - Target: < 75% (down from ~100%)
   - Track: (modals closed / modals opened) * 100

---

## 🎯 Next Steps After Successful Testing

1. **Deploy to production**
   ```bash
   npm run build
   netlify deploy --prod
   ```

2. **Monitor for 24 hours**
   - Check beta_signups table for new emails
   - Watch for console errors in production
   - Monitor user feedback

3. **If successful (15-25% capture rate):**
   - Add more email gates (calendar export, scholarships)
   - Optimize messaging for higher conversion
   - A/B test different copy

4. **If unsuccessful (< 10% capture rate):**
   - Analyze where users drop off
   - Review modal messaging
   - Test different value propositions

---

**Document Created:** November 30, 2025
**Status:** Ready for Manual Testing
**Estimated Testing Time:** 15 minutes (all 8 test cases)
**Critical Before Deploy:** All 8 test cases must pass
