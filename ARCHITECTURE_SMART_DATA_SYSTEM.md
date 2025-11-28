# Smart Data System Architecture
**Version**: 1.0
**Created**: 2025-01-26
**Purpose**: Modular, scalable data aggregation with zero regression

---

## 🎯 Design Principles

1. **Zero Regression**: Existing code continues to work unchanged
2. **Modularity**: Each component is independent and testable
3. **Scalability**: Easy to add new data sources (user reports, ML, APIs)
4. **Confidence Tracking**: Every data point has confidence score
5. **Graceful Degradation**: Never exclude schools due to missing data

---

## 📊 System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    USER FACING LAYER                         │
│  ResultsPage.jsx, MatchingService.ts, Scorers               │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              SMART DATA AGGREGATOR (NEW)                     │
│  Unified API for all school data with confidence tracking    │
│  • getAcademicData()    • getProgramData()                  │
│  • getFinancialData()   • getOutcomesData()                 │
│  • getOverallConfidence()                                   │
└────────┬─────────────┬──────────────┬─────────────┬─────────┘
         │             │              │             │
         ▼             ▼              ▼             ▼
┌──────────────┐ ┌─────────────┐ ┌──────────┐ ┌──────────────┐
│  Program     │ │ Confidence  │ │  Data    │ │  National    │
│  Inference   │ │ Calculator  │ │Extractors│ │  Benchmarks  │
│  Engine      │ │             │ │ (exist)  │ │  (exist)     │
└──────────────┘ └─────────────┘ └──────────┘ └──────────────┘
         │             │              │             │
         └─────────────┴──────────────┴─────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    DATA SOURCES (Priority Order)             │
│  1. Real Database Fields (95% confidence)                    │
│  2. Inferred Data (70% confidence)                          │
│  3. User-Reported Data (80% confidence) [FUTURE]            │
│  4. ML Predictions (60% confidence) [FUTURE]                │
│  5. National Benchmarks (35% confidence)                    │
│  6. Conservative Defaults (20% confidence)                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🧩 Component 1: SmartDataAggregator

**Location**: `src/services/data/SmartDataAggregator.ts`

**Purpose**: Centralized data access with 5-tier fallback system

**Public API**:

```typescript
export class SmartDataAggregator {
  /**
   * Get academic admission data with confidence
   * Priority: real > inferred > acceptance-rate-baseline > benchmark > default
   */
  static getAcademicData(school: School, student?: StudentProfile): AcademicData {
    sat25: number | null;
    sat75: number | null;
    gpa25: number | null;
    gpa75: number | null;
    acceptanceRate: number | null;
    confidence: number; // 0-100
    source: DataSource;
    sourceDetails: string; // Human-readable explanation
  }

  /**
   * Get program/major data with inference
   * Priority: real > user-reported > inferred > default
   */
  static getProgramData(school: School): ProgramData {
    programs: string[]; // Normalized program names
    confidence: number;
    source: DataSource;
    inferenceMethod?: string; // "name-pattern" | "school-type" | "user-reported"
  }

  /**
   * Get financial data with income-bracket awareness
   * Priority: income-bracket > avg-net-price > tuition
   */
  static getFinancialData(school: School, income?: number, homeState?: string): FinancialData {
    netPrice: number;
    tuitionInState: number | null;
    tuitionOutState: number | null;
    confidence: number;
    source: DataSource;
    isResidencyAware: boolean; // Did we apply in-state pricing?
  }

  /**
   * Get outcomes data (graduation, earnings, ROI)
   * Priority: real > national-benchmarks
   */
  static getOutcomesData(school: School): OutcomesData {
    graduationRate: number | null;
    retentionRate: number | null;
    medianEarnings: number | null;
    confidence: number;
    source: DataSource;
  }

  /**
   * Get overall data quality confidence for school
   * Weighted average of all dimensions
   */
  static getOverallConfidence(school: School, dimensions: string[]): number {
    // Returns 0-100 score
  }
}
```

**Key Features**:
- ✅ All methods are STATIC (no instantiation needed)
- ✅ Each method tries ALL field name variants (sat25, sat_25th, satLower)
- ✅ Returns confidence score + source for transparency
- ✅ Never returns undefined (always has fallback)
- ✅ Student context optional (for better inference)

**Data Flow Example**:

```typescript
// BEFORE (direct field access - fragile)
const sat25 = school.sat25; // undefined for 50% of schools
if (!sat25) return 0; // ❌ School filtered out

// AFTER (SmartDataAggregator - robust)
const { sat25, confidence, source } = SmartDataAggregator.getAcademicData(school);
// sat25 is NEVER null (has fallback chain)
// confidence tells us how reliable it is
// source tells us where it came from
```

---

## 🧩 Component 2: ProgramInferenceEngine

**Location**: `src/services/matching/utils/programInference.ts`

**Purpose**: Infer likely academic programs from school name, type, and characteristics

**Public API**:

```typescript
export class ProgramInferenceEngine {
  /**
   * Infer programs from school name
   *
   * Examples:
   * - "Massachusetts Institute of Technology" → ["Engineering", "Computer Science", "Physics"]
   * - "Juilliard School" → ["Music", "Performing Arts", "Dance"]
   * - "Fashion Institute of Technology" → ["Fashion Design", "Art & Design"]
   */
  static inferFromName(schoolName: string): string[] {
    // Returns 1-5 likely programs
  }

  /**
   * Infer programs from school type and characteristics
   *
   * Uses:
   * - School category (seminary, art, music, technical)
   * - Religious affiliation
   * - School type (public/private)
   * - Location patterns (urban tech hubs → CS, rural → agriculture)
   */
  static inferFromCharacteristics(school: School): string[] {
    // Returns broad program categories
  }

  /**
   * Get confidence score for inference
   *
   * High confidence (70-90): Clear name signals (MIT, Stanford, Berklee)
   * Medium confidence (40-70): Generic universities, some signals
   * Low confidence (20-40): No clear signals, using defaults
   */
  static getInferenceConfidence(schoolName: string, programs: string[]): number {
    // Returns 0-100
  }

  /**
   * Normalize program names to standard taxonomy
   *
   * Handles variations:
   * - "Comp Sci" / "CS" / "Computer Science" → "Computer Science"
   * - "Bio" / "Biology" / "Biological Sciences" → "Biology"
   */
  static normalizePrograms(programs: string[]): string[] {
    // Returns standardized names
  }
}
```

**Inference Patterns**:

```typescript
// Pattern Database (extensible)
const INFERENCE_RULES = {
  // Exact name matches (95% confidence)
  exact: {
    'Massachusetts Institute of Technology': ['Engineering', 'Computer Science', 'Physics', 'Mathematics'],
    'Juilliard': ['Music', 'Performing Arts', 'Dance', 'Drama'],
    'Parsons School of Design': ['Fashion Design', 'Art & Design', 'Architecture'],
    // ... 100+ top schools
  },

  // Name patterns (70% confidence)
  patterns: [
    { regex: /institute of technology|polytechnic/i, programs: ['Engineering', 'Computer Science'] },
    { regex: /conservatory|music college/i, programs: ['Music', 'Performing Arts'] },
    { regex: /art institute|school of art/i, programs: ['Art & Design', 'Visual Arts'] },
    { regex: /seminary|theological/i, programs: ['Theology', 'Religious Studies'] },
    { regex: /culinary/i, programs: ['Culinary Arts', 'Hospitality'] },
    // ... 50+ patterns
  ],

  // Location signals (50% confidence)
  location: {
    'Silicon Valley': ['Computer Science', 'Engineering', 'Business'],
    'NYC': ['Business', 'Finance', 'Arts', 'Media'],
    'Boston': ['Healthcare', 'Biotechnology', 'Education'],
    // ... 20+ regions
  },

  // School type defaults (40% confidence)
  defaults: {
    'public': ['Liberal Arts', 'Business', 'Education', 'Agriculture'],
    'private': ['Liberal Arts', 'Business', 'Sciences'],
    'for-profit': ['Business', 'Healthcare', 'Technology'],
  }
};
```

**Scalability Hook for User Data**:

```typescript
/**
 * FUTURE: Learn from user application data
 *
 * As users apply to schools and select majors:
 * - Track which majors students apply for at each school
 * - Build confidence-weighted program catalog
 * - Auto-update inference patterns
 */
static async learnFromUserData(schoolId: string): Promise<string[]> {
  // Query: "SELECT major, COUNT(*) FROM applications WHERE school_id = ? GROUP BY major"
  // Return top 5 majors by application volume
  // Confidence: 80% (user-reported)
}
```

---

## 🧩 Component 3: ConfidenceCalculator

**Location**: `src/services/matching/utils/confidenceCalculator.ts`

**Purpose**: Calculate data quality confidence scores for transparency

**Public API**:

```typescript
export class ConfidenceCalculator {
  /**
   * Calculate confidence for academic data
   *
   * Factors:
   * - Has real SAT/GPA data? +40 points
   * - Has inferred data? +30 points
   * - Has acceptance rate? +20 points
   * - Recent data (<2 years)? +10 points
   */
  static forAcademicData(school: School): number {
    // Returns 0-100
  }

  /**
   * Calculate confidence for program data
   *
   * Factors:
   * - Has real strengths field? +50 points
   * - Has programs field? +40 points
   * - Clear name signals? +30 points
   * - User-reported data? +40 points
   */
  static forProgramData(school: School, programs: string[]): number {
    // Returns 0-100
  }

  /**
   * Calculate confidence for financial data
   *
   * Factors:
   * - Has income-bracket pricing? +50 points
   * - Has avg net price? +30 points
   * - Has tuition data? +20 points
   */
  static forFinancialData(school: School): number {
    // Returns 0-100
  }

  /**
   * Calculate overall confidence (weighted)
   *
   * Weights:
   * - Academic: 40%
   * - Program: 30%
   * - Financial: 20%
   * - Outcomes: 10%
   */
  static getOverallConfidence(school: School, dimensions: DimensionWeights): number {
    // Returns 0-100
  }

  /**
   * Get confidence badge for UI
   *
   * Returns: "high" | "medium" | "low" | "very-low"
   *
   * High: 80-100 (green badge)
   * Medium: 50-80 (yellow badge)
   * Low: 30-50 (orange badge)
   * Very Low: 0-30 (red badge)
   */
  static getConfidenceBadge(confidence: number): ConfidenceBadge {
    // Returns badge object with color, text, tooltip
  }
}
```

**Badge Display (UI)**:

```typescript
// In SchoolCard.jsx
const confidence = ConfidenceCalculator.getOverallConfidence(school, { academic: 0.4, program: 0.3 });
const badge = ConfidenceCalculator.getConfidenceBadge(confidence);

return (
  <div className="school-card">
    <h3>{school.name}</h3>
    <span className={`confidence-badge ${badge.color}`} title={badge.tooltip}>
      {badge.text} {/* "High Confidence" | "Limited Data" */}
    </span>
    {/* ... rest of card ... */}
  </div>
);
```

---

## 🧩 Component 4: Enhanced DataExtractors

**Location**: `src/services/matching/utils/dataExtractors.ts` (existing file)

**Changes**: Add confidence-aware versions of existing functions

**New Functions**:

```typescript
/**
 * Get SAT score with confidence (NEW)
 * Tries: sat_25th, sat25, sat_lower, sat_25th_inferred
 */
export function getSATWithConfidence(school: School, percentile: 25 | 75): {
  value: number | null;
  confidence: number;
  source: 'real' | 'inferred' | 'benchmark';
} {
  // Implementation
}

/**
 * Get GPA with confidence (NEW)
 * Tries: gpa_25, gpa25, gpa_25_inferred
 */
export function getGPAWithConfidence(school: School, percentile: 25 | 75): {
  value: number | null;
  confidence: number;
  source: 'real' | 'inferred' | 'benchmark';
} {
  // Implementation
}

/**
 * Get field with all variants (HELPER)
 * Tries all possible field name variations
 */
export function getFieldVariant(school: School, fieldNames: string[]): any {
  for (const name of fieldNames) {
    if (school[name] !== null && school[name] !== undefined) {
      return school[name];
    }
  }
  return null;
}
```

**Keeps Existing Functions** (backward compatibility):
- `getMajorPercentage()` ✅
- `getNetPriceForIncome()` ✅
- `getEarningsAfterYears()` ✅
- `getDiversityPercentage()` ✅

---

## 📁 File Structure

```
src/services/
  ├── data/                           [NEW DIRECTORY]
  │   ├── SmartDataAggregator.ts     [NEW] - Main aggregator (500 lines)
  │   ├── types/
  │   │   └── DataAggregator.types.ts [NEW] - Type definitions (100 lines)
  │   └── __tests__/
  │       └── SmartDataAggregator.test.ts [NEW] - Unit tests (300 lines)
  │
  ├── matching/
  │   ├── utils/
  │   │   ├── programInference.ts     [NEW] - Program inference (400 lines)
  │   │   ├── confidenceCalculator.ts [NEW] - Confidence scoring (200 lines)
  │   │   ├── dataExtractors.ts       [ENHANCE] - Add 3 new functions (50 lines)
  │   │   └── __tests__/
  │   │       ├── programInference.test.ts [NEW] (200 lines)
  │   │       └── confidenceCalculator.test.ts [NEW] (150 lines)
  │   │
  │   ├── config/
  │   │   └── featureFlags.ts         [ENHANCE] - Add USE_SMART_AGGREGATOR flag
  │   │
  │   └── scorers/
  │       ├── academicFit.v3.ts       [NEW] - Uses SmartDataAggregator (150 lines)
  │       └── programFit.v3.ts        [NEW] - Uses SmartDataAggregator (150 lines)
  │
  └── classification/
      └── constants/
          └── nationalBenchmarks.ts   [NO CHANGES] - Already perfect
```

**Total New Code**: ~2,200 lines
**Total Test Code**: ~650 lines
**Total Changes to Existing**: ~50 lines (feature flags only)

---

## 🔄 Data Flow Examples

### Example 1: Academic Fit Scoring (BEFORE vs AFTER)

**BEFORE** (fragile, 50% data loss):
```typescript
// academicFit.ts (current)
if (student.satScore && school.sat25 && school.sat75) {
  // Score calculation
} else {
  return 0; // ❌ School excluded due to missing data
}
```

**AFTER** (robust, 0% data loss):
```typescript
// academicFit.v3.ts (new)
const { sat25, sat75, confidence, source } = SmartDataAggregator.getAcademicData(school);

// Always have data (from benchmark if needed)
const satScore = calculateSATScore(student.satScore, sat25, sat75);

// Weight by confidence
const weightedScore = satScore * (confidence / 100);

return {
  score: weightedScore,
  confidence,
  source,
  explanation: `Based on ${source} data (${confidence}% confidence)`
};
```

### Example 2: Program Fit Scoring (BEFORE vs AFTER)

**BEFORE** (83% schools filtered):
```typescript
// programFit.ts (current)
if (!school.strengths || school.strengths.length === 0) {
  return 0; // ❌ 1,817 schools excluded
}
```

**AFTER** (0% schools filtered):
```typescript
// programFit.v3.ts (new)
const { programs, confidence, source } = SmartDataAggregator.getProgramData(school);

// Always have programs (inferred if needed)
const matches = calculateProgramMatches(student.major, programs);

// Weight by confidence
const weightedScore = matches * (confidence / 100);

return {
  score: weightedScore,
  confidence,
  source,
  explanation: programs.length === 0
    ? "No program data available - showing school with low confidence"
    : `Matched ${matches} programs (${confidence}% confidence)`
};
```

### Example 3: Results Page Filtering (BEFORE vs AFTER)

**BEFORE** (hard filtering):
```typescript
// ResultsPage.jsx (current)
const isRelevant = programFit >= 2; // ❌ Excludes 83% of schools
if (!isRelevant) continue; // Skip school
```

**AFTER** (soft filtering with transparency):
```typescript
// ResultsPage.jsx (new with feature flag)
if (USE_SMART_AGGREGATOR) {
  const { programs, confidence } = SmartDataAggregator.getProgramData(school);
  const { score, confidence: fitConfidence } = calculateProgramFit(student, school, programs);

  // No hard cutoff - include all schools with confidence badge
  school.matchConfidence = (confidence + fitConfidence) / 2;
  school.confidenceBadge = ConfidenceCalculator.getConfidenceBadge(school.matchConfidence);

  allSchools.push(school); // ✅ Include all schools
} else {
  // Old logic (fallback)
  const isRelevant = programFit >= 2;
  if (!isRelevant) continue;
}

// Sort by match score (low confidence schools rank lower naturally)
allSchools.sort((a, b) => b.totalScore - a.totalScore);
```

---

## 🚀 Migration Strategy (Zero Regression)

### Phase 1: Build (Week 1 - Days 1-2)
1. Create new files (no changes to existing code)
2. Write unit tests first (TDD)
3. Implement SmartDataAggregator
4. Implement ProgramInferenceEngine
5. Implement ConfidenceCalculator
6. Run tests (aim for 90%+ coverage)

### Phase 2: Integrate (Week 1 - Days 3-4)
1. Add feature flag: `USE_SMART_AGGREGATOR = false` (default off)
2. Create v3 scorers (academicFit.v3.ts, programFit.v3.ts)
3. Update ResultsPage.jsx with conditional logic
4. Test with feature flag ON for small % of users (10%)
5. Monitor metrics: school count, match quality, errors

### Phase 3: Validate (Week 1 - Days 5-7)
1. A/B test: 50% old logic, 50% new logic
2. Compare results: school counts, average scores, user feedback
3. Fix any edge cases discovered
4. Gradually increase to 100% over 3 days

### Phase 4: Deprecate (Week 2+)
1. Once new logic is stable, set `USE_SMART_AGGREGATOR = true` (default)
2. Remove old scorer versions (academicFit.ts, programFit.ts)
3. Clean up hybrid field names (optional, low priority)

**Rollback Plan**: Set feature flag to `false` - instant revert to old logic

---

## 📊 Success Metrics

### Data Coverage (Target)
- Academic data: 100% of schools (up from 65%)
- Program data: 100% of schools (up from 17%)
- Financial data: 100% of schools (up from 83%)
- Overall confidence: Avg 60% (up from N/A)

### User Experience
- Schools shown: 2,196 (up from ~400 for STEM students)
- Confidence badges: Visible on all school cards
- Filter regression: 0 schools (down from 83%)

### Code Quality
- Test coverage: 90%+ for new code
- Type safety: 100% (all TypeScript, no `any`)
- Documentation: JSDoc on all public methods

---

## 🔮 Future Enhancements (Post-Launch)

### 1. User-Reported Data (Month 2)
```typescript
// When user applies to school, capture major
await UserDataService.recordApplication(userId, schoolId, major);

// SmartDataAggregator checks user data first
static getProgramData(school: School): ProgramData {
  // Priority 1.5: User-reported majors (NEW)
  const userReported = await UserDataService.getProgramsForSchool(school.id);
  if (userReported.count > 10) { // Need 10+ reports for confidence
    return { programs: userReported.majors, confidence: 80, source: 'user-reported' };
  }

  // ... rest of fallback chain ...
}
```

### 2. ML-Based Inference (Month 3-4)
```typescript
// Train similarity model on schools with data
const similarSchools = MLService.findSimilarSchools(school, {
  by: ['location', 'size', 'type', 'tuition'],
  limit: 10
});

// Infer programs from similar schools
const inferredPrograms = similarSchools
  .flatMap(s => s.programs)
  .sort((a, b) => b.frequency - a.frequency)
  .slice(0, 5);
```

### 3. API Integrations (Month 5-6)
- College Scorecard API: Auto-update academic data
- Common App API: Real-time program catalogs
- Niche.com scraping: Student reviews → program signals

---

## ✅ Architecture Approval Checklist

Before implementation, confirm:

- [ ] Component boundaries are clear and modular
- [ ] All public APIs are well-defined
- [ ] Feature flag strategy makes sense
- [ ] Migration plan has zero regression risk
- [ ] Test coverage expectations are reasonable
- [ ] Future scalability hooks are in place
- [ ] File structure is logical and organized

---

**Next Step**: Create detailed implementation plan (Day 1-2 tasks)
