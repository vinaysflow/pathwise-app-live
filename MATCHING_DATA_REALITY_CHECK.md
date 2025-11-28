# Matching Algorithm vs Data Reality - CRITICAL ANALYSIS

## 🚨 FUNDAMENTAL PROBLEM

**The matching algorithm was coded WITHOUT checking what data actually exists in the database.**

Result: Algorithm filters out 83% of schools because they're missing `strengths` field data.

---

## 📊 DATA REALITY (CA Schools as Example)

### What We HAVE:
| Field | Real Data | Inferred Data | Combined | Coverage |
|-------|-----------|---------------|----------|----------|
| **GPA Range** | 196/203 (96.6%) | 71/203 (35%) | **196/203** | **96.6%** ✅ |
| **SAT Range** | 25/203 (12.3%) | 71/203 (35%) | **96/203** | **47.3%** ⚠️ |
| **Acceptance Rate** | 106/203 (52.2%) | N/A | **106/203** | **52.2%** ⚠️ |
| **Strengths/Majors** | 35/203 (17.2%) | **NOT INFERRED** | **35/203** | **17.2%** ❌ |
| **Tuition** | 131/203 (64.5%) | N/A | **131/203** | **64.5%** ⚠️ |
| **School Type** | 0/203 (0.0%) | N/A | **0/203** | **0%** ❌ |

### What We Have (Other Useful Fields):
- ✅ `type` (Public/Private) - exists but field name is different
- ✅ `size` - exists
- ✅ `enrollment` - exists
- ✅ `room_and_board` - exists (not `room_board`)
- ✅ `total_students` - exists
- ✅ `median_earnings_10_yrs` - exists (not `median_earnings`)
- ✅ `net_price_0_30k`, `net_price_30_48k`, etc. - income-based pricing EXISTS!
- ✅ `test_optional` - exists
- ✅ `demographics` - exists
- ✅ `religious_affiliation` - exists (useful for seminary filtering!)

---

## ❌ WHAT'S BROKEN IN MATCHING

### 1. **Program Fit Filter (Lines 453-473 in ResultsPage.jsx)**

**Current Code:**
```javascript
const programFit = calculateProgramFit(matchingProfile, school);
const isRelevant = programFit >= adaptiveThreshold; // Requires 2-5 points

// If school has NO strengths data, programFit returns 0
// So school gets filtered out!
```

**Problem:**
- `calculateProgramFit()` checks `student.major` against `school.strengths`
- Only **35/203 CA schools** (17%) have `strengths` data
- Result: **168/203 schools** (83%) are filtered out IMMEDIATELY
- User sees only 35 schools instead of 200+

**Why This Happened:**
- Algorithm assumes all schools have `strengths` field populated
- Nobody checked actual data coverage before coding
- Inference system exists for GPA/SAT but NOT for strengths

---

### 2. **Seminary Filter (Lines 394-428 in ResultsPage.jsx)**

**Current Status:**
```javascript
console.error('🟢 CHECKPOINT 10: Relevance filters DISABLED for testing');

// INLINE SEMINARY FILTER
// ⚠️ TEMPORARILY DISABLED - Testing if filters are causing issues
```

**Problem:**
- Seminary filter is COMMENTED OUT
- Even though `religious_affiliation` field EXISTS in database
- Could easily filter seminaries using this field!

**Solution:**
```javascript
// Check religious_affiliation field
if (school.religious_affiliation && /seminary|theological|divinity/i.test(school.religious_affiliation)) {
  const major = student.major;
  const isReligiousMajor = /theolog|relig|ministry|divinity|bible|pastoral/i.test(major);
  if (!isReligiousMajor) {
    return false; // Filter out
  }
}
```

---

### 3. **Field Name Mismatches**

**Algorithm Expects vs What Exists:**

| Algorithm Uses | Actual Field Name | Status |
|----------------|-------------------|--------|
| `school.type` | `school.type` | ✅ CORRECT |
| `school.school_type` | DOESN'T EXIST | ❌ WRONG |
| `school.undergrad_enrollment` | `school.enrollment` or `school.total_students` | ❌ WRONG |
| `school.room_board` | `school.room_and_board` | ❌ WRONG |
| `school.median_earnings` | `school.median_earnings_10_yrs` | ❌ WRONG |
| `school.careerOutcomes.medianStartingSalary` | Nested JSON? | ❓ UNCLEAR |

---

## 🔧 WHAT NEEDS TO BE FIXED

### Priority 1: Fix Program Fit Filter (CRITICAL)

**Option A: Make Strengths Optional** (RECOMMENDED)
```javascript
const programFit = calculateProgramFit(matchingProfile, school);

// If school has no strengths data, don't filter it out
// Instead, score it neutrally (5 points = baseline)
if (!school.strengths || school.strengths.length === 0) {
  // Don't filter out - let other dimensions determine fit
  return true;
}

// Only filter out if school HAS strengths but they don't match
const isRelevant = programFit >= adaptiveThreshold;
return isRelevant;
```

**Option B: Infer Strengths from School Name/Type**
```javascript
// If no strengths data, infer from name
if (!school.strengths || school.strengths.length === 0) {
  school.strengths = inferStrengthsFromName(school.name);
}
```

**Option C: Use `programs` or `majors` Field**
```javascript
// Check if programs/majors field exists and has data
if ((!school.strengths || school.strengths.length === 0) && school.programs) {
  school.strengths = school.programs; // Use programs as fallback
}
```

---

### Priority 2: Re-enable Seminary Filter

```javascript
// Use religious_affiliation field to filter seminaries
function filterSeminaries(school, student) {
  // Check religious_affiliation field
  const affiliation = (school.religious_affiliation || '').toLowerCase();
  const name = (school.name || '').toLowerCase();

  const isSeminary = /seminary|theological|divinity|bible college/i.test(affiliation) ||
                    /seminary|theological|divinity|apostles|bible college/i.test(name);

  if (isSeminary) {
    const major = Array.isArray(student.major) ? student.major.join(' ') : (student.major || '');
    const isReligiousMajor = /theolog|relig|ministry|divinity|bible|pastoral/i.test(major);

    if (!isReligiousMajor) {
      return false; // Filter out seminary for non-religious majors
    }
  }

  return true;
}
```

---

### Priority 3: Fix Field Name Mismatches

**In SchoolService.ts `transformToSchool()` function:**

```typescript
function transformToSchool(row: any): School {
  return {
    // ... existing fields ...

    // FIX: Use correct field names
    undergrad_enrollment: row.enrollment || row.total_students,
    room_board: row.room_and_board,
    median_earnings: row.median_earnings_10_yrs,
    school_type: row.type, // Map type to school_type

    // Use strengths OR programs OR majors (fallback chain)
    strengths: row.strengths || row.programs || row.majors || [],

    // Map career outcomes
    careerOutcomes: {
      medianStartingSalary: row.median_earnings_10_yrs,
      employmentRate: row.employment_rate,
      // ... other fields
    }
  };
}
```

---

### Priority 4: Use Income-Based Pricing

**We HAVE this data but NOT using it:**

```javascript
// Current code uses flat tuition
const tuition = student.homeState === school.state_code
  ? school.tuition_in_state
  : school.tuition_out_of_state;

// BETTER: Use income-based net price
function getNetPrice(school, student) {
  const familyIncome = student.familyIncome || student.budget * 2.5;

  if (familyIncome < 30000) return school.net_price_0_30k;
  if (familyIncome < 48000) return school.net_price_30_48k;
  if (familyIncome < 75000) return school.net_price_48_75k;
  if (familyIncome < 110000) return school.net_price_75_110k;
  return school.net_price_110k_plus;
}
```

---

## 📋 IMMEDIATE ACTION ITEMS

### 1. **Update transformToSchool() in SchoolService.ts**
- Map field names correctly
- Use fallback chain for strengths (strengths → programs → majors)
- Fix enrollment, room_board, median_earnings field names

### 2. **Fix calculateProgramFit() in programFit.ts**
- Make strengths optional (don't filter out schools with missing data)
- OR: Add inference for strengths based on school name
- OR: Use programs/majors field as fallback

### 3. **Re-enable Seminary Filter in ResultsPage.jsx**
- Use religious_affiliation field
- Filter BEFORE scoring (not after)
- Only for non-religious majors

### 4. **Update Financial Fit Scoring**
- Use income-based net price fields
- More accurate affordability calculation

### 5. **Run Data Completeness Audit**
- Document exactly what fields exist
- What coverage % they have
- Update matching logic to use available fields

---

## 🎯 THE ROOT CAUSE

**We coded the matching algorithm based on IDEAL data structure, not ACTUAL data.**

This is a classic "theory vs reality" problem:
- Theory: All schools have strengths, school_type, enrollment data
- Reality: Only 17% have strengths, 0% have school_type (it's called `type`)

**Going forward:**
1. ✅ Check database schema FIRST
2. ✅ Check data coverage BEFORE coding
3. ✅ Build matching to work with REAL data
4. ✅ Handle missing data gracefully (don't filter out 83% of schools!)

---

## 📊 CURRENT STATE SUMMARY

### What's Working:
- ✅ Academic fit (GPA matching) - 96.6% coverage
- ✅ State filtering (works perfectly)
- ✅ Classification (reach/match/safety)

### What's Broken:
- ❌ Program fit filter - filters out 83% of schools
- ❌ Seminary filter - disabled
- ❌ Field name mismatches - using wrong field names
- ❌ Not using available data (income-based pricing, religious_affiliation)

### Impact on User:
- **Before fix:** 203 CA schools → 35 schools (83% filtered out)
- **After fix:** 203 CA schools → 150-180 schools (reasonable filtering)

---

Generated: 2025-11-26
Branch: feature/scholarship-matching-v2

**Next Step:** Fix these issues in order (1, 2, 3, 4, 5) to make matching work with real data.
