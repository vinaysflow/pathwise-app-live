# Algorithm Fix Design - First Principles + TDD + Modular

**Date:** November 22, 2025
**Approach:** First Principles → Design → Test → Implement → Validate

---

## Phase 1: First Principles Analysis ✅

### Core Problem Statement
**What are we actually trying to solve?**
> "Given a student profile, show them ALL schools where they could realistically apply, categorized by admission difficulty (reach/match/safety)"

### Current Failure Modes
1. **83% of schools filtered incorrectly** → Students missing valid options
2. **False positives** (Fashion Institute for CS majors) → Wrong recommendations
3. **Missing data treated as irrelevant** → Elite schools excluded
4. **Classification skewed** → No reach/match diversity

### Root Cause (First Principles)
The algorithm has **TWO STAGES**:
1. **Stage 1: Relevance Filter** → Remove schools student wouldn't want
2. **Stage 2: Classification** → Categorize by admission difficulty

**The bug is in Stage 1**: We're using `programFit >= threshold` as relevance filter, but:
- Missing data → programFit = 0
- 0 < 2 (threshold) → Filtered out
- **This is fundamentally wrong**: Missing data ≠ Irrelevant

**Correct approach**:
- **Relevance = "Would student consider this school?"**
- If we don't have data → Default to INCLUDE, not EXCLUDE
- Only exclude if we have POSITIVE EVIDENCE of irrelevance

---

## Phase 2: Modular Design (Separation of Concerns)

### Module 1: Data Quality Handler
**Responsibility**: Handle missing/incomplete school data
**Input**: School object
**Output**: Data quality assessment + defaults

```typescript
interface DataQuality {
  hasStrengths: boolean;
  hasCareerData: boolean;
  hasAdmissionData: boolean;
  confidence: 'high' | 'medium' | 'low';
}

function assessDataQuality(school: School): DataQuality
```

### Module 2: Program Fit Scorer (REVISED)
**Responsibility**: Calculate program fit ONLY when data exists
**Input**: Student profile + School + DataQuality
**Output**: Score + Confidence

```typescript
interface ProgramFitResult {
  score: number;           // 0-20 points
  confidence: 'high' | 'medium' | 'low';
  breakdown: {
    majorMatch: number;    // 0-10 points
    salaryMatch: number;   // 0-10 points
    hasData: boolean;
  };
}

function calculateProgramFit(
  student: StudentProfile,
  school: School,
  dataQuality: DataQuality
): ProgramFitResult
```

### Module 3: Relevance Filter (NEW - CORE FIX)
**Responsibility**: Determine if school is relevant to student
**Philosophy**: **INCLUDE by default, EXCLUDE only with evidence**

```typescript
interface RelevanceResult {
  isRelevant: boolean;
  reason: string;
  confidence: 'high' | 'medium' | 'low';
}

function isSchoolRelevant(
  student: StudentProfile,
  school: School,
  programFit: ProgramFitResult,
  dataQuality: DataQuality
): RelevanceResult
```

**Logic**:
```
IF we have complete data:
  IF programFit >= threshold → INCLUDE (high confidence)
  ELSE → EXCLUDE (high confidence)

ELSE IF we have partial data:
  IF programFit > 0 → INCLUDE (medium confidence)
  ELSE → INCLUDE (low confidence, "might be relevant")

ELSE (no data):
  → INCLUDE (low confidence, "unknown relevance")

ONLY EXCLUDE IF:
  - School type mismatch (e.g., art school for engineering major)
  - Explicit incompatibility (e.g., religious school for student who specified no religious schools)
```

### Module 4: Keyword Matcher (REVISED)
**Responsibility**: Match majors to school strengths with precision
**Input**: Student major + School strengths
**Output**: Match type + confidence

```typescript
type MatchType = 'exact' | 'related' | 'partial' | 'none';

interface KeywordMatch {
  type: MatchType;
  confidence: number;  // 0-1
  matchedStrength?: string;
  reason: string;
}

function matchMajorToStrength(
  major: string,
  strength: string
): KeywordMatch
```

**Rules**:
```
EXACT match:
  - Full word match (not substring)
  - "Computer Science" matches "Computer Science" ✅
  - "Computer Science" does NOT match "Science" ❌
  - "Tech" does NOT match "Technology" ❌

RELATED match:
  - Use FIELD_RELATIONSHIPS mapping
  - "Computer Science" → ["Engineering", "Mathematics", "Information Technology"]

PARTIAL match:
  - Synonym/abbreviation
  - "CS" → "Computer Science"
  - "Econ" → "Economics"

NONE:
  - No semantic relationship
  - "Computer Science" vs "Fashion Technology" → NONE
```

### Module 5: Classification Engine (NO CHANGES NEEDED)
**Responsibility**: Categorize schools by admission difficulty
**Note**: Current logic is correct, just needs better input data

---

## Phase 3: Test-Driven Development (TDD)

### Test Suite Structure

```
tests/
├── unit/
│   ├── dataQuality.test.ts          # Test Module 1
│   ├── programFit.test.ts           # Test Module 2
│   ├── relevanceFilter.test.ts      # Test Module 3 (CRITICAL)
│   ├── keywordMatcher.test.ts       # Test Module 4
│   └── classification.test.ts       # Test Module 5
├── integration/
│   ├── matchingPipeline.test.ts     # Test full flow
│   └── edgeCases.test.ts            # Test edge cases
└── e2e/
    └── realUserProfiles.test.ts     # Test 13 profiles × 24 majors
```

### Key Test Cases (Write BEFORE implementing)

#### Test 1: Missing Data Handling
```typescript
describe('Relevance Filter - Missing Data', () => {
  it('should INCLUDE schools with null strengths', () => {
    const student = { major: 'Computer Science', gpa: 3.5, sat: 1290 };
    const school = { name: 'Stanford', strengths: null, acceptanceRate: 0.04 };

    const result = isSchoolRelevant(student, school, ...);

    expect(result.isRelevant).toBe(true);
    expect(result.confidence).toBe('low');
    expect(result.reason).toContain('missing data');
  });

  it('should NOT filter out 83% of schools', () => {
    const schools = loadAllSchools(); // 998 schools
    const student = { major: 'Computer Science', gpa: 3.5, sat: 1290 };

    const relevant = schools.filter(school =>
      isSchoolRelevant(student, school, ...).isRelevant
    );

    expect(relevant.length).toBeGreaterThan(800); // At least 80% included
  });
});
```

#### Test 2: Keyword Precision
```typescript
describe('Keyword Matcher - Precision', () => {
  it('should NOT match "Tech" to "Fashion Technology"', () => {
    const result = matchMajorToStrength('Computer Science', 'Fashion Technology');

    expect(result.type).toBe('none');
    expect(result.confidence).toBe(0);
  });

  it('should match "Computer Science" to "Computer Science"', () => {
    const result = matchMajorToStrength('Computer Science', 'Computer Science');

    expect(result.type).toBe('exact');
    expect(result.confidence).toBe(1.0);
  });

  it('should match "Computer Science" to "Engineering" as related', () => {
    const result = matchMajorToStrength('Computer Science', 'Engineering');

    expect(result.type).toBe('related');
    expect(result.confidence).toBeGreaterThan(0.5);
  });
});
```

#### Test 3: User Profile Validation
```typescript
describe('E2E - Real User Profile', () => {
  it('should show reach/match/safety for 3.5 GPA, 1290 SAT, CS major', () => {
    const profile = {
      gpa: 3.5,
      sat: 1290,
      major: 'Computer Science',
      state: 'CA'
    };

    const results = runMatchingAlgorithm(profile);

    // Should have ALL three categories
    expect(results.reach.length).toBeGreaterThan(0);
    expect(results.match.length).toBeGreaterThan(0);
    expect(results.safety.length).toBeGreaterThan(0);

    // Reach should include selective schools
    expect(results.reach.some(s => s.name === 'Stanford')).toBe(true);
    expect(results.reach.some(s => s.name === 'UC Berkeley')).toBe(true);

    // Should NOT include Fashion Institute
    const allSchools = [...results.reach, ...results.match, ...results.safety];
    expect(allSchools.some(s => s.name.includes('Fashion Institute'))).toBe(false);
  });
});
```

#### Test 4: Coverage Validation
```typescript
describe('Algorithm Coverage', () => {
  it('should show 80%+ of database for typical student', () => {
    const student = { gpa: 3.5, sat: 1290, major: 'Computer Science' };
    const allSchools = loadAllSchools(); // 998 schools

    const results = runMatchingAlgorithm(student);
    const shownSchools = [...results.reach, ...results.match, ...results.safety];

    const coveragePercent = (shownSchools.length / allSchools.length) * 100;
    expect(coveragePercent).toBeGreaterThan(80);
  });
});
```

---

## Phase 4: Implementation Plan (Module by Module)

### Step 1: Create New Modules (Clean Implementation)
```
src/services/matching/
├── scorers/
│   ├── programFit.ts              # REFACTOR
│   ├── programFit.test.ts         # NEW
│   └── keywordMatcher.ts          # NEW (extracted from programFit)
├── filters/
│   ├── relevanceFilter.ts         # NEW (core fix)
│   ├── relevanceFilter.test.ts    # NEW
│   └── dataQuality.ts             # NEW (helper)
└── __tests__/
    ├── integration/
    │   └── matchingPipeline.test.ts
    └── e2e/
        └── realUserProfiles.test.ts
```

### Step 2: Write Tests First (TDD)
1. Write `dataQuality.test.ts` → Define contract
2. Write `keywordMatcher.test.ts` → Define precision rules
3. Write `relevanceFilter.test.ts` → Define inclusion logic
4. Write `programFit.test.ts` → Validate scoring
5. Write `realUserProfiles.test.ts` → End-to-end validation

### Step 3: Implement Modules (Pass Tests)
1. Implement `dataQuality.ts`
2. Implement `keywordMatcher.ts`
3. Implement `relevanceFilter.ts`
4. Refactor `programFit.ts`
5. Update `ResultsPage.jsx` to use new modules

### Step 4: Integration Testing
1. Test with 13 user profiles
2. Test with 24 majors
3. Test edge cases (missing data, test-optional, etc.)
4. Validate coverage metrics

---

## Phase 5: Acceptance Criteria

### Must Pass Before Deployment:
✅ **Coverage**: 80%+ of schools shown for typical student
✅ **Precision**: Fashion Institute NOT shown for CS majors
✅ **Distribution**: 3.5 GPA / 1290 SAT sees reach/match/safety
✅ **Elite Schools**: Stanford, MIT, Berkeley shown in reach
✅ **No Regressions**: All existing tests still pass
✅ **Performance**: < 500ms to process 1,000 schools

### Metrics to Track:
- Schools shown per user (before: 166, target: 800+)
- False positive rate (before: unknown, target: <5%)
- User satisfaction (qualitative feedback)
- Algorithm confidence distribution

---

## Phase 6: Rollout Strategy

### Week 1: Implementation
- Day 1-2: Write tests
- Day 3-4: Implement modules
- Day 5: Integration testing

### Week 2: Validation
- Day 1-2: Test with 13 profiles × 24 majors
- Day 3: Performance testing
- Day 4: User acceptance testing (5 real users)
- Day 5: Deploy to production

### Monitoring (Post-Deploy):
- Track algorithm coverage per user
- Monitor false positive reports
- Collect user feedback
- A/B test if possible

---

## Risk Mitigation

### Risk 1: Over-inclusion (too many schools)
**Mitigation**: Add pagination, smarter relevance scoring

### Risk 2: Performance degradation
**Mitigation**: Benchmark before/after, optimize if needed

### Risk 3: Edge cases not covered
**Mitigation**: Comprehensive test suite (13 × 24 = 312 scenarios)

### Risk 4: User confusion (more options)
**Mitigation**: Better UI/UX, filtering, explanations

---

## Success Definition

**Before Fix**:
- 166 schools shown (17% coverage)
- No reach schools for typical user
- Fashion Institute shown for CS major
- User complaint: "Where are all the schools?"

**After Fix**:
- 800+ schools shown (80%+ coverage)
- Reach/match/safety distribution
- No false positives
- User feedback: "Wow, so many options!"

---

## Next Steps

1. **Review this design** → Confirm approach is sound
2. **Write tests first** → TDD approach
3. **Implement module by module** → Clean, testable code
4. **Validate rigorously** → 13 profiles × 24 majors
5. **Deploy confidently** → Comprehensive test coverage

Ready to proceed with implementation? Let's start with writing the test suite! 🚀
