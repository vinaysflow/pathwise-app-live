# Implementation Analysis - SchoolCard Integration

**Date:** 2025-11-14
**Phase:** 2 - Analysis
**Status:** Complete requirements analysis

---

## SchoolCard.tsx Requirements

### Props Interface (TypeScript)
```typescript
export interface SchoolCardProps {
  school: School;                    // ✅ Already have
  studentData: StudentData;          // ❌ Need to create from userProfile
  getScholarshipsCount?: (schoolName: string, studentData: StudentData) => number;  // ⚠️ Optional
  computePercentiles?: (student: { gpa: number; satScore: number }, school: School) => Percentiles;  // ⚠️ Optional
  onCardClick?: (school: School) => void;  // ✅ Have handleViewDetails
  onAddToApplications?: (school: School, insights: any) => void;  // ✅ Have handleAddToApplications
  generateInsights?: (school: School, major: string) => any;  // ❌ CRITICAL - Need to create
  isFirst?: boolean;  // ⚠️ Optional
}
```

### StudentData Interface (Required)
```typescript
export interface StudentData {
  homeState?: string;      // From userProfile.state
  gpa?: string | number;   // From userProfile.gpa or gpa_range
  satScore?: string | number;  // From userProfile.satScore or test_score_range
  actScore?: string | number;  // From userProfile.actScore
  major?: string;          // From userProfile.interests or major
}
```

---

## Current ResultsPage.jsx State

### userProfile Structure
```javascript
{
  id: string,
  user_id: string,
  state: string,              // e.g., "CA"
  gpa_range: {                // NEW: range format
    min: number,
    max: number
  },
  test_score_range: {         // NEW: range format
    min: number,
    max: number
  },
  gpa: number,                // LEGACY: may not exist
  satScore: number,           // LEGACY: may not exist
  actScore: number,           // LEGACY: may not exist
  interests: string,          // e.g., "Computer Science"
  major: string,              // Alternative to interests
  careerEarningsGoal: number,
  // ... other fields
}
```

### Existing Handlers
```javascript
// In ResultsPage component (line ~600)
const handleViewDetails = (school) => {
  setSelectedSchool(school);
};

// In ResultsPage component (line ~620)
const handleAddToApplications = async (school) => {
  // ... application creation logic
};
```

---

## Required Helper Functions

### 1. createStudentData (REQUIRED)

**Purpose:** Convert userProfile to studentData format for SchoolCard.tsx

**Signature:**
```javascript
function createStudentData(userProfile: UserProfile): StudentData
```

**Implementation Logic:**
```javascript
const createStudentData = (userProfile) => {
  if (!userProfile) {
    return {
      homeState: '',
      gpa: 0,
      satScore: 0,
      actScore: 0,
      major: 'Undecided'
    };
  }

  // Handle GPA: prefer gpa_range, fallback to gpa
  let gpa = userProfile.gpa || 0;
  if (userProfile.gpa_range && userProfile.gpa_range.min !== undefined && userProfile.gpa_range.max !== undefined) {
    gpa = (userProfile.gpa_range.min + userProfile.gpa_range.max) / 2;
  }

  // Handle SAT: prefer test_score_range, fallback to satScore
  let satScore = userProfile.satScore || 0;
  if (userProfile.test_score_range && userProfile.test_score_range.min !== undefined && userProfile.test_score_range.max !== undefined) {
    satScore = (userProfile.test_score_range.min + userProfile.test_score_range.max) / 2;
  }

  return {
    homeState: userProfile.state || '',
    gpa: gpa,
    satScore: satScore,
    actScore: userProfile.actScore || 0,
    major: userProfile.interests || userProfile.major || 'Undecided'
  };
};
```

**Test Cases:**
1. Full profile with ranges → all fields populated
2. Legacy profile with direct values → all fields populated
3. Null profile → safe defaults
4. Partial profile (missing ranges) → fallback to direct values
5. Missing all test scores → defaults to 0

---

### 2. generateInsights (CRITICAL - REQUIRED FOR BUTTON)

**Purpose:** Generate insights object for ApplicationsService when adding to applications

**Signature:**
```javascript
function generateInsights(school: School, major: string): InsightsObject
```

**Implementation Logic:**
```javascript
const generateInsights = (school, major) => {
  return {
    school_name: school.name,
    major: major || 'Undecided',
    admission_probability: school.admissionProbability || 0,
    match_score: school.matchScore || 0,
    category: school.classification?.label || 'Unknown',
    acceptance_rate: school.acceptanceRate || school.ar || 0,
    tuition: school.tuitionInState || 0
  };
};
```

**Test Cases:**
1. Full school object → all fields populated
2. Minimal school object → defaults applied
3. Missing major → defaults to 'Undecided'
4. Legacy acceptance rate field (ar) → fallback works

**CRITICAL:** This function MUST exist for "Add to Applications" button to work.
- Without it: `if (onAddToApplications && generateInsights)` → false → button does nothing
- With it: Button calls `onAddToApplications(school, insights)` correctly

---

### 3. getScholarshipsCount (OPTIONAL)

**Purpose:** Count scholarships available for this school

**Signature:**
```javascript
function getScholarshipsCount(schoolName: string, studentData: StudentData): number
```

**Implementation Options:**

**Option A: Simple (for now)** - Return 0 (no badge shows)
```javascript
const getScholarshipsCount = (schoolName, studentData) => {
  return 0;
};
```

**Option B: Full Implementation** - Use existing scholarship matching
```javascript
const getScholarshipsCount = (schoolName, studentData) => {
  // Filter matchedScholarships by school name
  const schoolScholarships = matchedScholarships.filter(s =>
    s.school_name === schoolName || !s.school_name // General scholarships
  );
  return schoolScholarships.length;
};
```

**Recommendation:** Start with Option A (simple), upgrade later if needed.

---

### 4. computePercentiles (OPTIONAL)

**Purpose:** Calculate student's percentile ranking at this school

**Signature:**
```javascript
function computePercentiles(
  student: { gpa: number; satScore: number },
  school: School
): Percentiles
```

**Implementation Logic:**
```javascript
const computePercentiles = (student, school) => {
  const percentiles = {};

  // GPA percentile
  if (school.gpa25 && school.gpa75 && student.gpa) {
    const gpaRange = school.gpa75 - school.gpa25;
    const gpaPosition = student.gpa - school.gpa25;
    percentiles.gpaPercentile = Math.round((gpaPosition / gpaRange) * 100);
    percentiles.gpaPercentile = Math.max(0, Math.min(100, percentiles.gpaPercentile));
  }

  // SAT percentile
  if (school.sat25 && school.sat75 && student.satScore) {
    const satRange = school.sat75 - school.sat25;
    const satPosition = student.satScore - school.sat25;
    percentiles.satPercentile = Math.round((satPosition / satRange) * 100);
    percentiles.satPercentile = Math.max(0, Math.min(100, percentiles.satPercentile));
  }

  // Overall percentile (average)
  if (percentiles.gpaPercentile !== undefined && percentiles.satPercentile !== undefined) {
    percentiles.overallPercentile = Math.round((percentiles.gpaPercentile + percentiles.satPercentile) / 2);
  }

  return percentiles;
};
```

**Test Cases:**
1. Student above 75th → returns >100 (clamped to 100)
2. Student below 25th → returns <0 (clamped to 0)
3. Student at midpoint → returns 50
4. Missing school data → returns {}
5. Missing student data → returns {}

---

## Data Flow Mapping

### Before Integration (Current)
```
ResultsPage
  ├── userProfile (state)
  ├── matchedSchools (state)
  └── Inline SchoolCard
        ├── Props: school, onAddToApplications, onViewDetails
        └── NO RecommendationBadge
```

### After Integration (Target)
```
ResultsPage
  ├── userProfile (state)
  ├── matchedSchools (state)
  ├── createStudentData(userProfile) → studentData
  ├── generateInsights() function
  ├── getScholarshipsCount() function (optional)
  ├── computePercentiles() function (optional)
  └── SchoolCard.tsx (imported)
        ├── Props: school, studentData, onCardClick, onAddToApplications, generateInsights
        └── ✅ RecommendationBadge included
```

---

## Integration Points

### 1. Top of ResultsPage.jsx (After imports)
```javascript
// Line ~14 - Add import
import { SchoolCard } from '../components/schools/SchoolCard';
```

### 2. Inside ResultsPage component (After handleAddToApplications)
```javascript
// Line ~650 - Add helper functions

/**
 * Convert userProfile to studentData format for SchoolCard
 */
const createStudentData = (userProfile) => {
  // ... implementation
};

/**
 * Generate insights for application creation
 * CRITICAL: Required for "Add to Applications" button to work
 */
const generateInsights = (school, major) => {
  // ... implementation
};

/**
 * Get scholarship count for school (optional)
 */
const getScholarshipsCount = (schoolName, studentData) => {
  return 0; // Simple implementation for now
};

/**
 * Compute student percentiles at school (optional)
 */
const computePercentiles = (student, school) => {
  // ... implementation
};
```

### 3. SchoolSection Component (Update props)
```javascript
// Current SchoolSection component (line ~785)
const SchoolSection = ({ title, schools, icon, badgeClass, expanded, setExpanded }) => {
  // ...
}

// NEW SchoolSection component - Add userProfile prop
const SchoolSection = ({ title, schools, icon, badgeClass, expanded, setExpanded, userProfile }) => {
  const studentData = createStudentData(userProfile);

  // ... rest of component

  // Update SchoolCard usage
  <SchoolCard
    school={school}
    studentData={studentData}
    onCardClick={handleViewDetails}
    onAddToApplications={(school, insights) => {
      handleAddToApplications(school);
    }}
    generateInsights={generateInsights}
    getScholarshipsCount={getScholarshipsCount}
    computePercentiles={computePercentiles}
  />
}
```

### 4. SchoolSection Calls (Pass userProfile)
```javascript
// Line ~788, ~803, ~818 - Add userProfile to all SchoolSection calls

<SchoolSection
  title="Match Schools"
  schools={filteredMatchedSchools.match}
  icon="🎯"
  badgeClass="from-blue-500 to-indigo-600"
  expanded={matchExpanded}
  setExpanded={setMatchExpanded}
  userProfile={userProfile}  // ← ADD THIS
/>

<SchoolSection
  title="Reach Schools"
  schools={filteredMatchedSchools.reach}
  icon="🚀"
  badgeClass="from-purple-500 to-pink-600"
  expanded={reachExpanded}
  setExpanded={setReachExpanded}
  userProfile={userProfile}  // ← ADD THIS
/>

<SchoolSection
  title="Safety Schools"
  schools={filteredMatchedSchools.safety}
  icon="🛡️"
  badgeClass="from-green-500 to-emerald-600"
  expanded={safetyExpanded}
  setExpanded={setSafetyExpanded}
  userProfile={userProfile}  // ← ADD THIS
/>
```

### 5. Delete Inline SchoolCard
```javascript
// Lines 814-1098 - Delete entire inline SchoolCard component
// This is ~284 lines to remove
```

---

## Prop Requirements Summary

| Prop | Required? | Source | Implementation |
|------|-----------|--------|----------------|
| `school` | ✅ Yes | Passed through | No change needed |
| `studentData` | ✅ Yes | `createStudentData(userProfile)` | NEW helper function |
| `onCardClick` | ⚠️ Optional | `handleViewDetails` | Already exists |
| `onAddToApplications` | ⚠️ Optional | `handleAddToApplications` | Already exists |
| `generateInsights` | ⚠️ **CRITICAL** | NEW function | **REQUIRED for button** |
| `getScholarshipsCount` | ⚠️ Optional | NEW function | Can return 0 initially |
| `computePercentiles` | ⚠️ Optional | NEW function | Can skip initially |
| `isFirst` | ⚠️ Optional | Can skip | Not needed |

---

## Risk Assessment

### High Risk Items (Must Test Thoroughly)
1. **generateInsights function** - If missing or wrong signature → button breaks
2. **createStudentData function** - If data transformation wrong → UI shows incorrect data
3. **Handler signatures** - onAddToApplications expects (school, insights), not just (school)

### Medium Risk Items
1. Percentile calculations - Complex math, edge cases
2. Scholarship counting - Depends on matchedScholarships structure
3. State filter interaction - Ensure counts still accurate

### Low Risk Items
1. Import statement - Straightforward
2. Delete inline component - Just deletion
3. Pass userProfile prop - Simple prop passing

---

## Testing Strategy

### Unit Tests (Phase 3)
1. **createStudentData()**
   - Test with full profile
   - Test with legacy profile
   - Test with null profile
   - Test with partial profile
   - Test with missing fields

2. **generateInsights()**
   - Test with full school object
   - Test with minimal school object
   - Test with missing major
   - Test with legacy fields

3. **computePercentiles()**
   - Test student above range
   - Test student below range
   - Test student at midpoint
   - Test missing data

### Integration Tests (Phase 3)
1. SchoolCard receives all props correctly
2. RecommendationBadge renders
3. Add to Applications calls handler with insights
4. View Details calls handler
5. State filter still works

### E2E Tests (Phase 3)
1. Click "Add to Applications" → verify alert
2. Click school card → verify modal
3. Click state filters → verify filtering
4. Verify RecommendationBadge visible on all cards

---

## File Size Impact

### Current
- ResultsPage.jsx: ~1,471 lines
- Inline SchoolCard: ~284 lines (lines 814-1098)

### After Integration
- ResultsPage.jsx: ~1,187 lines (284 lines removed)
- Added: ~80 lines (helper functions)
- **Net reduction:** ~200 lines (13.6% smaller)

---

## Success Criteria

### Must Have ✅
- [ ] Build succeeds with no errors
- [ ] Dev server runs with no errors
- [ ] All 193 schools render
- [ ] "Add to Applications" button works (shows alert)
- [ ] "View Details" button works (opens modal)
- [ ] State filter tabs work (filtering correct)
- [ ] Portfolio balance counts accurate
- [ ] RecommendationBadge visible on every card
- [ ] "Should I Apply?" logic showing recommendations
- [ ] No console errors
- [ ] All automated tests pass

### Nice to Have
- [ ] Scholarship badges showing (if implemented)
- [ ] Percentile metrics showing (if implemented)
- [ ] Improved code maintainability
- [ ] Reduced file size

---

## Next Steps

1. **Phase 3:** Write unit tests for helper functions (TDD Red phase)
2. **Phase 3:** Write integration tests for component (TDD Red phase)
3. **Phase 3:** Write E2E tests for button clicks (TDD Red phase)
4. **Phase 4:** Implement the changes (TDD Green phase)
5. **Phase 5:** Run all tests and verify pass
6. **Phase 6:** Manual click-through testing
7. **Phase 7:** User flow testing (happy/unhappy/edge)
8. **Phase 8:** Final verification

---

**End of Implementation Analysis**
