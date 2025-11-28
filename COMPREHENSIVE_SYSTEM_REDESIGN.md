# COMPREHENSIVE SYSTEM REDESIGN PROPOSAL
## Matching, Classification & Scholarship Logic

**Date**: 2025-11-26
**Branch**: feature/scholarship-matching-v2
**Status**: CRITICAL REDESIGN NEEDED

---

## 🚨 EXECUTIVE SUMMARY

After comprehensive audit, the matching system has **fundamental misalignment** between:
1. **What the code expects** (field names, data structure)
2. **What the database provides** (actual fields, coverage %)
3. **How data flows through the system** (transformations, mappings)

### Critical Numbers:
- **26 critical issues** found
- **21 fields used by code DON'T EXIST** in database
- **83% of schools filtered out** due to missing `strengths` field (17% coverage)
- **47% SAT coverage** after inference (vs 80% needed)
- **Transform function exists** but fields still misaligned

### Why Multiple Iterations Failed:
We've been **fixing symptoms** (tweaking filters, adjusting thresholds) instead of **fixing the root cause** (data structure misalignment).

---

## 📊 PART 1: CURRENT STATE ANALYSIS

### 1.1 Database Reality (CA Schools as Sample)

| Field Category | Coverage | Status | Impact |
|---|---|---|---|
| **Basic Info** | 99-100% | ✅ EXCELLENT | None |
| **GPA** (gpa_lower/upper) | 96.6% | ✅ EXCELLENT | Minimal filtering |
| **GPA** (gpa_25/75) | 16.7% real + 35% inferred | ⚠️ MODERATE | 52% combined |
| **SAT** (sat_25th/75th) | 12.3% real + 35% inferred | ⚠️ MODERATE | 47% combined |
| **Acceptance Rate** | 52.2% | ⚠️ MODERATE | 48% filtered out |
| **Strengths/Programs** | 17.2% | ❌ CRITICAL | **83% filtered out** |
| **Tuition** | 64.5% | ⚠️ MODERATE | 35% missing |
| **School Type** | 0% | ❌ BROKEN | Using `type` instead |

### 1.2 Code vs Database Mismatch

**Fields Code Uses That DON'T EXIST:**
```
academicFit.ts:
  - school.sat25 → DOESN'T EXIST (should be sat_25th or use hybrid)
  - school.sat75 → DOESN'T EXIST (should be sat_75th or use hybrid)
  - school.gpa25 → DOESN'T EXIST (should be gpa_25)
  - school.gpa75 → DOESN'T EXIST (should be gpa_75)
  - school.ar → DOESN'T EXIST (should be acceptance_rate)
  - school.acceptanceRate → DOESN'T EXIST (should be acceptance_rate)

financialFit.ts:
  - school.averageNetPriceByIncome → DOESN'T EXIST (should be average_net_price_by_income)
  - school.tuitionInState → DOESN'T EXIST (should be tuition_in_state)
  - school.tuitionOutState → DOESN'T EXIST (should be tuition_out_of_state)
  - school.stateCode → DOESN'T EXIST (should be state_code)

campusFit.ts:
  - school.studentFacultyRatio → DOESN'T EXIST (should be student_faculty_ratio)

outcomesFit.ts:
  - school.fourYearGraduationRate → DOESN'T EXIST (should be four_year_graduation_rate)
```

**WHY THIS IS HAPPENING:**
The `transformToSchool()` function in SchoolService.ts **IS** creating these hybrid fields (lines 23-134), BUT the transform ISN'T being applied correctly OR there are still missing mappings.

### 1.3 Current Data Flow (BROKEN)

```
┌─────────────┐
│  Database   │  Field: acceptance_rate, sat_25th, tuition_in_state
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│ transformToSchool() │  CREATES: acceptanceRate, sat25, tuitionInState
└──────┬──────────────┘  BUT ALSO: acceptance_rate, sat_25th, tuition_in_state
       │                (HYBRID naming for backwards compatibility)
       ▼
┌─────────────┐
│ School obj  │  Has BOTH camelCase AND snake_case versions
└──────┬──────┘
       │
       ├────────────┬───────────────┬─────────────┐
       ▼            ▼               ▼             ▼
┌─────────────┐ ┌──────────┐ ┌────────────┐ ┌──────────┐
│ academicFit │ │programFit│ │financialFit│ │ campusFit│
│ Uses: sat25 │ │Uses:     │ │Uses:       │ │Uses:     │
│       gpa25 │ │strengths │ │tuitionInState│studentFacultyRatio
│       ar    │ │ (17%)    │ │stateCode   │ │ (BROKEN) │
│ (BROKEN)    │ │ (BROKEN) │ │ (BROKEN)   │ └──────────┘
└─────────────┘ └──────────┘ └────────────┘

❌ Result: Each scorer uses DIFFERENT field names
❌ Result: transformToSchool() creates hybrid names but scorers don't use them
❌ Result: 83% of schools filtered out due to missing strengths
```

---

## 🔍 PART 2: ROOT CAUSE ANALYSIS

### 2.1 Why Transform Function Isn't Working

Looking at `transformToSchool()` (lines 23-134 in SchoolService.ts):

```typescript
// Line 55-56: HYBRID naming
acceptanceRate: row.acceptance_rate ? row.acceptance_rate * 100 : null, // Traditional scorers (percentage)
acceptance_rate: row.acceptance_rate, // ✅ V2 scorers (decimal)

// Line 59-62: HYBRID naming
gpa25: row.gpa_25 ?? null,
gpa75: row.gpa_75 ?? null,
gpa_25th: row.gpa_25 ?? null, // ✅ V2 scorers
gpa_75th: row.gpa_75 ?? null, // ✅ V2 scorers
```

**The Problem:**
The transform IS creating hybrid fields, but scorers are using the WRONG field names!

Example:
- Transform creates: `sat25` (from sat_25th or sat_lower)
- academicFit.ts uses: `school.sat25` ✅
- BUT ALSO needs: `school.sat_25th` for V2 scorers
- Database has: `sat_25th` (12.3% coverage)
- ALSO has: `sat_25th_inferred` (35% coverage)

**The transform needs to:**
1. Prefer inferred data when real data missing
2. Create ALL variants (camelCase, snake_case, short names)
3. Handle null/undefined gracefully

### 2.2 The Strengths/Programs Crisis

**Current State:**
- Database field: `strengths` (JSONB array)
- Coverage: 35/203 CA schools (17.2%)
- ALSO has: `programs` field (17.2% coverage - likely same schools)
- Code checks: `if (school.strengths && school.strengths.length > 0)`
- Result: **168/203 schools filtered out immediately**

**Why This Happens:**
```javascript
// ResultsPage.jsx line 453-473
const programFit = calculateProgramFit(matchingProfile, school);
const isRelevant = programFit >= adaptiveThreshold; // 2-5 points

// calculateProgramFit returns 0 if no strengths
if (!school.strengths || school.strengths.length === 0) {
  return 0; // ❌ FILTERS OUT SCHOOL
}
```

**The Fix Options:**
1. **Option A**: Make strengths optional (don't filter if missing)
2. **Option B**: Infer strengths from school name/type
3. **Option C**: Use `programs` field as fallback
4. **Option D**: Scrape strengths data for all schools
5. **Option E**: Remove program fit from filtering, use only for scoring

### 2.3 Classification Logic Issues

Current classification uses:
- Student GPA vs school GPA range (96.6% coverage ✅)
- Student SAT vs school SAT range (47% coverage ⚠️)
- Acceptance rate (52.2% coverage ⚠️)

**Problem**: Schools without SAT data or acceptance rate can't be properly classified.

**Current Code** (classifySchool.ts):
```typescript
// If missing data, uses national benchmarks
// BUT this creates inconsistent classifications
```

---

## 🎯 PART 3: REDESIGN PROPOSAL

### 3.1 Data Layer Redesign

#### Proposal: Smart Data Aggregation

**Create a new unified data access layer:**

```typescript
// NEW: src/services/data/SmartDataAggregator.ts

interface SchoolData {
  // Academic (prioritize real > inferred > national benchmark)
  satRange: { lower: number, upper: number, confidence: number };
  gpaRange: { lower: number, upper: number, confidence: number };
  acceptanceRate: { value: number, confidence: number };

  // Programs (prioritize strengths > programs > inferred from name)
  offeredPrograms: string[]; // Aggregated from multiple sources
  programConfidence: number;

  // Financial (prioritize income-based > flat tuition)
  getNetPrice(familyIncome: number): number;

  // Metadata
  dataQuality: number; // 0-100 score
}

class SmartDataAggregator {
  static getSchoolData(dbRow: any): SchoolData {
    return {
      satRange: this.getSATRange(dbRow),  // Combines real + inferred + benchmarks
      gpaRange: this.getGPARange(dbRow),  // Combines real + inferred + benchmarks
      acceptanceRate: this.getAcceptanceRate(dbRow),
      offeredPrograms: this.getPrograms(dbRow), // strengths || programs || inferred
      getNetPrice: (income) => this.calculateNetPrice(dbRow, income),
      dataQuality: this.calculateDataQuality(dbRow)
    };
  }

  // Combines real data, inferred data, and national benchmarks
  private static getSATRange(dbRow: any) {
    // Priority 1: Real data
    if (dbRow.sat_25th && dbRow.sat_75th) {
      return {
        lower: dbRow.sat_25th,
        upper: dbRow.sat_75th,
        confidence: 100
      };
    }

    // Priority 2: Inferred data
    if (dbRow.sat_25th_inferred && dbRow.sat_75th_inferred) {
      return {
        lower: dbRow.sat_25th_inferred,
        upper: dbRow.sat_75th_inferred,
        confidence: dbRow.inference_confidence || 70
      };
    }

    // Priority 3: National benchmarks (based on acceptance rate)
    if (dbRow.acceptance_rate) {
      const benchmark = this.getNationalBenchmark(dbRow.acceptance_rate);
      return {
        lower: benchmark.sat_25th,
        upper: benchmark.sat_75th,
        confidence: 30
      };
    }

    // Priority 4: Default conservative estimate
    return {
      lower: 1000,
      upper: 1200,
      confidence: 10
    };
  }

  private static getPrograms(dbRow: any): string[] {
    // Priority 1: strengths field
    if (dbRow.strengths && dbRow.strengths.length > 0) {
      return dbRow.strengths;
    }

    // Priority 2: programs field
    if (dbRow.programs && dbRow.programs.length > 0) {
      return dbRow.programs;
    }

    // Priority 3: Infer from school name
    const inferred = this.inferProgramsFromName(dbRow.name, dbRow.type);
    if (inferred.length > 0) {
      return inferred;
    }

    // Priority 4: General liberal arts
    return ['Liberal Arts', 'General Studies'];
  }

  private static inferProgramsFromName(name: string, type: string): string[] {
    const nameLower = name.toLowerCase();
    const programs: string[] = [];

    if (/tech|polytechnic|institute of technology/i.test(nameLower)) {
      programs.push('Engineering', 'Computer Science', 'Technology');
    }
    if (/art|design|music|conservatory/i.test(nameLower)) {
      programs.push('Visual & Performing Arts', 'Design', 'Music');
    }
    if (/business|commerce/i.test(nameLower)) {
      programs.push('Business', 'Economics', 'Management');
    }
    if (/medical|health|nursing/i.test(nameLower)) {
      programs.push('Health Sciences', 'Nursing', 'Medicine');
    }
    if (/law/i.test(nameLower)) {
      programs.push('Law', 'Legal Studies', 'Political Science');
    }
    if (/agriculture|ag college/i.test(nameLower)) {
      programs.push('Agriculture', 'Environmental Science');
    }

    // Seminary/Religious
    if (/seminary|theological|divinity|bible|christian college/i.test(nameLower)) {
      programs.push('Theology', 'Religious Studies', 'Ministry');
    }

    return programs;
  }
}
```

### 3.2 Matching Logic Redesign

#### Proposal: Two-Phase Matching

**Phase 1: Relevance Filtering** (BEFORE scoring)
```typescript
// Filter schools by hard requirements
function filterRelevantSchools(schools: School[], student: StudentProfile): School[] {
  return schools.filter(school => {
    // 1. Seminary filter (if not religious major)
    if (!isSchoolRelevantForMajor(school, student.major)) {
      return false;
    }

    // 2. Test-optional filter (if no test scores)
    if (!student.satScore && !student.actScore && !school.testOptional) {
      // School requires tests but student has none - may still include with low score
    }

    // 3. Basic data quality (must have SOME admission data)
    const hasAdmissionData = school.satRange.confidence > 10 || school.gpaRange.confidence > 50;
    if (!hasAdmissionData) {
      return false; // Too little data to match
    }

    return true; // Include in matching
  });
}
```

**Phase 2: Scoring** (with graceful degradation)
```typescript
function calculateMatchScore(student: StudentProfile, school: School): MatchScore {
  const data = SmartDataAggregator.getSchoolData(school);

  // Each dimension returns score + confidence
  const academic = calculateAcademicFitV2(student, data);    // 0-30 pts, confidence %
  const program = calculateProgramFitV2(student, data);      // 0-20 pts, confidence %
  const financial = calculateFinancialFitV2(student, data);  // 0-20 pts, confidence %
  const campus = calculateCampusFitV2(student, data);        // 0-15 pts, confidence %
  const outcomes = calculateOutcomesFitV2(student, data);    // 0-10 pts, confidence %
  const activity = calculateActivityFitV2(student, data);    // 0-5 pts, confidence %

  // Weighted total based on confidence
  const totalScore = (
    academic.score * (academic.confidence / 100) +
    program.score * (program.confidence / 100) +
    financial.score * (financial.confidence / 100) +
    campus.score * (campus.confidence / 100) +
    outcomes.score * (outcomes.confidence / 100) +
    activity.score * (activity.confidence / 100)
  );

  // Overall confidence (weighted average)
  const overallConfidence = (
    academic.confidence * 0.30 +
    program.confidence * 0.20 +
    financial.confidence * 0.20 +
    campus.confidence * 0.15 +
    outcomes.confidence * 0.10 +
    activity.confidence * 0.05
  );

  return {
    totalScore: Math.round(totalScore),
    confidence: Math.round(overallConfidence),
    breakdown: { academic, program, financial, campus, outcomes, activity },
    dataQuality: data.dataQuality
  };
}
```

**Key Changes:**
1. **No hard filtering by programFit** - include schools even without strengths data
2. **Confidence-weighted scoring** - schools with better data get more accurate scores
3. **Graceful degradation** - use benchmarks when real data missing
4. **Transparent data quality** - show user confidence level

### 3.3 Classification Redesign

#### Proposal: Probability-Based Classification

```typescript
function classifySchoolV2(student: StudentProfile, school: School): Classification {
  const data = SmartDataAggregator.getSchoolData(school);

  // Calculate admission probability
  const gpaFit = calculateGPAFit(student.gpa, data.gpaRange);
  const satFit = calculateSATFit(student.satScore, data.satRange);
  const acceptanceBase = data.acceptanceRate.value;

  // Weighted probability
  const admissionProbability =
    acceptanceBase * gpaFit * satFit * data.acceptanceRate.confidence / 100;

  // Classify based on probability
  let category: string;
  if (admissionProbability > 0.70) category = 'safety';
  else if (admissionProbability > 0.45) category = 'match';
  else if (admissionProbability > 0.25) category = 'target';
  else category = 'reach';

  return {
    category,
    probability: admissionProbability,
    confidence: data.acceptanceRate.confidence,
    explanation: generateExplanation(student, data, admissionProbability)
  };
}
```

### 3.4 Scholarship Matching Redesign

**Current Status**: Scholarship matching seems well-designed (3-tier system, eligibility checks).

**Proposed Changes**: Minimal
- Ensure scholarship matching uses same StudentProfile format
- Add scholarship relevance to school matching (show schools with good scholarship opportunities)
- Cross-reference: "Students at [School X] typically receive [Y scholarships]"

---

## 🛠️ PART 4: IMPLEMENTATION PLAN

### Phase 1: Foundation (Week 1)
1. ✅ Create `SmartDataAggregator.ts`
2. ✅ Implement data priority logic (real > inferred > benchmark)
3. ✅ Add program inference from school names
4. ✅ Create comprehensive test suite for aggregator
5. ✅ Verify 100% of schools now have usable data

### Phase 2: Matching Refactor (Week 2)
1. ✅ Update all scorers to use `SmartDataAggregator`
2. ✅ Remove hard programFit filtering
3. ✅ Add confidence-weighted scoring
4. ✅ Update transformToSchool() to use aggregator
5. ✅ Test with CA schools (should show 180+ schools instead of 35)

### Phase 3: Classification Refactor (Week 2)
1. ✅ Implement probability-based classification
2. ✅ Add confidence levels to reach/match/safety
3. ✅ Generate explanations for each classification
4. ✅ Test edge cases (missing data, extreme profiles)

### Phase 4: UI Integration (Week 3)
1. ✅ Update ResultsPage to show data quality indicators
2. ✅ Add confidence badges ("High Confidence Match", "Estimated")
3. ✅ Show data sources in school cards
4. ✅ Add filter for "High Confidence Only"
5. ✅ Update scholarship integration

### Phase 5: Testing & Validation (Week 3-4)
1. ✅ End-to-end test with real user profiles
2. ✅ Verify seminary filtering works
3. ✅ Verify state-aware matching works
4. ✅ Performance testing (should be faster with smart filtering)
5. ✅ User acceptance testing

---

## 📈 PART 5: EXPECTED OUTCOMES

### Before Redesign:
- 203 CA schools → **35 schools** shown (83% filtered out)
- Field name mismatches cause scoring errors
- Missing data causes schools to be excluded
- Inconsistent classifications
- User confusion ("Why so few schools?")

### After Redesign:
- 203 CA schools → **150-180 schools** shown (reasonable filtering)
- All schools have usable data (real, inferred, or benchmark)
- Confidence levels shown to user ("High/Medium/Low confidence match")
- Consistent classifications with explanations
- User sees MORE schools with BETTER filtering

### Data Quality Impact:
| Metric | Before | After | Improvement |
|---|---|---|---|
| Schools with SAT data | 47% | **100%** | ✅ +113% |
| Schools with GPA data | 97% | **100%** | ✅ +3% |
| Schools with program data | 17% | **100%** | ✅ +488% |
| Schools filtered out | 83% | **20-30%** | ✅ +176% |
| Match confidence | Unknown | **Shown** | ✅ Transparent |

---

## 🎓 PART 6: LESSONS LEARNED

### What Went Wrong:
1. **Coded without checking data** - Built matching logic before understanding data coverage
2. **Assumed complete data** - Expected all schools to have strengths, SAT, etc.
3. **Hard filtering too aggressive** - Filtered out 83% of schools
4. **Field name inconsistency** - Database snake_case vs code camelCase
5. **No graceful degradation** - Missing data = excluded school

### What We Should Have Done:
1. **Data audit FIRST** - Understand what data exists before coding
2. **Design for missing data** - Build system that works with incomplete data
3. **Soft filtering + confidence** - Include schools with low confidence scores
4. **Unified data layer** - Single point of truth for data access
5. **Test with real data** - Not just happy path testing

### Going Forward:
1. ✅ **Always audit data coverage before coding new features**
2. ✅ **Design for the data we HAVE, not the data we WANT**
3. ✅ **Build graceful degradation into all logic**
4. ✅ **Use confidence scores to communicate data quality to users**
5. ✅ **Test with edge cases (missing data, incomplete profiles)**

---

## 🚀 NEXT STEPS

### Immediate (This Week):
1. Review this proposal with team
2. Get approval for redesign approach
3. Create `SmartDataAggregator.ts` (Phase 1)
4. Write comprehensive tests

### Short-term (Next 2 Weeks):
1. Refactor matching logic
2. Refactor classification logic
3. Update UI to show confidence levels

### Long-term (Month 2):
1. Collect user feedback on new system
2. Fine-tune confidence thresholds
3. Add more data sources (scraping, APIs)
4. ML-based program inference

---

## ❓ QUESTIONS FOR DISCUSSION

1. **Confidence Thresholds**: What minimum confidence level should we show to users? (e.g., hide schools with <20% confidence?)

2. **Program Inference**: Should we invest in scraping program data, or is name-based inference good enough?

3. **Data Enrichment**: Should we prioritize populating `strengths` field, or rely on inference?

4. **User Communication**: How do we explain confidence levels without confusing users? ("Estimated match" vs "High confidence match"?)

5. **Filtering Philosophy**: Should we show MORE schools with confidence levels, or FEWER schools with high confidence?

---

**Recommendation**: Implement Phase 1 (SmartDataAggregator) immediately. This is the foundation that fixes all downstream issues.

Once aggregator is in place, refactor matching + classification in parallel (can be done by different devs).

UI updates come last, after logic is solid.

**Timeline**: 3-4 weeks to full implementation and testing.

**Risk**: Medium - Significant refactor but well-scoped with clear interfaces.

**Benefit**: HIGH - Fixes root cause, makes system resilient to missing data, improves user experience dramatically.

---

END OF PROPOSAL
