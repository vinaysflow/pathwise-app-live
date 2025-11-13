# MyPathWiz Complete User Flow Analysis
## Portfolio Balancer Implementation & Comprehensive Journey Mapping

**Document Version**: 1.0  
**Last Updated**: 2025-11-12  
**Scope**: Complete user journeys with Portfolio Balancer integration across all pages

---

## TABLE OF CONTENTS

1. [System Architecture Overview](#system-architecture-overview)
2. [Happy Path Flow](#happy-path-flow)
3. [Unhappy Path Flow](#unhappy-path-flow)
4. [Edge Cases & Boundary Conditions](#edge-cases--boundary-conditions)
5. [Interaction Points Analysis](#interaction-points-analysis)
6. [Data Flow Diagrams](#data-flow-diagrams)
7. [Gap Analysis & Issues](#gap-analysis--issues)
8. [Testing Scenarios](#testing-scenarios)

---

## SYSTEM ARCHITECTURE OVERVIEW

### Key Components & Responsibilities

```
USER ENTRY
    ↓
LandingPage (Entry Point)
    ├─ AuthContext (Auth State Management)
    ├─ OnboardingModal (Consent & Age Verification)
    └─ Guest Mode Detection
    
    ↓
    
QuickProfilePage (Lightweight Profile Collection)
    ├─ 6 Core Fields: Grade, State, GPA Range, Test Scores, Budget, Interests
    ├─ EmailService (Optional Email Capture)
    └─ StorageHelper (localStorage for Guest Mode)
    
    ↓
    
ResultsPage (School Matching & Selection)
    ├─ MatchingService (calculateMatchScore)
    ├─ classifySchool (Safety/Match/Reach/Possible)
    └─ ScholarshipMatchingService
    
    ↓
    
DashboardPage (Portfolio Analysis & Tracking)
    ├─ calculatePortfolioBalance (Core Algorithm)
    ├─ PortfolioBalanceCard (Lego Container Component)
    │   ├─ PortfolioStatBox (Atomic: 4 stat boxes)
    │   ├─ BalanceScoreDisplay (Atomic: Score + Risk)
    │   └─ PortfolioRecommendations (Atomic: Actionable advice)
    └─ ApplicationsService (Track schools added)
```

### Tech Stack & Storage Strategy

| Component | Tech | Storage | Auth Mode |
|-----------|------|---------|-----------|
| Profile | React State | localStorage | Guest & Authenticated |
| Applications | React State + Service | localStorage or Supabase | Both |
| Portfolio Balance | useMemo Hook | Calculated on-demand | Both |
| Classifications | classifySchool() | Recalculated at view time | Both |
| Essays | EssayService | Supabase | Authenticated only |
| Schools (Catalog) | SchoolService | API | Both |

---

## HAPPY PATH FLOW

### Complete User Journey: Zero → Acceptance

#### STEP 1: User Lands on Application (LandingPage.jsx)

**Location**: `/`

**User Actions**:
1. User opens MyPathWiz for first time
2. Browser loads LandingPage component

**Component Logic** (Lines 29-68):
```javascript
// Check reset param (testing)
if (urlParams.get('reset') === 'true') {
  sessionStorage.clear();
  localStorage.clear();
}

// Check for existing progress
const ageVerified = sessionStorage.getItem('age_verified');
const consentGiven = sessionStorage.getItem('consent_given');
const profileData = sessionStorage.getItem('profile');

// Navigation logic:
if (profileData && profile.profile_complete) {
  navigate('/results');  // Skip to results
} else if (ageVerified && consentGiven) {
  navigate('/profile-setup');  // Skip to profile
} else {
  setShowOnboarding(true);  // Show consent modal
}
```

**What User Sees**:
- Gradient purple/pink background
- OnboardingModal displayed (if first time)
  - Age verification prompt (13+? 18+?)
  - Terms of service acceptance
  - COPPA/FERPA compliance text

**Data Stored**:
- `sessionStorage.age_verified = 'true'`
- `sessionStorage.consent_given = 'true'`

**Decision Point**: 
- User clicks "I Agree" → Proceeds to profile setup
- User clicks "Back" → Stays on landing page

**Line References**: LandingPage.jsx lines 29-104

---

#### STEP 2: Profile Setup (QuickProfilePage.jsx)

**Location**: `/profile-setup`

**User Actions**:
1. Fills 6 quick questions:
   - Grade level (9th, 10th, 11th, 12th)
   - State (50 US states)
   - GPA Range (5 options with ranges, not exact values)
   - Test Score Range (5 options: 1400+, 1200-1390, 1000-1190, 800-990, Not Taken)
   - Annual Budget (3 tiers: Need Aid, Moderate, Full Pay)
   - Major Interests (Multi-select from 8 options)

2. Clicks "Find My Perfect Colleges" button

**Component Logic** (Lines 105-180):
```javascript
// Parse ranges to midpoints for matching
const gpaRange = parseGPARange('3.5-3.9'); 
// Returns: { min: 3.5, max: 3.9, display: '3.5-3.9' }

const testRange = parseTestRange('1200-1390');
// Returns: { min: 1200, max: 1390, display: '1200-1390 SAT' }

// Create profile object
const profileData = {
  grade: '12th',
  state: 'CA',
  gpa_range: gpaRange,        // Store RANGES not single value!
  test_score_range: testRange, // Critical: Preserve range structure
  budget: 'medium',
  interests: ['tech', 'business'],
  profile_complete: true,
  quick_profile: true          // Flag for engagement tracking
};

// Save to storage
if (isGuest) {
  StorageHelper.save('profile', profileData);  // localStorage
} else {
  StorageHelper.save('profile', profileData);  // Also localStorage as backup
  // TODO: Save to Supabase when authenticated
}
```

**What User Sees**:
- Card-based form with glass morphism design
- Each field has emoji icon + multi-select buttons
- "Show more" options for states if needed
- Loading spinner after submit: "⏳ Finding Matches..."

**Email Modal** (Lines 410-464):
- Shows after profile saved
- Prompt: "Get Your Matches!"
- Email input field (optional)
- Two buttons: "See My Matches →" or "Skip for now"

**Data Stored**:
```javascript
localStorage.setItem('profile', JSON.stringify({
  grade: '12th',
  state: 'CA',
  gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
  test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' },
  budget: 'medium',
  interests: ['tech', 'business'],
  profile_complete: true
}));

// If email provided:
sessionStorage.setItem('beta_email', 'student@example.com');
```

**Decision Points**:
- User enters valid email → Shows results immediately
- User clicks "Skip for now" → Still shows results (guest mode)
- User enters invalid email → Error message displayed

**Line References**: QuickProfilePage.jsx lines 105-217

---

#### STEP 3: View Matched Schools (ResultsPage.jsx)

**Location**: `/results`

**Component Logic** (Lines 70-407):

**Step 3a: Load Data** (Lines 75-140)
```javascript
// Check guest mode
const isGuest = StorageHelper.isGuest(user);

// Load profile
const profile = await getUserProfile();
// Returns: { gpa_range: {...}, test_score_range: {...}, state: 'CA', ... }

// Load schools (API)
const allSchools = await SchoolService.getAll();

// Load applications (localStorage or Supabase)
if (isGuest) {
  existingApps = StorageHelper.load('applications') || [];
} else {
  existingApps = await ApplicationsService.getAll(user.id);
}
```

**Step 3b: Run Matching Algorithm** (Lines 208-407)
```javascript
// Transform profile ranges to midpoints
matchingProfile.gpa = (3.5 + 3.9) / 2;  // 3.7
matchingProfile.satScore = (1200 + 1390) / 2;  // 1295

// Step 1: Calculate match scores (0-100)
const scoredSchools = availableSchools.map(school => {
  const matchScore = calculateMatchScore(matchingProfile, school);
  return { ...school, matchScore };
});

// Step 2: Classify schools (reach/match/safety/possible)
const classifiedSchools = scoredSchools.map(school => {
  const classification = classifySchool(matchingProfile, school, true);
  return {
    ...school,
    category: classification.category,
    admissionProbability: classification.chance
  };
});

// Step 3: Sort by match score (best matches first)
const sortedSchools = classifiedSchools.sort((a, b) => b.matchScore - a.matchScore);

// Step 4: Bucket by category
const categorized = {
  reach: sortedSchools.filter(s => s.category === 'reach'),
  match: sortedSchools.filter(s => s.category === 'match' || s.category === 'target'),
  safety: sortedSchools.filter(s => s.category === 'safety')
};
```

**Step 3c: Apply Progressive Enhancement** (Lines 356-403)

Portfolio Balancer first appears here at Results page level:
```javascript
// Check if profile is enhanced (has ECAs, awards, demographics)
const profileEnhanced = checkProfileEnhancement(profile);

// If NOT enhanced + showLimitedResults flag:
if (!profileEnhanced && showLimitedResults) {
  // Show limited results (engagement strategy)
  displaySchools = {
    reach: categorized.reach.slice(0, 15),   // Top 15
    match: categorized.match.slice(0, 20),   // Top 20
    safety: categorized.safety.slice(0, 15)  // Top 15
  };
}

// Show engagement card with portfolio metrics
<EnhancementEngagementCard
  totalSchools={totalMatchedSchools}      // Full counts
  visibleSchools={{...}}                   // Limited counts
  onEnhanceClick={() => navigate('/profile-enhance')}
/>
```

**What User Sees**:
1. Loading state with spinner: "Running matching algorithm..."
2. Success state with sections:
   - "🎯 Great Matches" (Yellow section)
   - "🚀 Reach Schools" (Red section)
   - "✅ Safety Schools" (Green section)
3. Each school card shows:
   - School name + location
   - 🎯 {X}% Admission Chance (green badge)
   - ⚡ Match/🎯 Reach/✅ Safety badge
   - Acceptance rate + Tuition info
   - 🎓 Est. Scholarship: $XXK
   - Match Score bar (0-100%)
   - Buttons: "+ Add to Apps" & "Details"

**Data Transformation** (Critical for Portfolio Balancer):
```javascript
// Profile uses RANGES from QuickProfilePage
// These are preserved and converted to midpoints:
gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' }
  → matchingProfile.gpa = 3.7

test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' }
  → matchingProfile.satScore = 1295

// Result: Broader matching net with range-based calculations
```

**User Actions**:
1. User scrolls through results
2. User clicks "+ Add to Apps" on schools they like
3. User can click "Details" to see scholarships and stats

**When User Adds School** (Lines 420-515):
```javascript
// School object created:
const newApp = {
  id: `app-${Date.now()}`,
  school_id: school.id,
  school_name: school.name,
  status: 'not_started',
  progress_percentage: 0,
  created_at: new Date().toISOString(),
  school: { id, name, city, state, acceptance_rate, tuition_in_state }
};

// Save to storage
const updated = [...existingApps, newApp];
StorageHelper.save('applications', updated);

// Remove from matched schools display
setMatchedSchools(prev => ({
  reach: prev.reach.filter(s => s.id !== schoolId),
  match: prev.match.filter(s => s.id !== schoolId),
  safety: prev.safety.filter(s => s.id !== schoolId)
}));

// Show success: "✓ {School Name} added to applications!"
alert(`✓ ${school.name} added to applications!`);
```

**Data Stored**:
```javascript
localStorage.setItem('applications', JSON.stringify([
  {
    id: 'app-1731421200000',
    school_id: 42,
    school_name: 'University of California, Berkeley',
    status: 'not_started',
    category: 'reach',        // From classification
    admission_probability: 15, // From calculation
    school: { id: 42, name: 'UC Berkeley', ... }
  },
  // More apps...
]));
```

**Line References**: ResultsPage.jsx lines 70-407

---

#### STEP 4: Dashboard with Portfolio Balance (DashboardPage.jsx)

**Location**: `/dashboard`

**Component Logic** (Lines 19-131):

**Step 4a: Load Dashboard Data** (Lines 31-96)
```javascript
// Load applications (stored when added from results)
const appsData = StorageHelper.load('applications') || [];
// Returns: Array of applications with school info

// Load schools catalog
const schoolsData = await SchoolService.getAll();

// Load essays
const essaysData = StorageHelper.load('essays') || [];
```

**Step 4b: Calculate Portfolio Balance** (Lines 118-131)

THIS IS WHERE PORTFOLIO BALANCER APPEARS:
```javascript
const portfolioBalance = useMemo(() => {
  if (applications.length === 0) return null;

  // Get user profile
  const profile = StorageHelper.load('profile') || {};
  const student = {
    gpa: profile.gpa || profile.gpa_range?.max || 3.5,
    satScore: profile.test_score_range?.max || profile.satScore,
    actScore: profile.actScore,
    homeState: profile.state
  };

  // Call portfolio balance algorithm
  return calculatePortfolioBalance(applications, student, true);
}, [applications]);
```

**`calculatePortfolioBalance()` Algorithm** (classifyPortfolio.ts, Lines 56-223):

```typescript
// Input: applications (array of schools) + student profile

// Step 1: Classify each application
const classifiedApps = applications.map(app => {
  const classification = classifySchool(student, app.schoolData);
  return {
    name: app.school_name,
    classification: classification,
    chance: classification.chance
  };
});

// Step 2: Count by category
const safety = classifiedApps.filter(a => a.classification.category === 'safety').length;
const match = classifiedApps.filter(a => a.classification.category === 'match').length;
const reach = classifiedApps.filter(a => a.classification.category === 'reach').length;
const possible = classifiedApps.filter(a => a.classification.category === 'possible').length;
const total = applications.length;

// Example: User has 10 schools
// safety: 2, match: 5, reach: 2, possible: 1

// Step 3: Calculate balance score (0-100 points)
let score = 0;

// Safety scoring (0-35 points) - Ideal: 2-3
if (safety >= 2 && safety <= 3) {
  score += 35;  // PERFECT
} else if (safety === 1) {
  score += 15;  // SINGLE
} else if (safety === 4) {
  score += 25;  // ACCEPTABLE
} else if (safety === 0) {
  score += 0;   // RISKY
}

// Match scoring (0-45 points) - Ideal: 4-6
if (match >= 4 && match <= 6) {
  score += 45;  // PERFECT
} else if (match >= 2 && match <= 3) {
  score += 30;  // FEW
} else if (match === 1) {
  score += 15;  // SINGLE
} else if (match >= 7) {
  score += 35;  // MANY (acceptable)
} else if (match === 0) {
  score += 0;   // VERY RISKY
}

// Reach scoring (0-20 points) - Ideal: 2-3
if (reach >= 2 && reach <= 3) {
  score += 20;  // PERFECT
} else if (reach === 1 || reach === 4) {
  score += 15;  // MODERATE
} else if (reach >= 5) {
  score += 5;   // TOO MANY
} else if (reach === 0) {
  score += 10;  // SLIGHTLY CONSERVATIVE
}

// Example: 35 (safety perfect) + 45 (match perfect) + 20 (reach perfect) = 100 SCORE

// Step 4: Determine risk level
if (score >= 70) {
  riskLevel = 'LOW RISK';     // Green
  riskColor = 'green';
} else if (score >= 50) {
  riskLevel = 'MODERATE RISK'; // Yellow
  riskColor = 'yellow';
} else {
  riskLevel = 'HIGH RISK';     // Red
  riskColor = 'red';
}

// Step 5: Generate recommendations
const recommendations = [];
if (safety < 2) {
  recommendations.push(`Add ${2 - safety} more safety school${2 - safety > 1 ? 's' : ''}`);
}
if (match < 4) {
  recommendations.push(`Add ${4 - match} more match school${4 - match > 1 ? 's' : ''}`);
}
if (reach > 3) {
  recommendations.push('Consider reducing reach schools to 3');
}

// Return complete portfolio analysis
return {
  safety: 2,
  match: 5,
  reach: 2,
  possible: 1,
  total: 10,
  score: 100,
  riskLevel: 'LOW RISK',
  riskColor: 'green',
  recommendations: []  // Empty = perfect portfolio!
};
```

**Portfolio Balance Component Rendering** (Lines 309-310):
```javascript
<PortfolioBalanceCard portfolioBalance={portfolioBalance} />
```

**PortfolioBalanceCard Rendering** (PortfolioBalanceCard.jsx, Lines 31-104):

```jsx
// Guard: Don't show if no data
if (!portfolioBalance || portfolioBalance.total === 0) {
  return null;
}

const { safety, match, reach, possible, total, score, riskLevel, riskColor, recommendations } = portfolioBalance;

return (
  <div className="glass rounded-xl p-5 md:p-6">
    <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
      <span>📊</span>
      Portfolio Balance
    </h2>

    {/* 4-column stat grid */}
    <div className="grid grid-cols-4 gap-3 md:gap-4 mb-4">
      <PortfolioStatBox count={reach} label="Reach" ideal="2-3 ideal" color="red" />
      <PortfolioStatBox count={match} label="Match" ideal="4-6 ideal" color="yellow" />
      <PortfolioStatBox count={safety} label="Safety" ideal="2-3 ideal" color="green" />
      <PortfolioStatBox count={possible} label="Possible" ideal="Info" color="amber" />
    </div>

    {/* Balance score with risk assessment */}
    <BalanceScoreDisplay
      score={score}
      riskLevel={riskLevel}
      riskColor={riskColor}
      total={total}
    />

    {/* Actionable recommendations */}
    <PortfolioRecommendations recommendations={recommendations} />
  </div>
);
```

**PortfolioStatBox Component** (PortfolioStatBox.jsx, Lines 22-75):
```jsx
// Display individual stat with color coding
// For example, Reach = 2:
<div className="bg-red-500/10 rounded-lg p-3 md:p-4 border border-red-500/20">
  <div className="text-2xl md:text-3xl font-bold text-red-300">2</div>
  <div className="text-white/70 text-xs md:text-sm mt-1">Reach</div>
  <div className="text-red-400/60 text-xs mt-1">2-3 ideal</div>
</div>
```

**BalanceScoreDisplay Component** (BalanceScoreDisplay.jsx, Lines 22-67):
```jsx
// Display score with risk assessment
// For perfect portfolio (score = 100):
<div className="text-center pt-4 border-t border-white/10">
  <div className="text-lg font-bold text-white mb-1">
    Balance Score: 100/100
  </div>
  <div className="text-sm text-green-400">
    ✅ Well Balanced
  </div>
  <div className="text-xs text-white/60 mt-1">
    Total: 10 schools
  </div>
</div>
```

**PortfolioRecommendations Component** (PortfolioRecommendations.jsx, Lines 19-48):
```jsx
// Display list of recommendations
// For perfect portfolio: null (no recommendations)
// For unbalanced: Shows bullet list of actions
// Example with score = 65:
<div className="mt-4 pt-4 border-t border-white/10">
  <div className="text-sm font-semibold text-white/90 mb-2">
    💡 Recommendations:
  </div>
  <div className="space-y-1">
    <div className="text-xs text-white/70">
      • Add 2 more safety schools
    </div>
    <div className="text-xs text-white/70">
      • Add 1 more match school
    </div>
  </div>
</div>
```

**What User Sees on Dashboard**:
1. Summary banner with app counts
2. 4 stat cards: Applications, Essays, Deadlines, Schools
3. **NEW: Portfolio Balance Widget** with:
   - Four stat boxes showing: 2 Reach, 5 Match, 2 Safety, 1 Possible
   - Large balance score: "100/100"
   - Risk assessment: "✅ Well Balanced"
   - Recommendations: (empty for perfect portfolio)
4. Upcoming deadlines section
5. Quick action buttons

**When User Navigates to Add More Schools**:
1. User clicks "Search Schools" button → `/schools`
2. User finds more schools and adds them
3. Applications array grows
4. Portfolio balance recalculates on next dashboard visit

**Line References**: DashboardPage.jsx lines 19-409

---

### Complete Happy Path Timeline

```
TIME    EVENT                           LOCATION        STORAGE
----    -----                           --------        -------
T+0s    User opens MyPathWiz            /               sessionStorage cleared
T+1s    Sees OnboardingModal            /               
T+5s    Clicks "I Agree"                /               age_verified, consent_given
T+6s    Redirected to profile setup     /profile-setup  
T+10s   Fills 6 quick fields            /profile-setup  
T+15s   Clicks "Find My Colleges"       /profile-setup  profile data saved
T+16s   Sees email modal                /profile-setup  
T+20s   Enters email/clicks skip        /profile-setup  beta_email saved
T+25s   Sees match results loading      /results        
T+40s   Results loaded: 50+ schools     /results        
T+45s   Adds 3 reach, 5 match schools   /results        applications array grows
T+50s   Clicks "View Applications"      /applications   
T+55s   Navigates to dashboard          /dashboard      
T+60s   Sees portfolio balance widget   /dashboard      
        - Score: 85/85 (MODERATE RISK)
        - Reach: 3, Match: 5, Safety: 0
        - Recommendation: Add 2 safety schools
T+65s   Clicks "Search Schools"         /schools        
T+120s  Adds 2 safety schools           /schools        applications: 10 total
T+125s  Returns to dashboard            /dashboard      
T+130s  Portfolio balance updates       /dashboard      
        - Score: 100/100 (LOW RISK)
        - Reach: 3, Match: 5, Safety: 2
        - Recommendations: (empty!)
```

---

## UNHAPPY PATH FLOW

### Scenario 1: User Adds Zero Schools

**Entry Point**: User completes profile but doesn't add any schools

**Component Behavior** (ResultsPage.jsx, Lines 601-615):
```javascript
if (totalMatches === 0) {
  // No results matching user's criteria
  return (
    <div className="glass rounded-xl p-12 text-center">
      <div className="text-6xl mb-4">🔍</div>
      <h3 className="text-xl font-semibold text-white mb-2">No Matches Found</h3>
      <p className="text-white/70 mb-6">
        Try adjusting your preferences or updating your profile
      </p>
      <button onClick={() => navigate('/profile-setup')}>
        Update Profile
      </button>
    </div>
  );
}
```

**Portfolio Balance Card Response** (PortfolioBalanceCard.jsx, Lines 33-34):
```javascript
if (!portfolioBalance || portfolioBalance.total === 0) {
  return null;  // Don't render card at all
}
```

**On Dashboard** (DashboardPage.jsx, Lines 118-131):
```javascript
const portfolioBalance = useMemo(() => {
  if (applications.length === 0) return null;  // Returns null
  // ...
}, [applications]);

// Later in render:
<PortfolioBalanceCard portfolioBalance={portfolioBalance} />
// Renders nothing (component guards on null)
```

**What User Sees**:
- Dashboard loads normally
- Stats show: Applications: 0
- Portfolio Balance widget is completely hidden
- Empty state shown: "Ready to Get Started?"
- Call-to-action buttons: "Find My Matches" or "Browse Schools"

**Data Flow**:
```
applications: []
  → portfolioBalance: null
  → PortfolioBalanceCard not rendered
  → No stats, score, or recommendations shown
```

**User Recovery Path**:
1. User clicks "Find My Matches" → `/results`
2. Selects schools from matches
3. Returns to dashboard
4. Portfolio Balance now appears with data

**Line References**: DashboardPage.jsx 118-131, 352-374; PortfolioBalanceCard.jsx 33-34

---

### Scenario 2: User Adds Only Reach Schools (Unbalanced)

**Setup**: User finds 5 reach schools and adds only those

**Portfolio Data**:
```javascript
applications: [
  { school_id: 1, school_name: 'MIT', category: 'reach' },
  { school_id: 2, school_name: 'Stanford', category: 'reach' },
  { school_id: 3, school_name: 'Princeton', category: 'reach' },
  { school_id: 4, school_name: 'Harvard', category: 'reach' },
  { school_id: 5, school_name: 'Yale', category: 'reach' }
]
```

**Portfolio Balance Calculation** (classifyPortfolio.ts):
```typescript
safety = 0  // RISKY: 0 points
match = 0   // VERY RISKY: 0 points
reach = 5   // TOO MANY: 5 points
possible = 0
total = 5

score = 0 + 0 + 5 = 5 points (out of 100)
// HIGH RISK (threshold: 50 for MODERATE)

riskLevel = 'HIGH RISK'
riskColor = 'red'

recommendations = [
  'Add 2 more safety schools',
  'Add 4 more match schools',
  'Consider reducing reach schools to 3'
]
```

**What User Sees on Dashboard**:
```
Portfolio Balance Widget:
┌─────────────────────────────────┐
│ 📊 Portfolio Balance            │
├─────────────────────────────────┤
│ [5 Reach] [0 Match] [0 Safety] [0 Possible]
│ (Red)     (Yellow) (Green)    (Amber)
│
│ Balance Score: 5/100
│ ❌ High Risk
│ Total: 5 schools
│
│ 💡 Recommendations:
│ • Add 2 more safety schools
│ • Add 4 more match schools
│ • Consider reducing reach schools to 3
└─────────────────────────────────┘
```

**Color Coding**:
- Reach box: RED background (5 is TOO MANY)
- Match box: YELLOW background (0 is VERY RISKY)
- Safety box: GREEN background (0 is RISKY)
- Score display: RED text "❌ High Risk"

**User Recovery Path**:
1. User sees red warning and recommendations
2. Clicks "Search Schools" button
3. Filters for "Safety schools" and "Match schools"
4. Adds 6 more schools (2 safety, 4 match)
5. Returns to dashboard
6. Portfolio balance recalculates immediately (useMemo dependency)
7. New score: 65/100 "⚠️ Needs Adjustment"

**Critical Issue**: Portfolio balance recalculates only when user returns to dashboard (no real-time updates on Results page)

**Line References**: classifyPortfolio.ts 140-172; DashboardPage.jsx 118-131

---

### Scenario 3: User Adds Only One School

**Setup**: User adds single school (any category)

**Portfolio Data**:
```javascript
applications: [
  { school_id: 42, school_name: 'UC Berkeley', category: 'match' }
]
```

**Portfolio Balance Calculation**:
```typescript
safety = 0   // 0 points
match = 1    // 15 points (SINGLE)
reach = 0    // 10 points (SLIGHTLY CONSERVATIVE)
possible = 0
total = 1

score = 0 + 15 + 10 = 25 points (out of 100)
riskLevel = 'HIGH RISK' (score 25 < 50 threshold)
riskColor = 'red'

recommendations = [
  'Add 2 more safety schools',
  'Add 3 more match schools',
  'Aim for 8-12 schools total for best outcomes'
]
```

**What User Sees**:
```
Portfolio Balance Widget:
[0 Reach] [1 Match] [0 Safety] [0 Possible]
(Red)    (Red)     (Red)      (Red)

Balance Score: 25/100
❌ High Risk

💡 Recommendations:
• Add 2 more safety schools
• Add 3 more match schools
• Aim for 8-12 schools total for best outcomes
```

**User Action**: User sees 3 different recommendations and clicks "Find My Matches"

**Data Flow Diagram**:
```
1 School → calculatePortfolioBalance() 
  → score: 25 
  → riskColor: 'red' 
  → 3 recommendations shown
  → User motivated to add more schools
```

**Line References**: classifyPortfolio.ts 189-207

---

### Scenario 4: User Skips Profile Enhancement

**Setup**: User doesn't fill in Enhanced Profile (ECAs, Awards, Demographics)

**Profile Data**:
```javascript
profile = {
  grade: '12th',
  state: 'CA',
  gpa_range: { min: 3.5, max: 3.9 },
  test_score_range: { min: 1200, max: 1390 },
  budget: 'medium',
  interests: ['tech'],
  // Missing: extracurriculars, awards, demographics
  profile_complete: true,
  quick_profile: true  // Flag set
}
```

**Results Page Behavior** (ResultsPage.jsx, Lines 199-205):
```javascript
const checkProfileEnhancement = (profile) => {
  const hasECAs = profile.extracurriculars && profile.extracurriculars.length > 0;
  const hasAwards = profile.awards && profile.awards.length > 0;
  const hasDemographics = profile.first_generation !== undefined ||
                          profile.financial_need_level !== undefined;
  
  return hasECAs || hasAwards || hasDemographics;
  // Returns: false (no enhancements)
};

const profileEnhanced = checkProfileEnhancement(profile);
setIsProfileEnhanced(false);

// Show limited results
if (!profileEnhanced && showLimitedResults) {
  displaySchools = {
    reach: categorized.reach.slice(0, 15),
    match: categorized.match.slice(0, 20),
    safety: categorized.safety.slice(0, 15)
  };
  // Limit to ~50 schools shown (instead of 100+)
}
```

**What User Sees**:
1. Results page shows limited schools
2. EnhancementEngagementCard displayed:
   ```
   Found 150 schools but showing only 50!
   "Enhance your profile to unlock 100+ more matches"
   Button: "Enhance Profile"
   ```
3. User can add schools from limited set
4. Portfolio balance still works with added schools

**Portfolio Balance Impact**: No direct impact. Portfolio balancer still functions normally regardless of profile enhancement status.

**Line References**: ResultsPage.jsx 199-205, 356-403, 618-633

---

### Scenario 5: Guest Mode vs Authenticated Mode

**Data Storage Differences**:

| Action | Guest Mode | Authenticated Mode |
|--------|-----------|-------------------|
| Profile saved | localStorage | localStorage (backup) + Supabase |
| Applications saved | localStorage | localStorage (backup) + Supabase |
| Calculations | Client-side only | Client-side only |
| Data persistence | Until cache clear | Permanent in DB |
| Portfolio balance | Calculates from localStorage | Calculates from DB via Service |

**Guest Mode Detection** (AuthContext.jsx, Lines 95-106):
```javascript
const guestUser = {
  id: guestId,
  email: 'guest-student@mypathwiz.com',
  role: 'authenticated',
  isGuest: true  // Critical flag
};

localStorage.setItem('guestUser', 'true');
setUser(guestUser);
```

**Portfolio Balance in Guest Mode** (DashboardPage.jsx, Lines 37-57):
```javascript
const isGuest = StorageHelper.isGuest(user);

if (isGuest) {
  // Load from localStorage
  const appsData = StorageHelper.load('applications') || [];
  const essaysData = StorageHelper.load('essays') || [];
  const schoolsData = await SchoolService.getAll();
  // Portfolio balance recalculates from localStorage apps
}
```

**Portfolio Balance in Authenticated Mode** (DashboardPage.jsx, Lines 58-86):
```javascript
else {
  // Load from database
  const [appsData, essaysData, schoolsData] = await Promise.all([
    ApplicationsService.getAll(user.id),
    EssayService.getAll(user.id),
    SchoolService.getAll()
  ]);
  // Portfolio balance recalculates from DB apps
}
```

**Unhappy Scenario**: User in guest mode, localStorage cleared mid-session
- All applications disappear
- Portfolio balance = null (no apps)
- Dashboard shows empty state
- User loses progress

**Line References**: AuthContext.jsx 95-106; DashboardPage.jsx 37-96

---

### Scenario 6: Profile Data Missing

**Setup**: User's profile has incomplete data

**Scenario A: No GPA or Test Scores**
```javascript
profile = {
  gpa_range: null,           // NULL
  test_score_range: { min: null, max: null },  // Not taken
  state: 'CA',
  interests: ['tech']
}
```

**Classification Impact** (classifySchool.ts):
```typescript
// getAdmissionProbability() handles missing data:
const gpa = profile.gpa || 3.5;  // Default to 3.5
const satScore = profile.satScore || 1100;  // Default to 1100

// Results: Less accurate classifications (using defaults)
// But portfolio balance still calculates!
```

**Portfolio Balance Still Works**: Yes - defaults are used
```
Result: User sees portfolio balance but with less accurate classifications
```

**Scenario B: No Budget or Interests**
```javascript
profile = {
  budget: null,        // NULL
  interests: [],       // Empty array
  state: 'CA'
}
```

**Impact on Portfolio**: None - portfolio balance doesn't use these fields
```
Portfolio calculation only uses:
- Applications (array of schools added)
- Student: { gpa, satScore, homeState }
```

**Line References**: classifySchool.ts 45-130; classificationConstants.ts 173-176

---

### Scenario 7: Application Categories Not Set

**Setup**: Schools added but `category` field missing from application

**Data Structure**:
```javascript
applications: [
  {
    id: 'app-123',
    school_id: 42,
    school_name: 'UC Berkeley',
    // Missing: category field!
  }
]
```

**Portfolio Balance Behavior** (classifyPortfolio.ts, Lines 80-121):
```typescript
// calculatePortfolioBalance RECLASSIFIES all schools
const classifiedApps = applications.map(app => {
  const schoolData = app.schoolData || app;  // Extract school data
  
  // Reclassify using classifySchool()
  const classification = classifySchool(student, schoolData);
  
  // Recalculation adds category
  return {
    name: schoolData.name,
    classification: classification,
    chance: classification.chance
  };
});

// Result: Missing categories are recalculated on-the-fly
```

**What Happens**:
- Portfolio balance still calculates correctly
- Missing `category` fields are filled in via reclassification
- No error or warning shown to user
- Portfolio balance appears as if category existed all along

**Line References**: classifyPortfolio.ts 79-121

---

### Scenario 8: Zero-Score Portfolio (All Reach, No Safety)

**Portfolio Data**:
```javascript
applications: [
  { school: 'MIT', category: 'reach' },
  { school: 'Stanford', category: 'reach' },
  { school: 'Yale', category: 'reach' },
  { school: 'Princeton', category: 'reach' },
  { school: 'Harvard', category: 'reach' }
]
```

**Score Calculation** (classifyPortfolio.ts, Lines 139-172):
```typescript
safety = 0   // 0 points (NONE)
match = 0    // 0 points (NONE)
reach = 5    // 5 points (TOO MANY, max 3)
possible = 0
total = 5

score = 0 + 0 + 5 = 5/100 points
riskLevel = 'HIGH RISK'
riskColor = 'red'
```

**What User Sees**:
```
Balance Score: 5/100
❌ High Risk (red text)

💡 Recommendations:
• Add 2 more safety schools
• Add 4 more match schools
• Consider reducing reach schools to 3
• Aim for 8-12 schools total for best outcomes
```

**Critical UX Issue**: Score of 5 is essentially communicating "your application list has almost zero chance of success" - which is technically accurate but extremely demotivating for a student who just added their top 5 schools!

**Line References**: classifyPortfolio.ts 140-172; BalanceScoreDisplay.jsx 40-67

---

## EDGE CASES & BOUNDARY CONDITIONS

### Edge Case 1: Perfect Portfolio (Ideal Distribution)

**Setup**: User adds exactly ideal schools: 2 reach, 5 match, 3 safety

```javascript
applications: [
  // 2 Reach
  { id: 1, category: 'reach' },
  { id: 2, category: 'reach' },
  
  // 5 Match
  { id: 3, category: 'match' },
  { id: 4, category: 'match' },
  { id: 5, category: 'match' },
  { id: 6, category: 'match' },
  { id: 7, category: 'match' },
  
  // 3 Safety
  { id: 8, category: 'safety' },
  { id: 9, category: 'safety' },
  { id: 10, category: 'safety' }
]
```

**Score Calculation**:
```typescript
safety = 3    // 35 points (within 2-3 range, but is 3 ideal? Let's check...)
              // Actually: Line 140-141 says "if (safety >= min && safety <= max)"
              // So: 3 >= 2 AND 3 <= 3? YES! → 35 points

match = 5     // 45 points (within 4-6 range)

reach = 2     // 20 points (within 2-3 range)

score = 35 + 45 + 20 = 100/100 points

riskLevel = 'LOW RISK'
riskColor = 'green'

recommendations = []  // Empty! Perfect portfolio!
```

**What User Sees**:
```
Portfolio Balance Widget:
[2 Reach] [5 Match] [3 Safety] [0 Possible]

Balance Score: 100/100
✅ Well Balanced

Total: 10 schools

(No recommendations section shown because empty array)
```

**Component Behavior** (PortfolioRecommendations.jsx, Lines 20-22):
```javascript
if (!recommendations || recommendations.length === 0) {
  return null;  // Don't render recommendations section
}
```

**Interesting Observation**: Why does safety=3 work but safety=4 doesn't?
- Line 140: `if (safety >= 2 && safety <= 3)` → TRUE for 3
- Line 144: `else if (safety === 4)` → This only matches exactly 4
- Result: 3 is ideal (35 pts), but 4 is "acceptable" (25 pts)

**Line References**: classifyPortfolio.ts 140-148; PortfolioRecommendations.jsx 20-22

---

### Edge Case 2: Very Large Portfolio (20+ Schools)

**Setup**: User adds 25 schools (ambitious application strategy)

```javascript
applications: [
  // Distribution: 4 reach, 12 match, 9 safety, 0 possible
]
```

**Score Calculation**:
```typescript
safety = 9    // 0 points (max in range is 3, so 9 > 3 → not ideal)
              // No match in if/else chain for 9
              // Falls through: Gets 0 points (no other condition matches)
              // BUG: Script doesn't handle safety > 4!

match = 12    // Goes to: else if (match >= 7) → 35 points (MANY)

reach = 4     // Goes to: else if (reach === 4) → 15 points (MODERATE)

score = 0 + 35 + 15 = 50/100 points

riskLevel = 'MODERATE RISK'
riskColor = 'yellow'

recommendations = [
  'Consider reducing reach schools to 3'
]
```

**What User Sees**:
```
Portfolio Balance Widget:
[4 Reach] [12 Match] [9 Safety] [0 Possible]

Balance Score: 50/100
⚠️ Needs Adjustment

💡 Recommendations:
• Consider reducing reach schools to 3
```

**Potential Issue**: Safety schools = 9, but no explicit recommendation to "reduce safety schools". The algorithm only recommends reducing reach schools. User might not understand why score is only 50 despite having so many applications.

**Line References**: classifyPortfolio.ts 140-172

---

### Edge Case 3: localStorage Cleared Mid-Session

**Setup**:
1. User adds 5 schools to dashboard (stored in localStorage)
2. User opens new tab with MyPathWiz
3. Browser clears localStorage in new tab
4. User navigates back to original tab

**Behavior**:
```javascript
// Old tab still has applications in memory (React state)
const [applications, setApplications] = useState([
  { id: 'app-1', ... },
  { id: 'app-2', ... },
  { id: 'app-3', ... },
  { id: 'app-4', ... },
  { id: 'app-5', ... }
]);

// New tab tries to load:
const appsData = StorageHelper.load('applications') || [];
// Returns: [] (localStorage empty)

// Portfolio balance in old tab: calculates from state (works)
// Portfolio balance in new tab: null (no applications)
```

**User Experience**:
- Old tab: Dashboard shows portfolio balance with 5 schools ✓
- Switches to new tab: Dashboard shows empty state (no portfolio balance) ✗
- Switches back to old tab: Portfolio balance reappears ✓
- Refreshes old tab: Portfolio balance disappears (now reading from cleared localStorage) ✗

**Critical Issue**: No persistence across tabs or sessions in guest mode!

**Line References**: DashboardPage.jsx 42-57

---

### Edge Case 4: Applications with Mismatched School Data

**Setup**: Application references a school that doesn't exist in schools catalog

```javascript
applications = [
  {
    id: 'app-1',
    school_id: 99999,  // Non-existent school
    school_name: 'Deleted University',
    schoolData: undefined  // No school object attached
  }
]
```

**Portfolio Balance Behavior** (classifyPortfolio.ts, Lines 80-121):
```typescript
const classifiedApps = applications.map(app => {
  try {
    const schoolData = 'schoolData' in app && app.schoolData
      ? app.schoolData
      : app;  // Falls back to app itself if no schoolData

    if (!schoolData.name) {
      console.warn('⚠️ Application missing name:', app);
      return {
        name: 'Unknown',
        classification: { label: 'Unknown', category: 'match' },
      };
    }

    const classification = classifySchool(student, schoolData);
    return {
      name: schoolData.name,
      classification: classification,
      chance: classification.chance
    };
  } catch (error) {
    console.error('Error classifying application:', error);
    // Fallback to Match category
    return {
      name: (app as any).name || 'Unknown',
      classification: { label: 'Match', category: 'match' }
    };
  }
});
```

**Result**:
- App classified as 'match' (default fallback)
- Included in portfolio balance calculation
- User sees "Unknown" or school name in portfolio count
- No error shown to user

**Portfolio Balance Impact**: Continues calculating, just with uncertain data

**Line References**: classifyPortfolio.ts 85-120

---

### Edge Case 5: Identical Schools Added Multiple Times

**Setup**: User accidentally adds same school twice

```javascript
applications = [
  { id: 'app-1', school_id: 42, school_name: 'UC Berkeley', category: 'match' },
  { id: 'app-2', school_id: 42, school_name: 'UC Berkeley', category: 'match' }
]
```

**Portfolio Balance Behavior**:
```typescript
// Both schools are counted separately
match = 2  // Two Berkeley entries!

// Score calculation treats them as separate schools
// Result: Artificially high match count (4 matches when really only 3 unique)

score = score for 1 reach, 2 match, 1 safety, 0 possible
// Less than ideal, but not caught by algorithm
```

**User Experience**: Portfolio shows more schools than actually added to applications, leading to skewed balance score

**No Deduplication Logic**: Portfolio balance algorithm doesn't check for duplicate school_ids

**Line References**: classifyPortfolio.ts 56-65 (no deduplication)

---

### Edge Case 6: Extreme Student Profile (Perfect or Zero Stats)

**Setup A: Perfect Student**
```javascript
student = {
  gpa: 4.0,
  satScore: 1600,
  actScore: 36,
  homeState: 'CA'
}
```

**Setup B: Minimal Student**
```javascript
student = {
  gpa: 2.0,
  satScore: 800,
  actScore: 14,
  homeState: 'CA'
}
```

**Classification Impact**:
- Perfect student: Gets high admission probabilities (up to 90% cap)
- Minimal student: Gets low probabilities (down to 1% minimum)
- Result: Different reach/match/safety classifications for same schools

**Portfolio Balance Impact**: Score varies based on student profile quality
- Strong student: More schools classified as "match"/"safety" (higher score)
- Weak student: More schools classified as "reach" (lower score)

**Example**:
```
Perfect student portfolio: 3 reach, 6 match, 2 safety → Score: 100
Same schools, minimal student: 8 reach, 2 match, 1 safety → Score: 15
```

**Line References**: classificationConstants.ts 41-72; classifySchool.ts 45-130

---

### Edge Case 7: Classification Boundaries (Exact Threshold Values)

**Setup**: Schools that fall exactly on classification boundaries

**Admission Probability = 40% (Exact Boundary)**:
```typescript
// From classificationConstants.ts line 31:
reachMax: 40,     // < 40% → Reach
possibleMin: 40,  // 40-60% → Match range

// If chance === 40 exactly:
if (chance > 60)     // FALSE
if (chance > 40)     // FALSE (equal, not greater)
if (chance >= 40)    // TRUE → Classified as "Possible" or "Match"
```

**Result**: Exactly 40% falls into "Possible" category, not "Reach"

**Admission Probability = 75% (Safety Boundary)**:
```typescript
// From classificationConstants.ts line 33:
safetyMin: 75,  // > 75% → Safety

// If chance === 75 exactly:
if (chance > 75)  // FALSE (equal, not greater)
// Falls into Match category instead of Safety!

// Bug: Student with exactly 75% admission chance is classified as Match, not Safety
// Should it be >= 75 instead of > 75?
```

**Portfolio Balance Impact**:
```
User: 0 match (correctly below boundary)
vs
User: 1 match (at exact boundary, borderline case)
// Affects balance score calculation
```

**Line References**: classificationConstants.ts 28-34; classifySchool.ts 73-95

---

## INTERACTION POINTS ANALYSIS

### Where Portfolio Balance Appears in UI

#### 1. Dashboard Page Only (Currently)

**Primary Location**: `/dashboard` (DashboardPage.jsx, Line 310)
```jsx
<PortfolioBalanceCard portfolioBalance={portfolioBalance} />
```

**When it appears**:
- After user adds at least 1 school to applications
- Portfolio balance recalculates when applications array changes
- Component re-mounts when user returns to dashboard from other pages

**When it doesn't appear**:
- When applications.length === 0 (Guard on Line 33)
- When portfolioBalance === null (Guard on Line 119)

#### 2. NOT on Results Page

**Finding**: Portfolio balance does NOT show on `/results` page while selecting schools

**Why This is a Gap**:
- User adds schools without seeing real-time balance feedback
- User doesn't know if their selections are unbalanced until they visit dashboard
- No immediate guidance during critical decision point

**Code Evidence**: ResultsPage.jsx has NO PortfolioBalanceCard import

#### 3. NOT on Applications Page (Assumed)

**Assumption**: If `/applications` exists, it likely doesn't show portfolio balance

**Why This Matters**: User is tracking applications but can't see portfolio health at a glance

---

### Can User Act on Recommendations?

#### Recommendation Examples:
```
"Add 2 more safety schools"
"Add 1 more match school"
"Reduce reach schools to 3"
```

#### User Actions in Response:

**YES - Can add more schools**:
1. See recommendation on dashboard
2. Click "Search Schools" button
3. Filter for "Safety" category
4. Add schools
5. Return to dashboard to see updated balance

**NO - Cannot directly act from recommendation**:
- Recommendations are plain text (no clickable links)
- No "Add Safety Schools" button in Portfolio Balance widget
- User must manually navigate to search

**Code Evidence** (PortfolioRecommendations.jsx, Lines 25-39):
```jsx
// Plain text rendering, no interactive elements
<div className="space-y-1">
  {recommendations.map((rec, idx) => (
    <div key={idx} className="text-xs text-white/70">
      • {rec}  {/* Just text, not clickable */}
    </div>
  ))}
</div>
```

**UX Improvement Opportunity**: Recommendations should be actionable:
```jsx
<button onClick={() => navigate('/schools?filter=safety')}>
  Add 2 more safety schools →
</button>
```

---

### Real-Time Balance Updates?

#### Current Behavior: NO Real-Time Updates

**On Results Page** (While adding schools):
- User clicks "+ Add to Apps" on schools
- Applications state updates
- Portfolio balance on DASHBOARD does NOT update
- User must navigate away and back to dashboard

**Timeline**:
```
1. User on /results
   - Sees school cards
   - Clicks "+ Add to Apps"
   - School removed from display

2. User still on /results
   - Portfolio balance still shows previous data (if any)
   - OR Portfolio balance not shown at all

3. User navigates to /dashboard
   - Portfolio balance re-calculates via useMemo
   - User sees updated balance for first time
```

**Code Evidence** (DashboardPage.jsx, Lines 118-131):
```javascript
const portfolioBalance = useMemo(() => {
  if (applications.length === 0) return null;
  // Recalculates ONLY when [applications] dependency changes
  // [applications] only changes when DashboardPage re-mounts
}, [applications]);
```

**Result**: Portfolio balance is "lazy-loaded" - updates only on dashboard view

**Why This Design**: 
- Recalculating balance on every addition is expensive (classification algorithm runs)
- Lazy calculation reduces render overhead
- Trade-off: Delayed user feedback

---

### Tooltips & Help Text

#### Current Tooltips: MINIMAL

**What exists**:
- "2-3 ideal" text under each stat box (PortfolioStatBox.jsx)
- "Slightly conservative but acceptable" text would be shown for 0 reach schools

**What's missing**:
- No hover tooltips explaining what each category means
- No help icon next to "Balance Score"
- No explanation of risk levels (why is 50 MODERATE, not HIGH?)
- No explanation of recommendation thresholds

**Code Evidence** (PortfolioStatBox.jsx, Lines 68-72):
```jsx
{/* Ideal guidance - just text, no tooltip */}
{ideal && (
  <div className={`${colors.idealText} text-xs mt-1`}>
    {ideal}
  </div>
)}
```

**Recommendation**: Add rich tooltips:
```jsx
<div className="group relative">
  <span className="cursor-help">?</span>
  <div className="hidden group-hover:block bg-black/90 p-2 rounded text-xs">
    "Reach schools have less than 40% admission chance. 
     You should apply to 2-3 reach schools as ambitious options."
  </div>
</div>
```

---

## DATA FLOW DIAGRAMS

### Complete Data Flow: User Input → Portfolio Balance

```
ENTRY POINT
    ↓
[Landing Page]
    ├─ User sees consent modal
    └─ Stores: age_verified, consent_given (sessionStorage)
    
    ↓
[Quick Profile Page]
    ├─ User fills 6 fields
    ├─ Parses GPA range: "3.5-3.9" → { min: 3.5, max: 3.9 }
    ├─ Parses Test range: "1200-1390" → { min: 1200, max: 1390 }
    └─ Stores: profile data (localStorage)
    
    ↓
[Results Page]
    ├─ Load profile from localStorage
    ├─ Transform ranges to midpoints:
    │  ├─ GPA: (3.5 + 3.9) / 2 = 3.7
    │  └─ SAT: (1200 + 1390) / 2 = 1295
    ├─ Load schools catalog (API)
    ├─ For each school:
    │  ├─ calculateMatchScore(profile, school) → 0-100
    │  ├─ classifySchool(profile, school) → 'reach'/'match'/'safety'/'possible'
    │  └─ admissionProbability() → 0-100%
    ├─ Bucket schools by category
    └─ User adds school → Store in applications (localStorage)
    
    ↓
[Applications Array] (localStorage)
    ├─ [
    │   { id: 'app-1', school_id: 1, school_name: 'MIT', category: 'reach' },
    │   { id: 'app-2', school_id: 2, school_name: 'Berkeley', category: 'match' },
    │   { id: 'app-3', school_id: 3, school_name: 'UCSB', category: 'match' },
    │   { id: 'app-4', school_id: 4, school_name: 'State U', category: 'safety' }
    │ ]
    └─
    
    ↓
[Dashboard Page]
    ├─ Load applications from localStorage
    ├─ Load profile from localStorage
    ├─ useMemo(() => {
    │   const student = {
    │     gpa: profile.gpa_range?.max || 3.5,
    │     satScore: profile.test_score_range?.max || profile.satScore,
    │     homeState: profile.state
    │   };
    │   
    │   return calculatePortfolioBalance(applications, student, true);
    │ }, [applications])
    
    ↓
[calculatePortfolioBalance Algorithm]
    ├─ For each application:
    │  ├─ classifySchool(student, schoolData)
    │  │  ├─ normalizeSchool(school)
    │  │  ├─ getAdmissionProbability(student, normalized)
    │  │  ├─ Check elite guard (< 5% acceptance)
    │  │  └─ Compare probability to thresholds
    │  │     ├─ > 75%: Safety
    │  │     ├─ 60-75%: Match
    │  │     ├─ 40-60%: Possible
    │  │     └─ < 40%: Reach
    │  └─ Store classification
    ├─ Count categories:
    │  ├─ safety = 1
    │  ├─ match = 2
    │  ├─ reach = 1
    │  └─ possible = 0
    ├─ Calculate score (0-100):
    │  ├─ safety: 1 → 15 points (single school case)
    │  ├─ match: 2 → 30 points (few schools case)
    │  ├─ reach: 1 → 15 points (moderate case)
    │  └─ score = 15 + 30 + 15 = 60 points
    ├─ Determine risk:
    │  ├─ 60 >= 70? NO
    │  ├─ 60 >= 50? YES
    │  └─ riskLevel = 'MODERATE RISK', color = 'yellow'
    ├─ Generate recommendations:
    │  ├─ safety < 2? NO
    │  ├─ match < 4? YES (2 < 4) → "Add 2 more match schools"
    │  ├─ reach > 3? NO
    │  └─ recommendations = ['Add 2 more match schools']
    └─ Return PortfolioBalance object
    
    ↓
[PortfolioBalance Object]
    {
      safety: 1,
      match: 2,
      reach: 1,
      possible: 0,
      total: 4,
      score: 60,
      riskLevel: 'MODERATE RISK',
      riskColor: 'yellow',
      recommendations: ['Add 2 more match schools']
    }
    
    ↓
[PortfolioBalanceCard Component]
    ├─ Renders if portfolioBalance !== null
    ├─ [PortfolioStatBox] × 4
    │  ├─ Reach: 1 (Red)
    │  ├─ Match: 2 (Yellow)
    │  ├─ Safety: 1 (Green)
    │  └─ Possible: 0 (Amber)
    ├─ [BalanceScoreDisplay]
    │  ├─ Score: 60/100
    │  ├─ Risk: ⚠️ Needs Adjustment (yellow)
    │  └─ Total: 4 schools
    └─ [PortfolioRecommendations]
       └─ • Add 2 more match schools
    
    ↓
[USER SEES ON DASHBOARD]
    ┌─────────────────────────────────┐
    │ 📊 Portfolio Balance            │
    ├─────────────────────────────────┤
    │ 1        2        1        0    │
    │ Reach    Match    Safety   Possible
    │ 2-3 ideal 4-6 ideal 2-3 ideal  │
    │ (Red)    (Yellow) (Green) (Amber)
    │
    │ Balance Score: 60/100
    │ ⚠️ Needs Adjustment
    │ Total: 4 schools
    │
    │ 💡 Recommendations:
    │ • Add 2 more match schools
    └─────────────────────────────────┘
```

---

### When Portfolio Balance Recalculates

```
EVENT: Applications array changes
    ↓
useEffect dependency [applications] triggers
    ↓
useMemo recalculates calculatePortfolioBalance()
    ↓
(Optional) User navigates to /dashboard
    ↓
DashboardPage component mounts/updates
    ↓
useMemo runs with new applications dependency
    ↓
Portfolio balance re-rendered with new data

TIMING:
- Add school on /results page: NOT recalculated yet
- Navigate to /dashboard: RECALCULATED
- Add school on /dashboard (future feature): RECALCULATED immediately
```

---

### Classification Algorithm Deep Dive

```
INPUT: student {gpa, satScore, homeState}, school {acceptance_rate, gpa_25th, gpa_75th, sat_25th, sat_75th}

STEP 1: Normalize school data
    ├─ If gpa_25th missing → use DEFAULT_RANGES.gpa.min
    ├─ If sat_25th missing → use DEFAULT_RANGES.sat.min
    └─ If acceptance_rate missing → use DEFAULT_ACCEPTANCE_RATE (50%)

STEP 2: Calculate percentile position
    ├─ Where does student GPA fall within school's 25th-75th range?
    ├─ Where does student SAT fall within school's 25th-75th range?
    └─ Example: Student GPA 3.8 in range 3.5-3.9 → 75th percentile

STEP 3: Calculate admission probability multiplier
    ├─ If percentile >= 90: multiplier = 1.8 (boost to 1.8x base rate, capped at 85%)
    ├─ If percentile >= 75: multiplier = 1.4 (boost to 1.4x base rate, capped at 75%)
    ├─ If percentile >= 60: multiplier = 1.2 (boost to 1.2x base rate, capped at 65%)
    ├─ If percentile >= 40: multiplier = 1.0 (no boost)
    ├─ If percentile >= 25: multiplier = 0.8 (penalty to 0.8x base rate)
    └─ If percentile < 25: multiplier = 0.6 (penalty to 0.6x base rate)

STEP 4: Apply cap (max 90% admission chance)
    └─ adjusted_chance = MIN(base_rate * multiplier, 0.90)

STEP 5: Apply guardrails (min 1%, max 90%)
    ├─ If adjusted_chance < 0.01 → 0.01
    └─ If adjusted_chance > 0.90 → 0.90

STEP 6: Classify by threshold
    ├─ If acceptance_rate < 5%: ALWAYS 'reach' (elite guard)
    ├─ Else if chance > 75%: 'safety'
    ├─ Else if chance > 60%: 'match'
    ├─ Else if chance >= 40%: 'possible'
    └─ Else: 'reach'

OUTPUT: {
  label: 'Safety' | 'Match' | 'Reach' | 'Possible',
  category: 'safety' | 'match' | 'reach' | 'possible',
  chance: 0-100,
  color: optional,
  icon: optional
}

EXAMPLE:
    Input: student {gpa: 3.7, sat: 1300}, school {acceptance_rate: 25%, gpa_25: 3.5, gpa_75: 3.9, sat_25: 1200, sat_75: 1400}
    
    Step 2: GPA percentile = (3.7 - 3.5) / (3.9 - 3.5) = 0.2 / 0.4 = 50th
            SAT percentile = (1300 - 1200) / (1400 - 1200) = 100 / 200 = 50th
            Average percentile = 50th
    
    Step 3: 50th percentile → multiplier = 1.0 (no boost, average band)
    
    Step 4: 25% * 1.0 = 25% (no cap applied)
    
    Step 6: 25% < 40%? YES → Classification: 'reach'
    
    Output: { label: 'Reach', category: 'reach', chance: 25 }
```

---

## GAP ANALYSIS & ISSUES

### Critical Gaps

#### GAP 1: No Real-Time Portfolio Updates on Results Page

**Current State**: Portfolio balance only calculates on dashboard

**Problem**:
```
User adds schools on /results page
  → Applications stored in localStorage
  → BUT portfolio balance not shown on /results
  → User navigates to /dashboard
  → THEN portfolio balance appears

Result: No feedback at decision point
```

**Impact**: User doesn't know if their selections are balanced until after they've finished shopping

**Solution**: 
1. Import and render PortfolioBalanceCard on ResultsPage
2. Pass applications array to component
3. Recalculate balance in real-time as schools added

**Effort**: Low (2-3 hours)

**Files to Change**:
- `src/pages/ResultsPage.jsx` - Import card, add to render
- `src/components/portfolio/PortfolioBalanceCard.jsx` - Already handles null data

---

#### GAP 2: Recommendations Are Not Actionable

**Current State**: Recommendations are plain text

**Problem**:
```
User sees: "Add 2 more safety schools"
User wants to: Click and add safety schools
User must: Click button, go to /schools, filter manually, return to dashboard
```

**Impact**: Friction in user journey, low conversion on recommendations

**Solution**: 
1. Add search/filter buttons in recommendations
2. Link directly to `/schools?filter=safety`
3. Show count of available schools: "Add 2 more safety schools (12 available)"

**Code Example**:
```jsx
<button 
  onClick={() => navigate('/schools?filter=safety&limit=2')}
  className="text-purple-400 hover:underline"
>
  Add 2 more safety schools →
</button>
```

**Effort**: Low (2-3 hours)

**Files to Change**:
- `src/components/portfolio/PortfolioRecommendations.jsx` - Add navigation logic
- `src/pages/SchoolSearchPage.jsx` - Read URL params for pre-filtering

---

#### GAP 3: No Portfolio Validation Before Submission

**Current State**: User can submit applications with unbalanced portfolio

**Problem**:
```
User adds 5 reach schools only
Portfolio balance shows: HIGH RISK
User clicks "Submit applications" anyway
Application is submitted with 0 safety schools
```

**Impact**: Student applies to only competitive schools, gets rejected from all

**Solution**:
1. On ApplicationsPage, check portfolio balance before allowing submission
2. Show warning: "Your portfolio is high risk. Consider adding safety schools first?"
3. Provide "Add Safety Schools" CTA before allowing submission

**Code Example**:
```jsx
const handleSubmitApplications = () => {
  if (portfolioBalance && portfolioBalance.riskColor === 'red') {
    // Show warning modal
    showWarning('High-risk portfolio detected. Add more safety schools?');
  } else {
    // Proceed with submission
    submitApplications();
  }
};
```

**Effort**: Medium (4-5 hours)

**Files to Change**:
- `src/pages/ApplicationsPage.jsx` - Add portfolio check
- Create new `WarningModal` component

---

#### GAP 4: No Persistence of Portfolio State

**Current State**: Portfolio balance only recalculates on demand

**Problem**:
```
Guest mode user:
1. Builds portfolio (portfolio balance: 85/100)
2. Closes browser
3. Clears cache
4. Reopens MyPathWiz
5. Applications gone, portfolio balance shows: null

Authenticated user:
Same scenario, but applications persisted in Supabase ✓
```

**Impact**: Frustrated guests lose progress entirely

**Solution**:
1. For guests: Use IndexedDB instead of localStorage for durability
2. Sync portfolio balance to sessionStorage with timestamp
3. Provide recovery prompt if data seems outdated

**Effort**: Medium (5-6 hours)

**Files to Change**:
- `src/utils/storage.ts` - Implement IndexedDB fallback
- `src/contexts/AuthContext.jsx` - Initialize storage with recovery logic

---

### Feature Gaps

#### FEATURE GAP 1: No Portfolio Templates

**Missing**: Pre-built portfolio strategies

**Could Add**:
- "Conservative" (3R, 4M, 3S, no Possible)
- "Balanced" (2R, 6M, 3S, 1P)
- "Ambitious" (5R, 3M, 2S, 0P)

**User Can**: See templates and aim for similar distribution

**Effort**: Medium (6-8 hours)

---

#### FEATURE GAP 2: No Portfolio Comparison

**Missing**: "How does my portfolio compare to successful applicants?"

**Could Show**:
- "Students with this portfolio get into X% of reach schools"
- "Average portfolio: 2.5R, 5M, 2.5S"
- "Your portfolio is: 85th percentile balance"

**Effort**: High (10-15 hours, needs student outcome data)

---

#### FEATURE GAP 3: No Dynamic Portfolio Scoring

**Missing**: Portfolio score updates as user types/selects

**Current**: Score only updates on page navigation

**Could Add**:
- Real-time calculation as schools added
- Animated score transitions (e.g., 60 → 75 with animation)
- "What if" scenario: "If you add 2 safety schools: 60 → 85"

**Effort**: Medium (8-10 hours)

---

### UX Issues

#### ISSUE 1: Confusing Risk Color Scheme

**Current**: 
- Red = 0-49 points (HIGH RISK)
- Yellow = 50-69 points (MODERATE RISK)
- Green = 70+ points (LOW RISK)

**Problem**: At 50 points (EXACTLY on boundary), user is in MODERATE RISK, not HIGH RISK. This feels arbitrary.

**Better Would Be**:
- High Risk: 0-39 (clearer threshold)
- Moderate Risk: 40-69
- Low Risk: 70+ (unchanged)

**Or better yet, explain the thresholds**:
- "Need 2 more match schools to reach Low Risk (70+)"

---

#### ISSUE 2: Stat Box Colors Confusing

**Current**: Ideal ranges shown but colors don't match goodness

```
Reach: 2 (shows "2-3 ideal") - Box is RED
Match: 5 (shows "4-6 ideal") - Box is YELLOW
Safety: 2 (shows "2-3 ideal") - Box is GREEN
```

**Problem**: User sees red for "ideal" Reach schools (confusing)

**Better**: Color boxes by actual status, not just category

```
IF count == ideal:   Green ("On target")
IF count < ideal:    Yellow ("Below ideal")
IF count > ideal:    Red ("Above ideal")
```

---

#### ISSUE 3: Missing "Possible" Explanation

**Current**: "Possible" category rarely explained

**Problem**: User doesn't understand what "Possible" means vs "Match"

**Solution**: Add tooltip or help text

```
Reach: < 40% admission chance (ambitious options)
Match: 40-75% admission chance (realistic options)
Possible: 40-60% admission chance (between reach and match)
Safety: > 75% admission chance (likely outcomes)
```

---

### Potential Bugs

#### BUG 1: Safety=4 Treated Differently Than Safety=3

**Code** (classifyPortfolio.ts, Lines 140-148):
```typescript
if (safety >= 2 && safety <= 3) {
  score += 35;  // IDEAL
} else if (safety === 1) {
  score += 15;  // SINGLE
} else if (safety === 4) {
  score += 25;  // FOUR (less than ideal)
} else if (safety === 0) {
  score += 0;   // NONE
}
```

**Bug**: Why is 4 treated as special case? Why not 5, 6, etc.?

**Result**: 
- safety=3 → 35 points (ideal)
- safety=4 → 25 points (acceptable, but -10 points!)
- safety=5 → 0 points (no case matches, gets 0)

**Fix**: Either handle all cases or document why 4 is special

**Suggested Fix**:
```typescript
if (safety >= 2 && safety <= 3) {
  score += 35;  // IDEAL: 2-3
} else if (safety === 1) {
  score += 15;  // SINGLE: 1
} else if (safety >= 4) {
  score += 25;  // MANY: 4+
} else if (safety === 0) {
  score += 0;   // NONE: 0
}
```

---

#### BUG 2: Exact Boundary Classification (75% Threshold)

**Code** (classifySchool.ts, Lines 73-82):
```typescript
if (chance > CLASSIFICATION_THRESHOLDS.safetyMin) {  // > 75
  return { category: DISPLAY_CONFIG.safety.category };
}

if (chance > CLASSIFICATION_THRESHOLDS.matchMin) {  // > 60
  return { category: DISPLAY_CONFIG.match.category };
}
```

**Bug**: School with exactly 75% admission chance is classified as MATCH, not SAFETY

**Example**:
```
chance = 75%
75 > 75? FALSE → Doesn't enter safety case
75 > 60? TRUE → Enters match case → Classification: MATCH
```

**Fix**: Change to `>=` instead of `>`

```typescript
if (chance >= CLASSIFICATION_THRESHOLDS.safetyMin) {
```

**Effort**: Trivial (1 line)

---

#### BUG 3: No Deduplication in Portfolio Balance

**Problem**: Adding same school twice counts as 2 different schools

**Current Code** (classifyPortfolio.ts, Lines 80-130):
```typescript
// No check for duplicate school_ids
const classifiedApps = applications.map(app => {
  // Each app classified separately
  // No Set() used to deduplicate
});
```

**Result**: Portfolio balance inflated by duplicates

**Fix**: Deduplicate before processing

```typescript
const uniqueApps = [...new Set(applications.map(a => a.school_id))]
  .map(id => applications.find(a => a.school_id === id));

return calculatePortfolioBalance(uniqueApps, student, true);
```

---

## TESTING SCENARIOS

### Test Case 1: Happy Path (Complete Journey)

```
STEPS:
1. Open MyPathWiz
2. Accept consent
3. Fill quick profile (12th grade, CA, 3.5-3.9 GPA, 1200-1390 SAT, Full Pay, Tech)
4. Skip email (guest mode)
5. See 50+ results
6. Add 2 reach, 5 match, 2 safety schools
7. Navigate to dashboard
8. Verify portfolio balance shows: 100/100 score, "✅ Well Balanced", no recommendations

ASSERTIONS:
- Portfolio balance widget renders
- Score = 100 (within tolerance ±5)
- riskColor = 'green'
- riskLevel = 'LOW RISK'
- recommendations = [] (empty)
```

---

### Test Case 2: Edge Case (Exact Boundary)

```
STEPS:
1. Create school with exactly 40% admission probability
2. Add school as user with average stats
3. Check classification

EXPECTED:
- Classification should be 'possible' or 'match' (not 'reach')
- Portfolio balance should count as match category

ASSERTION:
- portfolio.possible === 1 OR portfolio.match === 1
- portfolio.reach === 0
```

---

### Test Case 3: Recovery Path (localStorage Clear)

```
STEPS:
1. Add 5 schools to dashboard (stored in localStorage)
2. Open DevTools → Application → localStorage
3. Delete localStorage entries
4. Return to dashboard tab
5. Refresh page
6. Check portfolio balance

EXPECTED:
- Portfolio balance = null (no data)
- Dashboard shows "Ready to Get Started?" empty state

IMPROVEMENT:
- Should show warning: "Your data was cleared"
- Should suggest: "Continue where you left off" (if IndexedDB backup exists)
```

---

### Test Case 4: Large Portfolio

```
STEPS:
1. Add 20 schools: 5 reach, 12 match, 3 safety
2. Navigate to dashboard
3. Verify portfolio balance

EXPECTED SCORE:
safety: 3 → 35 points (ideal)
match: 12 → 35 points (many, acceptable)
reach: 5 → 5 points (too many)
score = 35 + 35 + 5 = 75 points

riskLevel: 'LOW RISK' (75 >= 70 threshold)
recommendations: ['Consider reducing reach schools to 3']
```

---

### Test Case 5: Zero Schools Edge Case

```
STEPS:
1. On dashboard with 0 applications
2. Verify portfolio balance widget

EXPECTED:
- PortfolioBalanceCard returns null
- Nothing rendered on dashboard
- Empty state message shown instead
```

---

### Test Case 6: Authentication Mode

```
STEPS:
1. Log in as authenticated user
2. Add 5 schools
3. Navigate to dashboard
4. Verify portfolio balance calculates from Supabase data (not localStorage)

EXPECTED:
- Applications loaded from ApplicationsService.getAll(user.id)
- Portfolio balance calculated from DB data
- Matches results from guest mode (same schools, same balances)
```

---

### Test Case 7: Missing School Data

```
STEPS:
1. Add application with missing gpa_25th, sat_25th fields
2. Calculate portfolio balance

EXPECTED:
- Algorithm uses DEFAULT_RANGES.gpa.min, DEFAULT_RANGES.sat.min
- Classification completes without errors
- Portfolio balance includes school

ASSERTION:
- No console errors
- School classified as 'match' (default)
- Portfolio count incremented
```

---

## RECOMMENDATIONS FOR NEXT ITERATION

### Immediate (Week 1)

1. Add Portfolio Balance to Results Page
   - Users see real-time feedback while selecting schools
   - Reduces friction in decision-making

2. Make Recommendations Actionable
   - Convert text to buttons with navigation
   - Direct to pre-filtered school search

3. Add Portfolio Validation on Submit
   - Warn users about high-risk portfolios
   - Encourage adding balance before submission

### Short-term (Week 2-3)

1. Fix Classification Boundaries
   - Change `>` to `>=` for 75% threshold
   - Document special cases (why safety=4?)

2. Add Rich Tooltips
   - Explain what each category means
   - Show thresholds and reasoning

3. Implement Real-time Updates
   - Portfolio balance updates as schools added (on same page)
   - Smooth animations for score transitions

### Medium-term (Week 4-6)

1. Add Portfolio Templates
   - Show pre-built strategies
   - Let users aim for specific distributions

2. Improve Persistence
   - Use IndexedDB for guest data durability
   - Add recovery prompts

3. Add "What-If" Scenario Planning
   - "What if I add 2 more safety schools?"
   - Show instant score change preview

### Long-term (Future)

1. Portfolio Benchmarking
   - "Compare your portfolio to X% of accepted students"
   - Add outcome tracking

2. AI-Powered Recommendations
   - "You should add schools with X% acceptance rate"
   - Personalized suggestions based on profile

3. Multi-user Collaboration
   - Parents/counselors see student portfolio
   - Comment and suggest improvements

---

## CONCLUSION

The Portfolio Balancer is a well-architected feature that appears **only on the Dashboard** and uses a solid algorithm to classify schools and calculate balance scores. However, there are critical gaps:

1. **No real-time feedback** while selecting schools (Results page gap)
2. **Recommendations aren't actionable** (UX gap)
3. **Boundary case bugs** in classification logic (Logic gap)
4. **No portfolio validation** before submission (Safety gap)

The implementation uses modular Lego brick components (PortfolioStatBox, BalanceScoreDisplay, PortfolioRecommendations) that are reusable and testable, which is excellent design. But the Portfolio Balance Card itself is only rendered on the Dashboard, limiting its impact on user decision-making.

**Estimated effort to address top 4 gaps: 10-15 hours**

---

**Document End**
