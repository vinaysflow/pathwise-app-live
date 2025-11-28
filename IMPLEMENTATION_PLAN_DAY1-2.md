# Day 1-2 Implementation Plan: Smart Data System
**Timeline**: 12-16 hours
**Approach**: Test-Driven Development (TDD)
**Risk Level**: LOW (zero changes to existing code)

---

## 🎯 Day 1 Goals (8-10 hours)

Build foundation: Types → Tests → Core aggregator → Program inference

---

## 📋 Day 1 Task Breakdown

### Task 1.1: Create Type Definitions (30 minutes)
**File**: `src/services/data/types/DataAggregator.types.ts`

```typescript
// What to create:
export type DataSource =
  | 'real'           // Real database field (95% confidence)
  | 'inferred'       // Inference algorithm (70% confidence)
  | 'user-reported'  // User application data (80% confidence) [FUTURE]
  | 'benchmark'      // National benchmark (35% confidence)
  | 'default';       // Conservative default (20% confidence)

export interface AcademicData {
  sat25: number | null;
  sat75: number | null;
  gpa25: number | null;
  gpa75: number | null;
  acceptanceRate: number | null;
  confidence: number;
  source: DataSource;
  sourceDetails: string;
}

export interface ProgramData {
  programs: string[];
  confidence: number;
  source: DataSource;
  inferenceMethod?: string;
}

export interface FinancialData {
  netPrice: number;
  tuitionInState: number | null;
  tuitionOutState: number | null;
  confidence: number;
  source: DataSource;
  isResidencyAware: boolean;
}

export interface OutcomesData {
  graduationRate: number | null;
  retentionRate: number | null;
  medianEarnings: number | null;
  confidence: number;
  source: DataSource;
}

export interface ConfidenceBadge {
  level: 'high' | 'medium' | 'low' | 'very-low';
  color: string;
  text: string;
  tooltip: string;
}
```

**Acceptance Criteria**:
- [ ] All types exported correctly
- [ ] No TypeScript errors
- [ ] Types imported in other files without issues

---

### Task 1.2: Write Tests First (TDD) (2 hours)
**File**: `src/services/data/__tests__/SmartDataAggregator.test.ts`

```typescript
// Test cases to write:

describe('SmartDataAggregator.getAcademicData', () => {
  it('should return real data with 95% confidence when available', () => {
    const school = { sat_25th: 1200, sat_75th: 1400, gpa_25: 3.5, gpa_75: 3.9 };
    const result = SmartDataAggregator.getAcademicData(school);

    expect(result.sat25).toBe(1200);
    expect(result.confidence).toBe(95);
    expect(result.source).toBe('real');
  });

  it('should fallback to inferred data with 70% confidence', () => {
    const school = {
      sat_25th_inferred: 1100,
      sat_75th_inferred: 1300,
      inference_confidence: 68
    };
    const result = SmartDataAggregator.getAcademicData(school);

    expect(result.sat25).toBe(1100);
    expect(result.confidence).toBe(68);
    expect(result.source).toBe('inferred');
  });

  it('should use national benchmarks when no data available', () => {
    const school = { name: 'Holy Apostles College and Seminary' };
    const result = SmartDataAggregator.getAcademicData(school);

    expect(result.sat25).toBe(1000); // seminary benchmark
    expect(result.confidence).toBe(35);
    expect(result.source).toBe('benchmark');
  });

  it('should handle all field name variants', () => {
    // Test sat25 vs sat_25th vs satLower
    const school1 = { sat25: 1200 };
    const school2 = { sat_25th: 1200 };
    const school3 = { satLower: 1200 };

    expect(SmartDataAggregator.getAcademicData(school1).sat25).toBe(1200);
    expect(SmartDataAggregator.getAcademicData(school2).sat25).toBe(1200);
    expect(SmartDataAggregator.getAcademicData(school3).sat25).toBe(1200);
  });
});

describe('SmartDataAggregator.getProgramData', () => {
  it('should return real strengths data with 95% confidence', () => {
    const school = { strengths: ['Engineering', 'Computer Science'] };
    const result = SmartDataAggregator.getProgramData(school);

    expect(result.programs).toEqual(['Engineering', 'Computer Science']);
    expect(result.confidence).toBe(95);
    expect(result.source).toBe('real');
  });

  it('should infer programs from school name', () => {
    const school = { name: 'Massachusetts Institute of Technology' };
    const result = SmartDataAggregator.getProgramData(school);

    expect(result.programs).toContain('Engineering');
    expect(result.programs).toContain('Computer Science');
    expect(result.confidence).toBeGreaterThan(70); // High confidence for MIT
    expect(result.source).toBe('inferred');
  });

  it('should infer programs for seminary schools', () => {
    const school = { name: 'Holy Apostles College and Seminary' };
    const result = SmartDataAggregator.getProgramData(school);

    expect(result.programs).toContain('Theology');
    expect(result.source).toBe('inferred');
  });

  it('should return empty array with low confidence for unknown schools', () => {
    const school = { name: 'Unknown Community College' };
    const result = SmartDataAggregator.getProgramData(school);

    expect(result.programs.length).toBeGreaterThan(0); // Should have defaults
    expect(result.confidence).toBeLessThan(50);
  });
});
```

**Write 20-30 test cases total covering**:
- [ ] All 5 data source priorities
- [ ] All field name variants
- [ ] Edge cases (null, undefined, empty arrays)
- [ ] Confidence score calculations
- [ ] Source determination logic

---

### Task 1.3: Implement SmartDataAggregator (3-4 hours)
**File**: `src/services/data/SmartDataAggregator.ts`

**Step-by-step implementation order**:

1. **Helper: getFieldVariant()** (15 min)
```typescript
private static getFieldVariant<T>(
  school: any,
  fieldNames: string[]
): T | null {
  for (const name of fieldNames) {
    const value = school[name];
    if (value !== null && value !== undefined) {
      return value as T;
    }
  }
  return null;
}
```

2. **Method: getAcademicData()** (1 hour)
```typescript
static getAcademicData(school: School, student?: StudentProfile): AcademicData {
  // Priority 1: Real data
  const sat25Real = this.getFieldVariant<number>(school, [
    'sat_25th', 'sat25', 'satLower', 'sat_lower'
  ]);

  if (sat25Real) {
    // Found real data - build response
    return {
      sat25: sat25Real,
      sat75: this.getFieldVariant<number>(school, ['sat_75th', 'sat75', 'satUpper', 'sat_upper']),
      gpa25: this.getFieldVariant<number>(school, ['gpa_25', 'gpa25', 'gpa_25th']),
      gpa75: this.getFieldVariant<number>(school, ['gpa_75', 'gpa75', 'gpa_75th']),
      acceptanceRate: this.getFieldVariant<number>(school, ['acceptance_rate', 'acceptanceRate', 'ar']),
      confidence: 95,
      source: 'real',
      sourceDetails: 'Official admission statistics from college'
    };
  }

  // Priority 2: Inferred data
  const sat25Inferred = school.sat_25th_inferred;
  if (sat25Inferred) {
    return {
      sat25: sat25Inferred,
      sat75: school.sat_75th_inferred,
      gpa25: school.gpa_25_inferred,
      gpa75: school.gpa_75_inferred,
      acceptanceRate: this.getFieldVariant<number>(school, ['acceptance_rate', 'acceptanceRate', 'ar']),
      confidence: school.inference_confidence ?? 70,
      source: 'inferred',
      sourceDetails: 'Estimated from similar schools'
    };
  }

  // Priority 3: Acceptance rate baseline (if available)
  // Import from classificationHelpers.ts

  // Priority 4: National benchmarks
  const category = getSchoolCategory(school);
  const benchmark = NATIONAL_BENCHMARKS[category];

  return {
    sat25: benchmark.sat25,
    sat75: benchmark.sat75,
    gpa25: benchmark.gpa25,
    gpa75: benchmark.gpa75,
    acceptanceRate: this.getFieldVariant<number>(school, ['acceptance_rate', 'acceptanceRate', 'ar']),
    confidence: benchmark.confidence * 100, // Convert to percentage
    source: 'benchmark',
    sourceDetails: benchmark.note
  };
}
```

3. **Method: getProgramData()** (1 hour)
```typescript
static getProgramData(school: School): ProgramData {
  // Priority 1: Real data
  if (school.strengths && Array.isArray(school.strengths) && school.strengths.length > 0) {
    return {
      programs: school.strengths,
      confidence: 95,
      source: 'real',
      inferenceMethod: undefined
    };
  }

  // Priority 2: Programs field (JSONB)
  if (school.programs) {
    // Extract keys from programs JSONB where value > 0
    const programKeys = Object.keys(school.programs).filter(
      key => school.programs[key] > 0
    );
    if (programKeys.length > 0) {
      return {
        programs: programKeys, // Will need normalization
        confidence: 90,
        source: 'real',
        inferenceMethod: undefined
      };
    }
  }

  // Priority 3: Infer from name
  const inferred = ProgramInferenceEngine.inferFromName(school.name ?? '');
  const confidence = ProgramInferenceEngine.getInferenceConfidence(school.name ?? '', inferred);

  return {
    programs: inferred,
    confidence,
    source: 'inferred',
    inferenceMethod: 'name-pattern'
  };
}
```

4. **Method: getFinancialData()** (45 min)
```typescript
static getFinancialData(
  school: School,
  income?: number,
  homeState?: string
): FinancialData {
  // Use existing getNetPriceForIncome from dataExtractors.ts
  const netPrice = income
    ? getNetPriceForIncome(school, income)
    : school.avg_net_price ?? school.tuition_out_of_state ?? school.tuition_in_state ?? 0;

  const tuitionInState = this.getFieldVariant<number>(school, ['tuition_in_state', 'tuitionInState']);
  const tuitionOutState = this.getFieldVariant<number>(school, ['tuition_out_of_state', 'tuitionOutState', 'tuition_out_state']);

  // Determine confidence
  let confidence = 50;
  let source: DataSource = 'benchmark';

  if (school.average_net_price_by_income && income) {
    confidence = 95;
    source = 'real';
  } else if (school.avg_net_price) {
    confidence = 85;
    source = 'real';
  } else if (tuitionInState || tuitionOutState) {
    confidence = 70;
    source = 'real';
  }

  return {
    netPrice,
    tuitionInState,
    tuitionOutState,
    confidence,
    source,
    isResidencyAware: !!homeState && !!tuitionInState && !!tuitionOutState
  };
}
```

5. **Method: getOutcomesData()** (30 min)
```typescript
static getOutcomesData(school: School): OutcomesData {
  const graduationRate = this.getFieldVariant<number>(school, [
    'four_year_graduation_rate',
    'fourYearGraduationRate',
    'graduation_rate'
  ]);

  const retentionRate = this.getFieldVariant<number>(school, [
    'retention_rate',
    'retentionRate'
  ]);

  const medianEarnings = this.getFieldVariant<number>(school, [
    'median_earnings_10_yrs',
    'median_earnings_8_yrs',
    'median_earnings_6_yrs'
  ]);

  // Calculate confidence based on data availability
  let confidence = 0;
  if (graduationRate) confidence += 40;
  if (retentionRate) confidence += 30;
  if (medianEarnings) confidence += 30;

  return {
    graduationRate,
    retentionRate,
    medianEarnings,
    confidence,
    source: confidence > 0 ? 'real' : 'benchmark'
  };
}
```

6. **Method: getOverallConfidence()** (15 min)
```typescript
static getOverallConfidence(
  school: School,
  dimensions: string[] = ['academic', 'program', 'financial', 'outcomes']
): number {
  const weights = {
    academic: 0.40,
    program: 0.30,
    financial: 0.20,
    outcomes: 0.10
  };

  let totalConfidence = 0;
  let totalWeight = 0;

  if (dimensions.includes('academic')) {
    const data = this.getAcademicData(school);
    totalConfidence += data.confidence * weights.academic;
    totalWeight += weights.academic;
  }

  if (dimensions.includes('program')) {
    const data = this.getProgramData(school);
    totalConfidence += data.confidence * weights.program;
    totalWeight += weights.program;
  }

  if (dimensions.includes('financial')) {
    const data = this.getFinancialData(school);
    totalConfidence += data.confidence * weights.financial;
    totalWeight += weights.financial;
  }

  if (dimensions.includes('outcomes')) {
    const data = this.getOutcomesData(school);
    totalConfidence += data.confidence * weights.outcomes;
    totalWeight += weights.outcomes;
  }

  return totalWeight > 0 ? totalConfidence / totalWeight : 0;
}
```

**Run tests after each method** ✅

---

### Task 1.4: Implement ProgramInferenceEngine (2-3 hours)
**File**: `src/services/matching/utils/programInference.ts`

**Implementation order**:

1. **Create inference pattern database** (1 hour)
```typescript
// Exact matches (100+ top schools)
const EXACT_MATCHES: Record<string, string[]> = {
  'massachusetts institute of technology': ['Engineering', 'Computer Science', 'Physics', 'Mathematics'],
  'mit': ['Engineering', 'Computer Science', 'Physics', 'Mathematics'],
  'stanford university': ['Engineering', 'Computer Science', 'Business', 'Medicine'],
  'california institute of technology': ['Engineering', 'Physics', 'Chemistry', 'Astronomy'],
  'caltech': ['Engineering', 'Physics', 'Chemistry', 'Astronomy'],
  'juilliard': ['Music', 'Performing Arts', 'Dance', 'Drama'],
  'berklee college of music': ['Music', 'Music Production', 'Music Business'],
  'parsons school of design': ['Fashion Design', 'Art & Design', 'Architecture'],
  'rhode island school of design': ['Art & Design', 'Architecture', 'Industrial Design'],
  'risd': ['Art & Design', 'Architecture', 'Industrial Design'],
  // ... 90+ more schools
};

// Name patterns (50+ patterns)
const NAME_PATTERNS: Array<{ regex: RegExp; programs: string[]; confidence: number }> = [
  {
    regex: /institute of technology|polytechnic/i,
    programs: ['Engineering', 'Computer Science', 'Applied Sciences'],
    confidence: 75
  },
  {
    regex: /conservatory|school of music|college of music/i,
    programs: ['Music', 'Performing Arts', 'Music Education'],
    confidence: 85
  },
  {
    regex: /art institute|school of art|college of art/i,
    programs: ['Art & Design', 'Visual Arts', 'Studio Arts'],
    confidence: 80
  },
  {
    regex: /seminary|theological|divinity|bible college/i,
    programs: ['Theology', 'Religious Studies', 'Ministry', 'Biblical Studies'],
    confidence: 90
  },
  {
    regex: /culinary institute|culinary arts/i,
    programs: ['Culinary Arts', 'Hospitality Management', 'Food Science'],
    confidence: 85
  },
  {
    regex: /fashion institute|fashion college/i,
    programs: ['Fashion Design', 'Fashion Marketing', 'Textile Design'],
    confidence: 85
  },
  // ... 45+ more patterns
];

// Category defaults
const CATEGORY_DEFAULTS: Record<string, string[]> = {
  'public': ['Liberal Arts', 'Business', 'Education', 'Sciences'],
  'private': ['Liberal Arts', 'Business', 'Humanities', 'Sciences'],
  'for-profit': ['Business', 'Healthcare', 'Technology', 'Criminal Justice'],
};
```

2. **Implement inferFromName()** (45 min)
```typescript
static inferFromName(schoolName: string): string[] {
  if (!schoolName || schoolName.trim() === '') {
    return ['Liberal Arts']; // Ultra-generic default
  }

  const nameLower = schoolName.toLowerCase().trim();

  // Check exact matches first (highest confidence)
  if (EXACT_MATCHES[nameLower]) {
    return EXACT_MATCHES[nameLower];
  }

  // Check name patterns
  for (const pattern of NAME_PATTERNS) {
    if (pattern.regex.test(schoolName)) {
      return pattern.programs;
    }
  }

  // Generic university - return broad categories
  return ['Liberal Arts', 'Business', 'Sciences'];
}
```

3. **Implement getInferenceConfidence()** (30 min)
```typescript
static getInferenceConfidence(schoolName: string, programs: string[]): number {
  const nameLower = schoolName.toLowerCase().trim();

  // Exact match → very high confidence
  if (EXACT_MATCHES[nameLower]) {
    return 90;
  }

  // Pattern match → medium-high confidence
  for (const pattern of NAME_PATTERNS) {
    if (pattern.regex.test(schoolName)) {
      return pattern.confidence;
    }
  }

  // Generic inference → low confidence
  return 40;
}
```

4. **Implement normalizePrograms()** (30 min)
```typescript
const PROGRAM_NORMALIZATION: Record<string, string> = {
  // Computer Science variations
  'comp sci': 'Computer Science',
  'cs': 'Computer Science',
  'computer': 'Computer Science',
  'computing': 'Computer Science',

  // Biology variations
  'bio': 'Biology',
  'biological': 'Biology',
  'life sciences': 'Biology',

  // Business variations
  'biz': 'Business',
  'business admin': 'Business',
  'management': 'Business',

  // ... 100+ more mappings
};

static normalizePrograms(programs: string[]): string[] {
  return programs.map(program => {
    const normalized = PROGRAM_NORMALIZATION[program.toLowerCase()];
    return normalized ?? program; // Keep original if no mapping
  });
}
```

5. **Write tests** (30 min)
```typescript
describe('ProgramInferenceEngine', () => {
  it('should infer programs for MIT', () => {
    const programs = ProgramInferenceEngine.inferFromName('Massachusetts Institute of Technology');
    expect(programs).toContain('Engineering');
    expect(programs).toContain('Computer Science');
  });

  it('should infer programs for seminary schools', () => {
    const programs = ProgramInferenceEngine.inferFromName('Holy Apostles Seminary');
    expect(programs).toContain('Theology');
    expect(programs).toContain('Religious Studies');
  });

  it('should handle generic universities', () => {
    const programs = ProgramInferenceEngine.inferFromName('State University');
    expect(programs.length).toBeGreaterThan(0);
    expect(programs).toContain('Liberal Arts');
  });
});
```

---

### Task 1.5: Run Full Test Suite (30 minutes)
```bash
npm test -- SmartDataAggregator.test.ts
npm test -- programInference.test.ts
```

**Acceptance Criteria**:
- [ ] All tests pass (aim for 25+ tests)
- [ ] Test coverage > 85%
- [ ] No TypeScript errors
- [ ] No console errors

---

## 📋 Day 2 Goals (4-6 hours)

Implement ConfidenceCalculator → Update feature flags → Integration testing

---

## 📋 Day 2 Task Breakdown

### Task 2.1: Implement ConfidenceCalculator (1.5 hours)
**File**: `src/services/matching/utils/confidenceCalculator.ts`

```typescript
export class ConfidenceCalculator {
  static forAcademicData(school: School): number {
    let confidence = 0;

    // Has real SAT/ACT data
    if (school.sat_25th || school.sat25 || school.act_25th) {
      confidence += 40;
    } else if (school.sat_25th_inferred) {
      confidence += 25; // Inferred is less confident
    }

    // Has real GPA data
    if (school.gpa_25 || school.gpa25) {
      confidence += 30;
    } else if (school.gpa_25_inferred) {
      confidence += 20;
    }

    // Has acceptance rate
    if (school.acceptance_rate || school.acceptanceRate || school.ar) {
      confidence += 20;
    }

    // Recent data bonus
    const lastUpdated = school.lastUpdated || school.created_at;
    if (lastUpdated) {
      const yearsSince = (Date.now() - new Date(lastUpdated).getTime()) / (1000 * 60 * 60 * 24 * 365);
      if (yearsSince < 2) {
        confidence += 10;
      }
    }

    return Math.min(100, confidence);
  }

  static forProgramData(school: School, programs: string[]): number {
    // Has real strengths
    if (school.strengths?.length > 0) {
      return 95;
    }

    // Has programs JSONB
    if (school.programs && Object.keys(school.programs).length > 0) {
      return 90;
    }

    // Inferred from name - check confidence
    const inferenceConfidence = ProgramInferenceEngine.getInferenceConfidence(
      school.name ?? '',
      programs
    );

    return inferenceConfidence;
  }

  static forFinancialData(school: School): number {
    let confidence = 0;

    // Income-bracket pricing (best)
    if (school.average_net_price_by_income) {
      confidence += 50;
    }
    // Average net price
    else if (school.avg_net_price) {
      confidence += 35;
    }

    // Tuition data
    if (school.tuition_in_state || school.tuition_out_of_state) {
      confidence += 30;
    }

    // Room & board
    if (school.room_and_board) {
      confidence += 10;
    }

    // Total cost
    if (school.total_cost) {
      confidence += 10;
    }

    return Math.min(100, confidence);
  }

  static getOverallConfidence(
    school: School,
    dimensions: { academic?: number; program?: number; financial?: number; outcomes?: number }
  ): number {
    const weights = dimensions.academic ? {
      academic: dimensions.academic ?? 0.40,
      program: dimensions.program ?? 0.30,
      financial: dimensions.financial ?? 0.20,
      outcomes: dimensions.outcomes ?? 0.10,
    } : { academic: 0.40, program: 0.30, financial: 0.20, outcomes: 0.10 };

    const academicConf = this.forAcademicData(school) * weights.academic;
    const programConf = this.forProgramData(school, school.strengths ?? []) * weights.program;
    const financialConf = this.forFinancialData(school) * weights.financial;
    const outcomesConf = 50 * weights.outcomes; // Placeholder

    return academicConf + programConf + financialConf + outcomesConf;
  }

  static getConfidenceBadge(confidence: number): ConfidenceBadge {
    if (confidence >= 80) {
      return {
        level: 'high',
        color: 'green',
        text: 'High Confidence',
        tooltip: 'Based on verified admission data from the college'
      };
    } else if (confidence >= 50) {
      return {
        level: 'medium',
        color: 'yellow',
        text: 'Medium Confidence',
        tooltip: 'Based on estimated data from similar schools'
      };
    } else if (confidence >= 30) {
      return {
        level: 'low',
        color: 'orange',
        text: 'Limited Data',
        tooltip: 'Based on national averages - treat as rough estimate'
      };
    } else {
      return {
        level: 'very-low',
        color: 'red',
        text: 'Very Limited Data',
        tooltip: 'Minimal data available - match score may be unreliable'
      };
    }
  }
}
```

**Tests**: Write 10-15 test cases

---

### Task 2.2: Add Feature Flag (15 minutes)
**File**: `src/services/matching/config/featureFlags.ts`

```typescript
// Add new flag
export const USE_SMART_AGGREGATOR =
  import.meta.env.VITE_USE_SMART_AGGREGATOR === 'true' ||
  localStorage.getItem('feature_smart_aggregator') === 'true';

// For easy testing in dev
if (import.meta.env.DEV) {
  console.log('🚩 Feature Flags:', {
    USE_SMART_AGGREGATOR,
    // ... other flags
  });
}
```

**File**: `.env` (add variable)
```bash
VITE_USE_SMART_AGGREGATOR=false  # Default OFF for safety
```

---

### Task 2.3: Enhance dataExtractors.ts (1 hour)
**File**: `src/services/matching/utils/dataExtractors.ts`

Add 3 new functions (don't change existing ones):

```typescript
/**
 * Get field trying all name variants (NEW)
 */
export function getFieldVariant(school: School, fieldNames: string[]): any {
  for (const name of fieldNames) {
    if (school[name] !== null && school[name] !== undefined) {
      return school[name];
    }
  }
  return null;
}

/**
 * Get SAT with confidence (NEW)
 */
export function getSATWithConfidence(school: School, percentile: 25 | 75): {
  value: number | null;
  confidence: number;
  source: 'real' | 'inferred' | 'benchmark';
} {
  const field = percentile === 25 ? 'sat_25th' : 'sat_75th';
  const variants = [field, `sat${percentile}`, `satLower`, `sat_lower`];

  const value = getFieldVariant(school, variants);
  if (value) {
    return { value, confidence: 95, source: 'real' };
  }

  const inferredField = `${field}_inferred`;
  const inferredValue = school[inferredField];
  if (inferredValue) {
    return {
      value: inferredValue,
      confidence: school.inference_confidence ?? 70,
      source: 'inferred'
    };
  }

  return { value: null, confidence: 0, source: 'benchmark' };
}

/**
 * Get GPA with confidence (NEW)
 */
export function getGPAWithConfidence(school: School, percentile: 25 | 75): {
  value: number | null;
  confidence: number;
  source: 'real' | 'inferred' | 'benchmark';
} {
  // Similar to getSATWithConfidence
}
```

---

### Task 2.4: Integration Testing (1.5-2 hours)
**File**: `src/services/data/__tests__/integration.test.ts`

```typescript
describe('SmartDataAggregator Integration', () => {
  it('should handle complete user matching flow', async () => {
    // Load real schools from database
    const schools = await SchoolService.getAll();

    // Student profile
    const student = {
      gpa: 3.7,
      satScore: 1300,
      major: ['Computer Science'],
      budget: 50000,
      homeState: 'CA'
    };

    // Test each school
    for (const school of schools.slice(0, 100)) { // Test first 100
      const academicData = SmartDataAggregator.getAcademicData(school, student);
      const programData = SmartDataAggregator.getProgramData(school);
      const financialData = SmartDataAggregator.getFinancialData(school, 75000, 'CA');

      // Assertions
      expect(academicData.confidence).toBeGreaterThan(0);
      expect(programData.programs.length).toBeGreaterThan(0);
      expect(financialData.netPrice).toBeGreaterThan(0);
    }
  });

  it('should return 100% school coverage (no schools filtered)', async () => {
    const schools = await SchoolService.getAll();
    const totalSchools = schools.length;

    let schoolsWithData = 0;

    for (const school of schools) {
      const programData = SmartDataAggregator.getProgramData(school);
      if (programData.programs.length > 0) {
        schoolsWithData++;
      }
    }

    // Should have data for ALL schools (even if low confidence)
    expect(schoolsWithData).toBe(totalSchools);
  });
});
```

---

### Task 2.5: Write Documentation (30 minutes)
**File**: `src/services/data/README.md`

Write:
- How to use SmartDataAggregator
- API reference for each method
- Examples
- Feature flag instructions
- Troubleshooting guide

---

### Task 2.6: Code Review Checklist (15 minutes)

Self-review before committing:

- [ ] All TypeScript types are correct (no `any` except where necessary)
- [ ] All public methods have JSDoc comments
- [ ] Test coverage > 85%
- [ ] No console.log statements (use proper logging)
- [ ] No hardcoded values (use constants)
- [ ] Feature flag is OFF by default
- [ ] No changes to existing files except featureFlags.ts and dataExtractors.ts
- [ ] All file paths match architecture document
- [ ] Import statements are clean (no circular dependencies)
- [ ] Code follows existing patterns in codebase

---

## ✅ Day 1-2 Completion Criteria

**MUST HAVE** (blocking for Day 3):
- [ ] SmartDataAggregator fully implemented with all 5 methods
- [ ] ProgramInferenceEngine with 100+ exact matches + 50+ patterns
- [ ] ConfidenceCalculator with all 4 methods
- [ ] Test coverage > 85% on all new code
- [ ] Feature flag added and working
- [ ] No regressions (existing tests still pass)
- [ ] TypeScript builds without errors

**NICE TO HAVE** (can defer to Day 3):
- [ ] Full 100-school integration test
- [ ] Performance benchmarks
- [ ] Documentation README

---

## 🚨 Risk Mitigation

**Risk 1**: Tests fail on real school data
- **Mitigation**: Have 5 real school examples from database ready for testing
- **Backup**: Use mock school objects if database access is slow

**Risk 2**: Program inference patterns incomplete
- **Mitigation**: Start with 20 exact matches + 10 patterns (MVP)
- **Expansion**: Add more patterns on Day 3-4 based on real school names

**Risk 3**: Feature flag doesn't work
- **Mitigation**: Test flag toggling immediately after implementation
- **Backup**: Use environment variable instead of localStorage

**Risk 4**: TypeScript compilation errors
- **Mitigation**: Run `npm run build` after each major component
- **Backup**: Use `as any` temporarily, fix types on Day 3

---

## 📊 Progress Tracking

Use TodoWrite to track these sub-tasks:

**Day 1**:
- [ ] Create type definitions (30m)
- [ ] Write SmartDataAggregator tests (2h)
- [ ] Implement SmartDataAggregator (4h)
- [ ] Write ProgramInferenceEngine tests (30m)
- [ ] Implement ProgramInferenceEngine (2h)
- [ ] Run full test suite (30m)

**Day 2**:
- [ ] Implement ConfidenceCalculator (1.5h)
- [ ] Add feature flag (15m)
- [ ] Enhance dataExtractors (1h)
- [ ] Integration testing (2h)
- [ ] Write documentation (30m)
- [ ] Code review (15m)

**Total**: 14.5 hours (within 12-16 hour estimate)

---

**Next Step**: Get approval, then start Task 1.1 (Create Type Definitions)
