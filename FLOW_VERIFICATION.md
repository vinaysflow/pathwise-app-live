# Flow Verification - Complete User Journey

## Current Flow Analysis (As of Integration)

### NEW USER FLOW (No localStorage)
```
STEP 1: Landing Page Load
├─ Checks: localStorage.getItem('beta_email') → null
├─ Checks: localStorage.getItem('profile') → null
├─ State: showInstantMatch = true, showRoleSelection = false
└─ SHOWS: InstantMatchPreview component

STEP 2: User completes quiz (GPA → State → Budget)
├─ Sees: Top 5 school matches
├─ Sees: "🔄 Refine Search" button (can restart quiz)
└─ Sees: "Create Free Account" button

STEP 3: User clicks "Create Free Account"
├─ Triggers: handleSignupClick()
├─ Sets: showInstantMatch = false
├─ Sets: showEmailModal = true
└─ SHOWS: EmailCaptureModal

STEP 4: User enters email + selects role
├─ Submits to: /rest/v1/beta_signups
├─ Stores: localStorage.setItem('beta_email', email)
├─ Stores: localStorage.setItem('beta_role', role)
├─ Triggers: handleEmailSuccess({ email, role })
├─ Sets: betaEmail = email
├─ Sets: showEmailModal = false
├─ Sets: showOnboarding = true
└─ SHOWS: OnboardingModal (Age verification)

STEP 5: User clicks "Yes, I'm 13+"
├─ Stores: localStorage.setItem('age_verified', 'true')
├─ Advances: step = 'consent'
└─ SHOWS: OnboardingModal (Consent screen)

STEP 6: User clicks "I Accept"
├─ Stores: localStorage.setItem('consent_given', 'true')
├─ Stores: localStorage.setItem('consent_date', new Date().toISOString())
├─ Triggers: onComplete() after 500ms
├─ Triggers: handleOnboardingComplete()
├─ Sets: showOnboarding = false
├─ Sets: showRoleSelection = true
└─ SHOWS: Role Selection Cards

STEP 7: User selects role (Student/Parent/Counselor)
├─ Triggers: handleRoleSelect(roleId)
├─ Calls: setRole(roleId) [AuthContext]
├─ Calls: signInAsGuest(roleId) [AuthContext]
├─ Navigates: navigate('/profile-setup')
└─ GOES TO: ProfileSetupPage

STEP 8: User fills profile form
├─ Fields: full_name, grade, state, interests[], budget, high_school
├─ Submits: handleSubmit()
├─ Detects: Guest mode (StorageHelper.isGuest(user))
├─ Saves: localStorage.setItem('profile', JSON.stringify(profileData))
├─ Navigates: navigate('/results')
└─ GOES TO: ResultsPage

STEP 9: ResultsPage loads
├─ Reads: profile from localStorage
├─ Fetches: schools from Supabase
├─ Runs: MatchingService.matchSchools()
├─ Displays: Matched schools by category
└─ SUCCESS ✅
```

### RETURNING USER FLOW (Has email + onboarding)
```
STEP 1: Landing Page Load
├─ Checks: localStorage.getItem('beta_email') → EXISTS
├─ Checks: localStorage.getItem('age_verified') → 'true'
├─ Checks: localStorage.getItem('consent_given') → 'true'
├─ Checks: localStorage.getItem('profile') → null or profile_complete = false
├─ Sets: showInstantMatch = false
├─ Sets: showRoleSelection = true
└─ SHOWS: Role Selection Cards (skips quiz + email + onboarding)

STEP 2+: Same as NEW USER from Step 7
```

### COMPLETE USER FLOW (Has profile)
```
STEP 1: Landing Page Load
├─ Checks: localStorage.getItem('profile') → EXISTS
├─ Parses: profile.profile_complete → true
├─ Navigates: navigate('/results') IMMEDIATELY
└─ GOES TO: ResultsPage (never shows landing content)
```

## Potential Issues Found

### Issue 1: Returning User Role Selection
**Problem**: If user has email + onboarding but comes back to landing page, they see role selection again. This means they have to re-select their role even though it was stored in beta_role.

**Fix Needed**: Check if beta_role exists and skip role selection if already set.

### Issue 2: Profile Setup → Results Navigation
**Problem**: In authenticated mode, ProfileSetupPage does `navigate('/results')` followed by `window.location.reload()`. This might cause a race condition or double navigation.

**Current Code** (ProfileSetupPage.jsx:185-191):
```javascript
navigate('/results');
console.log('✅ Navigation complete');
console.log('🔄 Reloading page to refresh auth context');
window.location.reload();
```

**Fix Needed**: Either use navigate() OR reload(), not both.

### Issue 3: No Loading States
**Problem**: Between navigation steps, there's no loading indicator. Users might click multiple times or think something is broken.

**Fix Needed**: Add loading states between transitions.

## Files Requiring Changes

1. **LandingPage.jsx:67** - Add check for existing role
2. **ProfileSetupPage.jsx:191** - Remove window.location.reload() or navigate
3. **LandingPage.jsx** - Add loading state between steps

## Testing Checklist

- [ ] Fresh user (no localStorage) - Complete flow from quiz to results
- [ ] Returning user (has email) - Should skip to role selection
- [ ] Returning user (has role) - Should skip to profile setup
- [ ] Returning user (has profile) - Should skip to results
- [ ] Refine Search button - Should reset quiz to step 1
- [ ] Browser back button - Should not break flow
- [ ] Profile submission in guest mode - Should go to results
- [ ] Profile submission in auth mode - Should go to results without reload
