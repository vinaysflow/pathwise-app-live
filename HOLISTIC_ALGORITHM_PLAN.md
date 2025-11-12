# Holistic Admissions Algorithm - TDD Implementation Plan

**Date**: 2025-11-11
**Goal**: Build complete holistic admissions prediction system
**Approach**: Test-Driven Development (TDD) + Real Data

---

## ✅ COMPLETED: Data Source Investigation

### Finding #1: College Scorecard API = REAL Data Source
- **Source**: U.S. Department of Education College Scorecard API
- **Coverage**: 3,000+ accredited institutions
- **Data Quality**: Government-verified, updated annually
- **Successfully fetched**: 159 schools (59 reach, 50 match, 50 safety)

### Finding #2: Current Algorithm Coverage
**What's Working:**
- ✅ Academic Fit (30 pts) - SAT/GPA percentile matching
- ✅ Financial Fit (25 pts) - Affordability + debt-to-earnings
- ✅ Program Fit (20 pts) - Major matching + career outcomes
- ✅ Campus Fit (15 pts) - Size, class size, first-gen support
- ✅ Outcomes Fit (10 pts) - Graduation rate + ROI

**Total**: 100 points, captures ~35% of real admissions factors

**What's Missing (65% of real admissions):**
- ❌ Essays (20-25% of decision)
- ❌ Extracurriculars (15-20% of decision)
- ❌ Letters of Recommendation (10-15% of decision)
- ❌ Course Rigor / AP classes
- ❌ Demonstrated Interest
- ❌ Holistic "hooks" (legacy, athletic, URM)

### Finding #3: Existing Infrastructure
**Already Built (847 lines of code):**
- `ActivityTracker.ts` - Tracks ECAs with depth scoring
- `ImpactScorer.ts` - Scores leadership, commitment, achievement
- `EssayAnalyzer.ts` - NLP-based essay analysis
- `EssayManager.ts` - Essay tracking system

**Status**: All exist but **NOT integrated into matching algorithm**

---

## 🎯 PHASE 1: Load Real School Data (IN PROGRESS)

### Task 1.1: Fix Database Schema Mismatch ✅ IDENTIFIED
**Issue**: Supabase uses `act25` but script sends `act_25` (underscore)

**Solution Options:**
1. Update database schema to match API (add `act_25` column)
2. Transform data to match existing schema (`act25` without underscore)
3. Create migration to unify naming convention

**Recommended**: Option 2 - Transform in script to match existing schema

**Files to Modify:**
- `scripts/loadSchoolsToSupabase.cjs` (line 172-173)
  - Change: `act_25:` → `act25:`
  - Change: `act_75:` → `act75:`
  - Change: `sat_25:` → `sat25:`
  - Change: `sat_75:` → `sat75:`
  - Change: All snake_case → camelCase for database compatibility

### Task 1.2: Verify Data Quality
**Once loaded, verify:**
- Harvard acceptance rate = 3.4% (not 50%)
- Stanford SAT range = 1470-1570 (not 1100-1300)
- MIT acceptance rate = 3.2% (not 50%)
- Public universities have in-state tuition < out-of-state

**Expected Result**: 159 real schools with accurate acceptance rates

---

## 🎯 PHASE 2: Integrate Existing ECA Infrastructure (4-6 hours)

### Why This First?
1. **Infrastructure exists** - 847 lines already built
2. **Biggest impact** - ECAs = 15-20% of real admissions
3. **Quick win** - Just needs integration, not new code
4. **TDD-friendly** - Can write tests against existing scorers

### Task 2.1: Write TDD Tests for ECA Impact Scoring (1 hour)

**File**: `src/services/matching/__tests__/unit/activityFit.test.ts` (NEW)

**Test Cases:**
```typescript
describe('Activity Fit Scorer', () => {
  it('should return 0 points if student has no activities', () => {
    const student = { /* no extracurriculars */ };
    const school = { /* any school */ };
    expect(calculateActivityFit(student, school)).toBe(0);
  });

  it('should award 10 points for high-impact ECAs (80+ score)', () => {
    const student = {
      extracurriculars: [
        { name: 'Student Body President', role: 'President', years: 3, hours: 10, leadership: true },
        { name: 'Math Team Captain', role: 'Captain', years: 4, hours: 8, leadership: true },
      ]
    };
    const school = { culture: ['collaborative', 'student-centered'] };
    expect(calculateActivityFit(student, school)).toBe(10);
  });

  it('should award 7 points for moderate ECAs (60-80 score)', () => {
    const student = {
      extracurriculars: [
        { name: 'Debate Club', role: 'Member', years: 2, hours: 5 },
        { name: 'Volunteer', role: 'Volunteer', years: 1, hours: 3 },
      ]
    };
    expect(calculateActivityFit(student, school)).toBe(7);
  });

  it('should award 4 points for light ECAs (40-60 score)', () => {
    const student = {
      extracurriculars: [
        { name: 'Club member', role: 'Member', years: 1, hours: 2 },
      ]
    };
    expect(calculateActivityFit(student, school)).toBe(4);
  });

  it('should award 2 points for minimal ECAs (< 40 score)', () => {
    const student = {
      extracurriculars: [
        { name: 'One-time event', role: 'Participant', years: 0, hours: 1 },
      ]
    };
    expect(calculateActivityFit(student, school)).toBe(2);
  });

  it('should not penalize students without ECAs', () => {
    const studentNoECAs = { };
    const studentWithECAs = { extracurriculars: [/*...*/] };

    // Both should still get base scores from other dimensions
    const scoreNoECAs = calculateEnhancedMatch(studentNoECAs, school).totalScore;
    const scoreWithECAs = calculateEnhancedMatch(studentWithECAs, school).totalScore;

    expect(scoreWithECAs).toBeGreaterThan(scoreNoECAs);
    expect(scoreNoECAs).toBeGreaterThan(0); // Not penalized, just not boosted
  });
});
```

### Task 2.2: Implement Activity Fit Scorer (2 hours)

**File**: `src/services/matching/scorers/activityFit.ts` (NEW)

```typescript
import { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import { ImpactScorer } from '../../activities/ImpactScorer';

export const ACTIVITY_FIT_CONFIG = {
  MAX_POINTS: 10,
  THRESHOLDS: {
    EXCEPTIONAL: { min: 80, points: 10 }, // National/state leadership
    STRONG: { min: 60, points: 7 },       // Regional impact
    MODERATE: { min: 40, points: 4 },     // School-level involvement
    LIGHT: { min: 0, points: 2 },         // Some participation
  },
};

/**
 * Calculate activity/extracurricular fit score
 *
 * Uses existing ImpactScorer infrastructure to evaluate:
 * - Leadership depth
 * - Commitment (years + hours)
 * - Achievement level
 *
 * @returns 0-10 points
 */
export function calculateActivityFit(
  student: StudentProfile,
  school: School
): number {
  // If no activities, return 0 (no penalty, just no boost)
  if (!student.extracurriculars || student.extracurriculars.length === 0) {
    return 0;
  }

  // Use existing ImpactScorer to evaluate activities
  const impactScore = ImpactScorer.scoreStudent(student.extracurriculars);

  // Award points based on impact level
  if (impactScore >= ACTIVITY_FIT_CONFIG.THRESHOLDS.EXCEPTIONAL.min) {
    // Bonus for collaborative schools
    if (school.culture?.includes('collaborative') || school.culture?.includes('student-centered')) {
      return ACTIVITY_FIT_CONFIG.MAX_POINTS;
    }
    return ACTIVITY_FIT_CONFIG.THRESHOLDS.EXCEPTIONAL.points;
  }

  if (impactScore >= ACTIVITY_FIT_CONFIG.THRESHOLDS.STRONG.min) {
    return ACTIVITY_FIT_CONFIG.THRESHOLDS.STRONG.points;
  }

  if (impactScore >= ACTIVITY_FIT_CONFIG.THRESHOLDS.MODERATE.min) {
    return ACTIVITY_FIT_CONFIG.THRESHOLDS.MODERATE.points;
  }

  return ACTIVITY_FIT_CONFIG.THRESHOLDS.LIGHT.points;
}
```

### Task 2.3: Integrate into Main Matching Algorithm (1 hour)

**File**: `src/services/matching/MatchingService.ts`

**Changes:**
1. Import activity scorer (line ~8):
```typescript
import { calculateActivityFit } from './scorers/activityFit';
```

2. Add to scoring calculation (line ~80):
```typescript
const academicFit = calculateAcademicFit(student, school);     // 30 pts
const financialFit = calculateFinancialFit(student, school);   // 25 pts
const programFit = calculateProgramFit(student, school);       // 20 pts
const campusFit = calculateCampusFit(student, school);         // 15 pts
const outcomesFit = calculateOutcomesFit(student, school);     // 10 pts
const activityFit = calculateActivityFit(student, school);     // 10 pts NEW!

let totalScore = academicFit + financialFit + programFit +
                 campusFit + outcomesFit + activityFit;

// Cap at 100 (was 100, now up to 110)
totalScore = Math.min(100, totalScore);
```

3. Update return type to include activityFit in breakdown

### Task 2.4: Update Tests (1 hour)
- Update `MatchingService.test.ts` to include activity fit
- Verify total score still caps at 100
- Test that students without ECAs aren't penalized

---

## 🎯 PHASE 3: Add Course Rigor Bonus (2-3 hours)

### Task 3.1: Write TDD Tests for Course Rigor (30 min)

**File**: `src/services/matching/__tests__/unit/courseRigorBoost.test.ts` (NEW)

**Test Cases:**
```typescript
describe('Course Rigor Boost', () => {
  it('should boost GPA for students with many AP/IB courses', () => {
    const student = {
      gpa: 3.7,
      apCourses: 8,
      weightedGpa: 4.2
    };
    const school = { gpa25: 3.5, gpa75: 3.9 };

    const score = calculateAcademicFit(student, school);
    // Should treat as higher GPA due to rigor
    expect(score).toBeGreaterThan(calculateAcademicFit({ gpa: 3.7 }, school));
  });

  it('should not penalize students with no AP data', () => {
    const student = { gpa: 3.7 }; // No AP data
    const school = { gpa25: 3.5, gpa75: 3.9 };

    // Should still score based on GPA
    expect(calculateAcademicFit(student, school)).toBeGreaterThan(0);
  });
});
```

### Task 3.2: Implement Course Rigor Logic (1.5 hours)
- Add `apCourses`, `ibCourses`, `weightedGpa` to StudentProfile type
- Add rigor multiplier to Academic Fit scorer
- Formula: If `apCourses >= 5`, boost GPA by 0.1-0.2 in calculations

### Task 3.3: Update Profile Collection Form (1 hour)
- Add optional field: "How many AP/IB courses have you taken?"
- Store in profile
- Update ProfileSetupPage tests

---

## 🎯 PHASE 4: Essay Quality Integration (6-8 hours)

### Task 4.1: Write TDD Tests for Essay Scoring (1 hour)
### Task 4.2: Implement Essay Fit Scorer (3 hours)
- Use existing EssayAnalyzer
- Convert quality score (0-100) to points (0-20)
- Weight by: authenticity (40%), insight (40%), structure (20%)

### Task 4.3: Integrate into Matching (1 hour)
### Task 4.4: Test & Validate (1 hour)

---

## 🎯 PHASE 5: Holistic Profile Strength (4-5 hours)

### Task 5.1: Create Composite Holistic Score
Combine:
- Activity Fit (10 pts)
- Essay Quality (20 pts)
- Course Rigor Boost (implicit in academic fit)

### Task 5.2: Adjust Admission Probability
- If holistic score > 80: Boost admission probability by 1.3×
- If holistic score > 60: Boost by 1.15×
- Else: No boost (stats-only prediction)

---

## 🎯 PHASE 6: Validation & Calibration (2-3 hours)

### Task 6.1: Create Validation Framework
- Test against known outcomes (if available)
- Compare predictions to Naviance data (if accessible)
- Adjust thresholds based on feedback

### Task 6.2: Add Confidence Scores
- High confidence: Stats + holistic factors present
- Medium confidence: Stats only
- Low confidence: Elite schools (<10% acceptance)

### Task 6.3: Add Transparency
- Show which factors were considered
- Show which factors were missing
- Explain confidence level

---

## 📊 TOTAL TIMELINE ESTIMATE

| Phase | Tasks | Time | Priority |
|-------|-------|------|----------|
| **1. Real Data** | Fix schema, load, verify | 2h | 🔴 CRITICAL |
| **2. ECA Integration** | Tests + implementation | 4-6h | 🔴 HIGH |
| **3. Course Rigor** | Tests + implementation | 2-3h | 🟡 MEDIUM |
| **4. Essay Quality** | Tests + implementation | 6-8h | 🟡 MEDIUM |
| **5. Holistic Composite** | Combine + adjust | 4-5h | 🟢 LOW |
| **6. Validation** | Test + calibrate | 2-3h | 🟢 LOW |
| **TOTAL** | **All phases** | **20-27 hours** | **~1 week** |

---

## 🎯 SUCCESS METRICS

### Before (Current State):
- Algorithm captures: 35% of admissions factors
- Missing: ECAs, essays, LORs, course rigor
- Infrastructure: 847 lines unused
- Accuracy: ⭐⭐☆☆☆ at elite schools, ⭐⭐⭐⭐☆ at safety schools

### After (Target State):
- Algorithm captures: 70-75% of admissions factors
- Includes: ECAs (15-20%), essays (20%), course rigor (implicit)
- Infrastructure: Fully utilized
- Accuracy: ⭐⭐⭐⭐☆ at elite schools, ⭐⭐⭐⭐⭐ at safety schools

---

## 🚀 IMMEDIATE NEXT STEPS

1. **Fix database schema mismatch** (30 min)
   - Update `loadSchoolsToSupabase.cjs`
   - Change snake_case → camelCase
   - Re-run script

2. **Verify data quality** (15 min)
   - Check Harvard = 3.4% acceptance
   - Check SAT ranges are real
   - Confirm 159 schools loaded

3. **Start Phase 2: ECA Integration** (4-6 hours)
   - Write TDD tests first
   - Implement activity fit scorer
   - Integrate into main algorithm
   - Run full test suite

**Current Status**: Phase 1 in progress (95% complete)
**Next Task**: Fix schema mismatch and load 159 real schools
**Blocker**: None - ready to proceed

---

**END OF PLAN**
