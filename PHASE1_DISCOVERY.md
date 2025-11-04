# PHASE 1: DISCOVERY

**Date**: November 2, 2025
**Purpose**: Identify alpha vs modular source locations and catalog all features

---

## Alpha Source Location

**File**: `index.html.backup`
**Type**: Single-page application (all code inline)
**Size**: 17,466 lines
**Architecture**: State-based navigation with `currentStep`
**Technology**: React (CDN) + Babel in-browser + Tailwind CDN

**Note**: Alpha is a monolithic single-file SPA with all React components, state management, and logic embedded in one HTML file.

---

## Modular Source Location

**File**: `index.html` (entry point)
**Source Directory**: `src/`
**Type**: Multi-page application with React Router
**Architecture**: Component-based with separate files
**Technology**: React + Vite + TypeScript + React Router + Tailwind

**Structure**:
```
src/
├── App.jsx (routing setup)
├── main.jsx (entry point)
├── pages/ (13 page components)
├── components/ (50+ components)
├── services/ (10+ services)
├── contexts/ (AuthContext)
└── state/ (Redux slices)
```

---

## Alpha Features (4 main views + modals)

### Main Views
1. **role-selector** → User role selection (Student/Parent/Counselor)
2. **profile-setup** → 4-step profile wizard (Basic Info → Preferences → Interests → Schools)
3. **results** → Matched schools display (Reach/Match/Safety categories)
4. **ai-assistant** → AI chatbot interface

### Modal Components (embedded in single file)
- Age Verification Modal (COPPA compliance)
- Consent Modal (data collection consent)
- Privacy Policy Modal
- Auth Modal (Sign Up/Sign In)
- Feedback Modal
- School Detail Modal
- Smart Insights Modal
- Email Confirmation Modal
- EC Selection Modal (extracurriculars)
- Awards Modal
- Tutorial System (guided walkthrough)

### Data Features (inline)
- 51+ Scholarships database (hardcoded)
- School matching algorithm (5-dimension)
- EFC Calculator (financial aid)
- Essay Analyzer (rule-based)
- Calendar Export (deadline tracking)
- Data Management (export/import)
- Scattergram Chart (admission probability)

---

## Modular Features (13 pages)

### Pages (src/pages/)
1. **LandingPage.jsx** → Landing page (5,187 bytes)
2. **AuthPage.jsx** → Sign up / Sign in (4,834 bytes)
3. **ProfileSetupPage.jsx** → User profile setup (6,071 bytes)
4. **DashboardPage.jsx** → Main dashboard (4,248 bytes)
5. **SchoolSearchPage.jsx** → Browse 1000 schools with filters (13,839 bytes)
6. **ApplicationsPage.jsx** → Track applications & deadlines (15,357 bytes)
7. **EssaysPage.jsx** → Manage essays with inline editing + analyzer (19,830 bytes)
8. **ScholarshipsPage.jsx** → Browse 142 scholarships (8,387 bytes)
9. **FinancialAidPage.jsx** → EFC calculator + net price estimator (16,734 bytes)
10. **RecommendationsPage.jsx** → Track teacher recommendations (22,000 bytes)
11. **SettingsPage.jsx** → User settings & preferences (9,188 bytes)
12. **PrivacyPolicyPage.jsx** → Privacy policy display (13,967 bytes)
13. **TestModal.jsx** → Component testing page (3,879 bytes)

### Component Structure (src/components/)
- `auth/` - Authentication components
- `layout/` - MainLayout, Header
- `compliance/` - Age verification, consent
- `essay/` - EssayAnalyzer
- `scholarship/` - ScholarshipMatcher
- `school/` - School cards & sections
- `financial/` - Cost comparison
- `calendar/` - Calendar integration
- `data/` - Data management
- `notifications/` - Toast notifications
- `settings/` - Settings panel

### Services (src/services/)
- ApplicationsService
- EssayService
- FinancialAidService
- RecommendationsService
- ScholarshipService
- SchoolService (1000 schools)
- SettingsService
- DataManagementService
- NotificationsService

---

## Key Differences

| Aspect | Alpha (index.html.backup) | Modular (src/) |
|--------|---------------------------|----------------|
| **File Count** | 1 file | 100+ files |
| **Lines of Code** | 17,466 lines | ~15,000 lines (distributed) |
| **Navigation** | State-based (currentStep) | Route-based (React Router) |
| **Components** | Inline in one file | Separate .jsx files |
| **Schools Data** | Hardcoded (limited) | Database + API (1000 schools) |
| **Scholarships** | 51+ hardcoded | 142 in database |
| **Pages** | 4 views + modals | 13 separate pages |
| **State** | useState hooks (40+) | Redux + Context API |
| **TypeScript** | No | Partial (services) |
| **Testing** | Manual | 507 tests passing |
| **Build Tool** | None (CDN + Babel) | Vite |

---

## Feature Comparison Summary

### ✅ Features in BOTH Alpha & Modular
- User authentication
- Profile setup wizard
- School search & browsing
- Scholarship matching
- Financial aid calculator (EFC)
- Essay management
- Application tracking
- Recommendations tracking
- Settings management
- Data export/import
- Age verification (COPPA)
- Consent management

### ✅ Features ONLY in Alpha
- AI Assistant chatbot
- Parent Portal (multi-student management)
- Counselor Portal (multi-student dashboard)
- Scattergram Chart (admission probability visualization)
- Smart Insights Generator (AI-powered recommendations)
- Tutorial System (guided walkthrough)
- Awards Tracking
- EC Depth Tracking (extracurricular details)
- Email Templates (recommendation requests)
- Feature Flags System
- Gamification (XP points)
- Premium Insights (paid tier)

### ✅ Features ONLY in Modular
- 1000 schools in database (vs limited in alpha)
- 142 scholarships (vs 51 in alpha)
- Real database persistence (Supabase)
- Row Level Security (RLS)
- Proper routing with React Router
- Component test suite (507 tests)
- TypeScript type safety
- Redux state management
- Better code organization
- Inline essay editing with real-time analyzer
- Notifications system
- Activity logging

---

## Architecture Comparison

### Alpha: Monolithic Single-Page App
```
index.html.backup (17,466 lines)
├── React components (inline)
├── State management (40+ useState)
├── Routing logic (if/else currentStep)
├── Data (hardcoded arrays)
├── Services (inline functions)
├── Styles (Tailwind CDN)
└── All logic in one file
```

**Pros**:
- Simple deployment (1 file)
- Fast initial load (CDN caching)
- No build step needed

**Cons**:
- Hard to maintain
- No code splitting
- No type safety
- Difficult to test
- Git conflicts likely
- Performance issues with large file

### Modular: Component-Based Multi-Page App
```
src/
├── pages/ (13 route components)
├── components/ (50+ reusable)
├── services/ (10+ data services)
├── state/ (Redux slices)
├── contexts/ (AuthContext)
├── hooks/ (custom hooks)
├── types/ (TypeScript types)
└── utils/ (helper functions)
```

**Pros**:
- Easy to maintain
- Code splitting (fast loads)
- Type safety (TypeScript)
- Testable (507 tests)
- Team collaboration friendly
- Better performance

**Cons**:
- Build step required
- More complex setup
- Larger initial bundle (with splitting)

---

## Next Steps

### PHASE 2: Gap Analysis
1. Identify which alpha features are missing in modular
2. Prioritize missing features by importance
3. Create implementation roadmap

### PHASE 3: Component Mapping
1. Map each alpha modal/component to modular equivalent
2. Identify code that can be extracted from alpha
3. Document interfaces and data flow

### PHASE 4: Design Flows
1. Document alpha's user journey (step-by-step)
2. Document modular's user journey
3. Identify friction points and improvements

---

**Status**: Discovery complete ✅
**Alpha Features**: 4 main views + 12 modals + inline features
**Modular Features**: 13 pages + 50+ components + 10+ services
**Overlap**: ~70% feature parity
**Missing in Modular**: AI Assistant, Portals, Advanced matching, Tutorial
**Missing in Alpha**: Full database, 1000 schools, better architecture
