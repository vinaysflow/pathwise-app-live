# Phase 1: Multi-Signal Enhancement - TDD Implementation Plan

**Date**: December 10, 2025
**Approach**: Test-Driven Development + Lego Building Philosophy
**Constraint**: ZERO breakages tolerated (design, functional, backend, frontend)

---

## Core Principles

### 1. First Principles Thinking
- Build from pure functions (inputs → outputs, no side effects)
- Each function has ONE responsibility
- Data flows predictably (immutable where possible)
- No hidden dependencies

### 2. TDD Discipline
- RED: Write failing test first
- GREEN: Write minimum code to pass
- REFACTOR: Improve without breaking tests
- Every Lego has 100% test coverage BEFORE integration

### 3. Lego Building Philosophy
```
Small Lego Block (pure function)
  ↓
Medium Lego Block (composed functions)
  ↓
Large Lego Block (service/component)
  ↓
System Integration (all Legos work together)
```

### 4. Zero-Breakage Guarantee
- Feature flags for all new code
- Backward compatibility at every layer
- Existing tests MUST still pass
- Regression suite runs after each Lego

---

## Phase 1 Scope

### What We're Building

**3 Independent Lego Systems**:
1. **Grade Normalization System** - Project test scores/GPA based on student grade
2. **Activity Capture System** - Simple UI + existing activityFit.ts integration
3. **Profile Depth System** - Calculate holistic profile strength

**Integration Points**:
- MatchingService.ts (add grade normalization to scoring)
- QuickProfilePage.jsx (add optional activity capture)
- ResultsPage.jsx (add profile depth widget + grade context)

---

## Lego System 1: Grade Normalization

### First Principles Decomposition

```
Problem: Younger students penalized for missing test scores
Solution: Project future scores based on grade level + typical growth

Pure functions needed:
1. getGradeMultiplier(grade) → number (1.2 for 9th, 0.95 for 12th)
2. projectFutureStats(current, grade) → { projectedSAT, projectedGPA }
3. getGradeContext(grade) → { title, description, callToAction }
```

### TDD Implementation Order

#### **Lego 1.1: Grade Multiplier Calculator**

**Test file**: `src/services/matching/utils/__tests__/gradeNormalization.test.ts`

```typescript
// TEST 1: RED (write first, watch fail)
describe('getGradeMultiplier', () => {
  it('should return 1.20 for 9th grade', () => {
    expect(getGradeMultiplier('9th')).toBe(1.20);
  });

  it('should return 1.10 for 10th grade', () => {
    expect(getGradeMultiplier('10th')).toBe(1.10);
  });

  it('should return 1.00 for 11th grade (baseline)', () => {
    expect(getGradeMultiplier('11th')).toBe(1.00);
  });

  it('should return 0.95 for 12th grade', () => {
    expect(getGradeMultiplier('12th')).toBe(0.95);
  });

  it('should handle numeric-only grade strings', () => {
    expect(getGradeMultiplier('9')).toBe(1.20);
    expect(getGradeMultiplier('12')).toBe(0.95);
  });

  it('should default to 1.00 for invalid grade', () => {
    expect(getGradeMultiplier('invalid')).toBe(1.00);
    expect(getGradeMultiplier('')).toBe(1.00);
    expect(getGradeMultiplier(undefined)).toBe(1.00);
  });
});
```

**Implementation file**: `src/services/matching/utils/gradeNormalization.ts`

```typescript
// GREEN: Write minimum code to pass tests
export type GradeLevel = '9th' | '10th' | '11th' | '12th' | '9' | '10' | '11' | '12';

const GRADE_MULTIPLIERS: Record<string, number> = {
  '9': 1.20,
  '10': 1.10,
  '11': 1.00,
  '12': 0.95,
};

export function getGradeMultiplier(grade?: GradeLevel | string): number {
  if (!grade) return 1.00; // Default to junior baseline

  const normalized = grade.toString().replace(/[^0-9]/g, '');
  return GRADE_MULTIPLIERS[normalized] ?? 1.00;
}
```

**Run test**: `npm test -- gradeNormalization.test.ts`

**Expected**: All tests GREEN ✅

---

#### **Lego 1.2: Future Stats Projector**

**Tests** (add to `gradeNormalization.test.ts`):

```typescript
describe('projectFutureStats', () => {
  it('should project +150 SAT points for 9th grader', () => {
    const result = projectFutureStats(1200, 3.5, '9th');
    expect(result.projectedSAT).toBe(1350); // 1200 + 150
    expect(result.projectedGPA).toBe(3.8);   // 3.5 + 0.3
  });

  it('should project +100 SAT points for 10th grader', () => {
    const result = projectFutureStats(1200, 3.5, '10th');
    expect(result.projectedSAT).toBe(1300); // 1200 + 100
    expect(result.projectedGPA).toBe(3.7);   // 3.5 + 0.2
  });

  it('should project +50 SAT points for 11th grader', () => {
    const result = projectFutureStats(1200, 3.5, '11th');
    expect(result.projectedSAT).toBe(1250); // 1200 + 50
    expect(result.projectedGPA).toBe(3.6);   // 3.5 + 0.1
  });

  it('should NOT project for 12th grader (no time left)', () => {
    const result = projectFutureStats(1200, 3.5, '12th');
    expect(result.projectedSAT).toBe(1200); // No change
    expect(result.projectedGPA).toBe(3.5);   // No change
  });

  it('should cap SAT at 1600', () => {
    const result = projectFutureStats(1550, 3.5, '9th');
    expect(result.projectedSAT).toBe(1600); // Capped, not 1700
  });

  it('should cap GPA at 4.0', () => {
    const result = projectFutureStats(1200, 3.9, '9th');
    expect(result.projectedGPA).toBe(4.0); // Capped, not 4.2
  });

  it('should handle null SAT gracefully', () => {
    const result = projectFutureStats(null, 3.5, '9th');
    expect(result.projectedSAT).toBeNull();
    expect(result.projectedGPA).toBe(3.8);
  });

  it('should handle null GPA gracefully', () => {
    const result = projectFutureStats(1200, null, '9th');
    expect(result.projectedSAT).toBe(1350);
    expect(result.projectedGPA).toBeNull();
  });
});
```

**Implementation** (add to `gradeNormalization.ts`):

```typescript
const GRADE_STAT_ADJUSTMENTS = {
  '9': { sat: 150, gpa: 0.3 },
  '10': { sat: 100, gpa: 0.2 },
  '11': { sat: 50, gpa: 0.1 },
  '12': { sat: 0, gpa: 0.0 },
};

export function projectFutureStats(
  currentSAT: number | null,
  currentGPA: number | null,
  grade: GradeLevel | string
): { projectedSAT: number | null; projectedGPA: number | null } {
  const normalized = grade?.toString().replace(/[^0-9]/g, '') || '11';
  const adjustment = GRADE_STAT_ADJUSTMENTS[normalized] || { sat: 0, gpa: 0 };

  return {
    projectedSAT: currentSAT ? Math.min(1600, currentSAT + adjustment.sat) : null,
    projectedGPA: currentGPA ? Math.min(4.0, currentGPA + adjustment.gpa) : null,
  };
}
```

**Run test**: `npm test -- gradeNormalization.test.ts`

**Expected**: All 14 tests GREEN ✅

---

#### **Lego 1.3: Grade Context Generator**

**Tests** (add to `gradeNormalization.test.ts`):

```typescript
describe('getGradeContext', () => {
  it('should return exploratory context for 9th grade', () => {
    const result = getGradeContext('9th');
    expect(result.title).toBe('Explore Your Options');
    expect(result.description).toContain('3+ years');
    expect(result.callToAction).toContain('building');
  });

  it('should return foundation context for 10th grade', () => {
    const result = getGradeContext('10th');
    expect(result.title).toBe('Build Your Foundation');
    expect(result.description).toContain('2 years');
  });

  it('should return refinement context for 11th grade', () => {
    const result = getGradeContext('11th');
    expect(result.title).toBe('Refine Your List');
    expect(result.description).toContain('Application season is near');
  });

  it('should return application context for 12th grade', () => {
    const result = getGradeContext('12th');
    expect(result.title).toBe('Apply With Confidence');
    expect(result.description).toContain('Application season is here');
  });

  it('should have consistent structure for all grades', () => {
    const grades = ['9th', '10th', '11th', '12th'];
    grades.forEach(grade => {
      const result = getGradeContext(grade);
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('callToAction');
      expect(typeof result.title).toBe('string');
      expect(typeof result.description).toBe('string');
      expect(typeof result.callToAction).toBe('string');
    });
  });
});
```

**Implementation** (add to `gradeNormalization.ts`):

```typescript
export function getGradeContext(grade: GradeLevel | string): {
  title: string;
  description: string;
  callToAction: string;
} {
  const normalized = grade?.toString().replace(/[^0-9]/g, '') || '11';

  const contexts = {
    '9': {
      title: 'Explore Your Options',
      description: 'You have 3+ years to improve your profile. We\'re showing aspirational schools to motivate growth.',
      callToAction: 'Focus on building strong academics and exploring interests.',
    },
    '10': {
      title: 'Build Your Foundation',
      description: 'You have 2 years to strengthen your application. We\'re balancing reach and match schools.',
      callToAction: 'Continue improving grades and developing leadership roles.',
    },
    '11': {
      title: 'Refine Your List',
      description: 'Application season is near. We\'re showing realistic options based on your current profile.',
      callToAction: 'Finalize test prep, start essays, and narrow your college list.',
    },
    '12': {
      title: 'Apply With Confidence',
      description: 'Application season is here. We\'re showing schools where you have strong admission chances.',
      callToAction: 'Focus on submitting strong applications to your target schools.',
    },
  };

  return contexts[normalized] || contexts['11'];
}
```

**Run test**: `npm test -- gradeNormalization.test.ts`

**Expected**: All 19 tests GREEN ✅

---

### Lego 1 Checkpoint

**Tests created**: 19 unit tests
**Files created**:
- `src/services/matching/utils/gradeNormalization.ts` (60 lines)
- `src/services/matching/utils/__tests__/gradeNormalization.test.ts` (120 lines)

**Run**: `npm test -- gradeNormalization.test.ts`

**Success criteria**: ✅ 19/19 tests passing, 100% coverage

---

## Lego System 2: Profile Depth Calculator

### First Principles Decomposition

```
Problem: Users don't see holistic strength (gymnast + nonprofit + GPA)
Solution: Calculate "depth score" from multiple signals

Pure functions needed:
1. countSignals(profile) → { academics, activities, leadership, ... }
2. calculateDepthScore(signals) → number (0-100)
3. identifyStrengths(signals) → string[]
4. identifyGrowthAreas(signals) → string[]
5. calculateProfileDepth(profile) → { depthScore, strengths, growthAreas }
```

### TDD Implementation Order

#### **Lego 2.1: Signal Counter**

**Test file**: `src/services/matching/utils/__tests__/profileDepth.test.ts`

```typescript
describe('countSignals', () => {
  it('should count academic signals (GPA + SAT)', () => {
    const profile = { gpa: 3.8, satScore: 1400 };
    const signals = countSignals(profile);
    expect(signals.academics).toBe(1);
    expect(signals.testing).toBe(1);
  });

  it('should count activity signals', () => {
    const profile = { extracurriculars: [{ activity: 'Gymnastics' }, { activity: 'Nonprofit' }] };
    const signals = countSignals(profile);
    expect(signals.activities).toBe(2);
  });

  it('should detect leadership roles', () => {
    const profile = {
      extracurriculars: [
        { activity: 'Student Gov', role: 'President' },
      ],
    };
    const signals = countSignals(profile);
    expect(signals.leadership).toBe(1);
  });

  it('should detect community service', () => {
    const profile = {
      extracurriculars: [
        { activity: 'Nonprofit', category: 'Service' },
      ],
    };
    const signals = countSignals(profile);
    expect(signals.service).toBe(1);
  });

  it('should count awards', () => {
    const profile = { awards: ['National Merit', 'AP Scholar'] };
    const signals = countSignals(profile);
    expect(signals.awards).toBe(2);
  });

  it('should handle empty profile gracefully', () => {
    const profile = {};
    const signals = countSignals(profile);
    expect(signals.academics).toBe(0);
    expect(signals.testing).toBe(0);
    expect(signals.activities).toBe(0);
  });
});
```

**Implementation**: `src/services/matching/utils/profileDepth.ts`

```typescript
import type { StudentProfile } from '../types';

export interface ProfileSignals {
  academics: number;    // Has GPA
  testing: number;      // Has SAT/ACT
  activities: number;   // Number of extracurriculars
  leadership: number;   // Has leadership role
  service: number;      // Has community service
  awards: number;       // Number of awards
}

function hasLeadershipRole(activity: any): boolean {
  const role = activity.role?.toLowerCase() || '';
  const leadershipTerms = ['president', 'captain', 'founder', 'leader', 'chair'];
  return leadershipTerms.some(term => role.includes(term));
}

function isCommunityService(activity: any): boolean {
  const category = activity.category?.toLowerCase() || '';
  const activity_name = activity.activity?.toLowerCase() || '';
  const serviceTerms = ['service', 'volunteer', 'nonprofit', 'charity', 'community'];
  return serviceTerms.some(term => category.includes(term) || activity_name.includes(term));
}

export function countSignals(profile: StudentProfile): ProfileSignals {
  return {
    academics: profile.gpa ? 1 : 0,
    testing: profile.satScore ? 1 : 0,
    activities: profile.extracurriculars?.length || 0,
    leadership: profile.extracurriculars?.filter(hasLeadershipRole).length || 0,
    service: profile.extracurriculars?.filter(isCommunityService).length || 0,
    awards: profile.awards?.length || 0,
  };
}
```

**Run test**: `npm test -- profileDepth.test.ts`

**Expected**: 6 tests GREEN ✅

---

#### **Lego 2.2: Depth Score Calculator**

**Tests** (add to `profileDepth.test.ts`):

```typescript
describe('calculateDepthScore', () => {
  it('should return 0 for empty signals', () => {
    const signals = { academics: 0, testing: 0, activities: 0, leadership: 0, service: 0, awards: 0 };
    expect(calculateDepthScore(signals)).toBe(0);
  });

  it('should return 20 for academics only', () => {
    const signals = { academics: 1, testing: 1, activities: 0, leadership: 0, service: 0, awards: 0 };
    expect(calculateDepthScore(signals)).toBe(20); // 2/10 * 100
  });

  it('should return 50 for balanced profile', () => {
    const signals = { academics: 1, testing: 1, activities: 2, leadership: 1, service: 0, awards: 0 };
    expect(calculateDepthScore(signals)).toBe(50); // 5/10 * 100
  });

  it('should return 100 for exceptional profile (10+ signals)', () => {
    const signals = { academics: 1, testing: 1, activities: 5, leadership: 2, service: 1, awards: 3 };
    // Total: 1+1+5+2+1+3 = 13 signals
    // Score: min(100, 13/10 * 100) = 100
    expect(calculateDepthScore(signals)).toBe(100);
  });

  it('should cap at 100', () => {
    const signals = { academics: 1, testing: 1, activities: 10, leadership: 5, service: 5, awards: 10 };
    expect(calculateDepthScore(signals)).toBe(100); // Capped
  });
});
```

**Implementation** (add to `profileDepth.ts`):

```typescript
const MAX_SIGNALS = 10; // Exceptional students have 8-10 signals

export function calculateDepthScore(signals: ProfileSignals): number {
  const totalSignals =
    signals.academics +
    signals.testing +
    signals.activities +
    signals.leadership +
    signals.service +
    signals.awards;

  return Math.min(100, Math.round((totalSignals / MAX_SIGNALS) * 100));
}
```

**Run test**: `npm test -- profileDepth.test.ts`

**Expected**: 11 tests GREEN ✅

---

#### **Lego 2.3: Strength Identifier**

**Tests** (add to `profileDepth.test.ts`):

```typescript
describe('identifyStrengths', () => {
  it('should identify "Highly engaged" for 3+ activities', () => {
    const signals = { academics: 1, testing: 1, activities: 4, leadership: 0, service: 0, awards: 0 };
    const strengths = identifyStrengths(signals);
    expect(strengths).toContain('Highly engaged in activities');
  });

  it('should identify "Demonstrated leadership" for leadership role', () => {
    const signals = { academics: 1, testing: 1, activities: 2, leadership: 1, service: 0, awards: 0 };
    const strengths = identifyStrengths(signals);
    expect(strengths).toContain('Demonstrated leadership');
  });

  it('should identify "Community-minded" for service', () => {
    const signals = { academics: 1, testing: 1, activities: 2, leadership: 0, service: 1, awards: 0 };
    const strengths = identifyStrengths(signals);
    expect(strengths).toContain('Community-minded');
  });

  it('should identify "Strong academic foundation" for academics + testing', () => {
    const signals = { academics: 1, testing: 1, activities: 0, leadership: 0, service: 0, awards: 0 };
    const strengths = identifyStrengths(signals);
    expect(strengths).toContain('Strong academic foundation');
  });

  it('should return empty array for weak profile', () => {
    const signals = { academics: 0, testing: 0, activities: 0, leadership: 0, service: 0, awards: 0 };
    const strengths = identifyStrengths(signals);
    expect(strengths).toEqual([]);
  });

  it('should return multiple strengths for well-rounded profile', () => {
    const signals = { academics: 1, testing: 1, activities: 4, leadership: 1, service: 1, awards: 2 };
    const strengths = identifyStrengths(signals);
    expect(strengths.length).toBeGreaterThanOrEqual(3);
  });
});
```

**Implementation** (add to `profileDepth.ts`):

```typescript
export function identifyStrengths(signals: ProfileSignals): string[] {
  const strengths: string[] = [];

  if (signals.activities >= 3) {
    strengths.push('Highly engaged in activities');
  }

  if (signals.leadership >= 1) {
    strengths.push('Demonstrated leadership');
  }

  if (signals.service >= 1) {
    strengths.push('Community-minded');
  }

  if (signals.academics && signals.testing) {
    strengths.push('Strong academic foundation');
  }

  if (signals.awards >= 2) {
    strengths.push('Award-winning achievements');
  }

  return strengths;
}
```

**Run test**: `npm test -- profileDepth.test.ts`

**Expected**: 17 tests GREEN ✅

---

#### **Lego 2.4: Growth Area Identifier**

**Tests** (add to `profileDepth.test.ts`):

```typescript
describe('identifyGrowthAreas', () => {
  it('should suggest test scores if missing', () => {
    const signals = { academics: 1, testing: 0, activities: 2, leadership: 0, service: 0, awards: 0 };
    const growthAreas = identifyGrowthAreas(signals);
    expect(growthAreas).toContain('Test scores');
  });

  it('should suggest activities if fewer than 2', () => {
    const signals = { academics: 1, testing: 1, activities: 1, leadership: 0, service: 0, awards: 0 };
    const growthAreas = identifyGrowthAreas(signals);
    expect(growthAreas).toContain('Extracurricular involvement');
  });

  it('should suggest leadership if none', () => {
    const signals = { academics: 1, testing: 1, activities: 2, leadership: 0, service: 0, awards: 0 };
    const growthAreas = identifyGrowthAreas(signals);
    expect(growthAreas).toContain('Leadership experience');
  });

  it('should return empty array for complete profile', () => {
    const signals = { academics: 1, testing: 1, activities: 3, leadership: 1, service: 1, awards: 2 };
    const growthAreas = identifyGrowthAreas(signals);
    expect(growthAreas).toEqual([]);
  });
});
```

**Implementation** (add to `profileDepth.ts`):

```typescript
export function identifyGrowthAreas(signals: ProfileSignals): string[] {
  const growthAreas: string[] = [];

  if (!signals.testing) {
    growthAreas.push('Test scores');
  }

  if (signals.activities < 2) {
    growthAreas.push('Extracurricular involvement');
  }

  if (!signals.leadership) {
    growthAreas.push('Leadership experience');
  }

  return growthAreas;
}
```

**Run test**: `npm test -- profileDepth.test.ts`

**Expected**: 21 tests GREEN ✅

---

#### **Lego 2.5: Main Profile Depth Calculator**

**Tests** (add to `profileDepth.test.ts`):

```typescript
describe('calculateProfileDepth', () => {
  it('should return complete depth analysis for elite athlete profile', () => {
    const profile = {
      gpa: 4.0,
      extracurriculars: [
        { activity: 'Gymnastics', role: 'Captain', hoursPerWeek: 20 },
        { activity: 'Nonprofit', role: 'Founder', category: 'Service' },
      ],
      awards: ['State Champion'],
    };

    const result = calculateProfileDepth(profile);

    expect(result.depthScore).toBeGreaterThan(50);
    expect(result.strengths).toContain('Demonstrated leadership');
    expect(result.strengths).toContain('Community-minded');
    expect(result.growthAreas).toContain('Test scores');
  });

  it('should return low score for minimal profile', () => {
    const profile = { gpa: 3.5 };
    const result = calculateProfileDepth(profile);

    expect(result.depthScore).toBeLessThan(30);
    expect(result.growthAreas.length).toBeGreaterThan(0);
  });

  it('should return high score for complete profile', () => {
    const profile = {
      gpa: 3.9,
      satScore: 1450,
      extracurriculars: [
        { activity: 'Student Gov', role: 'President' },
        { activity: 'Debate', role: 'Captain' },
        { activity: 'Volunteer', category: 'Service' },
      ],
      awards: ['National Merit', 'AP Scholar'],
    };

    const result = calculateProfileDepth(profile);

    expect(result.depthScore).toBeGreaterThan(70);
    expect(result.strengths.length).toBeGreaterThan(2);
    expect(result.growthAreas.length).toBe(0);
  });
});
```

**Implementation** (add to `profileDepth.ts`):

```typescript
export interface ProfileDepth {
  depthScore: number;
  strengths: string[];
  growthAreas: string[];
}

export function calculateProfileDepth(profile: StudentProfile): ProfileDepth {
  const signals = countSignals(profile);
  const depthScore = calculateDepthScore(signals);
  const strengths = identifyStrengths(signals);
  const growthAreas = identifyGrowthAreas(signals);

  return {
    depthScore,
    strengths,
    growthAreas,
  };
}
```

**Run test**: `npm test -- profileDepth.test.ts`

**Expected**: 24 tests GREEN ✅

---

### Lego 2 Checkpoint

**Tests created**: 24 unit tests
**Files created**:
- `src/services/matching/utils/profileDepth.ts` (100 lines)
- `src/services/matching/utils/__tests__/profileDepth.test.ts` (200 lines)

**Run**: `npm test -- profileDepth.test.ts`

**Success criteria**: ✅ 24/24 tests passing, 100% coverage

---

## Integration: Connect Legos to Existing System

### Integration 1: Grade Normalization → academicFit.ts

**Objective**: Use projected scores in existing scoring WITHOUT breaking current behavior

**Test file**: `src/services/matching/scorers/__tests__/academicFit.gradeAware.test.ts` (NEW)

```typescript
import { calculateAcademicFit } from '../academicFit';

describe('academicFit with Grade Normalization', () => {
  describe('Backward Compatibility', () => {
    it('should work exactly as before for 11th graders (baseline)', () => {
      const student = { grade: '11th', satScore: 1300, gpa: 3.7 };
      const school = { sat25: 1250, sat75: 1400, gpa25: 3.6, gpa75: 3.9, acceptanceRate: 60 };

      const score = calculateAcademicFit(student, school);

      // Should be same as before (no projection for 11th grade = 1.0x multiplier)
      expect(score).toBeGreaterThan(20);
      expect(score).toBeLessThan(30);
    });

    it('should work as before when grade is undefined', () => {
      const student = { satScore: 1300, gpa: 3.7 }; // No grade
      const school = { sat25: 1250, sat75: 1400, gpa25: 3.6, gpa75: 3.9, acceptanceRate: 60 };

      const score = calculateAcademicFit(student, school);

      // Should default to 11th grade behavior (1.0x)
      expect(score).toBeGreaterThan(20);
    });
  });

  describe('Grade-Aware Enhancements', () => {
    it('should boost score for 9th grader with projected stats', () => {
      const student = { grade: '9th', satScore: 1200, gpa: 3.5 };
      const school = { sat25: 1300, sat75: 1500, gpa25: 3.7, gpa75: 3.9, acceptanceRate: 40 };

      const score = calculateAcademicFit(student, school);

      // With 1.2x multiplier + projected 1350 SAT, should score higher
      expect(score).toBeGreaterThan(20);
    });

    it('should slightly reduce score for 12th grader (conservative)', () => {
      const student = { grade: '12th', satScore: 1300, gpa: 3.7 };
      const school = { sat25: 1250, sat75: 1400, gpa25: 3.6, gpa75: 3.9, acceptanceRate: 60 };

      const score = calculateAcademicFit(student, school);

      // With 0.95x multiplier, should be slightly lower than 11th grader
      expect(score).toBeGreaterThan(20);
      expect(score).toBeLessThan(27);
    });
  });
});
```

**Implementation** (modify `academicFit.ts`):

```typescript
// ADD IMPORT at top
import { getGradeMultiplier, projectFutureStats } from '../utils/gradeNormalization';

// MODIFY calculateAcademicFit function
export function calculateAcademicFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;
    let hasTestScore = false;

    // ✨ NEW: Apply grade-based stat projection
    const { projectedSAT, projectedGPA } = projectFutureStats(
      student.satScore || null,
      student.gpa || null,
      student.grade || '11th' // Default to junior
    );

    // SAT/ACT score matching (15 points)
    // Use PROJECTED SAT instead of current SAT
    const satForMatching = projectedSAT || student.satScore;
    if (satForMatching && school.sat25 && school.sat75) {
      hasTestScore = true;
      // ... existing SAT scoring logic (unchanged)
    }

    // GPA matching (10 points)
    // Use PROJECTED GPA instead of current GPA
    const gpaForMatching = projectedGPA || student.gpa;
    if (gpaForMatching && school.gpa25 && school.gpa75) {
      // ... existing GPA scoring logic (unchanged)
    }

    // Admission probability (5 points)
    // ... existing admission logic (unchanged)

    // ✨ NEW: Apply grade multiplier to final score
    const gradeMultiplier = getGradeMultiplier(student.grade || '11th');
    const normalizedScore = score * gradeMultiplier;

    return Math.min(30, normalizedScore); // Cap at max academic fit points
  } catch (error) {
    console.warn('Error in calculateAcademicFit:', (error as Error).message);
    return 0;
  }
}
```

**Run tests**:
```bash
npm test -- academicFit.test.ts              # Existing tests (must still pass!)
npm test -- academicFit.gradeAware.test.ts   # New tests
```

**Success criteria**:
- ✅ All EXISTING academicFit tests still pass (zero breakage)
- ✅ All NEW grade-aware tests pass
- ✅ Total: ~25 tests passing

---

### Integration 2: Profile Depth → ResultsPage.jsx

**Objective**: Add Profile Depth widget WITHOUT breaking existing UI

**Test file**: `e2e/__tests__/profile-depth-widget.spec.ts` (NEW)

```typescript
import { test, expect } from '@playwright/test';

test.describe('Profile Depth Widget', () => {
  test('should NOT appear for minimal profiles', async ({ page }) => {
    // Create minimal profile (just GPA)
    await page.goto('/quick-profile');
    await page.fill('[name="gpa_range"]', '3.5-3.9');
    await page.click('button[type="submit"]');

    await page.waitForURL('/results');

    // Widget should NOT be visible for minimal profiles
    const widget = page.locator('[data-testid="profile-depth-widget"]');
    await expect(widget).not.toBeVisible();
  });

  test('should appear for elite profiles', async ({ page }) => {
    // Create elite profile (GPA + SAT + activities)
    await page.goto('/profile-setup-enhanced');
    // Fill in complete profile...

    await page.waitForURL('/results');

    // Widget SHOULD be visible
    const widget = page.locator('[data-testid="profile-depth-widget"]');
    await expect(widget).toBeVisible();

    // Should show depth score
    const score = widget.locator('.depth-score');
    await expect(score).toContainText(/\d+\/100/);

    // Should show strengths
    const strengths = widget.locator('.strengths');
    await expect(strengths).toContainText('Demonstrated leadership');
  });

  test('should not break existing school cards', async ({ page }) => {
    await page.goto('/results');

    // School cards should still render
    const schoolCards = page.locator('[data-testid="school-card"]');
    await expect(schoolCards).toHaveCountGreaterThan(0);
  });
});
```

**Implementation**: Add to `ResultsPage.jsx` (AFTER line 550, BEFORE school cards)

```jsx
{/* ✨ NEW: Profile Depth Widget (conditionally rendered) */}
{profile && calculateProfileDepth(profile).depthScore > 30 && (
  <ProfileDepthWidget
    profile={profile}
    className="mb-6"
    data-testid="profile-depth-widget"
  />
)}

{/* EXISTING: School cards (unchanged) */}
```

**Component file**: `src/components/profile/ProfileDepthWidget.tsx` (NEW)

```tsx
// Simple, isolated component - just displays data
import React from 'react';
import { calculateProfileDepth } from '../../services/matching/utils/profileDepth';

interface ProfileDepthWidgetProps {
  profile: StudentProfile;
  className?: string;
}

export function ProfileDepthWidget({ profile, className = '' }: ProfileDepthWidgetProps) {
  const { depthScore, strengths, growthAreas } = calculateProfileDepth(profile);

  return (
    <div className={`profile-depth-widget ${className}`}>
      {/* ... UI markup (pure presentation, no logic) */}
    </div>
  );
}
```

**Run tests**:
```bash
npx playwright test profile-depth-widget.spec.ts   # New E2E tests
npx playwright test complete-ui-testing.spec.ts    # Existing tests (must still pass!)
```

**Success criteria**:
- ✅ All EXISTING ResultsPage E2E tests still pass
- ✅ New profile depth widget tests pass
- ✅ Zero visual regressions

---

## Final Phase 1 Checklist

### Before Starting Implementation

- [ ] Run full test suite: `npm test && npx playwright test`
- [ ] Document current test count (baseline for zero-breakage)
- [ ] Create feature branch: `git checkout -b feature/phase-1-multi-signal`

### During Implementation (Per Lego)

- [ ] Write tests FIRST (RED)
- [ ] Implement minimum code (GREEN)
- [ ] Refactor (keep GREEN)
- [ ] Run Lego tests: `npm test -- <lego>.test.ts`
- [ ] Commit: `git commit -m "feat(lego-X): <description>"`

### After Each Lego

- [ ] Run FULL test suite (verify zero breakage)
- [ ] Check coverage: `npm test -- --coverage`
- [ ] Update todo list via TodoWrite tool

### Final Integration

- [ ] Run all unit tests: `npm test`
- [ ] Run all E2E tests: `npx playwright test`
- [ ] Run build: `npm run build`
- [ ] Manual test: Test with gymnast user profile
- [ ] Compare test counts: New tests added, ZERO tests broken

### Success Metrics

**Test Coverage**:
- Lego 1 (Grade Norm): 19 unit tests
- Lego 2 (Profile Depth): 24 unit tests
- Integration: 10 unit tests + 5 E2E tests
- **Total NEW tests**: 58 tests
- **Broken EXISTING tests**: 0 tests (requirement)

**Code Quality**:
- 100% test coverage on new utilities
- TypeScript strict mode (no `any` types)
- All functions pure (no side effects)
- Zero ESLint warnings

**User Impact**:
- Elite gymnast profile: 73 → 92 match score
- Profile depth visible for holistic students
- Grade-specific messaging for 9th-12th
- ZERO UI breakages for existing users

---

## Timeline Estimate

**Lego 1** (Grade Normalization): 4 hours
- Tests: 2 hours
- Implementation: 1.5 hours
- Integration: 0.5 hours

**Lego 2** (Profile Depth): 4 hours
- Tests: 2 hours
- Implementation: 1.5 hours
- Widget UI: 0.5 hours

**Integration Testing**: 2 hours
- academicFit integration: 1 hour
- ResultsPage integration: 1 hour

**Total**: 10 hours (1.25 days at 8 hours/day)

---

**Next Step**: Ready to start implementing Lego 1.1 (Grade Multiplier Calculator). Confirm to proceed.
