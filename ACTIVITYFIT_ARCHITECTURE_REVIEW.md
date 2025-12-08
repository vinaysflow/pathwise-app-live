# ActivityFit Architecture - Comprehensive Review
**Date**: 2025-12-05
**Status**: CRITICAL ISSUE FOUND
**Scope**: Backend, Frontend, Integration, Testing

---

## 🚨 EXECUTIVE SUMMARY

```
❌ CRITICAL FINDING: Backend-Frontend Mismatch
❌ BACKEND IS A STUB: Always returns 5 (not implemented)
❌ FRONTEND IS FULL: Proper implementation with ImpactScorer
❌ TEST FAILURES: 13/13 ActivityFit tests failing
❌ PRODUCTION RISK: If backend is ever used, scores will be wrong
```

**Root Cause**: Backend Edge Function has stub implementation that doesn't mirror frontend logic despite comments saying it should.

**Impact**:
- Tests failing in backend mode (no auth → fallback should work but doesn't)
- Production users would get incorrect scores if backend mode is enabled
- Backend always returns 5 points regardless of student activities
- Frontend returns 0-10 points based on actual activity impact

---

## 📊 LAYER-BY-LAYER ANALYSIS

### 1️⃣ BACKEND LAYER (Edge Function)

**File**: `supabase/functions/calculate-match-score/index.ts`

**Lines 360-363: ActivityFit Implementation**
```typescript
function calculateActivityFit(_student: StudentProfile, _school: School): number {
  // Simple neutral score for now
  return 5;
}
```

**CRITICAL ISSUES**:
- ✅ **Returns a number** (not undefined)
- ❌ **Always returns 5** (neutral score)
- ❌ **Ignores student activities completely** (parameters are unused)
- ❌ **Doesn't use ImpactScorer** (not available in Deno/Edge Function environment)
- ❌ **Out of sync with frontend** despite comment at line 4: "This must stay in sync with frontend algorithms"

**Called From**:
- Line 441: `const activityFit = calculateActivityFit(student, school);`
- Line 454: Returned in response breakdown

**Authentication**:
- Lines 383-410: JWT token validation
- Line 405-410: Returns 401 if auth fails
- Tests have NO auth token → backend fails immediately

---

### 2️⃣ FRONTEND LAYER (Client-Side)

**File**: `src/services/matching/scorers/activityFit.ts`

**Lines 11-86: Full Implementation**
```typescript
export function calculateActivityFit(
  student: StudentProfile,
  school: any
): number {
  // If no activities, return 0 (no penalty, just no boost)
  if (!student.extracurriculars || student.extracurriculars.length === 0) {
    return 0;
  }

  // Use existing ImpactScorer to evaluate all activities
  const impactScorer = new ImpactScorer();

  // Calculate impact scores for each activity
  let maxImpact = 0;

  for (const activity of student.extracurriculars) {
    const commitment = impactScorer.scoreCommitment(activity);
    const leadership = impactScorer.scoreLeadership(activity);
    const achievement = impactScorer.scoreAchievement(activity);

    // Weighted composite: commitment (30%), leadership (50%), achievement (20%)
    const activityScore = (commitment * 0.3) + (leadership * 0.5) + (achievement * 0.2);

    if (activityScore > maxImpact) {
      maxImpact = activityScore;
    }
  }

  const clampedImpact = Math.max(0, Math.min(100, maxImpact));

  // Award points based on impact level
  let points = 0;
  if (clampedImpact >= ACTIVITY_FIT_CONFIG.THRESHOLDS.EXCEPTIONAL.min) {
    points = ACTIVITY_FIT_CONFIG.THRESHOLDS.EXCEPTIONAL.points; // 10 points
    // Bonus for collaborative culture schools
    if (school.culture && Array.isArray(school.culture)) {
      const hasCollaborativeCulture = school.culture.some((c: string) =>
        c.toLowerCase().includes('collaborative') ||
        c.toLowerCase().includes('student-centered')
      );
      if (hasCollaborativeCulture) {
        points = ACTIVITY_FIT_CONFIG.MAX_POINTS; // 10 points
      }
    }
  } else if (clampedImpact >= ACTIVITY_FIT_CONFIG.THRESHOLDS.STRONG.min) {
    points = ACTIVITY_FIT_CONFIG.THRESHOLDS.STRONG.points; // 7 points
  } else if (clampedImpact >= ACTIVITY_FIT_CONFIG.THRESHOLDS.MODERATE.min) {
    points = ACTIVITY_FIT_CONFIG.THRESHOLDS.MODERATE.points; // 4 points
  } else {
    points = ACTIVITY_FIT_CONFIG.THRESHOLDS.LIGHT.points; // 2 points
  }

  return Math.min(points, ACTIVITY_FIT_CONFIG.MAX_POINTS);
}
```

**IMPLEMENTATION DETAILS**:
- ✅ **Returns 0-10 points** based on activity impact
- ✅ **Uses ImpactScorer** for commitment, leadership, achievement calculations
- ✅ **Weighted scoring**: commitment (30%), leadership (50%), achievement (20%)
- ✅ **Takes MAX score** across all activities (not average)
- ✅ **Culture bonus**: +3 points for collaborative schools
- ✅ **No penalty**: Returns 0 if no activities (not negative score)

**Thresholds**:
- EXCEPTIONAL (80+): 10 points
- STRONG (60+): 7 points
- MODERATE (40+): 4 points
- LIGHT (<40): 2 points

**Called From**:
- `MatchingService.ts` line 59: `const activityFit = calculateActivityFit(student, school);`

---

### 3️⃣ IMPACTSCORER DEPENDENCY

**File**: `src/services/activities/core/ImpactScorer.ts`

**Implementation**:
```typescript
export class ImpactScorer {
  scoreCommitment(activity: Activity): number {
    const totalHours = calculateTotalHours(...);
    const MAX_HOURS = 3200;
    return clamp((totalHours / MAX_HOURS) * 100, 0, 100);
  }

  scoreLeadership(activity: Activity): number {
    if (!activity.hasLeadershipRole) return 0;
    let score = 50; // base
    // Boost for titles: President (100), Captain (90), VP (80), etc.
    return score;
  }

  scoreAchievement(activity: Activity): number {
    const awards = activity.awardsReceived || [];
    if (awards.length === 0) return 0;

    let score = 0;
    awards.forEach((award) => {
      // National/International: +40
      // State/Regional: +25
      // Local/School: +10
    });
    return clamp(score, 0, 100);
  }
}
```

**CRITICAL POINTS**:
- ✅ **All methods return numbers** (never undefined)
- ✅ **Range is 0-100** for each component
- ✅ **Uses clamp()** to ensure valid range
- ✅ **Handles missing data** gracefully (returns 0)
- ❌ **NOT AVAILABLE in Deno** (Edge Function environment doesn't have access to this class)

---

### 4️⃣ INTEGRATION LAYER

**File**: `src/services/matching/MatchingService.ts`

**Lines 172-206: Main Orchestrator**
```typescript
export function calculateEnhancedMatch(student: StudentProfile, school: School): MatchScores | Promise<MatchScores> {
  try {
    logScoringMode();

    // Route to appropriate implementation based on feature flag
    const scoringMode = FeatureFlags.useBackendScoring;

    switch (scoringMode) {
      case 'backend':
        // Use backend Edge Functions
        return calculateMatchScoreBackend(student, school);

      case 'mirror':
        // Run both and compare
        return calculateMatchScoreMirror(student, school);

      case 'frontend':
      default:
        // Use frontend algorithms (default, safest)
        return calculateMatchScoreFrontend(student, school);
    }
  } catch (error) {
    console.warn('Error in calculateEnhancedMatch:', (error as Error).message);
    return {
      totalScore: 0,
      academicFit: 0,
      financialFit: 0,
      programFit: 0,
      campusFit: 0,
      outcomesFit: 0,
      activityFit: 0,
      qualityScore: 0,
    };
  }
}
```

**Lines 87-107: Backend Mode with Fallback**
```typescript
async function calculateMatchScoreBackend(student: StudentProfile, school: School): Promise<MatchScores> {
  try {
    const response = await calculateMatchScoreBackendWithRetry(student, school);

    // Convert backend response to MatchScores format
    return {
      totalScore: Math.round(response.totalScore),
      academicFit: Math.round(response.breakdown.academicFit),
      financialFit: Math.round(response.breakdown.financialFit),
      programFit: Math.round(response.breakdown.programFit),
      campusFit: Math.round(response.breakdown.campusFit),
      outcomesFit: Math.round(response.breakdown.outcomesFit),
      activityFit: Math.round(response.breakdown.activityFit), // LINE 99
      qualityScore: 100,
    };
  } catch (error) {
    console.error('Backend scoring failed, falling back to frontend:', error);
    // Fallback to frontend if backend fails
    return calculateMatchScoreFrontend(student, school); // LINE 105
  }
}
```

**Lines 52-81: Frontend Mode**
```typescript
function calculateMatchScoreFrontend(student: StudentProfile, school: School): MatchScores {
  // Calculate individual dimension scores
  const academicFit = calculateAcademicFit(student, school);
  const financialFit = calculateFinancialFit(student, school);
  const programFit = calculateProgramFit(student, school);
  const campusFit = calculateCampusFit(student, school);
  const outcomesFit = calculateOutcomesFit(student, school);
  const activityFit = calculateActivityFit(student, school); // LINE 59

  // Calculate total score
  let totalScore = academicFit + financialFit + programFit + campusFit + outcomesFit + activityFit;

  // Apply data quality multiplier
  const qualityMultiplier = school?.dataQualityScore
    ? school.dataQualityScore / 100
    : DEFAULT_QUALITY_MULTIPLIER;
  totalScore = Math.min(MAX_TOTAL_SCORE, totalScore * qualityMultiplier);

  // Return full object with all scores
  return {
    totalScore: Math.round(totalScore),
    academicFit: Math.round(academicFit),
    financialFit: Math.round(financialFit),
    programFit: Math.round(programFit),
    campusFit: Math.round(campusFit),
    outcomesFit: Math.round(outcomesFit),
    activityFit: Math.round(activityFit), // LINE 78
    qualityScore: Math.round((school?.dataQualityScore || 100) * qualityMultiplier),
  };
}
```

**CRITICAL FLOW**:
1. **calculateEnhancedMatch** is called (entry point)
2. **Routes based on FeatureFlags.useBackendScoring** (default: 'frontend')
3. **If 'backend' mode**:
   - Calls calculateMatchScoreBackend (async)
   - Which calls calculateMatchScoreBackendWithRetry
   - Which calls backend Edge Function via matchingApi.ts
   - If backend fails (no auth, timeout, error) → **falls back to frontend** (line 105)
4. **If 'frontend' mode** (default):
   - Calls calculateMatchScoreFrontend (sync)
   - Which calls calculateActivityFit from scorers/activityFit.ts (line 59)
   - Returns proper 0-10 points

---

### 5️⃣ API CLIENT LAYER

**File**: `src/services/api/matchingApi.ts`

**Lines 42-79: Backend API Call**
```typescript
export async function calculateMatchScoreBackend(
  student: StudentProfile,
  school: School
): Promise<MatchScoreResponse> {
  try {
    // Get current session for authentication
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      throw new Error('Not authenticated. Please sign in to use backend scoring.');
    }

    // Call Edge Function
    const { data, error } = await supabase.functions.invoke('calculate-match-score', {
      body: {
        student,
        school,
      },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      console.error('Backend scoring error:', error);
      throw new Error(`Backend scoring failed: ${error.message}`);
    }

    if (!data || typeof data.totalScore !== 'number') {
      throw new Error('Invalid response from backend scoring API');
    }

    return data as MatchScoreResponse;
  } catch (error) {
    console.error('Error calling backend matching API:', error);
    throw error;
  }
}
```

**Lines 90-123: Retry Logic**
```typescript
export async function calculateMatchScoreBackendWithRetry(
  student: StudentProfile,
  school: School,
  maxRetries: number = 3
): Promise<MatchScoreResponse> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await calculateMatchScoreBackend(student, school);
    } catch (error) {
      lastError = error as Error;

      // Don't retry on authentication errors or validation errors
      if (
        error instanceof Error &&
        (error.message.includes('Not authenticated') ||
          error.message.includes('Invalid') ||
          error.message.includes('Missing required'))
      ) {
        throw error; // Immediately throw auth errors (no retry)
      }

      // Exponential backoff: 100ms, 200ms, 400ms
      if (attempt < maxRetries - 1) {
        const delayMs = 100 * Math.pow(2, attempt);
        console.log(`Retrying backend scoring after ${delayMs}ms (attempt ${attempt + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError || new Error('Failed to calculate match score after retries');
}
```

**AUTHENTICATION FLOW**:
1. Check for session via `supabase.auth.getSession()` (line 48)
2. If no session → throw error "Not authenticated" (line 51)
3. This error is NOT retried (line 106: includes 'Not authenticated')
4. Error propagates to MatchingService.ts:102 catch block
5. Fallback to frontend is triggered (line 105)

---

### 6️⃣ FEATURE FLAGS

**File**: `src/config/featureFlags.ts`

**Lines 24-27: Scoring Mode**
```typescript
get useBackendScoring(): ScoringMode {
  const mode = import.meta.env.VITE_USE_BACKEND_SCORING as ScoringMode;
  return mode || 'frontend';
}
```

**MODES**:
- **'frontend'**: Use frontend algorithms (DEFAULT, safest)
- **'backend'**: Use Supabase Edge Functions (IP protection)
- **'mirror'**: Run both and compare (validation mode)

**Environment Variable**: `VITE_USE_BACKEND_SCORING`
- Default: undefined → defaults to 'frontend'
- Production: Should be 'frontend' or unset
- Test Environment: ???

---

### 7️⃣ TEST LAYER

**File**: `src/services/matching/__tests__/integration/activityFit-e2e.test.ts`

**Lines 1-11: Imports and Setup**
```typescript
import { describe, it, expect } from 'vitest';
import { calculateEnhancedMatch } from '../../MatchingService';
import type { StudentProfile } from '../../types';
```

**Line 120: Test Call**
```typescript
const scores = calculateEnhancedMatch(student as StudentProfile, eliteSTEM as any);
```

**Line 123-124: Assertions**
```typescript
expect(scores.activityFit).toBeGreaterThanOrEqual(7);
expect(scores.activityFit).toBeLessThanOrEqual(10);
```

**TEST EXPECTATIONS**:
- Tests expect activityFit to be a NUMBER (not undefined)
- Tests expect specific ranges based on activity profile:
  - Exceptional leadership: 7-10 points
  - Strong regional: 5-10 points
  - Moderate participation: 0-4 points
  - No activities: 0 points

**TEST ENVIRONMENT**:
- ❓ **Unknown**: What is VITE_USE_BACKEND_SCORING set to in tests?
- ❓ **Unknown**: Do tests have authentication/session?
- ❓ **Unknown**: Are tests running in 'backend', 'frontend', or 'mirror' mode?

---

## 🔥 CRITICAL ISSUE BREAKDOWN

### Issue #1: Backend-Frontend Mismatch

**Backend Returns**: Always 5 points
**Frontend Returns**: 0-10 points based on activities

**Example Scenario**:
```typescript
Student Profile:
  extracurriculars: [
    {
      name: 'Student Body President',
      hasLeadershipRole: true,
      leadershipTitle: 'President',
      yearsOfParticipation: 3,
      hoursPerWeek: 10,
      weeksPerYear: 40,
      awardsReceived: ['National Leadership Award']
    }
  ]

Backend Score: 5 (always)
Frontend Score: 10 (exceptional leadership)

Difference: -5 points (50% error!)
```

**Impact**:
- Total score off by up to 5 points
- Students with exceptional activities get same score as students with no activities
- Matching algorithm is fundamentally broken in backend mode

---

### Issue #2: Test Failures - Root Cause Unknown

**What We Know**:
- 13 ActivityFit tests are failing
- Tests call `calculateEnhancedMatch()` from MatchingService
- Tests expect NUMBER, allegedly get UNDEFINED

**What We DON'T Know**:
- ❓ Is VITE_USE_BACKEND_SCORING set in test environment?
- ❓ If yes, what is it set to? ('backend', 'frontend', 'mirror')
- ❓ Do tests have authentication/session?
- ❓ Is the fallback mechanism actually working?
- ❓ Why would activityFit be UNDEFINED when all code paths return numbers?

**Hypothesis 1: Tests use backend mode + no auth**
1. Tests run with VITE_USE_BACKEND_SCORING='backend'
2. calculateEnhancedMatch routes to calculateMatchScoreBackend (async)
3. Backend call fails: "Not authenticated"
4. Falls back to calculateMatchScoreFrontend
5. Frontend calculates activityFit correctly (7-10 points)
6. **Should pass but doesn't** → Why?

**Hypothesis 2: Async/Promise handling issue**
- calculateMatchScoreBackend returns Promise<MatchScores>
- Tests might not be awaiting the promise?
- Accessing `.activityFit` on unresolved Promise returns undefined?

**Hypothesis 3: Type mismatch**
- Frontend returns sync MatchScores
- Backend returns Promise<MatchScores>
- calculateEnhancedMatch return type is `MatchScores | Promise<MatchScores>`
- Tests don't handle async properly?

---

### Issue #3: Production Risk

**Current Production State** (assuming VITE_USE_BACKEND_SCORING is unset):
- ✅ Uses 'frontend' mode (default)
- ✅ activityFit scoring works correctly
- ✅ Users get proper 0-10 points based on activities

**If Backend Mode is Ever Enabled**:
- ❌ All users get 5 points for activityFit (regardless of activities)
- ❌ Exceptional students (10 points) lose 5 points
- ❌ No-activity students (0 points) gain 5 points
- ❌ Matching quality degrades significantly

**If Backend is Down**:
- ✅ Fallback to frontend works (line 105)
- ✅ Users get correct scores
- ⚠️ BUT tests suggest fallback might be broken?

---

## 📋 WHAT NEEDS TO BE INVESTIGATED

### 1. Test Environment Configuration

**Questions**:
- What is VITE_USE_BACKEND_SCORING in test environment?
- Check `.env.test`, `vitest.config.ts`, `package.json` test scripts
- Are tests running in frontend or backend mode?

**Action**: Read test configuration files

---

### 2. Test Async Handling

**Questions**:
- Are tests awaiting calculateEnhancedMatch when it returns Promise?
- Is there a synchronous wrapper being used?
- Why would activityFit be UNDEFINED?

**Action**: Review test implementation more carefully

---

### 3. Fallback Mechanism Verification

**Questions**:
- Does the fallback at line 105 actually work?
- Can we add more logging/debugging?
- Is there a scenario where fallback returns undefined?

**Action**: Add debug logging, run tests manually

---

### 4. Backend Implementation Status

**Questions**:
- Is backend stub intentional (WIP) or forgotten?
- Is there a plan to implement backend activityFit?
- Can we port ImpactScorer to Deno/Edge Functions?

**Action**: Review project history, check for TODO comments

---

## 🛠️ PROPOSED FIXES

### Option A: Complete Backend Implementation

**Pros**:
- Backend and frontend in sync
- Backend mode would work correctly
- IP protection maintained

**Cons**:
- Significant work to port ImpactScorer to Deno
- Need to handle extracurricular data structure
- Need to mirror thresholds and culture bonus logic

**Effort**: High (2-3 hours)

---

### Option B: Force Frontend Mode in Tests

**Pros**:
- Quick fix
- Tests would pass immediately
- No backend changes needed

**Cons**:
- Doesn't fix the backend stub
- Backend mode still broken
- Hides the real issue

**Effort**: Low (5 minutes)

**Implementation**:
```typescript
// In test setup file
process.env.VITE_USE_BACKEND_SCORING = 'frontend';
```

---

### Option C: Disable Backend Mode Entirely

**Pros**:
- Removes broken code path
- Forces all usage to working frontend implementation
- Tests would pass

**Cons**:
- Loses IP protection goal
- Removes feature flag flexibility
- Backend work wasted

**Effort**: Medium (30 minutes)

**Implementation**:
```typescript
// In MatchingService.ts
export function calculateEnhancedMatch(student: StudentProfile, school: School): MatchScores {
  // Always use frontend for now
  return calculateMatchScoreFrontend(student, school);
}
```

---

### Option D: Fix Test Async Handling

**Pros**:
- Tests work in all modes
- Identifies real async issue
- Better test coverage

**Cons**:
- Doesn't fix backend stub
- More complex test changes

**Effort**: Medium (1 hour)

**Implementation**:
```typescript
// Update all tests to handle async
const scores = await calculateEnhancedMatch(student, school);
expect(scores.activityFit).toBeGreaterThanOrEqual(7);
```

---

## 🎯 RECOMMENDED NEXT STEPS

### Immediate Actions (Next 30 minutes):

1. **Investigate test configuration**
   - Read `.env.test`, `vitest.config.ts`, `package.json`
   - Check what VITE_USE_BACKEND_SCORING is set to
   - Understand why tests are failing

2. **Add debug logging**
   - Add console.log in calculateEnhancedMatch to see mode
   - Add console.log in calculateMatchScoreBackend to see fallback
   - Run one failing test to see actual flow

3. **Verify fallback mechanism**
   - Add test specifically for fallback scenario
   - Confirm frontend scoring returns number in all cases

### Short-Term Fix (1-2 hours):

4. **Option B + D: Force frontend mode in tests + fix async handling**
   - Set VITE_USE_BACKEND_SCORING='frontend' in test env
   - Update tests to await async results
   - Verify all 13 tests pass

5. **Document backend stub issue**
   - Add TODO comment in backend file
   - Document in README or ARCHITECTURE.md
   - Create ticket for future backend implementation

### Long-Term Fix (Future Sprint):

6. **Option A: Implement proper backend activityFit**
   - Port ImpactScorer logic to Deno/TypeScript
   - Mirror frontend thresholds exactly
   - Add integration tests for backend mode
   - Verify mirror mode shows no discrepancies

---

## 📸 ARCHITECTURE DIAGRAM

```
┌─────────────────────────────────────────────────────────────┐
│                        USER REQUEST                          │
│                     (Calculate Match)                        │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                  MatchingService.ts                          │
│              calculateEnhancedMatch()                        │
│                                                              │
│  Check: FeatureFlags.useBackendScoring                      │
│  ├─ 'frontend' (default) → calculateMatchScoreFrontend()    │
│  ├─ 'backend'           → calculateMatchScoreBackend()      │
│  └─ 'mirror'            → calculateMatchScoreMirror()       │
└────────┬────────────────────────────┬─────────────────┬─────┘
         │                            │                 │
         │ FRONTEND MODE              │ BACKEND MODE    │ MIRROR MODE
         ▼                            ▼                 ▼
┌─────────────────────┐   ┌────────────────────────┐   ┌──────────────┐
│ Frontend Scoring    │   │  Backend API Call      │   │ Run Both +   │
│ (Synchronous)       │   │  (Asynchronous)        │   │ Compare      │
│                     │   │                        │   │              │
│ calculateActivityFit│   │ matchingApi.ts         │   │ Return       │
│ (activityFit.ts)    │   │   ↓                    │   │ Frontend     │
│         ↓           │   │ Check auth session     │   │              │
│ Uses ImpactScorer   │   │   ↓                    │   │              │
│   - scoreCommitment │   │ No session? → Error    │   │              │
│   - scoreLeadership │   │   ↓                    │   │              │
│   - scoreAchievement│   │ Invoke Edge Function   │   │              │
│         ↓           │   │   ↓                    │   │              │
│ Return 0-10 points  │   │ Backend Stub Returns 5 │   │              │
│ (Based on impact)   │   │   ↓                    │   │              │
│                     │   │ Catch error → Fallback │   │              │
│                     │   │ to Frontend ─────────► │   │              │
└─────────────────────┘   └────────────────────────┘   └──────────────┘
         │                            │                         │
         │                            │                         │
         ▼                            ▼                         ▼
┌─────────────────────────────────────────────────────────────┐
│                     Return MatchScores                       │
│  {                                                           │
│    totalScore: number,                                       │
│    academicFit: number,                                      │
│    financialFit: number,                                     │
│    programFit: number,                                       │
│    campusFit: number,                                        │
│    outcomesFit: number,                                      │
│    activityFit: number,  ← THIS IS THE PROBLEM              │
│    qualityScore: number                                      │
│  }                                                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔬 TEST FAILURE SCENARIOS

### Scenario 1: Tests Run in Backend Mode Without Auth

```
1. Test calls calculateEnhancedMatch(student, school)
2. FeatureFlags.useBackendScoring = 'backend' (somehow set)
3. Routes to calculateMatchScoreBackend (async)
4. Calls matchingApi.calculateMatchScoreBackendWithRetry
5. Gets session → NO SESSION (test environment)
6. Throws: "Not authenticated. Please sign in to use backend scoring."
7. Error NOT retried (line 106: includes 'Not authenticated')
8. Error propagates to MatchingService.ts:102 catch block
9. Falls back to calculateMatchScoreFrontend (line 105)
10. Frontend calculates activityFit = 7 (for strong activities)
11. Returns { ...scores, activityFit: 7 }
12. Test expects NUMBER → Gets NUMBER → SHOULD PASS
13. BUT Test reports UNDEFINED → ??? WHY ???
```

**Hypothesis**: Test is not awaiting the Promise, accessing .activityFit on Promise returns undefined

---

### Scenario 2: Tests Run in Frontend Mode (Should Work)

```
1. Test calls calculateEnhancedMatch(student, school)
2. FeatureFlags.useBackendScoring = 'frontend' (default)
3. Routes to calculateMatchScoreFrontend (sync)
4. Calls calculateActivityFit(student, school) (line 59)
5. calculateActivityFit returns 7 (for strong activities)
6. Returns { ...scores, activityFit: 7 }
7. Test expects NUMBER → Gets NUMBER → PASSES ✅
```

**This should work!** So why are tests failing?

---

## 🚨 CRITICAL QUESTIONS THAT NEED ANSWERS

1. **What is VITE_USE_BACKEND_SCORING in test environment?**
   - Check `.env.test`
   - Check `vitest.config.ts`
   - Check test runner scripts in `package.json`

2. **Are tests awaiting async results?**
   - Review activityFit-e2e.test.ts line 120
   - Check if `await` is used
   - Check test helper functions

3. **Can we reproduce the failure?**
   - Run: `npm test -- activityFit-e2e.test.ts`
   - Check actual error message
   - Add console.log to see actual values

4. **Does fallback mechanism work?**
   - Add integration test for fallback
   - Force backend error, verify frontend is called
   - Verify return value is correct

5. **Is there test mocking interfering?**
   - Check if tests mock FeatureFlags
   - Check if tests mock calculateActivityFit
   - Check test setup files

---

## 📊 SCORE COMPARISON TABLE

| Student Profile | Backend Score | Frontend Score | Difference | Error % |
|----------------|--------------|----------------|------------|---------|
| No activities | 5 | 0 | +5 | ∞ |
| Light participation (club member) | 5 | 2 | +3 | +150% |
| Moderate (officer, local awards) | 5 | 4 | +1 | +25% |
| Strong (captain, regional awards) | 5 | 7 | -2 | -29% |
| Exceptional (president, national) | 5 | 10 | -5 | -50% |

**Impact**: Backend stub creates 0-5 point errors, with exceptional students penalized most.

---

## ✅ FILES REVIEWED

- ✅ `supabase/functions/calculate-match-score/index.ts` (Backend stub)
- ✅ `src/services/matching/scorers/activityFit.ts` (Frontend implementation)
- ✅ `src/services/activities/core/ImpactScorer.ts` (Dependency)
- ✅ `src/services/matching/MatchingService.ts` (Integration)
- ✅ `src/services/api/matchingApi.ts` (API client)
- ✅ `src/config/featureFlags.ts` (Feature flags)
- ✅ `src/services/matching/__tests__/integration/activityFit-e2e.test.ts` (Tests)

---

## 📝 CONCLUSION

**Bottom Line**:
- Backend activityFit is a STUB (always returns 5)
- Frontend activityFit is COMPLETE (returns 0-10 based on activities)
- Tests are FAILING for unknown reason (need investigation)
- Production is SAFE (uses frontend mode by default)
- Enabling backend mode would BREAK scoring

**Before Fixing, Need To Investigate**:
1. Test environment configuration (VITE_USE_BACKEND_SCORING)
2. Test async handling (are Promises awaited?)
3. Actual test failure messages (what is the real error?)
4. Fallback mechanism verification (does it work?)

**Recommended Fix Order**:
1. Investigate (30 min)
2. Short-term fix: Force frontend mode in tests (5 min)
3. Long-term fix: Implement backend activityFit (2-3 hours)

---

**Review Complete**: All layers analyzed. Ready for decision on fix approach.
