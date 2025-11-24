# Admission Probability Engine - Validation & Verification Plan

**Purpose**: Ensure the admission probability recommendations are accurate, reliable, and production-ready.

**Last Updated**: 2025-11-19

---

## ✅ Current Validation Status

### Phase 1: Core Algorithm (COMPLETED ✅)
- **26/26 unit tests passing**
- Pure functions tested in isolation
- Edge cases covered (missing data, invalid inputs, extreme values)
- All test cases from TESTING_CHECKLIST.md passing

### Phase 2: Service Layer (COMPLETED ✅)
- **11/11 integration tests passing**
- Database integration validated
- Real school data tested (Stanford, MIT, Harvard, UCLA, etc.)
- Error handling verified
- Data transformation validated (percentage → decimal conversion)

### Phase 3: React Hook (COMPLETED ✅)
- **7/7 hook tests passing**
- Loading/error/data states validated
- Cleanup on unmount verified
- Re-fetching on input changes tested

**Total: 44/44 tests passing (100%)**

---

## 🔍 Additional Validation Needed

### 1. Real-World Accuracy Validation

#### Manual Spot Checks (Required before production)

Create a validation script that compares our results against known outcomes:

```javascript
// scripts/validate_accuracy.cjs
const testCases = [
  {
    name: "High achiever at Stanford",
    profile: { gpa: 4.0, sat_score: 1580 },
    school: "Stanford University",
    expectedCategory: "reach", // Stanford is reach even for top students
    expectedProbabilityRange: [0.10, 0.25] // ~15-20% realistic
  },
  {
    name: "Strong student at safety school",
    profile: { gpa: 3.8, sat_score: 1400 },
    school: "Western Washington University",
    expectedCategory: "safety",
    expectedProbabilityRange: [0.85, 0.95]
  },
  {
    name: "Average student at match school",
    profile: { gpa: 3.5, sat_score: 1200 },
    school: "Western Washington University",
    expectedCategory: "match",
    expectedProbabilityRange: [0.60, 0.85]
  },
  {
    name: "Below average at reach school",
    profile: { gpa: 3.2, sat_score: 1100 },
    school: "Harvard University",
    expectedCategory: "unrealistic",
    expectedProbabilityRange: [0.0, 0.05]
  }
];
```

**Action Item**: Run this script and verify results align with counselor expectations.

---

### 2. Data Quality Validation

#### Check Data Completeness

```sql
-- Check schools with missing critical data
SELECT
  COUNT(*) as total_schools,
  COUNT(acceptance_rate) as has_acceptance_rate,
  COUNT(gpa_25) as has_gpa_data,
  COUNT(sat_25th) as has_sat_data,
  COUNT(act_25th) as has_act_data
FROM schools;
```

**Expected Results**:
- All schools should have `acceptance_rate` (required for algorithm)
- 50%+ should have GPA data (else we use estimation)
- 70%+ should have SAT/ACT data (for test-optional era)

**Action Item**: If acceptance_rate is missing for >5% of schools, flag for data enrichment.

---

### 3. Algorithm Boundary Testing

#### Test Edge Cases

```javascript
// Extreme GPA cases
testCase({ gpa: 5.0, sat_score: 1600 }, "Harvard") // Max weighted GPA
testCase({ gpa: 2.0, sat_score: 800 }, "Harvard")  // Minimum scores

// Missing data scenarios
testCase({ gpa: 3.7, sat_score: null }, "Stanford") // No test scores
testCase({ gpa: 3.7, act_score: 35 }, "Stanford")   // ACT instead of SAT
testCase({ gpa: null, sat_score: 1400 }, "Stanford") // No GPA (should error)

// Estimation mode
testSchoolWithMissingGPA({ gpa: 3.8, sat_score: 1400 })

// Invalid inputs
testCase(null, "Stanford")           // Null profile
testCase({ gpa: 3.7 }, null)         // Null school
testCase({ gpa: -1, sat_score: 1400 }, "Stanford") // Invalid GPA
```

**Status**: ✅ These are covered in existing unit tests (admissionProbability.test.js)

---

### 4. Statistical Validation

#### Compare Against Historical Data

If available, validate our predictions against actual acceptance data:

```javascript
// For schools where we have historical student outcomes
const historicalValidation = [
  {
    profile: { gpa: 3.8, sat_score: 1450 },
    school: "UCLA",
    actualOutcome: "accepted",
    ourPrediction: 0.65, // match category
    valid: true // Prediction was reasonable
  }
];
```

**Action Item**: Partner with college counselor to validate 10-20 predictions against real student outcomes.

---

### 5. Metadata Accuracy Validation

Verify the metadata we return is accurate:

```javascript
testMetadata({
  school: "Stanford University",
  profile: { gpa: 3.7, sat_score: 1350 },
  expectedMetadata: {
    gpaDataSource: "estimated", // Stanford has no GPA data
    testScoreDataSource: "sat",
    schoolName: "Stanford University"
  }
});
```

**Status**: ✅ Validated in integration tests

---

## 🎯 Acceptance Criteria for Production

### Must Pass (Blocker):

1. ✅ **100% test coverage** on core algorithm
2. ✅ **Zero errors** for valid inputs
3. ✅ **Graceful degradation** for missing data
4. ✅ **Consistent categorization** (reach/match/safety)
5. ⏳ **Manual validation** by college counselor (10+ cases)
6. ⏳ **Data quality check** (acceptance_rate present for 95%+ schools)

### Should Pass (High Priority):

7. ✅ **Performance**: <100ms per calculation
8. ✅ **Caching**: Reduces repeated DB queries
9. ⏳ **Boundary testing**: All edge cases documented and tested
10. ⏳ **User feedback**: 3+ users validate results are "reasonable"

### Nice to Have:

11. ⏳ **A/B testing**: Compare against existing recommendation system
12. ⏳ **Monitoring**: Track prediction accuracy over time
13. ⏳ **Explainability**: Can we explain WHY a school is reach/match/safety?

---

## 🔧 Validation Scripts

### Script 1: Accuracy Validator

**File**: `scripts/validate_engine_accuracy.cjs`

```javascript
/**
 * Validates admission engine accuracy against known cases
 */
const { AdmissionProbabilityService } = require('../src/services/matching/AdmissionProbabilityService');

const testCases = [
  // Add 20+ real-world test cases
];

async function validateAccuracy() {
  let passed = 0;
  let failed = 0;

  for (const testCase of testCases) {
    const result = await AdmissionProbabilityService.calculateForSchool(
      testCase.profile,
      testCase.school
    );

    // Check category matches
    if (result.category !== testCase.expectedCategory) {
      console.error(`❌ FAILED: ${testCase.name}`);
      console.error(`   Expected: ${testCase.expectedCategory}, Got: ${result.category}`);
      failed++;
    } else {
      console.log(`✅ PASSED: ${testCase.name}`);
      passed++;
    }
  }

  console.log(`\n📊 Results: ${passed}/${testCases.length} passed`);
  return failed === 0;
}

validateAccuracy().then(success => process.exit(success ? 0 : 1));
```

**Usage**: `node scripts/validate_engine_accuracy.cjs`

---

### Script 2: Data Quality Checker

**File**: `scripts/check_data_quality.cjs`

```javascript
/**
 * Checks data quality in schools table
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function checkDataQuality() {
  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  );

  // Total schools
  const { count: totalSchools } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true });

  // Schools with acceptance_rate
  const { count: withAcceptanceRate } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .not('acceptance_rate', 'is', null);

  // Schools with GPA data
  const { count: withGPA } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .not('gpa_25', 'is', null);

  // Schools with SAT data
  const { count: withSAT } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .not('sat_25th', 'is', null);

  console.log('📊 Data Quality Report\n');
  console.log(`Total schools: ${totalSchools}`);
  console.log(`With acceptance_rate: ${withAcceptanceRate} (${(withAcceptanceRate/totalSchools*100).toFixed(1)}%)`);
  console.log(`With GPA data: ${withGPA} (${(withGPA/totalSchools*100).toFixed(1)}%)`);
  console.log(`With SAT data: ${withSAT} (${(withSAT/totalSchools*100).toFixed(1)}%)`);

  // Check for blocker issues
  if (withAcceptanceRate / totalSchools < 0.95) {
    console.error('\n⚠️  WARNING: <95% of schools have acceptance_rate!');
    console.error('   This is required for the algorithm to work.');
    return false;
  }

  console.log('\n✅ Data quality sufficient for production');
  return true;
}

checkDataQuality().then(success => process.exit(success ? 0 : 1));
```

**Usage**: `node scripts/check_data_quality.cjs`

---

### Script 3: Comparative Validator

**File**: `scripts/compare_recommendations.cjs`

Compare our engine against existing system (if any):

```javascript
/**
 * Compare new engine vs existing recommendations
 */

// For each application in database:
// 1. Get student profile
// 2. Get school name
// 3. Calculate our probability
// 4. Compare to existing classification (if any)
// 5. Flag major discrepancies

// This helps identify if new engine produces wildly different results
```

---

## 📋 Pre-Production Checklist

Before deploying to production, verify:

- [ ] All 44 tests passing
- [ ] Data quality check passes (>95% have acceptance_rate)
- [ ] Accuracy validator passes (>90% of test cases correct)
- [ ] College counselor review completed (signed off)
- [ ] Performance benchmarks met (<100ms average)
- [ ] Error handling tested (graceful degradation confirmed)
- [ ] Edge cases documented (in this file)
- [ ] Monitoring/logging added (track errors in production)
- [ ] Feature flag ready (can disable if issues found)
- [ ] Rollback plan documented

---

## 🚨 Known Limitations

Document what the engine CANNOT do:

1. **No holistic review**: We only use GPA/test scores, not essays, extracurriculars, etc.
2. **No demographic factors**: We don't account for legacy, first-gen, URM status
3. **Limited to quantitative data**: Misses "soft" factors colleges consider
4. **Estimation mode**: When GPA data missing, we estimate based on acceptance_rate
5. **No test-optional handling**: We treat missing test scores as neutral (1.0 factor)

**User messaging**: "This is a statistical probability based on academic metrics only. Actual admissions decisions consider many other factors."

---

## 📊 Ongoing Monitoring (Post-Launch)

After production deployment:

1. **Track usage**: How many calculations per day?
2. **Monitor errors**: Any schools consistently failing?
3. **Collect feedback**: Do users find it accurate?
4. **Compare outcomes**: Did students get in where we predicted?
5. **Update algorithm**: Adjust weights based on real-world feedback

---

**Next Actions**:
1. ✅ Complete all unit/integration/hook tests
2. ⏳ Create accuracy validation script
3. ⏳ Run data quality check
4. ⏳ Get counselor sign-off on 10+ test cases
5. ⏳ Add to UI with appropriate disclaimers
6. ⏳ Deploy behind feature flag
7. ⏳ Monitor for 1 week before full rollout
