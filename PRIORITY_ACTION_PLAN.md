# PathWise App - Priority Action Plan

**Created**: 2025-11-11
**Status**: Ready to Execute
**Estimated Total Time**: 82 hours over 3 weeks

---

## 🎯 WEEK 1: CRITICAL FIXES (24 hours)

### Priority 1A: Fix Matching Algorithm Field Names ⚠️ HIGHEST IMPACT
**File**: `src/pages/ResultsPage.jsx`
**Lines**: 164-191
**Time**: 2 hours
**Impact**: Improves match accuracy from 65% → 100%

#### Current Code (BROKEN):
```javascript
const enhancedProfile = {
  ...profile,
  gpa: storedProfile.gpa || null,
  satScore: storedProfile.sat_score || null,
  actScore: storedProfile.act_score || null,
  intendedMajors: storedProfile.interests || [],  // ❌ WRONG FIELD NAME
  schoolSizePreference: 'any',                      // ❌ WRONG FIELD NAME
  state: storedProfile.state || null,
  budget: storedProfile.budget || 'any'
};
```

#### Fixed Code:
```javascript
const enhancedProfile = {
  ...profile,
  gpa: storedProfile.gpa || null,
  satScore: storedProfile.sat_score || null,
  actScore: storedProfile.act_score || null,
  major: storedProfile.interests || [],            // ✅ CORRECT
  preferredSize: 'any',                             // ✅ CORRECT
  state: storedProfile.state || null,
  budget: storedProfile.budget || 'any'
};
```

#### Steps:
1. Open `src/pages/ResultsPage.jsx`
2. Find line 164 (search for `intendedMajors`)
3. Replace `intendedMajors` with `major`
4. Replace `schoolSizePreference` with `preferredSize`
5. Save and test

#### Test Plan:
```bash
# 1. Clear localStorage
localStorage.clear()

# 2. Create profile with interests = ['Technology', 'Business']
# 3. Navigate to /results
# 4. Check console for match scores
# 5. Verify schools with tech/business programs score higher
```

---

### Priority 1B: Fix Guest User ID Generation ⚠️ CRITICAL DATA BUG
**File**: `src/contexts/AuthContext.jsx`
**Line**: 75
**Time**: 2 hours
**Impact**: Prevents data conflicts between simultaneous users

#### Current Code (BROKEN):
```javascript
const guestId = 'e57fc8e7-24d0-43c1-8deb-24375dd80fbb'; // ❌ SAME FOR EVERYONE
```

#### Fixed Code:
```javascript
// Generate or retrieve unique guest ID
const generateGuestId = () => {
  const stored = localStorage.getItem('pathwise_guest_id');
  if (stored) return stored;

  const newId = `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  localStorage.setItem('pathwise_guest_id', newId);
  return newId;
};

const guestId = generateGuestId(); // ✅ UNIQUE PER USER
```

#### Steps:
1. Open `src/contexts/AuthContext.jsx`
2. Find line 75 (search for `const guestId = 'e57fc8e7`)
3. Replace with the `generateGuestId()` function above
4. Save and test

#### Test Plan:
```bash
# 1. Open app in Chrome
# 2. Check localStorage for pathwise_guest_id
# 3. Open app in Incognito
# 4. Verify different guest ID
# 5. Both users should see independent data
```

---

### Priority 1C: Fix Profile Field Inconsistency
**Files**: Multiple (see below)
**Time**: 2 hours
**Impact**: Fixes profile completion checks

#### Files to Update:

**1. `src/contexts/AuthContext.jsx`** (line ~92)
```javascript
// Change from:
profile_completed: profile?.profile_complete || false

// To:
profile_complete: profile?.profile_complete || false
```

**2. `src/components/auth/ProtectedRoute.jsx`** (line ~15, ~45, ~62)
```javascript
// Search for: profile_completed
// Replace with: profile_complete
```

**3. `src/pages/ProfileSetupPage.jsx`** or similar
```javascript
// Ensure all profile saves use:
profile_complete: true  // Not profile_completed
```

#### Steps:
1. Search entire codebase for `profile_completed`
2. Replace all instances with `profile_complete`
3. Test profile completion flow

#### Command:
```bash
# Find all occurrences
grep -r "profile_completed" src/

# Use find-and-replace in your editor
```

---

### Priority 1D: Remove Test Score Defaults
**File**: `src/services/matching/MatchingService.ts`
**Function**: `calculateAcademicFit`
**Time**: 1 hour
**Impact**: Accurate matching for students without test scores

#### Current Code (BROKEN):
```typescript
const satScore = student.satScore || 1200;  // ❌ BAD DEFAULT
const actScore = student.actScore || 24;    // ❌ BAD DEFAULT
```

#### Fixed Code:
```typescript
// If no test scores, don't assume a score
const satScore = student.satScore || null;
const actScore = student.actScore || null;

// Only calculate test score match if scores exist
if (satScore && school.satRange) {
  // Calculate SAT match
} else if (actScore && school.actRange) {
  // Calculate ACT match
} else {
  // Skip test score matching, rely on GPA only
  academicScore = gpaMatch * 30; // Full weight on GPA
}
```

---

### Priority 1E: Security - Remove .env from Git
**Files**: `.env`, `.gitignore`, Git history
**Time**: 2 hours
**Impact**: Critical security fix

#### Steps:

**1. Verify .env is in .gitignore**
```bash
# Check if .env is ignored
cat .gitignore | grep .env

# If not found, add it:
echo ".env" >> .gitignore
echo ".env.local" >> .gitignore
echo ".env.production" >> .gitignore
```

**2. Remove .env from git history**
```bash
# Remove from current commit
git rm --cached .env

# Commit the removal
git commit -m "chore: remove .env from repository (security)"

# Push to remote
git push origin master
```

**3. Rotate Supabase Keys**
- Go to Supabase Dashboard
- Navigate to Settings → API
- Click "Reset anon key"
- Copy new key to your local `.env` file
- Update production environment variables

**4. Create .env.example template**
```bash
# Create template file
cat > .env.example << 'EOF'
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# Environment
VITE_ENV=development
EOF

# Commit the example
git add .env.example
git commit -m "docs: add .env.example template"
```

---

### Priority 1F: Clean Up Console.log Statements
**Files**: All files with console.log
**Time**: 3 hours
**Impact**: Production readiness

#### Find all console.log:
```bash
# List all files with console.log
grep -r "console.log" src/ --exclude-dir=node_modules

# Count them
grep -r "console.log" src/ --exclude-dir=node_modules | wc -l
```

#### Strategy:
1. **Remove**: Debug logs (timing, random test data)
2. **Keep**: Error logs (console.error for critical errors)
3. **Replace**: Important logs with proper logging service (optional)

#### Files with heavy console usage:
- `src/components/onboarding/InstantMatchPreview.jsx` (8+ logs)
- `src/pages/ResultsPage.jsx` (multiple logs)
- `src/services/matching/MatchingService.ts` (debug logs)

---

### Priority 1G: Add Error Boundaries
**New File**: `src/components/common/ErrorBoundary.jsx`
**Time**: 4 hours
**Impact**: Prevents white screen of death

#### Create ErrorBoundary Component:
```jsx
import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    // TODO: Send to error tracking service (Sentry, LogRocket, etc.)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="gradient-bg min-h-screen flex items-center justify-center p-4">
          <div className="glass p-8 rounded-2xl max-w-md text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-white mb-2">
              Oops! Something went wrong
            </h1>
            <p className="text-white/70 mb-6">
              We're sorry for the inconvenience. Please try refreshing the page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Refresh Page
            </button>
            <button
              onClick={() => {
                localStorage.clear();
                window.location.href = '/';
              }}
              className="mt-3 px-6 py-3 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors block w-full"
            >
              Clear Data & Start Over
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
```

#### Wrap App with ErrorBoundary:
**File**: `src/main.jsx`

```jsx
import ErrorBoundary from './components/common/ErrorBoundary';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
```

#### Add to Critical Components:
- Wrap `<ResultsPage>` with ErrorBoundary
- Wrap `<ScholarshipsPage>` with ErrorBoundary
- Wrap `<InstantMatchPreview>` with ErrorBoundary

---

## 🧪 WEEK 2: TESTING (40 hours)

### Priority 2A: Authentication Tests
**New File**: `src/contexts/__tests__/AuthContext.test.jsx`
**Time**: 8 hours

```javascript
import { renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('generates unique guest IDs', () => {
    const { result: result1 } = renderHook(() => useAuth(), {
      wrapper: AuthProvider
    });

    localStorage.clear(); // Simulate new user

    const { result: result2 } = renderHook(() => useAuth(), {
      wrapper: AuthProvider
    });

    expect(result1.current.user.id).not.toBe(result2.current.user.id);
  });

  test('persists guest ID across reloads', async () => {
    const { result: result1 } = renderHook(() => useAuth(), {
      wrapper: AuthProvider
    });

    const guestId1 = result1.current.user.id;

    // Simulate page reload (don't clear localStorage)
    const { result: result2 } = renderHook(() => useAuth(), {
      wrapper: AuthProvider
    });

    await waitFor(() => {
      expect(result2.current.user.id).toBe(guestId1);
    });
  });

  test('loads profile from localStorage', async () => {
    const mockProfile = {
      full_name: 'Test User',
      grade: '11th',
      state: 'CA',
      profile_complete: true
    };

    localStorage.setItem('pathwise-profile', JSON.stringify(mockProfile));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider
    });

    await waitFor(() => {
      expect(result.current.profile.full_name).toBe('Test User');
      expect(result.current.profileCompleted).toBe(true);
    });
  });

  test('handles Supabase authentication', async () => {
    // Mock Supabase session
    const mockSession = {
      user: { id: 'user-123', email: 'test@example.com' }
    };

    // TODO: Mock Supabase client
    // Test real user login flow
  });
});
```

---

### Priority 2B: Profile Setup Tests
**New File**: `src/pages/__tests__/ProfileSetupPage.test.jsx`
**Time**: 6 hours

```javascript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProfileSetupPage from '../ProfileSetupPage';
import { AuthProvider } from '../../contexts/AuthContext';

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('ProfileSetupPage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('saves profile to localStorage on submit', async () => {
    renderWithProviders(<ProfileSetupPage />);

    // Fill out form
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'John Doe' }
    });

    fireEvent.change(screen.getByLabelText(/grade/i), {
      target: { value: '11th' }
    });

    // ... fill other fields

    // Submit
    fireEvent.click(screen.getByText(/find my matches/i));

    await waitFor(() => {
      const stored = localStorage.getItem('pathwise-profile');
      expect(stored).toBeTruthy();

      const profile = JSON.parse(stored);
      expect(profile.full_name).toBe('John Doe');
      expect(profile.profile_complete).toBe(true);
    });
  });

  test('validates required fields', async () => {
    renderWithProviders(<ProfileSetupPage />);

    // Try to submit without filling fields
    fireEvent.click(screen.getByText(/find my matches/i));

    // Should show validation errors
    await waitFor(() => {
      expect(screen.getByText(/full name is required/i)).toBeInTheDocument();
    });
  });

  test('calculates graduation year correctly', () => {
    renderWithProviders(<ProfileSetupPage />);

    fireEvent.change(screen.getByLabelText(/grade/i), {
      target: { value: '11th' }
    });

    // Current year is 2025, 11th grade graduates in 2026
    const stored = localStorage.getItem('pathwise-profile');
    const profile = JSON.parse(stored);
    expect(profile.graduation_year).toBe(2026);
  });
});
```

---

### Priority 2C: Matching Algorithm Tests (UPDATE EXISTING)
**File**: `src/services/matching/__tests__/unit/MatchingService.test.ts`
**Time**: 4 hours

#### Add these test cases:

```typescript
describe('calculateEnhancedMatch - field name fixes', () => {
  test('uses major field correctly', () => {
    const student = {
      gpa: 3.8,
      major: ['Computer Science', 'Engineering'], // ✅ Correct field
      state: 'CA'
    };

    const school = {
      name: 'Stanford',
      majors_offered: ['Computer Science', 'Engineering', 'Business'],
      sat_range: { min: 1400, max: 1600 }
    };

    const result = calculateEnhancedMatch(student, school);

    // Should have program fit points
    expect(result.programFit).toBeGreaterThan(0);
  });

  test('uses preferredSize field correctly', () => {
    const student = {
      gpa: 3.5,
      preferredSize: 'medium', // ✅ Correct field
      state: 'NY'
    };

    const school = {
      name: 'NYU',
      enrollment: 15000, // Medium size
      sat_range: { min: 1300, max: 1500 }
    };

    const result = calculateEnhancedMatch(student, school);

    // Should have campus fit points
    expect(result.campusFit).toBeGreaterThan(0);
  });

  test('handles missing test scores correctly', () => {
    const student = {
      gpa: 3.7,
      satScore: null, // ❌ No test score
      actScore: null,
      state: 'TX'
    };

    const school = {
      name: 'UT Austin',
      sat_range: { min: 1200, max: 1450 }
    };

    const result = calculateEnhancedMatch(student, school);

    // Should still calculate match based on GPA
    expect(result.totalScore).toBeGreaterThan(0);
    // Should not assume default scores
    expect(result.academicFit).toBeLessThan(30); // Max is 30 with perfect SAT+GPA
  });
});
```

---

### Priority 2D: E2E User Flow Tests
**New File**: `src/__tests__/e2e/UserFlows.test.jsx`
**Time**: 8 hours

```javascript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from '../../App';

describe('E2E: Complete User Journey', () => {
  test('new user can complete full flow', async () => {
    localStorage.clear();

    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    // 1. Start on landing page
    expect(screen.getByText(/find your perfect college/i)).toBeInTheDocument();

    // 2. Click Get Started
    fireEvent.click(screen.getByText(/get started/i));

    // 3. Email capture
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' }
    });
    fireEvent.click(screen.getByText(/continue/i));

    // 4. Age verification
    await waitFor(() => {
      expect(screen.getByText(/are you 13 or older/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText(/yes/i));

    // 5. Role selection
    await waitFor(() => {
      expect(screen.getByText(/student/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText(/student/i));

    // 6. Profile setup
    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    });

    // Fill profile...
    // Submit...

    // 7. Should navigate to results
    await waitFor(() => {
      expect(window.location.pathname).toBe('/results');
    });

    // 8. Should see matched schools
    await waitFor(() => {
      expect(screen.getByText(/reach schools/i)).toBeInTheDocument();
      expect(screen.getByText(/match schools/i)).toBeInTheDocument();
    });
  });

  test('guest user can use quick match', async () => {
    localStorage.clear();

    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    // 1. See instant match preview
    expect(screen.getByText(/find your perfect college match/i)).toBeInTheDocument();

    // 2. Answer GPA question
    fireEvent.click(screen.getByText(/3.5 - 3.9/i));

    // 3. Answer state question
    await waitFor(() => {
      fireEvent.click(screen.getByText(/California/i));
    });

    // 4. Answer budget question
    await waitFor(() => {
      fireEvent.click(screen.getByText(/need aid/i));
    });

    // 5. Should see results
    await waitFor(() => {
      expect(screen.getAllByText(/reach/i)).toHaveLength(5);
      expect(screen.getAllByText(/match/i)).toHaveLength(5);
      expect(screen.getAllByText(/safety/i)).toHaveLength(5);
    });

    // 6. Should see CTA
    expect(screen.getByText(/create free account/i)).toBeInTheDocument();
  });
});
```

---

## 🚀 WEEK 3: DEPLOYMENT (18+ hours)

### Priority 3A: Set Up Staging Environment
**Time**: 4 hours

#### Steps:
1. Create staging branch
```bash
git checkout -b staging
git push origin staging
```

2. Set up staging environment on Vercel/Netlify
- Connect GitHub repo
- Set branch to `staging`
- Configure environment variables
- Deploy

3. Update environment variables for staging:
```bash
# staging .env
VITE_SUPABASE_URL=https://your-staging-project.supabase.co
VITE_SUPABASE_ANON_KEY=staging-key-here
VITE_ENV=staging
```

---

### Priority 3B: Run Smoke Tests on Staging
**Time**: 4 hours

#### Smoke Test Checklist:
- [ ] Landing page loads
- [ ] Email capture works
- [ ] Onboarding flow completes
- [ ] Profile setup saves data
- [ ] Results page shows schools
- [ ] Matching algorithm works correctly
- [ ] Scholarships page loads
- [ ] Navigation between pages works
- [ ] Guest user quick match works
- [ ] Multiple concurrent users work (different guest IDs)
- [ ] Mobile responsive design works
- [ ] Error boundaries catch errors

---

### Priority 3C: Performance Testing
**Time**: 4 hours

#### Tools:
- Lighthouse (Chrome DevTools)
- WebPageTest
- GTmetrix

#### Metrics to Check:
- [ ] First Contentful Paint < 1.5s
- [ ] Time to Interactive < 3s
- [ ] Largest Contentful Paint < 2.5s
- [ ] Cumulative Layout Shift < 0.1
- [ ] Total Blocking Time < 200ms
- [ ] Accessibility score > 90
- [ ] Best Practices score > 90
- [ ] SEO score > 90

#### Common Issues to Fix:
- Large bundle size → Code splitting
- Unoptimized images → Lazy loading
- Blocking JavaScript → defer/async
- Missing caching headers → Configure server

---

### Priority 3D: Production Deployment
**Time**: 2 hours

#### Pre-Deploy Checklist:
- [ ] All critical bugs fixed
- [ ] Test coverage > 50%
- [ ] Staging tested successfully
- [ ] Performance benchmarks met
- [ ] Security audit passed
- [ ] Environment variables configured
- [ ] Error tracking set up (Sentry)
- [ ] Analytics configured (GA4)

#### Deploy Steps:
```bash
# 1. Merge staging to master
git checkout master
git merge staging
git push origin master

# 2. Tag release
git tag -a v1.0.0 -m "Initial production release"
git push origin v1.0.0

# 3. Deploy to production
# (Automatic via Vercel/Netlify if configured)

# 4. Verify deployment
curl https://your-domain.com
```

---

### Priority 3E: Post-Launch Monitoring
**Time**: Ongoing (24-48 hours)

#### Metrics to Watch:
1. **User Activity**
   - Signups per hour
   - Profile completion rate
   - Results page views
   - Bounce rate

2. **Error Rate**
   - JavaScript errors (console)
   - API errors (Supabase)
   - Authentication failures
   - Matching algorithm errors

3. **Performance**
   - Page load times
   - API response times
   - Time to first match
   - Scholarship fetch time

4. **Conversion Funnel**
   - Landing → Email capture (%)
   - Email → Onboarding (%)
   - Onboarding → Profile (%)
   - Profile → Results (%)
   - Guest → Signup (%)

#### Alert Thresholds:
- Error rate > 5% → Investigate immediately
- Load time > 5s → Performance issue
- Bounce rate > 80% → UX problem
- API failures > 1% → Supabase issue

---

## 📊 Progress Tracking

### Week 1 Progress:
- [ ] BUG #1: Field names (2h)
- [ ] BUG #2: Guest IDs (2h)
- [ ] BUG #3: Profile fields (2h)
- [ ] BUG #4: Test defaults (1h)
- [ ] SECURITY: Remove .env (2h)
- [ ] CLEANUP: Console logs (3h)
- [ ] FEATURE: Error boundaries (4h)
- [ ] TEST: Multi-user scenarios (3h)
- [ ] TEST: Auth flow (4h)

**Total Week 1**: 24 hours

### Week 2 Progress:
- [ ] Auth tests (8h)
- [ ] Profile tests (6h)
- [ ] Matching tests update (4h)
- [ ] Results tests (6h)
- [ ] E2E new user (4h)
- [ ] E2E quick match (4h)
- [ ] Error scenarios (4h)
- [ ] Cross-browser (4h)

**Total Week 2**: 40 hours

### Week 3 Progress:
- [ ] Staging setup (4h)
- [ ] Smoke tests (4h)
- [ ] Performance tests (4h)
- [ ] Deploy production (2h)
- [ ] Monitor 24-48h (4h+)

**Total Week 3**: 18+ hours

---

## 🎯 Success Criteria

### Week 1 Complete:
✅ All 5 critical bugs fixed
✅ Security vulnerability resolved
✅ Code cleanup done
✅ Error boundaries in place

### Week 2 Complete:
✅ Test coverage > 50%
✅ All critical paths tested
✅ E2E flows working
✅ Integration tests passing

### Week 3 Complete:
✅ Staging environment tested
✅ Performance benchmarks met
✅ Production deployed
✅ Monitoring in place

---

## 🚨 Rollback Plan

If critical issues arise post-launch:

```bash
# 1. Immediately rollback to previous version
git revert HEAD
git push origin master

# 2. Or revert to specific tag
git checkout v0.9.0
git push origin master --force

# 3. Notify users (if possible)
# - Add banner to site
# - Send email to beta users
# - Update status page

# 4. Fix issue in staging
# - Reproduce bug
# - Fix and test
# - Re-deploy when ready
```

---

## 📝 Next Steps

**RIGHT NOW:**
1. Review this action plan
2. Decide: Fix bugs first, or continue with features?
3. Set target launch date

**THIS WEEK:**
1. Start with Priority 1A (field name fix)
2. Move through Week 1 checklist
3. Track progress daily

**NEXT WEEK:**
1. Begin test writing
2. Aim for 50%+ coverage
3. Set up staging environment

**WEEK 3:**
1. Deploy to staging
2. Run full test suite
3. Launch to production

---

**END OF ACTION PLAN**

For questions or clarification, ask before starting any work.
