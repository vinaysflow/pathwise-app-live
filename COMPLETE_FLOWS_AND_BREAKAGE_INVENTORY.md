# Complete User Flows & Breakage Inventory (Full Codebase)

**Scope:** All routes, all navigation, all flow-critical storage/API, and all known breakages (SYSTEM_AUDIT + underclassman). Paths are under `pathwise-app/` unless noted.

---

## 1. Routes (App.jsx)

| Path | Component | Auth | Notes |
|------|-----------|------|------|
| `/` | MarketingPreview (web) / MobileWelcomeScreen (native) | No | |
| `/splash` | LandingPage | No | |
| `/auth` | AuthPage | PublicOnly → /dashboard | |
| `/privacy`, `/terms` | PrivacyPolicyPage | No | |
| `/pricing` | PricingPage | No | |
| `/profile-setup` | QuickProfilePage | Protected, requireProfileComplete=false | |
| `/profile-enhance` | ProfileSetupPageEnhanced | Protected, requireProfileComplete=false | |
| `/dashboard` | DashboardPage | Protected | |
| `/parent` | ParentDashboardPage | Protected, redirects to /dashboard if not parent | |
| `/explore` | UnderclassmenExplorePage | Protected | Redirects non-underclassman to /results |
| `/goals` | GoalProgressPage | Protected | |
| `/goals/new` | GoalSettingPage | Protected | |
| `/goals/:id` | GoalDetailPage | Protected | |
| `/goals/progress` | GoalProgressPage | Protected | Same as /goals (SYSTEM_AUDIT #32) |
| `/india-dashboard` | IndiaStudentDashboard | Protected | |
| `/results` | ResultsPage | Protected | |
| `/schools` | SchoolSearchPage | Protected | |
| `/schools/compare` | SchoolComparisonPage | Protected | |
| `/applications` | ApplicationsPage | Protected | |
| `/more` | MorePage | Protected | |
| `/essays` | EssaysPage | Protected | |
| `/financial-aid` | FinancialAidPage | Protected | |
| `/scholarships` | ScholarshipsPage | Protected | |
| `/recommendations` | RecommendationsPage | Protected | |
| `/settings` | SettingsPage | Protected | |
| `*` | Navigate to /dashboard | Protected | |

**Grep:** `path="|Route path=|element=`
- **File:** `src/App.jsx` lines 104–181.

---

## 2. Flow-Critical Navigation (navigate / to=)

| From (file) | Line(s) | To | Trigger |
|-------------|---------|-----|--------|
| QuickProfilePage.jsx | 39–40, 243–247 | /results or /explore | After profile submit: destination = isGpaRequired(grade) ? '/results' : '/explore' |
| ProfileSetupPageEnhanced.jsx | 365–370, 410, 420 | /explore or /results | nextPath = (India && underclassman) ? '/explore' : '/results' |
| ProtectedRoute.jsx | 82, 126 | /profile-setup | Profile incomplete |
| ProtectedRoute.jsx | 68, 129 | /auth or redirectTo | Not authenticated / public route |
| UnderclassmenExplorePage.jsx | 103 | /results | !isUnderclassman |
| UnderclassmenExplorePage.jsx | 252, 258, 263, 275 | /goals/new | Set goals, Add goal, Explore, View action plan |
| GoalSettingPage.tsx | 276, 337, 356 | /explore | Save exploration; handleSkip |
| GoalSettingPage.tsx | 338 | /explore or /results | After goal save: isUnderclassman ? '/explore' : '/results' |
| GoalSettingPage.tsx | 433 | (stay) or /results | Back from goal-driven: isUnderclassman ? setFlowMode('choice') : navigate('/results') |
| DashboardPage.jsx | 552–553, 567, 583–594, 652, 666, 678, 687, 696, 720, 850, 856, 874, 969, 978, 987 | /goals, /goals/new, /explore, /schools, /profile-enhance, /results, /applications, /financial-aid | Various CTAs |
| GoalProgressPage.tsx | 200, 290, 309, 404 | /goals/new, /goals/:id | Add goal, View details |
| GoalDetailPage.tsx | 92, 118 | /goals | Back |
| ParentDashboardPage.jsx | 24, 70 | /dashboard | Not parent; Back |
| AuthPage.jsx | 64, 68 | /profile-setup, /dashboard | Post-auth |
| ResultsPage.jsx | 87, 121, 192, 212, 272, 278 | /profile-setup, /profile-enhance, /applications | Empty/error CTAs |
| ApplicationsPage.jsx | 369 | /schools | Empty state |
| SchoolComparisonPage.tsx | 231, 291, 436 | /schools/compare, /results | Compare, Back |
| EmptyState.tsx | 178–193 | /results, /essays, /scholarships, /goals/new, /financial-aid, /schools | By type |
| MobileWelcomeScreen.tsx | 148, 153 | /auth | Sign up / Sign in |
| MarketingPreview.jsx | 54, 81, 89 | /dashboard, /auth | Logged in / CTA |
| LandingPage.jsx | 75, 85, 107, 111 | /results, /profile-setup, /auth | CTAs |
| SettingsPage.jsx | 92, 294 | /, /pricing | Sign out, Upgrade |
| MorePage.jsx | 30 | / | Back |
| useResults.js | 553 | /schools/compare | Compare school |

**Grep:** `navigate\(|to=['\"]/`
- **Files:** as in table; main: `src/pages/*.jsx`, `src/pages/*.tsx`, `src/components/auth/ProtectedRoute.jsx`, `src/components/ui/EmptyState.tsx`.

---

## 3. Storage Keys and Data Sources (Flow-Critical)

| Key (StorageHelper / pathwise-*) | Written by | Read by | Flow |
|----------------------------------|------------|---------|------|
| profile | AuthContext, QuickProfilePage, ProfileSetupPage, ProfileSetupPageEnhanced, GoalSettingPage, UpdateProgressModal | useProfile, ProtectedRoute, UnderclassmenExplorePage, useResults, SchoolSearchPage, DashboardPage, GoalSettingPage, ResultsPage, etc. | All flows; AuthContext overwrite drops explorationProfile (breakage) |
| exploration_profile | (never written) | UnderclassmenExplorePage | Explore; dead end (SYSTEM_AUDIT #2) |
| underclassmen_assessment_results | UnderclassmenExplorePage handleAssessmentComplete | UnderclassmenExplorePage, ContextAssemblerService, DashboardPage, VidChatWidget | Assessment flow |
| goals | (GoalService writes Supabase user_goals; no localStorage "goals" in GoalService) | UnderclassmenExplorePage load('goals') | Explore shows GoalBasedView; possible split: Explore reads localStorage goals, GoalProgressPage reads Supabase (SYSTEM_AUDIT #20 style) |
| applications | UnderclassmenExplorePage handleAddToApplications | ParentDashboardPage | Explore → applications; Parent reads localStorage, ApplicationsPage uses ApplicationsService (Supabase) — data split (SYSTEM_AUDIT #20) |
| pathwise-state | StateProvider middleware | StateProvider | Redux persist |
| pathwise-essays | EssayManager | EssaysPage (via service) | Essays |
| pathwise-scholarship-apps | ScholarshipTracker | Scholarships (via service) | Scholarships |
| pathwise-timeline | TimelineManager | Timeline UI | Timeline |

**Grep:** `StorageHelper\.(save|load)\(['\"]` → `src/contexts/AuthContext.jsx`, `src/pages/UnderclassmenExplorePage.jsx`, `src/pages/GoalSettingPage.tsx`, `src/pages/ProfileSetupPageEnhanced.jsx`, `src/pages/ProfileSetupPage.jsx`, `src/pages/ParentDashboardPage.jsx`, `src/utils/storage.js`, `src/hooks/useResults.js`, `src/components/goals/UpdateProgressModal.tsx`, `src/pages/SchoolSearchPage.jsx`.

**Note:** GoalProgressPage and DashboardPage load goals via `GoalService.getGoals(user.id)` (Supabase `user_goals`). UnderclassmenExplorePage uses `StorageHelper.load('goals')`. If goals are only in Supabase after GoalSettingPage, Explore’s GoalBasedView may be empty (flow breakage unless goals are also written to localStorage).

---

## 4. Profile → Destination Logic (Post-Setup Flows)

| Page | Condition | Destination | File:line |
|------|-----------|-------------|-----------|
| QuickProfilePage | isGpaRequired(profile.grade) | true → /results, false → /explore | QuickProfilePage.jsx 39, 243 |
| ProfileSetupPageEnhanced | MarketConfig.isIndia && residency_country === 'India' && isUnderclassman(grade) | true → /explore, else /results | ProfileSetupPageEnhanced.jsx 365–370 |

**Grep:** `destination|nextPath|isGpaRequired|isUnderclassman` in `src/pages/QuickProfilePage.jsx`, `src/pages/ProfileSetupPageEnhanced.jsx`.

---

## 5. Auth and Guard Flows

| Guard | Logic | Redirect | File:line |
|-------|--------|----------|-----------|
| ProtectedRoute | !isAuthenticated | /auth | ProtectedRoute.jsx 67–68 |
| ProtectedRoute | requireProfileComplete && !isProfileComplete && !profile-setup page | /profile-setup | ProtectedRoute.jsx 77–82 |
| PublicOnlyRoute | isAuthenticated && !profileComplete | /profile-setup | ProtectedRoute.jsx 126 |
| PublicOnlyRoute | isAuthenticated && profileComplete | redirectTo (/dashboard) | ProtectedRoute.jsx 129 |
| ParentDashboardPage | role !== 'parent' | /dashboard | ParentDashboardPage.jsx 24 |
| UnderclassmenExplorePage | !isUnderclassman | /results | UnderclassmenExplorePage.jsx 102–103 |

**Grep:** `Navigate to=|redirectTo|requireProfileComplete` in `src/components/auth/ProtectedRoute.jsx`, `src/pages/ParentDashboardPage.jsx`, `src/pages/UnderclassmenExplorePage.jsx`.

---

## 6. Data Source by Page (Supabase vs localStorage)

| Page | Primary data | Source | Notes |
|------|--------------|--------|-------|
| DashboardPage | profile, applications, goals, indiaTestEvents, indiaAlerts | useProfile; ApplicationsService.getAll?; GoalService.getGoals; IndiaTestTimelineService; IndiaAlertsService | Dashboard uses Supabase for goals; applications may be mixed (SYSTEM_AUDIT #20) |
| GoalProgressPage | goals | GoalService.getGoals(user.id) | Supabase user_goals |
| GoalSettingPage | profile (raw) | useProfile | Writes profile to StorageHelper; creates goals via GoalService (Supabase) |
| UnderclassmenExplorePage | profile, explorationProfile, goals, assessment | StorageHelper.load('profile','exploration_profile','goals','underclassmen_assessment_results') | All localStorage; profile useMemo([],) never re-reads (breakage) |
| ResultsPage | userProfile, displaySchools, applications | useResults (profile + matching + applications) | useResults loads profile via StorageHelper.load('profile'); applications from hook |
| ApplicationsPage | applications | ApplicationsService.getAll(user.id) | Supabase user_applications |
| ParentDashboardPage | applications | StorageHelper.load('applications') | localStorage only (SYSTEM_AUDIT #20) |
| IndiaStudentDashboard | timeline, etc. | IndiaTestTimelineService | SYSTEM_AUDIT #34–35: IndiaTestTimelineService/IndiaAlertsService barely or not used in dashboard |
| EssaysPage | essays | EssayService (pathwise-essays + Supabase?) | |
| ScholarshipsPage | scholarships | ScholarshipMatchingService, ScholarshipTracker | |

**Grep:** `ApplicationsService.getAll|GoalService.getGoals|StorageHelper.load|useResults` in `src/pages/*.jsx`, `src/pages/*.tsx`, `src/hooks/useResults.js`.

---

## 7. SYSTEM_AUDIT Breakages Mapped to Flows

- **Dead ends:** #1 Assessment result (explore flow); #2 exploration_profile (explore); #3 actionPlan/timeline (assessment flow); #4–5 DB columns (no flow); #6 Vid signals (Vid flow).
- **Orphans:** #7 AssessmentResults (used in UnderclassmenExplorePage now); #8–14 Vid/Behavioral/Narrative/Boost (Vid and strategy flows).
- **Broken wiring:** #15 Set Goals button (Explore: code has /goals/new — verify); #16 ContextAssembler vs MicroAssessmentResult (Vid/counselor); #17–19 Vid props/no-op (Vid); #20 Applications Explore vs Dashboard (explore + applications + parent flows).
- **Stub logic:** #21–28 MicroAssessmentService (assessment flow).
- **Navigation/UX:** #29 Sidebar/BottomTabBar (all flows); #30 Dashboard grade-blind (dashboard); #31 No grade guards on /applications, /essays (applications, essays); #32 /goals vs /goals/progress (goals); #33 env (Vid); #34–35 India services in IndiaStudentDashboard (India flow).

---

## 8. Grep Commands for "All Flows" Verification

Run from `pathwise-app/`:

```bash
# All route definitions
grep -rn 'path="\|Route path=\|element=' src/App.jsx

# All navigate( and to= targets
grep -rn "navigate(\|to=['\"]/" src/pages src/components --include="*.jsx" --include="*.tsx" --include="*.ts"

# All StorageHelper save/load keys
grep -rn "StorageHelper\.\(save\|load\)(" src --include="*.jsx" --include="*.tsx" --include="*.js"

# All redirect/guard logic
grep -rn "Navigate to=\|redirectTo\|requireProfileComplete\|return.*Navigate" src/components/auth src/pages --include="*.jsx" --include="*.tsx"

# Profile destination logic
grep -n "destination\|nextPath\|isGpaRequired\|isUnderclassman" src/pages/QuickProfilePage.jsx src/pages/ProfileSetupPageEnhanced.jsx

# Supabase / API usage by page
grep -rn "\.from('\|\\.getAll(\|GoalService\.getGoals\|ApplicationsService" src/pages src/services --include="*.jsx" --include="*.tsx" --include="*.ts"
```

---

## 9. Flow Checklist (All Flows, Not Just Underclassman)

- **Landing / auth:** `/` → Get Started → /auth or /profile-setup; /auth → sign in/up → /profile-setup or /dashboard.
- **Profile setup:** /profile-setup (QuickProfile) → submit → /results (12th) or /explore (9th/10th); /profile-enhance → submit → /results or /explore (India + underclassman).
- **Explore (9–11):** /explore → WelcomeView → Start Exploring → /goals/new → exploration save → back to /explore (lost on refresh if AuthContext overwrites); Quick Assessment → modal → result saved (no ExplorationBasedView after close). Non-underclassman → redirect to /results.
- **Goals:** /goals/new → choice → goal-driven or exploration → save → /explore or /results; /goals → list from Supabase; /goals/:id → detail. Explore page "Set Goals"/"Add goal" → /goals/new (confirm in code).
- **Results:** /results → useResults → matching + profile; Add to Applications → ApplicationsService (Supabase); empty/error → /profile-setup or /profile-enhance.
- **Applications:** /applications → ApplicationsService.getAll (Supabase); empty → /schools. Explore adds to localStorage; Dashboard may read Supabase — split (#20).
- **Dashboard:** Goals from GoalService (Supabase); applications; India timeline/alerts; underclassman CTAs → /explore, /goals/new. Grade-blind content (#30).
- **India:** /india-dashboard; IndiaTestTimelineService used in Dashboard and IndiaStudentDashboard; IndiaAlertsService in Dashboard only (#34–35).
- **Parent:** /parent → redirect if not parent; applications from localStorage (#20).
- **Vid:** Companions on Dashboard/Results/Explore with no/empty props (#17–18); proactive never wired (#10).
- **Essays / Scholarships / Financial aid / Schools / Settings / More:** Standard pages; essays/scholarships use their own storage/Supabase.

---

## 10. Related Documents

- **Underclassman/explore fix details:** `UNDERCLASSMAN_FLOW_BREAKAGE_AND_FIX_HANDOFF.md`
- **Full system audit and broken connections:** `SYSTEM_AUDIT.md` (Section 10–11)

---

*End of document. All content derived from current codebase; use greps above to re-verify after changes.*
