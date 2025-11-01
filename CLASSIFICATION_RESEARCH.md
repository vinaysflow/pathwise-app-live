# Classification Engine - Research & Analysis

**Component #37**
**Date:** 2025-10-31
**Phase:** 1 - Research & Analysis

---

## Overview

The ClassificationEngine determines whether a school is a Safety, Match, Reach, or Possible Match for a student based on admission probability calculated from student stats vs school stats.

---

## Core Algorithm

### 1. Percentile Calculation (`computePercentiles`)

**Location:** Lines 818-845

Calculates where a student falls relative to a school's 25th-75th percentile range:

```javascript
calc(studentValue, school25, school75):
  if value >= p75:
    percentile = 90 + ((value - p75) / range) * 10  // 90-100
  else if value >= p25:
    percentile = 50 + ((value - p25) / range) * 40  // 50-90
  else:
    percentile = 50 - ((p25 - value) / range) * 50  // 0-50
```

**Applies to:**
- GPA percentile
- SAT percentile
- Overall percentile = (GPA + SAT) / 2 (or just GPA if no SAT)

**Example:**
- Student SAT: 1300
- School range: 1200-1400
- Position: At midpoint → ~70th percentile

---

### 2. Admission Probability (`getAdmissionProbability`)

**Location:** Lines 847-865

Combines school acceptance rate with student percentile to estimate admission chance:

```javascript
baseRate = acceptanceRate / 100  // e.g., 20% = 0.20

Adjustments by percentile:
- ≥90th percentile: baseRate × 1.8 (cap 85%)
- ≥75th percentile: baseRate × 1.4 (cap 75%)
- ≥60th percentile: baseRate × 1.2 (cap 65%)
- 40-60th percentile: baseRate × 1.0 (neutral)
- 25-40th percentile: baseRate × 0.8
- <25th percentile: baseRate × 0.6

Final guardrails: 1% minimum, 90% maximum
```

**Example Scenarios:**

| School AR | Percentile | Multiplier | Result |
|-----------|------------|------------|--------|
| 20% | 90th | 1.8× | 36% (capped at 85%) |
| 20% | 75th | 1.4× | 28% |
| 20% | 50th | 1.0× | 20% |
| 20% | 20th | 0.6× | 12% |
| 50% | 90th | 1.8× | 85% (capped) |
| 50% | 50th | 1.0× | 50% |

---

### 3. Classification (`ClassificationEngine.classify`)

**Location:** Lines 868-900

Uses admission probability to assign category:

```javascript
ClassificationEngine thresholds:
- eliteGuardRate: 5% (schools below this are always Reach)
- reachMax: 15%        // < 15% chance → Reach
- possibleMin: 15%     // 15-55% → Possible Match
- matchMin: 55%        // 55-85% → Match
- safetyMin: 85%       // > 85% → Safety
```

**Classification Logic:**

```
Step 1: Elite Guard
  if acceptanceRate < 5% → REACH (always)

Step 2: Calculate chance
  chance = getAdmissionProbability(student, school)

Step 3: Classify
  if chance > 85% → SAFETY
  else if chance > 55% → MATCH
  else if chance >= 15% → POSSIBLE MATCH
  else → REACH
```

**Display Properties (Lines 8802-8810):**

| Category | Label | Color | Icon | Chance Range |
|----------|-------|-------|------|--------------|
| Safety | "Safety" | green-500 to emerald-500 | ✅ | > 85% |
| Match | "Match" | blue-500 to cyan-500 | 🎯 | 55-85% |
| Possible | "Possible Match" | amber-500 to orange-500 | ⚠️ | 15-55% |
| Reach | "Reach" | orange-500 to red-500 | 🚀 | < 15% |

---

### 4. Portfolio Balance (`calculatePortfolioBalance`)

**Location:** Lines 8814-8923

Analyzes a student's list of applications for balance:

```javascript
Input: Array of applications
Output: {
  safety: number,      // Count
  match: number,
  reach: number,
  possible: number,
  total: number,
  score: number,       // 0-100
  riskLevel: string,   // 'LOW RISK' | 'MODERATE RISK' | 'HIGH RISK'
  riskColor: string,   // 'green' | 'yellow' | 'red'
  recommendations: string[]
}
```

**Scoring Algorithm (0-100 points):**

**Safety Schools (0-35 points):**
- 2-3 schools: 35 points ⭐ Ideal
- 1 school: 15 points
- 4 schools: 25 points
- 0 schools: 0 points

**Match Schools (0-45 points):**
- 4-6 schools: 45 points ⭐ Ideal
- 2-3 schools: 30 points
- 1 school: 15 points
- 7+ schools: 35 points
- 0 schools: 0 points

**Reach Schools (0-20 points):**
- 2-3 schools: 20 points ⭐ Ideal
- 1 or 4 schools: 15 points
- 5+ schools: 5 points
- 0 schools: 10 points (slightly better than too many)

**Risk Levels:**
- Score ≥ 70: LOW RISK (green)
- Score 50-69: MODERATE RISK (yellow)
- Score < 50: HIGH RISK (red)

**Recommendations:**
- safety < 2: "Add X more safety school(s)"
- match < 4: "Add X more match school(s)"
- reach > 3: "Consider reducing reach schools to 2-3"
- total < 8: "Aim for 8-12 schools total for best outcomes"

---

## Test Scenarios

### Academic Percentile Tests

1. **Above 75th Percentile**
   - Student SAT: 1450, School range: 1200-1400
   - Expected percentile: ~95th
   - Expected multiplier: 1.8×

2. **At 50th Percentile**
   - Student SAT: 1300, School range: 1200-1400
   - Expected percentile: ~70th
   - Expected multiplier: 1.2×

3. **Below 25th Percentile**
   - Student SAT: 1150, School range: 1200-1400
   - Expected percentile: ~25th
   - Expected multiplier: 0.8×

### Classification Tests

4. **Elite School (Always Reach)**
   - Acceptance rate: 4%
   - Expected: REACH (regardless of student stats)

5. **Safety School**
   - Acceptance rate: 70%, student at 90th percentile
   - Expected chance: ~85%+ → SAFETY

6. **Match School**
   - Acceptance rate: 35%, student at 75th percentile
   - Expected chance: ~49%× 1.4 = ~49% → MATCH (55-85%)

7. **Reach School**
   - Acceptance rate: 10%, student at 50th percentile
   - Expected chance: 10% → REACH

8. **Possible Match**
   - Acceptance rate: 40%, student at 40th percentile
   - Expected chance: 40% → POSSIBLE MATCH (15-55%)

### Edge Cases

9. **Missing SAT (GPA only)**
   - Student GPA: 3.7, no SAT
   - Should use GPA percentile for both

10. **Missing School Data**
    - School has no percentile ranges
    - Should use defaults (GPA: 3.0-3.8, SAT: 1000-1300)

11. **Perfect Student at Elite School**
    - Student: SAT 1600, GPA 4.0
    - School: Harvard (4% acceptance)
    - Expected: REACH (elite guard)

12. **Perfect Student at Safety**
    - Student: SAT 1600, GPA 4.0
    - School: 80% acceptance, range 1000-1200
    - Expected: SAFETY (>85% chance)

### Portfolio Balance Tests

13. **Ideal Portfolio**
    - 2 Safety, 5 Match, 3 Reach
    - Expected score: 35 + 45 + 20 = 100
    - Risk: LOW RISK

14. **Too Many Reaches**
    - 1 Safety, 3 Match, 8 Reach
    - Expected score: 15 + 30 + 5 = 50
    - Risk: MODERATE RISK

15. **Too Many Safeties**
    - 8 Safety, 2 Match, 1 Reach
    - Expected score: 0 + 30 + 15 = 45
    - Risk: HIGH RISK

16. **Minimal Applications**
    - 1 Safety, 2 Match, 1 Reach (4 total)
    - Expected: Recommendation to add more schools

17. **No Safeties**
    - 0 Safety, 6 Match, 4 Reach
    - Expected score: 0 + 45 + 15 = 60
    - Risk: MODERATE RISK
    - Recommendation: Add 2 safety schools

---

## Dependencies

### From MatchingService (Component #36)
- None directly, but both use similar school data structures
- Classification is independent of matching scores

### Data Structures

**Input - Student Profile:**
```typescript
{
  gpa: number,
  satScore?: number,
  actScore?: number  // Converted to SAT equivalent (ACT × 40 + 600)
}
```

**Input - School:**
```typescript
{
  name: string,
  acceptanceRate: number,  // Or 'ar'
  gpa25: number,           // Or 'g25'
  gpa75: number,           // Or 'g75'
  sat25: number,
  sat75: number
}
```

**Output - Classification:**
```typescript
{
  label: 'Safety' | 'Match' | 'Possible Match' | 'Reach',
  category: 'safety' | 'match' | 'possible' | 'reach',
  color: string,     // Tailwind gradient
  icon: string       // Emoji
}
```

---

## Constants to Extract

```typescript
ELITE_GUARD_RATE = 5  // Schools below 5% acceptance are always Reach

CLASSIFICATION_THRESHOLDS = {
  reachMax: 15,        // < 15% → Reach
  possibleMin: 15,     // 15-55 → Possible
  matchMin: 55,        // 55-85 → Match
  safetyMin: 85        // > 85% → Safety
}

PERCENTILE_MULTIPLIERS = {
  excellent: { min: 90, multiplier: 1.8, cap: 0.85 },
  veryGood: { min: 75, multiplier: 1.4, cap: 0.75 },
  good: { min: 60, multiplier: 1.2, cap: 0.65 },
  average: { min: 40, multiplier: 1.0, cap: 1.0 },
  belowAvg: { min: 25, multiplier: 0.8, cap: 1.0 },
  low: { min: 0, multiplier: 0.6, cap: 1.0 }
}

CHANCE_GUARDRAILS = {
  minimum: 1,   // 1% minimum chance
  maximum: 90   // 90% maximum chance
}

PORTFOLIO_IDEAL = {
  safety: { min: 2, max: 3 },
  match: { min: 4, max: 6 },
  reach: { min: 2, max: 3 },
  total: { min: 8, max: 12 }
}

PORTFOLIO_SCORING = {
  safety: {
    ideal: 35,    // 2-3 schools
    single: 15,   // 1 school
    four: 25,     // 4 schools
    none: 0       // 0 schools
  },
  match: {
    ideal: 45,    // 4-6 schools
    few: 30,      // 2-3 schools
    single: 15,   // 1 school
    many: 35,     // 7+ schools
    none: 0       // 0 schools
  },
  reach: {
    ideal: 20,    // 2-3 schools
    moderate: 15, // 1 or 4 schools
    tooMany: 5,   // 5+ schools
    none: 10      // 0 schools
  }
}

RISK_LEVELS = {
  low: { threshold: 70, label: 'LOW RISK', color: 'green' },
  moderate: { threshold: 50, label: 'MODERATE RISK', color: 'yellow' },
  high: { threshold: 0, label: 'HIGH RISK', color: 'red' }
}

DISPLAY_CONFIG = {
  safety: {
    label: 'Safety',
    color: 'from-green-500 to-emerald-500',
    icon: '✅',
    category: 'safety'
  },
  match: {
    label: 'Match',
    color: 'from-blue-500 to-cyan-500',
    icon: '🎯',
    category: 'match'
  },
  possible: {
    label: 'Possible Match',
    color: 'from-amber-500 to-orange-500',
    icon: '⚠️',
    category: 'possible'
  },
  reach: {
    label: 'Reach',
    color: 'from-orange-500 to-red-500',
    icon: '🚀',
    category: 'reach'
  }
}

DEFAULT_RANGES = {
  gpa: { min: 3.0, max: 3.8 },
  sat: { min: 1000, max: 1300 }
}
```

---

## Functions to Extract

### Core Functions (5)

1. **`normalizeSchool(school)`**
   - Handles shorthand keys (ar → acceptanceRate, g25 → gpa25, etc.)
   - Returns normalized school object

2. **`computePercentiles(student, school)`**
   - Calculates GPA, SAT, and overall percentiles
   - Returns: `{ gpaPercentile, satPercentile, overallPercentile }`

3. **`getAdmissionProbability(student, school)`**
   - Combines acceptance rate with percentile adjustments
   - Returns: number (0-100)

4. **`classifySchool(student, school)`**
   - Main classification function
   - Returns: `{ label, category, color?, icon? }`

5. **`calculatePortfolioBalance(applications, student)`**
   - Analyzes application list balance
   - Returns: Portfolio balance object with score and recommendations

### Helper Functions (4)

6. **`getClassificationColor(category)`**
   - Returns Tailwind gradient string

7. **`getClassificationIcon(category)`**
   - Returns emoji icon

8. **`getClassificationLabel(category)`**
   - Returns human-readable label

9. **`getRiskLevel(score)`**
   - Converts portfolio score to risk level
   - Returns: `{ level, color }`

---

## Integration Points

### With Existing Components
- SchoolSection: Add classification badges to school cards
- PortfolioBalance: Display balance analysis
- Analytics: Show portfolio health in dashboard

### With MatchingService (Component #36)
- Independent algorithms
- Can be used together: matching for scoring, classification for categories
- Both operate on same School data structure

---

## Risk Assessment

### Low Risk ✅
- Algorithm is well-defined and tested in production
- Clear mathematical formulas
- No external dependencies
- Stateless functions

### Medium Risk ⚠️
- Percentile calculation edge cases (division by zero if p25 = p75)
- Missing data handling needs careful defaults
- ACT to SAT conversion accuracy

### Mitigations
- Comprehensive test coverage for edge cases
- Explicit defaults for missing data
- Validation of inputs before calculation
- Error handling with graceful degradation

---

## Performance Considerations

- **Complexity:** O(1) for single classification
- **Batch Operations:** O(n) for portfolio analysis
- **Memory:** Minimal (stateless functions)
- **Optimization:** No expensive operations, all simple math

---

## Phase 2 Planning: Type Definitions

```typescript
type ClassificationCategory = 'safety' | 'match' | 'possible' | 'reach';

interface ClassificationResult {
  label: string;
  category: ClassificationCategory;
  color?: string;
  icon?: string;
  chance?: number;
}

interface Percentiles {
  gpaPercentile: number;
  satPercentile: number;
  overallPercentile: number;
}

interface PortfolioBalance {
  safety: number;
  match: number;
  reach: number;
  possible: number;
  total: number;
  score: number;
  riskLevel: string;
  riskColor: string;
  recommendations: string[];
}

interface StudentProfile {
  gpa?: number;
  satScore?: number;
  actScore?: number;
}

interface School {
  name: string;
  acceptanceRate: number;
  gpa25?: number;
  gpa75?: number;
  sat25?: number;
  sat75?: number;
  // Shorthand versions
  ar?: number;
  g25?: number;
  g75?: number;
}

interface ClassificationThresholds {
  eliteGuardRate: number;
  reachMax: number;
  possibleMin: number;
  matchMin: number;
  safetyMin: number;
}
```

---

## Conclusion

The classification engine is straightforward to extract with clear logic:

1. **Normalize school data** (handle shorthand keys)
2. **Calculate percentiles** (student vs school ranges)
3. **Compute admission probability** (acceptance rate × percentile multiplier)
4. **Classify** (probability → category)
5. **Analyze portfolio** (count by category, score balance)

Ready to proceed to Phase 2: Type Definitions!

---

**Status:** ✅ Phase 1 Complete
**Next:** Phase 2 - Create TypeScript type definitions
**Time Spent:** 30 minutes
