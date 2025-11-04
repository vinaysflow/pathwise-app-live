# PHASE 2: GAP ANALYSIS

**Date**: November 2, 2025
**Purpose**: Identify critical gaps between alpha and modular for production beta
**Scope**: Focus on must-have features for beta launch, skip advanced features

---

## CRITICAL PATH TO BETA (P0 - Must Have)

### 1. User Flow Integration (8h total)

**Missing**: Guided flow from profile setup → matching → results view

- [ ] **Results Page with Matched Schools** (4h)
  - Display schools categorized by reach/match/safety
  - Use existing `classification` service
  - Show match scores from `MatchingService`
  - Display school cards with categorization badges
  - Dependencies: classification & matching services exist ✅
  - Location: Create `src/pages/ResultsPage.jsx`

- [ ] **Wire Dashboard to Real Data** (2h)
  - Replace mock stats with real queries
  - Connect to ApplicationsService, EssayService, etc.
  - Show real upcoming deadlines
  - Display actual school count, essay count
  - Dependencies: All services exist ✅
  - Location: Update `src/pages/DashboardPage.jsx`

- [ ] **Profile → Matching → Results Flow** (2h)
  - After profile completion, run matching algorithm
  - Store matched schools in user's list
  - Redirect to results page
  - Add "Run Matching" button to dashboard
  - Dependencies: ResultsPage, MatchingService
  - Location: `src/pages/ProfileSetupPage.jsx` + new route

### 2. Core UI Components (6h total)

- [ ] **School Categorization Badges** (1h)
  - Reach (red) / Match (yellow) / Safety (green)
  - Display admission probability percentage
  - Show on school cards
  - Dependencies: None
  - Location: `src/components/ui/CategoryBadge.jsx`

- [ ] **Portfolio Balance Widget** (2h)
  - Show distribution: X reach, Y match, Z safety
  - Visual bar chart or donut chart
  - Recommendations to balance (e.g., "Add 2 more safety schools")
  - Dependencies: classifyPortfolio service exists ✅
  - Location: `src/components/portfolio/BalanceWidget.jsx`

- [ ] **Match Score Display** (1h)
  - Show overall match score (0-100)
  - Breakdown by dimension (academic, financial, etc.)
  - Color-coded visualization
  - Dependencies: MatchingService exists ✅
  - Location: `src/components/school/MatchScoreCard.jsx`

- [ ] **Empty States for All Pages** (2h)
  - Dashboard: "No applications yet"
  - Schools: "No saved schools"
  - Essays: "No essays yet"
  - Applications: "Start your first application"
  - Dependencies: None
  - Location: Each page component

### 3. Data Integration (4h total)

- [ ] **Connect Matching to SchoolSearchPage** (2h)
  - Add "Calculate Match" button to school cards
  - Show match score on each school
  - Filter/sort by match score
  - Save matched schools to user list
  - Dependencies: MatchingService
  - Location: `src/pages/SchoolSearchPage.jsx`

- [ ] **Link Applications to Schools** (1h)
  - When adding application, link to school from database
  - Show school details in application card
  - Populate school name, tuition, deadlines
  - Dependencies: schools table has data
  - Location: `src/pages/ApplicationsPage.jsx`

- [ ] **Dashboard Real-Time Stats** (1h)
  - Query counts from each service
  - Show progress percentages
  - Display next 3 upcoming deadlines
  - Dependencies: All services exist ✅
  - Location: `src/pages/DashboardPage.jsx`

### 4. Missing Modals (3h total)

- [ ] **School Detail Modal** (2h)
  - Full school information popup
  - Admission stats, costs, programs
  - "Add to Applications" button
  - "Calculate Match" button
  - Dependencies: schools table schema
  - Location: `src/components/modals/SchoolDetailModal.jsx`

- [ ] **Quick Add School Modal** (1h)
  - Fast school search & add
  - Available from dashboard
  - Type school name → autocomplete → add
  - Dependencies: SchoolService
  - Location: `src/components/modals/QuickAddSchoolModal.jsx`

---

## IMPORTANT (P1 - Should Have)

### 5. Enhanced User Experience (6h total)

- [ ] **Tutorial/Onboarding Flow** (3h)
  - First-time user walkthrough
  - "What to do next" guidance
  - Progress checklist
  - Skip option
  - Dependencies: None
  - Location: `src/components/onboarding/Tutorial.jsx`

- [ ] **Email Templates for Recommendations** (2h)
  - Pre-written templates (initial request, reminder, thank you)
  - Personalization tokens
  - Copy to clipboard functionality
  - Already outlined in RecommendationsPage
  - Dependencies: None
  - Location: Update `src/pages/RecommendationsPage.jsx`

- [ ] **Deadline Notifications** (1h)
  - Check deadlines daily
  - Create notifications 7/3/1 days before
  - Mark as read/dismissed
  - Dependencies: NotificationsService exists ✅
  - Location: Background job or cron

### 6. Data Completeness (4h total)

- [ ] **Seed 1000 Schools** (2h)
  - Run school import script
  - Verify data completeness
  - Check all required fields populated
  - Dependencies: School SQL ready
  - Location: `scripts/` or Supabase SQL Editor

- [ ] **Seed 142 Scholarships** (1h)
  - Import scholarship data
  - Verify eligibility criteria
  - Test matching algorithm
  - Dependencies: Scholarship SQL ready
  - Location: Supabase SQL Editor

- [ ] **Sample User Data** (1h)
  - Create 3-5 test users
  - Populate with realistic applications
  - Test end-to-end flows
  - Dependencies: All tables exist
  - Location: Supabase SQL Editor

---

## NICE TO HAVE (P2 - Can Wait for v1.1)

### 7. Advanced Features (10h+ total)

- [ ] **Scattergram Chart** (3h)
  - GPA vs SAT admission probability
  - Visual representation of chances
  - Interactive chart with Chart.js
  - Dependencies: Chart.js installed
  - Location: `src/components/visualizations/ScattergramChart.jsx` (exists, needs integration)

- [ ] **Smart Insights Generator** (4h)
  - AI-powered recommendations
  - Natural language explanations
  - "Why this school matches you"
  - Dependencies: OpenAI API key or local LLM
  - Location: `src/services/insights/SmartInsightsService.ts`

- [ ] **Awards Tracking** (2h)
  - Add academic awards/honors
  - Impact on match score
  - Display on profile
  - Dependencies: user_awards table
  - Location: `src/pages/ProfileSetupPage.jsx` + new section

- [ ] **EC Depth Tracking** (3h)
  - Detailed extracurricular entries
  - Level, years, hours, leadership
  - Impact on match score
  - Dependencies: user_activities table exists ✅
  - Location: `src/components/profile/ECDepthForm.jsx`

---

## NOT IN SCOPE (Skip for Beta)

### Will Not Build (v2.0+)

- ❌ **AI Assistant Chatbot** - Complex, requires LLM integration
- ❌ **Parent Portal** - Multi-user management, separate UI
- ❌ **Counselor Portal** - Multi-student dashboard, role management
- ❌ **Gamification (XP System)** - Nice-to-have, not essential
- ❌ **Premium Insights** - Paid tier, billing integration
- ❌ **Feature Flags System** - For gradual rollout, not needed for beta
- ❌ **College Scorecard API Integration** - Using static database for beta
- ❌ **Common App / Coalition Sync** - External API integration

---

## PRIORITY MATRIX

| Priority | Category | Hours | Count |
|----------|----------|-------|-------|
| **P0** | Critical Path to Beta | 21h | 12 items |
| **P1** | Important for Launch | 10h | 6 items |
| **P2** | Nice to Have | 12h | 4 items |
| **Future** | v2.0+ Features | TBD | 8 items |

---

## TOTAL HOURS TO BETA: 21 hours (P0 only)

### Breakdown:
1. User Flow Integration: 8h
2. Core UI Components: 6h
3. Data Integration: 4h
4. Missing Modals: 3h

**With P1 items**: 31 hours total
**Full P0+P1+P2**: 43 hours total

---

## IMPLEMENTATION ORDER

### Week 1: Core Flows (16h)
**Day 1-2 (8h)**: User Flow Integration
- Create ResultsPage
- Wire dashboard to real data
- Build profile → matching → results flow

**Day 3-4 (8h)**: Core UI Components
- School categorization badges
- Portfolio balance widget
- Match score display
- Empty states

### Week 2: Integration & Polish (15h)
**Day 5-6 (8h)**: Data Integration
- Connect matching to SchoolSearchPage
- Link applications to schools
- Dashboard real-time stats
- Seed 1000 schools + 142 scholarships

**Day 7 (4h)**: Missing Modals
- School detail modal
- Quick add school modal

**Day 8 (3h)**: Tutorial & Email Templates

---

## ACCEPTANCE CRITERIA FOR BETA

### Must Work:
1. ✅ User can sign up and log in
2. ✅ User can complete profile (4 steps)
3. ✅ User can search and browse 1000 schools
4. ⚠️ User can run matching algorithm (service exists, no UI)
5. ⚠️ User can see matched schools categorized (no ResultsPage)
6. ✅ User can add schools to applications
7. ✅ User can track application progress
8. ✅ User can write essays with analyzer
9. ✅ User can calculate EFC
10. ✅ User can find scholarships
11. ✅ User can track recommendations
12. ⚠️ Dashboard shows real data (currently mock)

### Current Status: 9/12 working (75%)

### To Reach 100%:
- [ ] Create ResultsPage with categorization
- [ ] Wire matching to UI
- [ ] Replace dashboard mock data

---

## KEY INSIGHTS

### What Alpha Does Better:
1. **Guided Flow**: Clear role → profile → results → AI assistant progression
2. **Results Page**: Dedicated view for matched schools with categories
3. **Portfolio Balance**: Visual feedback on reach/match/safety distribution
4. **Tutorial System**: First-time user guidance
5. **Smart Insights**: AI-generated recommendations

### What Modular Does Better:
1. **Architecture**: Maintainable, testable, scalable
2. **Data**: 1000 schools vs limited in alpha
3. **Database**: Real persistence with Supabase
4. **Routing**: Proper React Router vs state-based navigation
5. **Tests**: 507 passing tests vs none

### Recommendation:
**Focus on P0 items (21h) to reach feature parity for beta launch**. The modular build has better architecture and more data, but needs the guided user flow and results visualization from alpha.

---

**Status**: Gap analysis complete ✅
**Next Phase**: Component Mapping (map alpha components to modular structure)
**Timeline**: 21 hours of development for production-ready beta
