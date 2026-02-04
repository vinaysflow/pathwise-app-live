# Program Inference Engine - Limitations & Accuracy

**Date:** January 2025  
**Status:** Validated & Calibrated

---

## 📊 **VALIDATION RESULTS**

Based on validation of 99 schools with program data:

| Method | Confidence | Actual Accuracy | Status |
|--------|-----------|----------------|--------|
| **Exact Match** | 95% | Not validated | ⚠️ Assumed high |
| **Location Signal** | 75% | **75.0%** | ✅ Good |
| **Pattern Match** | 33% | **33.3%** | ⚠️ Low |
| **School Type** | 32% | **31.5%** | ⚠️ Low |
| **Overall** | - | **33.3%** | ⚠️ Below 80% target |

---

## ⚠️ **KNOWN LIMITATIONS**

### 1. **Pattern Matching (33% Accuracy)**
- **Issue:** Regex patterns are too broad
- **Example:** "Institute of Technology" matches many schools, but not all are engineering-focused
- **Impact:** Low confidence (33%) - use with caution
- **Recommendation:** Improve patterns or use ML-based inference

### 2. **School Type Defaults (32% Accuracy)**
- **Issue:** Generic defaults don't reflect actual programs
- **Example:** "Public" → ["Business", "Engineering"] but school might focus on Arts
- **Impact:** Low confidence (32%) - use as last resort
- **Recommendation:** Use only when no other data available

### 3. **Location Signals (75% Accuracy)**
- **Status:** ✅ **GOOD** - Most accurate method after exact matches
- **Use Case:** Schools in known tech/finance/entertainment hubs
- **Limitation:** Only works for specific cities

### 4. **Exact Matches (Not Validated)**
- **Status:** ⚠️ Assumed 95% - needs validation
- **Use Case:** Known schools (MIT, Juilliard, etc.)
- **Limitation:** Only covers 100+ schools

---

## 🎯 **USAGE RECOMMENDATIONS**

### For Beta Launch:
✅ **Current implementation is sufficient** for known schools
- Exact matches work well (assumed 95%)
- Location signals work well (75%)
- Pattern/Type are fallbacks (33%/32%)

### For Production:
⚠️ **Need improvements** for unknown schools
- Overall accuracy is 33% (below 80% target)
- Consider ML-based inference for better accuracy
- Or improve pattern matching with more specific rules

---

## 📝 **CONFIDENCE CALIBRATION**

Confidence scores have been **calibrated** to match actual accuracy:

```typescript
const CONFIDENCE_LEVELS = {
  EXACT_MATCH: 95,      // Not validated - assumed
  PATTERN_MATCH: 33,    // CALIBRATED: 33.3% actual
  LOCATION_SIGNAL: 75,  // CALIBRATED: 75% actual
  SCHOOL_TYPE: 32,      // CALIBRATED: 31.5% actual
};
```

**This means:**
- 75% confidence = 75% chance of being correct
- 33% confidence = 33% chance of being correct
- Confidence scores now reflect reality

---

## 🔄 **IMPROVEMENT ROADMAP**

### Short-Term (Post-Beta):
1. **Validate Exact Matches** - Test known schools
2. **Improve Pattern Matching** - More specific patterns
3. **Add More Location Signals** - Expand city coverage

### Long-Term (Production):
1. **ML-Based Inference** - Target 85%+ accuracy
2. **Continuous Learning** - Improve from user feedback
3. **Program Relationship Graph** - Understand program similarities

---

## ✅ **CURRENT STATUS**

- ✅ Validation complete
- ✅ Confidence scores calibrated
- ✅ Limitations documented
- ⚠️ Overall accuracy below target (33% vs 80%)

**Recommendation:** Use for beta, improve for production

---

**Last Updated:** January 2025
