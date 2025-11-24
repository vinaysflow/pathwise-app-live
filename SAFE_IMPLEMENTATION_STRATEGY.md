# Safe Implementation Strategy - Zero Breaking Changes

**Date:** November 22, 2025
**Goal:** Implement algorithm fixes WITHOUT breaking existing functionality
**Approach:** Feature flags + Parallel implementation + Gradual migration

---

## Core Principle: "New Code Alongside Old Code"

**DON'T:**
- ❌ Delete existing code
- ❌ Modify existing functions directly
- ❌ Change exports that other files depend on
- ❌ Deploy untested changes to production

**DO:**
- ✅ Create new modules alongside old code
- ✅ Use feature flags to switch between old/new
- ✅ Run both algorithms in parallel (compare results)
- ✅ Validate extensively before switching
- ✅ Keep rollback option at all times

---

## Implementation Architecture

```
src/services/matching/
├── scorers/
│   ├── programFit.ts              ← KEEP EXISTING (don't modify)
│   ├── programFit.v2.ts           ← NEW (fixed version)
│   └── programFit.test.ts         ← ADD NEW TESTS
├── filters/                       ← NEW DIRECTORY
│   ├── dataQuality.ts             ← NEW MODULE
│   ├── dataQuality.test.ts        ← NEW TESTS
│   ├── keywordMatcher.ts          ← NEW MODULE
│   ├── keywordMatcher.test.ts     ← NEW TESTS
│   ├── relevanceFilter.ts         ← NEW MODULE
│   └── relevanceFilter.test.ts    ← NEW TESTS
├── config/
│   └── featureFlags.ts            ← NEW (feature flag system)
└── __tests__/
    ├── comparison.test.ts         ← NEW (compare old vs new)
    └── integration/
        └── matchingPipeline.test.ts  ← NEW
```

---

## Phase 1: Feature Flag System

### Step 1.1: Create Feature Flag Configuration

**File:** `src/services/matching/config/featureFlags.ts`

```typescript
/**
 * Feature Flags for Matching Algorithm
 *
 * Allows safe rollout of new algorithm without breaking existing functionality
 */

export interface FeatureFlags {
  useNewRelevanceFilter: boolean;
  useNewKeywordMatcher: boolean;
  useNewProgramFitScorer: boolean;
  enableComparisonMode: boolean; // Run both old and new, compare results
  logDifferences: boolean; // Log when old and new produce different results
}

// Default: Use old algorithm (safe)
const DEFAULT_FLAGS: FeatureFlags = {
  useNewRelevanceFilter: false,
  useNewKeywordMatcher: false,
  useNewProgramFitScorer: false,
  enableComparisonMode: false,
  logDifferences: false,
};

// Load from localStorage or environment variables
export function getFeatureFlags(): FeatureFlags {
  try {
    // Check localStorage first (for testing)
    const stored = localStorage.getItem('matching-feature-flags');
    if (stored) {
      return { ...DEFAULT_FLAGS, ...JSON.parse(stored) };
    }

    // Check environment variables (for production)
    const envFlags: Partial<FeatureFlags> = {
      useNewRelevanceFilter: import.meta.env.VITE_USE_NEW_RELEVANCE_FILTER === 'true',
      useNewKeywordMatcher: import.meta.env.VITE_USE_NEW_KEYWORD_MATCHER === 'true',
      useNewProgramFitScorer: import.meta.env.VITE_USE_NEW_PROGRAM_FIT === 'true',
      enableComparisonMode: import.meta.env.VITE_ENABLE_COMPARISON_MODE === 'true',
      logDifferences: import.meta.env.VITE_LOG_DIFFERENCES === 'true',
    };

    return { ...DEFAULT_FLAGS, ...envFlags };
  } catch (error) {
    console.error('Failed to load feature flags:', error);
    return DEFAULT_FLAGS;
  }
}

// Helper for testing: Enable new algorithm in dev/test
export function enableNewAlgorithm() {
  const flags: FeatureFlags = {
    useNewRelevanceFilter: true,
    useNewKeywordMatcher: true,
    useNewProgramFitScorer: true,
    enableComparisonMode: false,
    logDifferences: true,
  };
  localStorage.setItem('matching-feature-flags', JSON.stringify(flags));
  console.log('✅ New algorithm enabled');
}

// Helper for testing: Enable comparison mode
export function enableComparisonMode() {
  const flags = getFeatureFlags();
  flags.enableComparisonMode = true;
  flags.logDifferences = true;
  localStorage.setItem('matching-feature-flags', JSON.stringify(flags));
  console.log('✅ Comparison mode enabled (running old + new in parallel)');
}

// Helper: Disable new algorithm (rollback)
export function disableNewAlgorithm() {
  localStorage.removeItem('matching-feature-flags');
  console.log('✅ Rolled back to old algorithm');
}
```

### Step 1.2: Add Feature Flag Tests

**File:** `src/services/matching/config/featureFlags.test.ts`

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getFeatureFlags, enableNewAlgorithm, disableNewAlgorithm } from './featureFlags';

describe('Feature Flags', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should return default flags when nothing is set', () => {
    const flags = getFeatureFlags();

    expect(flags.useNewRelevanceFilter).toBe(false);
    expect(flags.useNewKeywordMatcher).toBe(false);
    expect(flags.useNewProgramFitScorer).toBe(false);
  });

  it('should enable new algorithm when requested', () => {
    enableNewAlgorithm();
    const flags = getFeatureFlags();

    expect(flags.useNewRelevanceFilter).toBe(true);
    expect(flags.useNewKeywordMatcher).toBe(true);
    expect(flags.useNewProgramFitScorer).toBe(true);
  });

  it('should disable new algorithm when rolled back', () => {
    enableNewAlgorithm();
    disableNewAlgorithm();
    const flags = getFeatureFlags();

    expect(flags.useNewRelevanceFilter).toBe(false);
  });
});
```

---

## Phase 2: Implement New Modules (Without Touching Old Code)

### Step 2.1: Implement New Modules

Create these files **without modifying existing code**:
- `src/services/matching/filters/dataQuality.ts` ✅
- `src/services/matching/filters/keywordMatcher.ts` ✅
- `src/services/matching/filters/relevanceFilter.ts` ✅

### Step 2.2: Create New ProgramFit (v2)

**File:** `src/services/matching/scorers/programFit.v2.ts`

```typescript
/**
 * Program Fit Scorer v2 (Fixed)
 *
 * IMPORTANT: This is the NEW version with bug fixes.
 * The old version (programFit.ts) remains unchanged for safety.
 *
 * Fixes:
 * 1. Handles missing data gracefully (doesn't filter out schools)
 * 2. Precise keyword matching (no Fashion Institute bug)
 * 3. Returns confidence level with score
 */

import type { StudentProfile, School } from '../types';
import { assessDataQuality } from '../filters/dataQuality';
import { matchMajorToStrength } from '../filters/keywordMatcher';
import { FIELD_RELATIONSHIPS } from '../constants';

export interface ProgramFitResultV2 {
  score: number; // 0-20
  confidence: 'high' | 'medium' | 'low';
  hasData: boolean;
  breakdown: {
    majorMatch: number;
    salaryMatch: number;
  };
}

export function calculateProgramFitV2(
  student: StudentProfile,
  school: School
): ProgramFitResultV2 {
  // 1. Assess data quality first
  const dataQuality = assessDataQuality(school);

  let majorScore = 0;
  let salaryScore = 0;

  // 2. Calculate major match (only if data available)
  if (dataQuality.hasStrengths && student.major) {
    const majors = Array.isArray(student.major) ? student.major : [student.major];

    majors.forEach((studentMajor) => {
      const relatedFields = FIELD_RELATIONSHIPS[studentMajor] || [studentMajor];

      school.strengths!.forEach((strength) => {
        const match = matchMajorToStrength(studentMajor, strength, relatedFields);
        majorScore += match.points;
      });
    });

    // Cap at 10 points
    majorScore = Math.min(10, majorScore);
  }

  // 3. Calculate salary match (only if data available)
  if (dataQuality.hasCareerData && student.major) {
    const earningsGoal = student.careerEarningsGoal || 60000;
    const actualSalary = school.careerOutcomes!.medianStartingSalary;

    if (actualSalary && actualSalary > 0) {
      const ratio = actualSalary / earningsGoal;

      if (ratio >= 1.2) {
        salaryScore = 10;
      } else if (ratio >= 1.0) {
        salaryScore = 7;
      } else if (ratio >= 0.8) {
        salaryScore = 4;
      }
    }
  }

  const totalScore = majorScore + salaryScore;

  return {
    score: totalScore,
    confidence: dataQuality.confidence,
    hasData: dataQuality.hasStrengths || dataQuality.hasCareerData,
    breakdown: {
      majorMatch: majorScore,
      salaryMatch: salaryScore,
    },
  };
}
```

---

## Phase 3: Comparison Mode (Run Both Algorithms)

### Step 3.1: Create Comparison Wrapper

**File:** `src/services/matching/scorers/programFitWrapper.ts`

```typescript
/**
 * Program Fit Wrapper - Runs old or new version based on feature flags
 *
 * In comparison mode, runs BOTH and logs differences
 */

import { calculateProgramFit as calculateProgramFitV1 } from './programFit';
import { calculateProgramFitV2, ProgramFitResultV2 } from './programFit.v2';
import { getFeatureFlags } from '../config/featureFlags';
import type { StudentProfile, School } from '../types';

export function calculateProgramFit(
  student: StudentProfile,
  school: School
): number | ProgramFitResultV2 {
  const flags = getFeatureFlags();

  // Comparison mode: Run both, log differences
  if (flags.enableComparisonMode) {
    const oldResult = calculateProgramFitV1(student, school);
    const newResult = calculateProgramFitV2(student, school);

    if (flags.logDifferences && Math.abs(oldResult - newResult.score) > 2) {
      console.log('🔍 Algorithm Difference:', {
        school: school.name,
        old: oldResult,
        new: newResult.score,
        diff: newResult.score - oldResult,
        confidence: newResult.confidence,
      });
    }

    // In comparison mode, return new result but don't affect filtering
    return flags.useNewProgramFitScorer ? newResult : oldResult;
  }

  // Standard mode: Use one or the other
  if (flags.useNewProgramFitScorer) {
    return calculateProgramFitV2(student, school);
  } else {
    return calculateProgramFitV1(student, school);
  }
}
```

---

## Phase 4: Update ResultsPage (Safe Migration)

### Step 4.1: Add Feature-Flagged Logic to ResultsPage

**File:** `src/pages/ResultsPage.jsx` (CAREFUL MODIFICATION)

**Current Code (Lines 324-349):**
```javascript
// DON'T DELETE THIS - Keep it as fallback
const BASE_THRESHOLD = 2;
const FULL_THRESHOLD = 5;

const relevantSchools = scoredSchools.filter(school => {
  const programFit = calculateProgramFit(matchingProfile, school);
  const hasCareerData = school.careerOutcomes?.medianStartingSalary;
  const adaptiveThreshold = hasCareerData ? FULL_THRESHOLD : BASE_THRESHOLD;
  const isRelevant = programFit >= adaptiveThreshold;
  return isRelevant;
});
```

**Add New Code (Feature-Flagged):**
```javascript
import { getFeatureFlags } from '../services/matching/config/featureFlags';
import { calculateProgramFitV2 } from '../services/matching/scorers/programFit.v2';
import { assessDataQuality } from '../services/matching/filters/dataQuality';
import { isSchoolRelevant } from '../services/matching/filters/relevanceFilter';

// ... inside runMatchingAlgorithm function ...

const flags = getFeatureFlags();

const relevantSchools = scoredSchools.filter(school => {
  // OLD ALGORITHM (default - safe)
  if (!flags.useNewRelevanceFilter) {
    const programFit = calculateProgramFit(matchingProfile, school);
    const hasCareerData = school.careerOutcomes?.medianStartingSalary;
    const adaptiveThreshold = hasCareerData ? FULL_THRESHOLD : BASE_THRESHOLD;
    return programFit >= adaptiveThreshold;
  }

  // NEW ALGORITHM (opt-in via feature flag)
  const programFitResult = calculateProgramFitV2(matchingProfile, school);
  const dataQuality = assessDataQuality(school);
  const relevance = isSchoolRelevant(
    matchingProfile,
    school,
    programFitResult,
    dataQuality
  );

  return relevance.shouldShow;
});

console.log(`🎯 Algorithm version: ${flags.useNewRelevanceFilter ? 'NEW ✅' : 'OLD (default)'}`);
console.log(`📊 Schools shown: ${relevantSchools.length} / ${scoredSchools.length}`);
```

---

## Phase 5: Comprehensive Testing Strategy

### Step 5.1: Regression Tests

**File:** `src/services/matching/__tests__/regression.test.ts`

```typescript
/**
 * Regression Tests - Ensure new algorithm doesn't break existing behavior
 */

import { describe, it, expect } from 'vitest';
import { calculateProgramFit as oldVersion } from '../scorers/programFit';
import { calculateProgramFitV2 } from '../scorers/programFit.v2';

describe('Regression Tests - Old vs New', () => {
  it('should produce similar results for school with complete data', () => {
    const student = {
      major: 'Computer Science',
      gpa: 3.5,
      sat: 1290,
    };

    const school = {
      id: 'test',
      name: 'Test University',
      strengths: ['Computer Science', 'Engineering'],
      careerOutcomes: { medianStartingSalary: 75000 },
      acceptanceRate: 0.45,
    };

    const oldResult = oldVersion(student, school);
    const newResult = calculateProgramFitV2(student, school);

    // New score should be within 3 points of old (or higher)
    expect(newResult.score).toBeGreaterThanOrEqual(oldResult - 3);
    expect(newResult.score).toBeLessThanOrEqual(20);
  });

  it('should handle missing data BETTER than old version', () => {
    const student = {
      major: 'Computer Science',
      gpa: 3.5,
      sat: 1290,
    };

    const school = {
      id: 'stanford',
      name: 'Stanford University',
      strengths: null, // Missing data
      acceptanceRate: 0.04,
    };

    const oldResult = oldVersion(student, school);
    const newResult = calculateProgramFitV2(student, school);

    // Old returns 0 (bug)
    expect(oldResult).toBe(0);

    // New should handle gracefully
    expect(newResult.confidence).toBe('low');
    expect(newResult.hasData).toBe(false);
  });
});
```

### Step 5.2: Comparison Tests

**File:** `src/services/matching/__tests__/comparison.test.ts`

```typescript
/**
 * Comparison Tests - Run both algorithms, validate improvements
 */

import { describe, it, expect } from 'vitest';
import { runMatchingAlgorithm } from '../index';
import { enableComparisonMode, disableNewAlgorithm } from '../config/featureFlags';

describe('Old vs New Algorithm Comparison', () => {
  it('should show MORE schools with new algorithm', async () => {
    const student = {
      major: 'Computer Science',
      gpa: 3.5,
      sat: 1290,
    };

    // Load real schools
    const schools = await loadAllSchools(); // 998 schools

    // Test with OLD algorithm
    disableNewAlgorithm();
    const oldResults = runMatchingAlgorithm(student, schools);
    const oldCount = oldResults.reach.length + oldResults.match.length + oldResults.safety.length;

    // Test with NEW algorithm
    enableNewAlgorithm();
    const newResults = runMatchingAlgorithm(student, schools);
    const newCount = newResults.reach.length + newResults.match.length + newResults.safety.length;

    console.log('Comparison:', {
      old: oldCount,
      new: newCount,
      improvement: newCount - oldCount,
      percentIncrease: ((newCount - oldCount) / oldCount) * 100,
    });

    // New should show significantly more schools
    expect(newCount).toBeGreaterThan(oldCount);
    expect(newCount).toBeGreaterThan(oldCount * 2); // At least 2x more
  });
});
```

---

## Phase 6: Rollout Plan (Gradual + Safe)

### Week 1: Development + Testing
```bash
# 1. Implement new modules
npm test  # All tests pass

# 2. Enable new algorithm in dev
localStorage.setItem('matching-feature-flags', JSON.stringify({
  useNewRelevanceFilter: true,
  useNewKeywordMatcher: true,
  useNewProgramFitScorer: true
}));

# 3. Test manually
# Visit /results page, verify schools shown
```

### Week 2: Staging + Validation
```bash
# 1. Deploy to staging with feature flag OFF (default)
# 2. Enable comparison mode for 10% of users
VITE_ENABLE_COMPARISON_MODE=true

# 3. Monitor logs for differences
# 4. Validate no errors/crashes
```

### Week 3: Canary Rollout (5% of users)
```bash
# Enable new algorithm for 5% of users
VITE_USE_NEW_RELEVANCE_FILTER=true  # For 5% of user IDs

# Monitor:
# - Error rates
# - Schools shown per user (should increase)
# - User feedback
```

### Week 4: Full Rollout
```bash
# Enable for 25% → 50% → 100% of users
# Monitor at each step
# Keep rollback option ready
```

---

## Rollback Strategy

### If Something Breaks:

**Option 1: Instant Rollback (Emergency)**
```javascript
// In browser console or admin panel
localStorage.removeItem('matching-feature-flags');
location.reload();
```

**Option 2: Server-Side Rollback**
```bash
# Set environment variable
VITE_USE_NEW_RELEVANCE_FILTER=false

# Redeploy
npm run build
```

**Option 3: Code Rollback**
```bash
# Revert commit
git revert <commit-hash>
git push
```

---

## Safety Checklist

### Before Implementation:
- [ ] Feature flag system implemented
- [ ] All new code in separate files
- [ ] Old code unchanged
- [ ] Tests written (220+)

### Before Deployment:
- [ ] All tests passing (old + new)
- [ ] Regression tests passing
- [ ] Comparison mode tested locally
- [ ] Performance benchmarks met

### Before Enabling New Algorithm:
- [ ] Deployed with feature flag OFF
- [ ] Comparison mode enabled (monitor differences)
- [ ] No errors in logs
- [ ] Validated with 10 real user profiles

### Before Full Rollout:
- [ ] Canary rollout (5%) successful
- [ ] User feedback positive
- [ ] Metrics improved (coverage, distribution)
- [ ] Rollback tested and ready

---

## Success Metrics (Monitored)

### Technical Metrics:
- **Error Rate**: Should remain < 0.1%
- **Performance**: < 500ms per matching run
- **Coverage**: 80%+ schools shown (vs. 17%)

### User Metrics:
- **Feedback**: Positive comments about school selection
- **Engagement**: More schools added to applications
- **Complaints**: No "Fashion Institute for CS major" reports

### Business Metrics:
- **Retention**: 7-day return rate improves
- **Satisfaction**: NPS score improves
- **Trust**: "Finally, honest recommendations"

---

## Final Safety Guarantee

**We will NOT break anything because:**

1. ✅ **Old code remains untouched** - Default behavior unchanged
2. ✅ **Feature flags control rollout** - Can enable/disable instantly
3. ✅ **Parallel implementation** - New modules don't affect old
4. ✅ **Comparison mode** - Validate before switching
5. ✅ **Gradual rollout** - 5% → 25% → 50% → 100%
6. ✅ **Instant rollback** - One click to revert
7. ✅ **Comprehensive tests** - 220+ tests validate behavior
8. ✅ **Monitoring** - Track metrics at every step

---

## Next Steps

1. **Review this strategy** - Confirm approach is sound
2. **Implement feature flags** - Safe foundation first
3. **Implement new modules** - Alongside old code
4. **Test extensively** - All 220+ tests pass
5. **Gradual rollout** - Start with 5% of users
6. **Monitor and iterate** - Adjust based on data

**Ready to proceed with this safe implementation?** 🛡️
