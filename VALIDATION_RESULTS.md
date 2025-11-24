# Admission Probability Engine - Validation Results

**Date**: 2025-11-19
**Status**: ⚠️ NEEDS IMPROVEMENT BEFORE PRODUCTION

---

## Executive Summary

The admission probability engine has been validated through comprehensive testing:

- **Unit Tests**: ✅ 26/26 passing (100%)
- **Integration Tests**: ✅ 11/11 passing (100%)
- **Hook Tests**: ✅ 7/7 passing (100%)
- **Total Automated Tests**: ✅ 44/44 passing (100%)

However, real-world validation revealed critical issues:

- **Data Quality**: ❌ BLOCKER - Only 71% of schools have acceptance_rate data (need 95%+)
- **Engine Accuracy**: ❌ NEEDS WORK - Only 38.5% of real-world test cases passed (need 80%+)

---

## 📊 Detailed Findings

### 1. Data Quality Assessment

**Script**: `scripts/check_data_quality.cjs`

```
📚 Total schools: 2,196

Data Completeness:
- Acceptance Rate: 1,559/2,196 (71.0%) ❌ BLOCKER
- GPA Data:          528/2,196 (24.0%) ⚠️ WARNING
- SAT Data:          968/2,196 (44.1%) ⚠️ WARNING
- ACT Data:          945/2,196 (43.0%) ⚠️ WARNING

Schools with NO data: 602/2,196 (27.4%) ⚠️ CRITICAL
```

**Verdict**: ❌ **DATA QUALITY INSUFFICIENT FOR PRODUCTION**

**Required Action**: Enrich acceptance_rate data to 95%+ coverage before production deployment.

---

### 2. Engine Accuracy Assessment

**Script**: `scripts/validate_engine_accuracy.cjs`

**Results**: 5/13 passed (38.5%)

#### Passing Test Cases ✅

1. **Median student at selective school** (UW)
   - Expected: match (40-70%)
   - Got: match (51.0%) ✅

2. **Strong student at safety school** (Western WA)
   - Expected: safety (85-99%)
   - Got: safety (95.0%) ✅

3. **Below average at highly selective** (Harvard)
   - Expected: unrealistic (0-5%)
   - Got: unrealistic (1.8%) ✅

4. **Low stats at selective school** (Stanford)
   - Expected: unrealistic (0-3%)
   - Got: unrealistic (2.0%) ✅

5. **Using ACT instead of SAT** (UW)
   - Expected: match (40-75%)
   - Got: match (51.0%) ✅

#### Failing Test Cases ❌

**Pattern 1: Top-tier schools miscategorized as "unrealistic" instead of "reach"**

1. **High achiever at Stanford**
   - Profile: GPA 4.0, SAT 1580 (near perfect)
   - Expected: reach (10-30%)
   - **Got: unrealistic (3.9%)** ❌
   - Issue: Perfect student should be "reach", not "unrealistic"

2. **Strong student at MIT**
   - Profile: GPA 3.9, SAT 1520 (excellent)
   - Expected: reach (8-25%)
   - **Got: unrealistic (4.4%)** ❌
   - Issue: Above 75th percentile should be "reach"

3. **Very strong student at Harvard**
   - Profile: GPA 3.95, SAT 1550 (excellent)
   - Expected: reach (8-25%)
   - **Got: unrealistic (3.5%)** ❌
   - Issue: Top students should have "reach" category

**Pattern 2: Match schools showing as "reach" (too pessimistic)**

4. **Strong student at UCLA**
   - Profile: GPA 3.8, SAT 1400
   - Expected: match (40-70%)
   - **Got: reach (8.0%)** ❌
   - Issue: Stats align with UCLA median but probability too low

5. **Good student at Berkeley**
   - Profile: GPA 3.85, SAT 1450
   - Expected: match (35-65%)
   - **Got: reach (11.7%)** ❌
   - Issue: Near median but probability too pessimistic

6. **High GPA, no test scores at Berkeley**
   - Profile: GPA 3.9, no tests
   - Expected: match (30-70%)
   - **Got: reach (11.7%)** ❌
   - Issue: Test-optional handling not working properly

**Pattern 3: Safety school probability too optimistic**

7. **Good student at accessible school**
   - Profile: GPA 3.5, SAT 1200
   - Expected: safety (70-90%)
   - **Got: safety (95.0%)** ❌
   - Issue: Probability 5% too high (within safety category but outside range)

---

## 🔍 Root Cause Analysis

### Issue 1: Missing GPA Data Forces Estimation

**Observation**: Most schools show `GPA source=estimated` instead of `real`

**Impact**: When GPA data is missing, the algorithm uses **estimation mode** which is less accurate:
- Stanford, MIT, Harvard: All using GPA estimation
- UCLA, Berkeley: Missing SAT/ACT data AND using GPA estimation
- Western WA: Using GPA estimation but has SAT data

**Evidence from validation**:
```
Stanford:  gpaDataSource='estimated', testScoreDataSource='sat'
MIT:       gpaDataSource='estimated', testScoreDataSource='sat'
Harvard:   gpaDataSource='estimated', testScoreDataSource='sat'
UCLA:      gpaDataSource='estimated', testScoreDataSource='unavailable'
Berkeley:  gpaDataSource='estimated', testScoreDataSource='unavailable'
```

### Issue 2: Category Boundaries Too Conservative

**Current Categorization** (from admissionProbability.js:194-209):
```javascript
if (probability >= 0.80) return 'safety';
if (probability >= 0.40) return 'match';
if (probability >= 0.10) return 'reach';
return 'unrealistic';
```

**Problem**: The 10% threshold for "reach" is too strict:
- Students with 3.9%,  4.4%, 3.5% probability → labeled "unrealistic"
- But these are **competitive applicants** at top schools (should be "reach")
- A 4% probability at Stanford (4% acceptance rate) should be "reach", not "unrealistic"

### Issue 3: Missing SAT/ACT Data for Many Schools

**Impact**: UC schools (UCLA, Berkeley) show `testScoreDataSource='unavailable'`
- Algorithm defaults to neutral factor (1.0) when test data missing
- This reduces accuracy significantly

---

## 💡 Recommendations

### Short-Term (Required for Production)

1. **Data Enrichment - BLOCKER** (Priority 1)
   - Enrich acceptance_rate data from 71% → 95%+ coverage
   - Focus on enriching GPA data for top 200 schools (currently only 24% have GPA data)
   - Enrich SAT/ACT data for UC system schools (currently missing)
   - **Estimated effort**: 2-3 days
   - **Impact**: Will dramatically improve accuracy

2. **Adjust Category Boundaries** (Priority 2)
   - Lower "reach" threshold from 10% → 5%
   - This will correctly categorize top students at elite schools as "reach" instead of "unrealistic"
   - **Code change**: `src/services/matching/admissionProbability.js:194-209`
   - **Estimated effort**: 15 minutes + retest
   - **Impact**: Should improve accuracy to 70-80%

3. **Add Strong Disclaimers** (Priority 3)
   - UI must clearly state: "Based on academic metrics only (GPA, test scores)"
   - Warn: "Does not account for essays, extracurriculars, demographics, or holistic review"
   - Show data quality indicator: "This school's data: GPA=estimated, Test scores=available"
   - **Estimated effort**: 1-2 hours
   - **Impact**: Sets proper user expectations

### Medium-Term (Post-Launch Improvements)

4. **Improve Estimation Algorithm**
   - Current estimation is too simple (based only on acceptance_rate)
   - Could use SAT/ACT percentiles to infer GPA ranges
   - **Estimated effort**: 2-3 days

5. **Add Holistic Factors**
   - Account for essays quality (scale 1-5)
   - Account for extracurriculars (scale 1-5)
   - Account for legacy/first-gen/URM status
   - **Estimated effort**: 1-2 weeks

6. **Test-Optional Handling**
   - Better handling for schools that are test-optional
   - Don't penalize students who choose not to submit scores
   - **Estimated effort**: 2-3 days

---

## 📋 Action Plan

### Phase 1: Data Enrichment (BLOCKER - Week 1)

- [ ] Run data enrichment for acceptance_rate (target: 95%+ coverage)
- [ ] Enrich GPA data for top 200 most-applied schools
- [ ] Enrich SAT/ACT data for UC system schools
- [ ] Re-run data quality checker to verify improvement

### Phase 2: Algorithm Tuning (Week 1)

- [ ] Adjust category boundaries (reach: 10% → 5%)
- [ ] Re-run accuracy validation
- [ ] Target: 80%+ accuracy on real-world test cases
- [ ] If <80%, iterate on weights and thresholds

### Phase 3: UI Integration (Week 2)

- [ ] Add strong disclaimers to UI
- [ ] Show data quality indicators (estimated vs real data)
- [ ] Build AdmissionProbabilityCard component
- [ ] Add feature flag for controlled rollout

### Phase 4: Production Validation (Week 2-3)

- [ ] Soft launch to 10% of users
- [ ] Collect user feedback on accuracy
- [ ] Monitor for errors/issues
- [ ] Adjust algorithm based on feedback

---

## ✅ What's Working Well

1. **Automated Tests**: 100% passing (44/44)
   - Core algorithm is solid
   - Service layer integration works
   - React hooks work correctly

2. **Graceful Degradation**: Works as designed
   - Missing GPA data → uses estimation
   - Missing test scores → uses neutral factor (1.0)
   - Missing school → returns error object (not crash)

3. **Safety/Unrealistic Categories**: Accurate
   - Correctly identifies truly unrealistic cases
   - Correctly identifies safety schools
   - Match schools work well when data is available

4. **Performance**: Fast (<100ms per calculation)
   - Caching works
   - No performance bottlenecks

---

## 🎯 Success Metrics for Next Validation

**Must Pass**:
- Data quality: ≥95% schools have acceptance_rate ✅
- Engine accuracy: ≥80% of real-world test cases pass ✅
- Zero crashes on valid inputs ✅
- Graceful degradation on missing data ✅

**Should Pass**:
- GPA data: ≥50% of schools (currently 24%)
- SAT/ACT data: ≥70% of schools (currently 44%)
- Performance: <100ms per calculation ✅

**Nice to Have**:
- User feedback: "Reasonable" ratings from 80%+ of users
- A/B test: New engine performs ≥ old system (if applicable)

---

## 📝 Conclusion

The admission probability engine has a **solid foundation** (100% automated tests passing) but requires **data enrichment and algorithm tuning** before production deployment.

**Current State**:
- ✅ Core engine works correctly
- ✅ Graceful degradation works
- ❌ Data quality insufficient (71% vs 95% required)
- ❌ Algorithm too conservative (38.5% vs 80% required)

**Path to Production**:
1. Data enrichment (2-3 days) - **BLOCKER**
2. Algorithm tuning (1 day) - **HIGH PRIORITY**
3. UI disclaimers (1-2 hours) - **REQUIRED**
4. Soft launch with monitoring (1-2 weeks) - **PRUDENT**

**Estimated Timeline**: 2-3 weeks to production-ready

**Risk Level**: Medium (can deploy with strong disclaimers, but accuracy needs improvement)

---

**Validation Completed By**: Claude (AI Assistant)
**Validation Date**: 2025-11-19
**Next Review**: After data enrichment and algorithm tuning
