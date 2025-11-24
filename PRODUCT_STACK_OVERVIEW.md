# MyPathWiz - Complete Product Stack Overview

**Version:** 2.31.8
**Type:** AI-Powered College Planning Platform
**Status:** Alpha/Beta (Pre-Launch)

---

## 🏗️ **TECHNICAL STACK**

### **Frontend**
- **Framework:** React 18.2.0 (SPA - Single Page Application)
- **Build Tool:** Vite 5.0.8
- **Routing:** React Router DOM 7.9.5
- **Styling:** TailwindCSS 3.4.0 + Custom Design System
- **Animation:** Framer Motion 12.23.24
- **Charts:** Chart.js 4.4.0 + React-ChartJS-2 5.2.0
- **Notifications:** React Hot Toast 2.6.0
- **State Management:** React Context API (AuthContext, ProfileContext)
- **Security:** DOMPurify 3.0.6 (XSS protection)

### **Backend/Database**
- **BaaS:** Supabase (PostgreSQL)
- **Host:** AWS (us-west-1)
- **Client:** @supabase/supabase-js 2.78.0
- **Auth:** Supabase Auth (Email/Password)

### **Testing**
- **Unit/Integration:** Vitest 1.0.4 + @testing-library/react 14.1.2
- **E2E:** Playwright 1.56.1
- **Coverage:** @vitest/coverage-v8 1.6.1
- **Accessibility:** jest-axe 10.0.0

### **Analytics & Monitoring**
- **Analytics:** Google Analytics 4 (G-7Z6Q0EVL69)
- **Privacy:** COPPA-compliant (IP anonymization, no ad personalization)

### **Development Tools**
- **Linting:** ESLint 8.55.0 + React plugins
- **Build:** Vite + PostCSS + Autoprefixer
- **Package Manager:** npm
- **Version Control:** Git

### **Deployment**
- **Hosting:** Netlify
- **Domain:** mypathwiz.com
- **SSL:** Automatic (Netlify)
- **CDN:** Global (Netlify)

---

## 📊 **DATABASE SCHEMA**

### **Core Tables**

#### **1. `schools`** (998 records)
College/university data repository
```
Fields:
- id (pk)
- name
- state, state_code
- type (public/private)
- acceptance_rate
- sat_25th, sat_75th
- act_25th, act_75th
- gpa_lower, gpa_upper
- total_undergrads
- in_state_tuition, out_of_state_tuition
- room_and_board
- strengths (text[]) - academic programs
- website
- careerOutcomes: { medianStartingSalary }
```

**Data Quality:**
- ✅ 100% have basic info (name, state, acceptance_rate)
- ⚠️ ~83% missing `strengths` data
- ⚠️ Variable coverage on SAT/GPA ranges
- ✅ Recent data enrichment from College Scorecard API

#### **2. `users`** (User Profiles)
Student profile data
```
Fields:
- id (pk, uuid)
- email
- created_at
- profile_completed (boolean)
- gpa (decimal)
- sat_score (integer)
- act_score (integer)
- major (text[])
- home_state
- career_earnings_goal (integer)
- extracurriculars (text[])
- preferences: {
    location, schoolSize, setting, climate
  }
```

#### **3. `applications`**
Student college applications tracking
```
Fields:
- id (pk)
- user_id (fk → users)
- school_id (fk → schools)
- status (enum: considering, applied, accepted, rejected, waitlisted)
- classification (reach, match, safety)
- admission_probability (percentage)
- deadline (date)
- notes (text)
- created_at
```

#### **4. `financial_aid_packages`**
Financial aid tracking
```
Fields:
- id (pk)
- user_id (fk)
- school_id (fk)
- tuition_and_fees
- grants_and_scholarships
- work_study
- loans
- net_cost
- notes
```

#### **5. `financial_deadlines`**
Financial aid deadline tracking
```
Fields:
- id (pk)
- user_id (fk)
- school_id (fk)
- deadline_type (FAFSA, CSS Profile, School-Specific)
- deadline_date
- status
- notes
```

#### **6. `financial_documents`**
Document tracking for financial aid
```
Fields:
- id (pk)
- user_id (fk)
- school_id (fk)
- document_type
- status (pending, submitted, accepted)
- submitted_date
```

#### **7. `college_lists`**
Custom college list management
```
Fields:
- id (pk)
- user_id (fk)
- name
- schools (jsonb) - array of school_ids with metadata
- created_at
- updated_at
```

#### **8. `notifications`**
User notification system
```
Fields:
- id (pk)
- user_id (fk)
- type (deadline, reminder, achievement)
- message
- read (boolean)
- created_at
```

#### **9. `beta_signups`**
Email gate for alpha launch
```
Fields:
- id (pk)
- email (unique)
- created_at
- verified (boolean)
- access_granted (boolean)
```

---

## 🎯 **CORE FEATURES & CAPABILITIES**

### **1. College Matching Algorithm** 🔥 CRITICAL
**Location:** `src/services/matching/`

**Components:**
- **Admission Probability Calculator** (`admissionProbability.js`)
  - Inputs: Student GPA, SAT/ACT, School requirements
  - Outputs: 0-100% admission probability
  - Factors: GPA (40%), Test Scores (30%), Base Acceptance Rate (30%)

- **Program Fit Scorer** (`scorers/programFit.ts`)
  - Matches student majors to school strengths
  - Scoring: 0-20 points (10 for major, 10 for salary alignment)
  - Issue: ⚠️ Currently has keyword matching bugs (Fashion Institute matching tech)

- **School Classifier** (`classifySchool.ts`)
  - Categories: Reach (<20%), Match (20-70%), Safety (≥70%)
  - Based on admission probability

**Current Status:**
- ❌ BROKEN - 83% of schools filtered due to missing `strengths` data
- ❌ Fashion Institute matching tech majors incorrectly
- 🔧 Fix in progress (lower thresholds from 2/5 → 0/0)

### **2. Profile Builder**
**Pages:** `ProfileSetupPage.jsx`, `QuickProfilePage.jsx`

**Collects:**
- Academic: GPA (0-4.0 or 0-5.0), SAT (400-1600), ACT (1-36)
- Interests: Major(s), career earnings goal
- Preferences: Location, school size, setting, climate
- Extras: Extracurriculars, leadership

**Features:**
- ✅ Guest mode (no auth required for matching)
- ✅ Profile persistence (localStorage + Supabase)
- ✅ Progressive disclosure (quick vs. detailed)

### **3. School Search & Discovery**
**Page:** `SchoolSearchPage.jsx`

**Filters:**
- State (home/out-of-state tabs)
- School type (public/private)
- Size, location, acceptance rate
- Programs offered

**Display:**
- School cards with badges
- Recommendation level (reach/match/safety)
- Admission probability %
- Quick "Add to Applications" button

### **4. Smart Results Page**
**Page:** `ResultsPage.jsx`

**Sections:**
- Dashboard summary (reach/match/safety counts)
- Tabbed results (All, Reach, Match, Safety)
- State filtering (Home State, Out of State, All)
- School detail modals with full information

**Data Shown Per School:**
- Acceptance rate, test score ranges
- Tuition (in-state/out-of-state)
- Program strengths
- Career outcomes (median salary)
- Admission probability
- Recommendation badges

### **5. Application Tracker**
**Page:** `ApplicationsPage.jsx`
**Service:** `src/services/applications/`

**Features:**
- Add schools to application list
- Track status (considering → applied → accepted/rejected)
- Deadline management
- Requirements checklist
- Essay tracking
- Recommendation letter tracking
- Visual progress indicators

**Architecture:**
- Modular managers (StatusManager, DeadlineManager, RequirementsManager)
- TypeScript service layer
- React hooks (useApplications, useApplicationStatus, useDeadlines)

### **6. Financial Aid Planner**
**Page:** `FinancialAidPage.jsx`
**Service:** `src/services/financial/FinancialAidService.ts`

**Features:**
- Cost comparison across schools
- In-state vs. out-of-state pricing
- Net price calculator
- Aid package tracking
- Deadline calendar
- Document checklist (FAFSA, CSS Profile)

**Calculations:**
- Gross cost (tuition + room & board)
- Net cost (gross - aid)
- 4-year projections
- Loan vs. grant breakdown

### **7. Scholarship Finder** 🆕
**Page:** `ScholarshipsPage.jsx`
**Service:** `src/services/scholarships/`

**Database:** 300+ scholarships
**Filters:**
- Amount range
- GPA requirements
- Major/field
- State residency
- Award type (merit, need-based, diversity)

**Matching:**
- Automatic eligibility checking
- Sorted by best fit
- Integrated with school profiles

### **8. Timeline Manager**
**Service:** `src/services/timeline/`

**Features:**
- College application calendar
- Milestone tracking (tests, deadlines, visits)
- Standard milestones library
- Custom event creation
- Monthly/weekly views

### **9. Essays & Writing Center**
**Page:** `EssaysPage.jsx`
**Manager:** `src/services/applications/managers/EssayManager.ts`

**Features:**
- Essay prompt library
- Draft management
- Version control
- Word count tracking
- School-specific essays
- Common App essay

### **10. Recommendations Tracker**
**Page:** `RecommendationsPage.jsx`
**Manager:** `src/services/applications/managers/RecommendationManager.ts`

**Features:**
- Track recommenders
- Request status
- Submission deadlines
- School-specific requirements

### **11. College Lists**
**Service:** `src/services/college-lists/CollegeListsService.ts`

**Features:**
- Create custom lists ("Dream Schools", "Backup Options")
- Share lists
- Export to PDF
- Print-friendly format

### **12. Data Management**
**Service:** `src/services/data/`

**Features:**
- Export all data (JSON)
- "Start Fresh" button (clear all applications)
- Data retention policies
- GDPR compliance ready

---

## 👤 **USER FLOWS**

### **Flow 1: Guest User (No Auth)**
```
Landing Page
  ↓ [Get Started]
Quick Profile (GPA, SAT, Major, State)
  ↓ [See My Matches]
Results Page (reach/match/safety schools)
  ↓ [View Details / Add to Applications]
Email Gate Modal (to save progress)
  ↓ [Enter Email]
Auth Page (sign up)
  ↓
Dashboard (saved applications)
```

### **Flow 2: Returning User**
```
Landing Page
  ↓ [Log In]
Dashboard
  ↓ Navigation
├── Applications (track progress)
├── Financial Aid (compare costs)
├── Scholarships (find funding)
├── Essays (write + track)
├── Recommendations (manage recommenders)
└── Timeline (upcoming deadlines)
```

### **Flow 3: Complete Profile Setup**
```
Quick Profile (basic matching)
  ↓ [Enhance Profile]
Detailed Profile Setup
  ↓ Sections:
├── Academic (GPA, scores, courses)
├── Interests (majors, career goals)
├── Preferences (location, size, setting)
├── Extracurriculars (activities, leadership)
└── Financial (budget, aid needs)
  ↓
Enhanced Results (better matching)
```

### **Flow 4: Application Management**
```
Results Page
  ↓ [Add to Applications]
Applications Dashboard
  ↓ For each school:
├── Update Status (considering → applied)
├── Track Deadlines
├── Check Requirements
├── Write Essays
└── Request Recommendations
  ↓ [Mark as Submitted]
Track Decision (accepted/rejected/waitlisted)
```

---

## 🔐 **AUTHENTICATION & SECURITY**

### **Auth System**
- **Provider:** Supabase Auth
- **Methods:** Email + Password
- **Session:** JWT tokens (stored securely)
- **Guest Mode:** Full feature access before sign-up

### **Security Features**
- ✅ XSS protection (DOMPurify)
- ✅ SQL injection prevention (Supabase RLS)
- ✅ HTTPS only
- ✅ Secure headers (Netlify)
- ✅ COPPA compliance (age verification)
- ✅ Data encryption at rest

### **Compliance**
- **COPPA:** Age gate (13+), parental consent
- **FERPA:** Student data privacy
- **GDPR Ready:** Data export, deletion, portability
- **Privacy Policy:** Available at `/privacy`

---

## 🎨 **UI/UX DESIGN SYSTEM**

### **Design Tokens**
**File:** `src/styles/design-system.css`

**Colors:**
- Primary: Blue (#3b82f6)
- Success: Green (#22c55e)
- Warning: Amber (#f59e0b)
- Error: Red (#ef4444)
- Reach: Red (#ef4444)
- Match: Yellow (#fbbf24)
- Safety: Green (#10b981)

**Typography:**
- Font: Inter (Google Fonts)
- Weights: 300, 400, 500, 600, 700
- Sizes: xs (0.75rem) → 5xl (3rem)

**Spacing:**
- System: 4px grid (1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64)

### **Components**
- SchoolCard
- RecommendationBadge
- Modal (school details)
- ProgressBar
- StatusBadge
- DeadlineIndicator
- Charts (pie, bar, line)

### **Mobile Optimization**
- Responsive grid (1 → 2 → 4 columns)
- Touch targets (44px minimum)
- Swipe gestures
- Progressive disclosure
- Bottom sheet modals

---

## 🚀 **PERFORMANCE**

### **Metrics (Target)**
- First Contentful Paint: <1.5s
- Time to Interactive: <3.0s
- Lighthouse Score: >90

### **Optimizations**
- Code splitting (React.lazy)
- Lazy loading images
- Chart.js on-demand loading
- Service worker (PWA ready)
- CDN delivery (Netlify)
- Gzip compression

---

## 📈 **ANALYTICS & TRACKING**

### **Events Tracked**
- Page views (all routes)
- Profile creation
- School searches
- Application additions
- Essay drafts saved
- Scholarship applications
- Financial aid comparisons

### **Custom Dimensions**
- user_id (session-based)
- profile_completion %
- schools_in_list
- classification_distribution

---

## 🐛 **KNOWN ISSUES**

### **Critical** 🔴
1. **Matching Algorithm Broken**
   - 83% of schools filtered out
   - Fashion Institute matching tech majors
   - **Impact:** Students see wrong recommendations
   - **Status:** Fix in progress

### **High** 🟠
2. **Missing Data Quality**
   - 83% of schools missing `strengths` field
   - Variable SAT/GPA coverage
   - **Impact:** Reduced matching accuracy
   - **Status:** Data enrichment ongoing

### **Medium** 🟡
3. **Test Score Normalization**
   - SAT ↔ ACT conversion needs validation
   - Edge cases (students with both scores)
   - **Impact:** Minor probability inaccuracies
   - **Status:** On roadmap

### **Low** 🟢
4. **UI Polish**
   - Mobile modal scrolling
   - Dark mode inconsistencies
   - Loading states
   - **Impact:** User experience
   - **Status:** Backlog

---

## 📦 **DATA PIPELINE**

### **Data Sources**
1. **College Scorecard API** (U.S. Dept of Education)
   - School demographics
   - Cost data
   - Outcomes data

2. **Web Scraping** (PrepScholar, Niche)
   - GPA ranges
   - Test score distributions
   - Acceptance rates

3. **CDS (Common Data Set)**
   - Official admissions data
   - Most accurate source
   - PDF extraction pipeline

### **ETL Process**
```
Source Data (API/Scraping/CDS)
  ↓
scripts/data-import/ (Node.js scripts)
  ↓
Data Cleaning & Validation
  ↓
Import to Supabase (schools table)
  ↓
Available in App
```

### **Update Frequency**
- **Schools:** Annual (fall)
- **Costs:** Annual (per academic year)
- **Acceptance Rates:** Annual (spring admissions cycle)
- **Scholarships:** Quarterly

---

## 🔮 **FUTURE ROADMAP**

### **Phase 1** (Current - Alpha Launch)
- ✅ Core matching algorithm
- 🔧 Bug fixes (matching, data quality)
- 🔧 Email gate for beta access
- 🔧 Analytics setup

### **Phase 2** (Post-Alpha)
- AI essay feedback
- Interview preparation
- Virtual college tours
- Peer comparison

### **Phase 3** (Scaling)
- Mobile apps (iOS/Android)
- Counselor dashboard
- Parent portal
- School partnerships

---

## 📝 **ENVIRONMENT VARIABLES**

```bash
# Supabase
VITE_SUPABASE_URL=https://ddrvxtyhgrvwdkfrqzwk.supabase.co
VITE_SUPABASE_ANON_KEY=<anon_key>

# Analytics
VITE_GA_MEASUREMENT_ID=G-7Z6Q0EVL69

# Environment
NODE_ENV=production
```

---

## 🧪 **TESTING COVERAGE**

### **Unit Tests** (Vitest)
- Services: 80%+ coverage
- Utilities: 90%+ coverage
- Components: 60%+ coverage

### **E2E Tests** (Playwright)
- Critical paths: 100%
- User flows: 85%
- Edge cases: 70%

### **Manual Testing**
- Cross-browser (Chrome, Safari, Firefox)
- Mobile devices (iOS, Android)
- Accessibility (WCAG 2.1 AA)

---

## 📞 **SUPPORT & CONTACT**

- **Documentation:** Built-in `/help`
- **Bug Reports:** GitHub Issues
- **User Support:** Email (planned)
- **Feedback:** In-app form (planned)

---

**Last Updated:** November 22, 2025
**Version:** 2.31.8
**Status:** 🚧 Alpha (Pre-Launch)
