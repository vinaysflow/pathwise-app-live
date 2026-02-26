# Underclassman & Micro-Assessment Flow — Complete Breakage Report & Fix Handoff

**Purpose:** Single, self-contained document for implementing fixes when the reader does not have access to the machine. All critical code snippets and line references are included so fixes can be applied from this document alone.  
**Scope:** Underclassman (grades 9–11) explore flow, micro-assessment, Grade 10 India, exploration persistence, routing/navigation.  
**Repo:** `pathwise-app/` (paths below are relative to `pathwise-app/`).

---

## How to Use This Document (No Machine Access)

1. Open the repo in your environment and locate the files by the paths in **Section 6**.
2. For each **BREAKAGE** in **Section 4**, apply the suggested fix at the given file and line.
3. Use the **Current code snippets** in **Section 3** to find the exact blocks to change (search for the snippet text).
4. After edits, run the **Verification commands** in **Section 7** (or equivalent greps) to confirm.
5. Manually test: Grade 10 India user → `/explore` → "Start Exploring" → complete flow → refresh → still see ExplorationBasedView; "Quick Assessment" → complete → close → see results or clear next step to goals.

---

## 1. Summary of What’s Broken

| # | Issue | Effect |
|---|--------|--------|
| 1 | Grade `"10"` not underclassman | User redirected to `/results` instead of seeing explore page. |
| 2 | Grade `"10"` in assessment modal | Shows Grade 9 assessment instead of Grade 10. |
| 3 | Three different underclassman definitions | Sidebar/Dashboard accept `"10"`; Explore/GoalSettingPage do not. |
| 4 | AuthContext overwrites profile without exploration | After any Supabase profile fetch, `explorationProfile` is lost. |
| 5 | Explore page never re-reads profile | `useMemo(..., [])` so profile/exploration don’t update after save or refetch. |
| 6 | Assessment doesn’t advance main view | Closing results returns to WelcomeView; no ExplorationBasedView. |
| 7 | Search (Start Exploring) lost after refresh | Same as 4+5: exploration not persisted across refetch. |
| 8 | useProfile doesn’t expose explorationProfile | Normalized profile has no exploration field (only `_raw`). |

---

## 2. File & Line Inventory (Current Codebase)

All paths are under `pathwise-app/`.

### 2.1 Grade / underclassman

| File | Lines | Purpose |
|------|-------|---------|
| `src/utils/gradeUtils.ts` | 10, 19–23 | UNDERCLASSMAN_GRADES, isUnderclassman (only '9th','10th','11th') |
| `src/pages/UnderclassmenExplorePage.jsx` | 13, 35–36, 102–103 | checkIsUnderclassman, redirect to /results |
| `src/pages/GoalSettingPage.tsx` | 98, 101 | grade, isUnderclassman (strict '9th'\|'10th'\|'11th') |
| `src/pages/ProfileSetupPageEnhanced.jsx` | 12, 368 | isUnderclassman(profileData.grade) |
| `src/components/layout/Sidebar.jsx` | 14–15 | grade, isUnderclassman = ['9','9th','10','10th','11','11th'].includes(grade) |
| `src/components/layout/BottomTabBar.jsx` | 22–23 | same inline array |
| `src/pages/DashboardPage.jsx` | 41–42 | same inline array |
| `src/services/counselor/ContextAssemblerService.ts` | 64, 82, 103–105, 124 | numeric grade, underclassmanContext |

### 2.2 Exploration profile read/write

| File | Lines | Purpose |
|------|-------|---------|
| `src/pages/UnderclassmenExplorePage.jsx` | 26–30, 40–41, 63–64, 88, 202, 221, 246, 309–313, 341, 349, 369, 417–429 | profile load, explorationProfile, hasExploration, getSchoolsFromExplorationProfile, ExplorationBasedView |
| `src/pages/GoalSettingPage.tsx` | 269–277 | handleSaveGoal exploration branch: save profile with explorationProfile, navigate('/explore') |
| `src/components/goals/InterestExplorationStep.tsx` | 160, 179 | Build ExplorationProfile, onComplete(explorationProfile) |
| `src/contexts/AuthContext.jsx` | 83–116 | profileForStorage (no explorationProfile), StorageHelper.save('profile', profileForStorage) |
| `src/hooks/useProfile.ts` | 56, 198–256, 262–273 | PROFILE_KEY, normalizeFromRaw (no explorationProfile), loadProfile |

### 2.3 Storage & overwrite

| File | Lines | Purpose |
|------|-------|---------|
| `src/utils/storage.js` | 158–176, 190–211 | StorageHelper.save/load use pathwise-${key}; profile save dispatches 'profile-updated' |
| `src/pages/UnderclassmenExplorePage.jsx` | 26 | useMemo(() => StorageHelper.load('profile') \|\| {}, []) |
| `src/contexts/AuthContext.jsx` | 116, 119 | save('profile', profileForStorage), dispatch 'profile-updated' |

### 2.4 Assessment flow

| File | Lines | Purpose |
|------|-------|---------|
| `src/pages/UnderclassmenExplorePage.jsx` | 20, 44–47, 89–98, 106–113, 225–236, 269–282, 284–293 | ASSESSMENT_RESULTS_KEY, load saved result, handleAssessmentComplete, showResults, AssessmentResults, AssessmentModal |
| `src/services/counselor/ContextAssemblerService.ts` | 327–364 | fetchExplorationContext: read underclassmen_assessment_results, map to ExplorationContext |
| `src/pages/DashboardPage.jsx` | 166–167, 314 | same assessment keys |
| `src/components/vid/VidChatWidget.tsx` | 102–103 | same keys |

### 2.5 Redirect & assessment modal grade

| File | Lines | Purpose |
|------|-------|---------|
| `src/pages/UnderclassmenExplorePage.jsx` | 102–103 | if (!isUnderclassman) return <Navigate to="/results" replace /> |
| `src/pages/UnderclassmenExplorePage.jsx` | 650–693 | AssessmentModal: normalizedGrade, gradeNumber, Grade9/10/11Assessment |
| `src/App.jsx` | 159 | Route path="explore" → UnderclassmenExplorePage |

### 2.6 Navigation to /explore

| File | Lines | Purpose |
|------|-------|---------|
| `src/pages/GoalSettingPage.tsx` | 276, 337, 356 | navigate('/explore') after save; handleSkip → /explore |
| `src/pages/DashboardPage.jsx` | 652, 666, 678 | Underclassman CTAs → /explore |
| `src/pages/QuickProfilePage.jsx` | 39, 241–243 | 9th/10th → /explore |
| `src/pages/ProfileSetupPageEnhanced.jsx` | 368–369 | India + underclassman → /explore |

---

## 3. Current Code Snippets (Exact Text to Locate or Replace)

### 3.1 gradeUtils.ts (full file — source of truth)

```typescript
/** Grades considered "underclassmen" for explore/assessment routing */
export const UNDERCLASSMAN_GRADES = ['9th', '10th', '11th'] as const;

export function isUnderclassman(grade: string): boolean {
  return (UNDERCLASSMAN_GRADES as readonly string[]).includes(
    String(grade).toLowerCase()
  );
}
```

**Problem:** `String("10").toLowerCase()` is `"10"`, which is not in `['9th','10th','11th']`, so returns false.

---

### 3.2 UnderclassmenExplorePage.jsx — profile and redirect

```javascript
const profile = useMemo(() => StorageHelper.load('profile') || {}, []);
// ...
const normalizedGrade = String(grade).toLowerCase();
const isUnderclassman = checkIsUnderclassman(normalizedGrade);
// ...
if (!isUnderclassman) {
  return <Navigate to="/results" replace />;
}
```

**Problems:** (1) `profile` never updates (empty deps). (2) If `grade` is `"10"`, isUnderclassman is false → redirect.

---

### 3.3 UnderclassmenExplorePage.jsx — AssessmentModal grade

```javascript
function AssessmentModal({ profile, grade, country, onClose, onComplete }) {
  const normalizedGrade = String(grade).toLowerCase();
  const gradeNumber = normalizedGrade === '10th' ? 10 : normalizedGrade === '11th' ? 11 : 9;
  // ...
  {gradeNumber === 9 && ( <Grade9Assessment ... /> )}
  {gradeNumber === 10 && ( <Grade10Assessment ... /> )}
  {gradeNumber === 11 && ( <Grade11Assessment ... /> )}
}
```

**Problem:** For `grade === "10"`, normalizedGrade is `"10"`, so gradeNumber is 9 → wrong assessment.

---

### 3.4 AuthContext.jsx — profileForStorage (no exploration)

```javascript
const profileForStorage = {
  grade: data.grade || data.grade_level,
  state: data.state,
  residency_country: data.residency_country || 'us',
  residency_region: data.residency_region,
  gpa_range: data.gpa_range,
  test_score_range: data.test_score_range,
  budget: data.budget,
  major: data.major || data.major_interests,
  profile_complete: data.profile_complete ?? data.profile_completed ?? true,
  quick_profile: data.quick_profile ?? true,
  extracurriculars: data.extracurriculars,
  awards: data.awards,
  first_generation: data.first_generation,
  financial_need_level: data.financial_need_level,
  full_name: data.full_name,
  high_school: data.high_school,
  graduation_year: data.graduation_year,
  sat_score: data.sat_score,
  act_score: data.act_score,
  intended_majors: data.intended_majors,
  interests: data.interests,
  test_type: data.test_type,
  family_income: data.family_income,
  demographics: data.demographics,
  location_preference: data.location_preference,
  school_size_preference: data.school_size_preference,
  career_path: data.career_path,
  career_earnings_goal: data.career_earnings_goal,
};
StorageHelper.save('profile', profileForStorage);
```

**Problem:** No `explorationProfile` or `exploration_profile` or `goalSettingComplete`. Any refetch overwrites exploration.

---

### 3.5 GoalSettingPage.tsx — exploration save

```typescript
if (flowMode === 'exploration' && explorationData) {
  const updatedProfile = {
    ...rawProfile,
    explorationProfile: explorationData,
    goalSettingComplete: true
  };
  StorageHelper.save('profile', updatedProfile);
  navigate('/explore');
  return;
}
```

**Note:** This is correct. Exploration is saved here; it is lost when AuthContext later overwrites (see 3.4).

---

### 3.6 useProfile.ts — normalizeFromRaw (no explorationProfile)

```typescript
return {
  fullName: raw.full_name || raw.fullName || raw.name,
  grade: raw.grade,
  // ... other fields ...
  profileComplete: raw.profile_complete || raw.profileComplete,
  quickProfile: raw.quick_profile || raw.quickProfile,
  _raw: raw,
};
```

**Problem:** No `explorationProfile` or `goalSettingComplete` in returned object (only in `_raw`).

---

### 3.7 Sidebar.jsx / DashboardPage.jsx — inconsistent underclassman

```javascript
const grade = String(profile?.grade || '12').toLowerCase();
const isUnderclassman = ['9', '9th', '10', '10th', '11', '11th'].includes(grade);
```

**Note:** This accepts `"10"`. Explore page uses gradeUtils and does not, so behavior is inconsistent.

---

### 3.8 GoalSettingPage.tsx — isUnderclassman

```typescript
const grade = normalizedProfile.grade || '12th';
const isUnderclassman = grade === '9th' || grade === '10th' || grade === '11th';
```

**Problem:** If normalizedProfile.grade is `"10"`, isUnderclassman is false (strict string match).

---

## 4. Breakages and Fixes (Actionable)

### BREAKAGE-1: Grade "10" not underclassman → redirect to /results

- **Where:** `src/utils/gradeUtils.ts` (UNDERCLASSMAN_GRADES, isUnderclassman); `src/pages/UnderclassmenExplorePage.jsx` (36, 102–103).
- **Current behavior:** `isUnderclassman("10")` is false → Navigate to /results.
- **Fix (choose one):**
  - **A)** Add a normalizer in gradeUtils, e.g. `export function normalizeGrade(grade: string): string` that maps `"9"`→`"9th"`, `"10"`→`"10th"`, `"11"`→`"11th"` (and leave other values as-is). In isUnderclassman, use `UNDERCLASSMAN_GRADES.includes(normalizeGrade(grade).toLowerCase())`. In UnderclassmenExplorePage, pass `normalizeGrade(grade)` (or normalized grade) into checkIsUnderclassman.
  - **B)** Extend UNDERCLASSMAN_GRADES to include `'9','10','11'` and keep includes(String(grade).toLowerCase()). Then ensure every consumer (including AssessmentModal) treats `"10"` as grade 10.

---

### BREAKAGE-2: Grade "10" shows Grade 9 assessment

- **Where:** `src/pages/UnderclassmenExplorePage.jsx` lines 651–652 (AssessmentModal).
- **Current:** `gradeNumber = normalizedGrade === '10th' ? 10 : normalizedGrade === '11th' ? 11 : 9`.
- **Fix:** Use the same grade normalization as BREAKAGE-1. For example: normalize `grade` to `"9th"`/`"10th"`/`"11th"` first, then compute gradeNumber from that; or add `normalizedGrade === '10' ? 10 : normalizedGrade === '11' ? 11 : normalizedGrade === '9' ? 9 : ...` so numeric strings map correctly.

---

### BREAKAGE-3: Inconsistent underclassman definition

- **Where:** `src/components/layout/Sidebar.jsx` (15), `src/components/layout/BottomTabBar.jsx` (23), `src/pages/DashboardPage.jsx` (42), `src/pages/GoalSettingPage.tsx` (101).
- **Current:** Sidebar/BottomTabBar/Dashboard use inline `['9','9th','10','10th','11','11th'].includes(grade)`; GoalSettingPage uses `grade === '9th' || grade === '10th' || grade === '11th'`; Explore uses gradeUtils.
- **Fix:** Use the single source of truth. Import `isUnderclassman` (and if you add it, `normalizeGrade`) from `src/utils/gradeUtils.ts`. In Sidebar, BottomTabBar, Dashboard, replace the inline array check with `isUnderclassman(normalizeGrade(grade))` or `isUnderclassman(grade)` once gradeUtils accepts "10" (via BREAKAGE-1). In GoalSettingPage, replace the three-way equality with `isUnderclassman(grade)` (and ensure grade is normalized if it can be "10").

---

### BREAKAGE-4: AuthContext overwrites profile and drops explorationProfile

- **Where:** `src/contexts/AuthContext.jsx` lines 83–116.
- **Current:** profileForStorage has no explorationProfile; save overwrites localStorage.
- **Fix (choose one):**
  - **A)** Before building profileForStorage, load existing profile: `const existing = StorageHelper.load('profile');` and set `profileForStorage.explorationProfile = existing?.explorationProfile ?? data.exploration_profile;` and `profileForStorage.goalSettingComplete = existing?.goalSettingComplete ?? data.goal_setting_complete;` (if Supabase has such columns). Then assign the rest from `data` so DB wins except for these two when already set locally.
  - **B)** Add `exploration_profile` (and optionally goal_setting_complete) to the Supabase `users` table and to the select, then set `profileForStorage.exploration_profile = data.exploration_profile;` (and goalSettingComplete from data) so the cache matches DB.

---

### BREAKAGE-5: Explore page never re-reads profile

- **Where:** `src/pages/UnderclassmenExplorePage.jsx` line 26.
- **Current:** `const profile = useMemo(() => StorageHelper.load('profile') || {}, []);`
- **Fix (choose one):**
  - **A)** Depend on profile-updated: add state `const [profile, setProfile] = useState(() => StorageHelper.load('profile') || {});` and in a useEffect listen for `window.addEventListener('profile-updated', () => setProfile(StorageHelper.load('profile') || {}));` and return removeEventListener. Then use `profile` (and derivation explorationProfile) as now.
  - **B)** Use useProfile() and read exploration from `normalizedProfile._raw?.explorationProfile ?? StorageHelper.load('exploration_profile')` (and merge with _raw for the rest of profile if needed). Then exploration updates when AuthContext/useProfile updates, provided BREAKAGE-4 is fixed so _raw contains exploration.

---

### BREAKAGE-6: Assessment completion doesn’t change main view

- **Where:** `src/pages/UnderclassmenExplorePage.jsx` (hasExploration/hasGoals from explorationProfile and goals only; handleAssessmentComplete only saves assessment and setShowResults(true)).
- **Current:** Closing results leaves hasExploration and hasGoals false → WelcomeView again.
- **Fix (choose one):**
  - **A)** In handleAssessmentComplete, after saving assessment, build a minimal ExplorationProfile from the result (e.g. academicInterests from careerMajor.interests/careerPathways, campusEnvironment/campusSize 'any') and save to profile: `StorageHelper.save('profile', { ...StorageHelper.load('profile'), explorationProfile: minimalExploration });` and dispatch `window.dispatchEvent(new Event('profile-updated'));` so the explore page (if fixed per BREAKAGE-5) shows ExplorationBasedView.
  - **B)** Keep current persistence; add a prominent “Set goals” (or “View action plan”) button in AssessmentResults that navigates to `/goals/new` with state `{ fromAssessment: true, assessmentResult }`. Ensure that path eventually sets exploration or goals so when the user returns to /explore they see ExplorationBasedView or GoalBasedView.

---

### BREAKAGE-7: Search (Start Exploring) lost after refresh

- **Where:** Combination of AuthContext overwrite (4) and explore page not re-reading (5).
- **Fix:** Fix BREAKAGE-4 and optionally BREAKAGE-5. No separate code change needed for 7.

---

### BREAKAGE-8: useProfile doesn’t expose explorationProfile

- **Where:** `src/hooks/useProfile.ts` normalizeFromRaw return object (no explorationProfile).
- **Fix:** Optional. If you want explore page to use useProfile as single source, add to the return object: `explorationProfile: raw.explorationProfile ?? raw.exploration_profile, goalSettingComplete: raw.goalSettingComplete ?? raw.goal_setting_complete`. Add the same to the NormalizedProfile type/interface. Then ensure AuthContext doesn’t strip them (BREAKAGE-4).

---

## 5. Dist vs Current (Deployed Build vs Source)

- **Dist:** `pathwise-app/dist` — build tag in index.html: `v2.31.8-AI-BETA-CTA-20250127`. Minified JS; behavior inferred from bundled code.
- **Current source:** Same version (2.31.8 in package.json). Paths and logic in this document reflect current source.

**Logical comparison:**

- For underclassman/explore/micro-assessment: dist and current source behave the same. gradeUtils in dist only allows '9th'/'10th'/'11th'; UnderclassmenExplorePage redirects when not underclassman; AssessmentModal uses same ternary (so "10" → 9); AuthContext profileForStorage has no exploration in source, so same in dist; explore page uses one-time load of profile.
- Applying the fixes in Section 4 will improve both current and the next dist build (rebuild after fixes).

---

## 6. Critical File Paths (All Under pathwise-app/)

```
src/utils/gradeUtils.ts
src/pages/UnderclassmenExplorePage.jsx
src/pages/GoalSettingPage.tsx
src/contexts/AuthContext.jsx
src/hooks/useProfile.ts
src/components/layout/Sidebar.jsx
src/components/layout/BottomTabBar.jsx
src/pages/DashboardPage.jsx
src/services/counselor/ContextAssemblerService.ts
src/utils/storage.js
src/pages/ProfileSetupPageEnhanced.jsx
src/App.jsx
```

---

## 7. Verification Commands (After Fixes)

Run from `pathwise-app/` (or repo root with path prefix):

```bash
# 1) Single underclassman definition used everywhere
grep -rn "isUnderclassman\|UNDERCLASSMAN_GRADES\|9th.*10th.*11th" src --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx"

# 2) AuthContext includes exploration in profileForStorage or merge
grep -n "profileForStorage\|explorationProfile\|exploration_profile" src/contexts/AuthContext.jsx

# 3) Explore page profile updates (either event listener or useProfile with exploration)
grep -n "StorageHelper.load('profile')\|useMemo.*profile\|profile-updated\|useProfile" src/pages/UnderclassmenExplorePage.jsx

# 4) AssessmentModal uses normalized grade for gradeNumber
grep -n "normalizedGrade\|gradeNumber\|10th \? 10\|normalizeGrade" src/pages/UnderclassmenExplorePage.jsx

# 5) Redirect only when not underclassman (after normalization)
grep -n "Navigate to=.*results\|isUnderclassman" src/pages/UnderclassmenExplorePage.jsx
```

**Manual test:** Grade 10 India profile (grade stored as "10" or "10th") → open /explore → should see WelcomeView or ExplorationBasedView (not redirect to /results). Open Quick Assessment → should see Grade 10 assessment. Complete assessment → close results → should see ExplorationBasedView or clear path to goals. Start Exploring → complete flow → save → refresh page → should still see ExplorationBasedView.

---

## 8. Handoff Checklist

- [ ] **BREAKAGE-1:** Normalize grade so "10" (and "9","11") is treated as underclassman (gradeUtils or caller).
- [ ] **BREAKAGE-2:** AssessmentModal gradeNumber from normalized grade.
- [ ] **BREAKAGE-3:** Single underclassman helper (gradeUtils) used in Sidebar, BottomTabBar, Dashboard, GoalSettingPage.
- [ ] **BREAKAGE-4:** AuthContext preserves explorationProfile (merge from existing storage or from Supabase).
- [ ] **BREAKAGE-5:** UnderclassmenExplorePage profile updates when profile changes (event or useProfile with exploration).
- [ ] **BREAKAGE-6:** After assessment complete, set exploration or provide clear “Set goals” path that leads to ExplorationBasedView/GoalBasedView.
- [ ] **BREAKAGE-7:** Covered by 4 and 5.
- [ ] **BREAKAGE-8:** Optional: add explorationProfile (and goalSettingComplete) to useProfile normalization.
- [ ] Run Section 7 verification commands and manual test.

---

*End of document. All content derived from current codebase state; no machine access required to implement fixes.*
