# Email Gate Testing Guide

## Prerequisites

Before testing, ensure:
- [ ] App is running: `npm run dev`
- [ ] Browser DevTools open (F12)
- [ ] Console tab visible (for logs)
- [ ] Incognito/Private window ready (for guest testing)

---

## Test 1: Guest User - Add to Applications

### Steps

1. **Start Fresh**
   ```
   - Open incognito window
   - Navigate to http://localhost:5173
   - DevTools → Console open
   ```

2. **Complete Quick Profile**
   ```
   - Click "Get Started" or "Quick Profile"
   - Fill in basic info (name, grade, state, interests, budget)
   - Submit
   ```

3. **View Results Page**
   ```
   - Should see matched schools
   - Verify schools are displayed in buckets (reach/match/safety)
   ```

4. **Trigger Email Gate - Add to Applications**
   ```
   - Click "+ Add to Apps" button on any school
   - ✅ CHECK: Email gate modal appears
   - ✅ CHECK: Console shows: "🚪 Guest user trying to add school - showing email gate"
   - ✅ CHECK: Console shows: "trackGAEvent('email_gate', 'show', [school_name])"
   ```

5. **Enter Credentials**
   ```
   - Email: test@example.com
   - Password: testpass123 (6+ chars)
   - Click "Create Account & Continue"
   ```

6. **Verify Signup Success**
   ```
   ✅ CHECK: Toast notification: "[School] added to your applications!"
   ✅ CHECK: School disappears from results (moved to applications)
   ✅ CHECK: Console shows: "✅ Email gate signup successful: test@example.com"
   ✅ CHECK: Console shows: "trackGAEvent('email_gate', 'signup_success', [school_name])"
   ✅ CHECK: User is now authenticated (GuestModeBanner should disappear)
   ```

7. **Verify Data Persistence**
   ```
   - Navigate to /applications page
   - ✅ CHECK: School appears in applications list
   - Refresh page
   - ✅ CHECK: Still logged in
   - ✅ CHECK: School still in applications
   ```

### Expected Console Output

```javascript
🚪 Guest user trying to add school - showing email gate
trackGAEvent('email_gate', 'show', 'Stanford University')
✅ Email gate signup successful: test@example.com
📥 Adding pending school to applications: Stanford University
trackGAEvent('email_gate', 'signup_success', 'Stanford University')
trackGAEvent('conversion', 'guest_to_user', 'test@example.com')
✅ Application saved to database
Stanford University added to your applications!
```

---

## Test 2: Guest User - View Details

### Steps

1. **Start Fresh**
   ```
   - New incognito window
   - Complete quick profile
   - View results page
   ```

2. **Trigger Email Gate - View Details**
   ```
   - Click "Details" button on any school card
   - ✅ CHECK: Email gate modal appears
   - ✅ CHECK: Console shows: "🚪 Email gate triggered for: View School Details"
   - ✅ CHECK: Modal shows "Viewing details for: [School Name]"
   ```

3. **Complete Signup**
   ```
   - Email: test2@example.com
   - Password: testpass123
   - Submit
   ```

4. **Verify Details Modal Opens**
   ```
   ✅ CHECK: School detail modal opens immediately after signup
   ✅ CHECK: Can view all tabs (💰 Money, 📊 Stats, ⏰ Timeline)
   ✅ CHECK: No additional email gates shown
   ```

5. **Test Subsequent Actions**
   ```
   - Close modal
   - Click "Details" on another school
   - ✅ CHECK: Modal opens immediately (no gate)
   - Click "+ Add to Apps" on another school
   - ✅ CHECK: School added immediately (no gate)
   ```

### Expected Behavior

- First "Details" click → Email gate
- After signup → All features ungated
- User stays authenticated across refreshes

---

## Test 3: Authenticated User (No Gates)

### Steps

1. **Login as Existing User**
   ```
   - Close incognito window
   - Open normal browser
   - Login with existing account
   OR
   - Use account from Test 1/2
   ```

2. **Test All Actions**
   ```
   - Click "+ Add to Apps" → ✅ Immediate action (no gate)
   - Click "Details" → ✅ Modal opens immediately (no gate)
   - Add multiple schools → ✅ All immediate
   ```

3. **Verify Console Logs**
   ```
   ✅ CHECK: Console shows: "✅ User authenticated - executing action directly"
   ✅ CHECK: Console shows: "trackGAEvent('feature_use', 'authenticated', [feature])"
   ✅ CHECK: NO "🚪 Email gate triggered" logs
   ```

### Expected Behavior

- **Zero email gates** for authenticated users
- All features work immediately
- Analytics still tracks usage

---

## Test 4: Error Handling

### Test 4A: Existing Email

1. **Start Fresh (Incognito)**
2. **Trigger email gate**
3. **Use email from Test 1**
   ```
   - Email: test@example.com (already used)
   - Password: anypassword123
   - Submit
   ```
4. **Verify Error**
   ```
   ✅ CHECK: Toast error: "Email already registered. Try signing in instead."
   ✅ CHECK: Modal stays open
   ✅ CHECK: No signup occurs
   ```

### Test 4B: Weak Password

1. **Trigger email gate**
2. **Enter weak password**
   ```
   - Email: newuser@example.com
   - Password: 123 (less than 6 chars)
   - Submit
   ```
3. **Verify Error**
   ```
   ✅ CHECK: Toast error: "Password must be at least 6 characters"
   ✅ CHECK: Modal stays open
   ```

### Test 4C: Invalid Email

1. **Trigger email gate**
2. **Enter invalid email**
   ```
   - Email: notanemail
   - Password: testpass123
   - Submit
   ```
3. **Verify Error**
   ```
   ✅ CHECK: Browser validation error or toast error
   ✅ CHECK: Modal stays open
   ```

### Test 4D: Dismiss Modal

1. **Trigger email gate**
2. **Click close button (X) or click outside modal**
3. **Verify Dismissal**
   ```
   ✅ CHECK: Modal closes
   ✅ CHECK: Action is cancelled (school not added / modal not opened)
   ✅ CHECK: Console shows: "👋 Email gate dismissed"
   ✅ CHECK: Console shows: "trackGAEvent('email_gate', 'dismiss', [feature])"
   ```

---

## Test 5: Google Analytics Tracking

### Manual Verification

1. **Open DevTools → Console**
2. **Trigger email gate**
   ```
   - Look for: trackGAEvent('email_gate', 'show', 'Add to Applications')
   ```
3. **Complete signup**
   ```
   - Look for: trackGAEvent('email_gate', 'signup_success', 'Add to Applications')
   - Look for: trackGAEvent('conversion', 'guest_to_user', '[email]')
   ```
4. **Dismiss modal**
   ```
   - Look for: trackGAEvent('email_gate', 'dismiss', 'Add to Applications')
   ```

### Verify in Google Analytics Dashboard

1. **Open GA4 Dashboard**
   ```
   - Navigate to https://analytics.google.com/
   - Select your property (G-7Z6Q0EVL69)
   ```

2. **Real-Time View**
   ```
   - Go to Reports → Realtime
   - Perform test actions in app
   - ✅ CHECK: Events appear in real-time (within 1-2 seconds)
   ```

3. **Check Event Details**
   ```
   - Go to Reports → Engagement → Events
   - Filter by: email_gate
   - ✅ CHECK: See events: show, signup_success, dismiss
   - Click event → View parameters
   - ✅ CHECK: Action parameter contains feature name
   ```

### Expected Events

| Event Name | Action | Label | When Triggered |
|------------|--------|-------|----------------|
| `email_gate` | `show` | [school_name] | Modal opens |
| `email_gate` | `signup_success` | [school_name] | Signup succeeds |
| `email_gate` | `dismiss` | [school_name] | Modal dismissed |
| `conversion` | `guest_to_user` | [email] | User converts |
| `conversion_source` | [feature_name] | [email] | Attribution |

---

## Test 6: Data Migration (Guest → Authenticated)

### Steps

1. **Start as Guest**
   ```
   - Incognito window
   - Complete quick profile as guest
   - Note the profile data you entered
   ```

2. **Add Multiple Items (As Guest)**
   ```
   - DON'T trigger email gate yet
   - Add items that get stored in localStorage:
     - Profile data (already done)
     - Any other guest actions
   ```

3. **Trigger Email Gate**
   ```
   - Click "+ Add to Apps" to trigger gate
   - Complete signup
   ```

4. **Verify Data Migration**
   ```
   ✅ CHECK: Guest profile data visible after signup
   ✅ CHECK: Application added to database (check /applications page)
   ✅ CHECK: User authenticated (can refresh without losing data)
   ```

---

## Test 7: Edge Cases

### Test 7A: Multiple Rapid Clicks

1. **Trigger gate**
2. **Rapidly click "+ Add to Apps" on multiple schools**
3. **Verify**
   ```
   ✅ CHECK: Only ONE modal appears
   ✅ CHECK: Multiple modals don't stack
   ```

### Test 7B: Browser Refresh During Signup

1. **Trigger gate**
2. **Enter credentials but DON'T submit**
3. **Refresh page (F5)**
4. **Verify**
   ```
   ✅ CHECK: Modal closes
   ✅ CHECK: Still in guest mode
   ✅ CHECK: Can trigger gate again
   ```

### Test 7C: Network Error During Signup

1. **Open DevTools → Network tab**
2. **Set throttling to "Offline"**
3. **Trigger gate and submit**
4. **Verify**
   ```
   ✅ CHECK: Error message shown
   ✅ CHECK: Modal stays open
   ✅ CHECK: Can retry
   ```

---

## Test 8: Mobile Responsive

### Desktop (Default)

1. **View on normal browser window**
   ```
   ✅ CHECK: Modal centered
   ✅ CHECK: Readable text
   ✅ CHECK: Buttons accessible
   ```

### Tablet (768px)

1. **DevTools → Toggle device toolbar → iPad**
   ```
   ✅ CHECK: Modal adjusts size
   ✅ CHECK: All elements visible
   ✅ CHECK: Touch-friendly buttons
   ```

### Mobile (375px)

1. **DevTools → Toggle device toolbar → iPhone SE**
   ```
   ✅ CHECK: Modal fits screen
   ✅ CHECK: No horizontal scroll
   ✅ CHECK: Keyboard doesn't hide submit button
   ✅ CHECK: Can type and submit easily
   ```

---

## Troubleshooting

### Issue: Email Gate Doesn't Appear

**Symptoms**: Click button, action executes immediately without gate

**Possible Causes**:
1. User is already authenticated
2. Guest detection failed

**Debug**:
```javascript
// In browser console:
import { StorageHelper } from '../utils/storage';
console.log('Is guest?', StorageHelper.isGuest(user));
```

**Fix**: Clear cookies/localStorage and retry in incognito

---

### Issue: Signup Fails

**Symptoms**: Error message after submitting credentials

**Possible Causes**:
1. Supabase not configured
2. Network error
3. Email already exists

**Debug**:
```javascript
// Check Supabase connection
console.log('Supabase URL:', import.meta.env.VITE_SUPABASE_URL);

// Check error in console
// Should see detailed error message
```

**Fix**:
- Verify Supabase credentials in `.env`
- Check network tab for failed requests
- Try different email address

---

### Issue: Analytics Not Tracking

**Symptoms**: No `trackGAEvent` logs in console

**Possible Causes**:
1. GA not initialized
2. Function doesn't exist globally

**Debug**:
```javascript
// In browser console:
console.log('trackGAEvent exists?', typeof window.trackGAEvent);

// Try manually:
window.trackGAEvent('test', 'test', 'test');
```

**Fix**: Check `index.html` for GA initialization code (lines 377-388)

---

### Issue: Modal Doesn't Close After Signup

**Symptoms**: Modal stays open even after successful signup

**Possible Causes**:
1. `onSuccess` handler not called
2. State not updating

**Debug**:
```javascript
// Check console for:
"✅ Email gate signup successful: [email]"
"📥 Adding pending school to applications: [school]"

// If these appear, handler is working
```

**Fix**: Refresh page and retry

---

## Automated Testing (Optional)

If you want to add automated tests later:

```javascript
// Example Playwright test
test('email gate shows for guest users', async ({ page }) => {
  // Navigate as guest
  await page.goto('http://localhost:5173/results');

  // Click Add to Apps
  await page.click('button:has-text("Add to Apps")');

  // Check modal appears
  await expect(page.locator('text=Save Your College List')).toBeVisible();
});
```

---

## Checklist: Complete Test Suite

### Core Functionality
- [ ] Test 1: Add to Applications gate works
- [ ] Test 2: View Details gate works
- [ ] Test 3: No gates for authenticated users
- [ ] Test 4A-D: All error cases handled
- [ ] Test 5: Google Analytics tracking works
- [ ] Test 6: Guest data migrates correctly
- [ ] Test 7A-C: Edge cases handled
- [ ] Test 8: Mobile responsive

### Verification
- [ ] Console logs are correct
- [ ] Toast notifications appear
- [ ] Data persists after refresh
- [ ] User stays authenticated
- [ ] No JavaScript errors in console
- [ ] Network requests succeed (check Network tab)

### Analytics
- [ ] Events tracked in console
- [ ] Events appear in GA Real-Time view
- [ ] Event parameters correct

---

## Quick Sanity Check (2 minutes)

If you just want to verify it's working:

1. **Incognito window** → Complete quick profile
2. **Click "+ Add to Apps"** → Email gate appears?
3. **Enter email/password** → Signup succeeds?
4. **School added?** → Toast shown?
5. **Console shows tracking?** → GA events logged?

✅ **All yes?** You're good to go!

---

## Expected Time to Test

- **Quick sanity check**: 2 minutes
- **Core functionality** (Tests 1-3): 10 minutes
- **Error handling** (Test 4): 5 minutes
- **Analytics** (Test 5): 5 minutes
- **Full test suite** (All tests): 30 minutes

---

## Next Steps After Testing

Once testing passes:
1. ✅ Mark email gates as production-ready
2. 🚀 Deploy admin notifications (Supabase Edge Function)
3. 📊 Monitor GA for first week
4. 🎯 Add more strategic gates based on data
5. 🔄 A/B test different gate triggers

---

**Questions?** Check `docs/FEATURE_6_IMPLEMENTATION.md` or `docs/QUICK_START_ADD_EMAIL_GATE.md`
