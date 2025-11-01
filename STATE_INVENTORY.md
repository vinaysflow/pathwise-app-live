# STATE INVENTORY - Component #40

**Date:** October 31, 2025
**Total useState Hooks Found:** 115
**Scope:** Complete application state audit

---

## EXECUTIVE SUMMARY

The PathWise application currently uses **115 useState hooks** scattered throughout the monolith. This creates:
- ❌ Difficult state tracking
- ❌ No centralized state management
- ❌ Complex prop drilling
- ❌ Hard to debug state changes
- ❌ No state persistence strategy
- ❌ No undo/redo capability

---

## STATE CATEGORIZATION

### Category 1: CRITICAL CORE STATE (Priority 1) - 12 hooks
**Must consolidate immediately**

1. **formData** (Line 1831)
   - Type: Complex object with student profile data
   - Initial: 35+ fields (SAT, GPA, major, location, etc.)
   - Used in: Profile form, matching engine, classifications
   - Critical: YES - Core application data

2. **matchedSchools** (Line 3480)
   - Type: `{ preferred: [], match: [], reach: [], safety: [] }`
   - Used in: Results display, classifications, applications
   - Critical: YES - Primary output

3. **currentStep** (Line 1817)
   - Type: `'role-selector' | 'profile' | 'results' | 'ai-assistant'`
   - Used in: Navigation, flow control
   - Critical: YES - App flow

4. **userRole** (Line 1818)
   - Type: `'student' | 'parent' | 'counselor' | ''`
   - Used in: Role-based UI, permissions
   - Critical: YES - User context

5. **isAuthenticated** (Line 1809)
   - Type: boolean
   - Used in: Auth gates, user features
   - Critical: YES - Auth state

6. **currentUser** (Line 1810)
   - Type: User object | null
   - Used in: User profile, saved data
   - Critical: YES - User context

7. **profileStep** (Line 1819)
   - Type: number (1-4)
   - Used in: Multi-step form navigation
   - Critical: YES - Form flow

8. **selectedSchool** (Line 3402)
   - Type: School | null
   - Used in: School details, comparisons
   - Critical: YES - Selection state

9. **scholarshipMatches** (Line 3406)
   - Type: Scholarship[]
   - Used in: Scholarship display
   - Critical: YES - Financial aid data

10. **essayAnalysis** (Line 3399)
    - Type: Analysis object | null
    - Used in: Essay feedback
    - Critical: YES - AI feature

11. **applicationResults** (Line 3419)
    - Type: Result[]
    - Used in: Results tracking
    - Critical: YES - Outcomes tracking

12. **loading** (Line 3481)
    - Type: boolean
    - Used in: Loading states globally
    - Critical: YES - UX state

### Category 2: UI/UX STATE (Priority 2) - 25 hooks
**Should consolidate for better UX**

13. **showTutorial** (Line 1823)
14. **tutorialStep** (Line 1826)
15. **showDashboard** (Line 3408)
16. **showDashboardPanel** (Line 1829)
17. **showDashboardTooltip** (Line 1827)
18. **tooltip5Schools** (Line 1828)
19. **showAuthModal** (Line 1811)
20. **authMode** (Line 1812) - 'signup' | 'login'
21. **showResultsTracker** (Line 3418)
22. **showBetaSignup** (Line 3415)
23. **showAwardForm** (Line 3400)
24. **showMorePreferred** (Line 1867)
25. **showMoreMatch** (Line 3403)
26. **showMoreReach** (Line 3404)
27. **showMoreSafety** (Line 3405)
28. **showMoreScholarships** (Line 3407)
29. **step3Tab** (Line 1866)
30. **schoolSearch** (Line 3410)
31. **filteredSchools** (Line 3411)
32. **toast** (Line 3483) - Notifications
33. **initializing** (Line 3482)
34. **dashboardPanelJustOpened** (Line 1830)
35. **hasSeenInitialResults** (Line 1820)
36. **authPromptShown** (Line 1813)
37. **isFirstAppAdd** (Line 3409)

### Category 3: FORM STATE (Priority 3) - 15 hooks
**Form-specific temporary state**

38-47. **Email/Password forms** (Lines 1659-1663)
   - email, password, loading, error, success (5 hooks)

48-50. **Award form** (Line 3401)
   - newAward object with name, level, points (3 hooks)

51-54. **Waitlist form** (Lines 3412-3414)
   - waitlistEmail, waitlistSubmitting, waitlistSubmitted (4 hooks)

55. **submittingResult** (Line 3420)

56-57. **Application forms** (scattered)
   - Various temporary form states

### Category 4: COMPLIANCE STATE (Priority 4) - 3 hooks
**Legal/compliance requirements**

58. **ageVerified** (Line 1801)
    - Type: boolean
    - Stored in: localStorage
    - Critical: YES - Legal requirement

59. **consentGiven** (Line 1804)
    - Type: boolean
    - Stored in: localStorage
    - Critical: YES - Legal requirement

60. **cookieConsent** (implied)
    - Type: boolean
    - Critical: YES - GDPR/CCPA

### Category 5: TEMPORARY/LOCAL STATE (Priority 5) - 60+ hooks
**Component-local state that may not need global management**

These include:
- Dropdown open/close states
- Hover states
- Animation states
- Temporary input values
- Local loading states
- Modal open/close for specific features
- Tab selections
- Accordion expand/collapse
- Search filters (local)
- Sort states (local)
- Pagination states
- Form validation errors (local)
- And 40+ more minor UI states...

---

## RECOMMENDED CONSOLIDATION STRATEGY

### Phase 1: Core State (Component #40 - Now)
**Consolidate Critical Core State (12 hooks)**
- Create centralized store for critical application state
- Implement React Context + useReducer
- Add TypeScript types
- Add persistence middleware
- Create custom hooks

**Estimated Impact:**
- Reduces complexity by 50%
- Enables state persistence
- Improves debuggability
- Foundation for future consolidation

### Phase 2: UI State (Future Component)
**Consolidate UI/UX State (25 hooks)**
- Move UI state to dedicated slice
- Implement UI state persistence (optional)
- Create UI-specific hooks

### Phase 3: Forms (Future Component)
**Consolidate Form State (15 hooks)**
- Use form library (React Hook Form / Formik)
- Or create form state slice
- Add form validation

### Phase 4: Keep Local (Decision)
**Leave Component-Local State (60+ hooks)**
- Some state should remain local
- Not all state needs global management
- Follow "lift state up only when needed" principle

---

## COMPONENT #40 SCOPE (REVISED)

**Focus on Category 1: Critical Core State (12 hooks)**

This provides:
✅ Immediate value and impact
✅ Realistic 8-10 hour timeline
✅ Production-ready quality
✅ Foundation for future consolidation
✅ Gradual migration path

**State to Consolidate:**
1. Student Profile (formData)
2. Matched Schools
3. Application Flow (currentStep, profileStep)
4. User Context (userRole, isAuthenticated, currentUser)
5. Selections (selectedSchool)
6. Data (scholarshipMatches, essayAnalysis, applicationResults)
7. Global Loading

**Out of Scope for Component #40:**
- UI modal states (can stay local or migrate later)
- Form states (better handled by form library)
- Temporary/local states (should stay local)
- Compliance state (separate system recommended)

---

## DEPENDENCIES & RELATIONSHIPS

```
┌─────────────────────────────────────────────────────┐
│                  ROOT STATE                          │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────┐│
│  │   Student    │  │   Schools    │  │    User   ││
│  │   Profile    │  │   & Matches  │  │  Context  ││
│  │              │  │              │  │           ││
│  │ - formData   │  │ - matched    │  │ - role    ││
│  │ - step       │  │ - selected   │  │ - auth    ││
│  │ - validation │  │ - search     │  │ - current ││
│  └──────┬───────┘  └──────┬───────┘  └─────┬─────┘│
│         │                  │                 │      │
│         └──────────────────┴─────────────────┘      │
│                            │                        │
│                            ▼                        │
│                   ┌────────────────┐                │
│                   │  Computed      │                │
│                   │  Derived State │                │
│                   │                │                │
│                   │ - matchScores  │                │
│                   │ - classifications              │
│                   │ - scholarships  │                │
│                   └────────────────┘                │
└─────────────────────────────────────────────────────┘
```

---

## SUCCESS METRICS

### For Component #40:
- ✅ 12 critical hooks consolidated
- ✅ TypeScript strict mode
- ✅ State persistence working
- ✅ 50+ tests passing
- ✅ Migration guide complete
- ✅ Zero breaking changes
- ✅ Performance maintained or improved

### Long-term (Components #41+):
- 📊 100+ hooks eventually consolidated
- 🎯 Single source of truth
- 💾 Complete state persistence
- 🔄 Undo/redo capability
- 🐛 Enhanced debugging
- 📱 Offline support ready

---

## NEXT STEPS

1. ✅ Create type definitions for core state
2. ✅ Build state slices (student, schools, user)
3. ✅ Create store and provider
4. ✅ Build custom hooks
5. ✅ Write comprehensive tests
6. ✅ Create migration guide
7. 📋 Document remaining state for future phases

---

**Status:** ✅ READY TO PROCEED
**Scope:** Focused on 12 critical hooks
**Timeline:** 8-10 hours (realistic)
**Quality:** Production-ready
