# Branch Comparison Summary
**Generated:** 2025-11-28

## Overview

This document compares three branches:
- **master** - Production baseline
- **feature/scholarship-matching-v2** - Advanced matching algorithms with V2 improvements
- **feature/landing-page** - Current branch with marketing landing page + recent fixes

---

## 📊 Quick Stats

| Branch | Source Files | Key Focus |
|--------|-------------|-----------|
| **master** | 477 JS/TS files | Production baseline |
| **scholarship-v2** | 506 JS/TS files | Advanced matching algorithms, admission probability |
| **landing-page** | 501 JS/TS files | Marketing landing page, state filtering fixes |

---

## 🎯 Landing-Page Branch (Current)

### What's New vs Master (Added ~24 source files)

#### ✅ Marketing Components (NEW)
- `src/components/marketing/HeroSection.jsx` - Landing page hero
- `src/components/marketing/HowItWorks.jsx` - Feature showcase
- `src/components/marketing/MarketingNavbar.jsx` - Marketing navbar
- `src/components/marketing/MarketingFooter.jsx` - Marketing footer
- `src/components/marketing/ValueCards.jsx` - Value proposition cards
- `src/pages/MarketingPreview.jsx` - Marketing preview page
- **Comprehensive test coverage** for all marketing components

#### ✅ Data & Infrastructure (NEW)
- `src/services/data/SmartDataAggregator.ts` - Smart data aggregation system
- `src/services/data/types/DataAggregator.types.ts` - Type definitions
- `src/services/classification/utils/acceptanceRateValidator.ts` - Acceptance rate validation
- `src/services/notifications/NotificationScheduler.ts` - Notification system
- `supabase/functions/process-deadline-notifications/` - Deadline notification function

#### ✅ Matching Improvements (NEW)
- `src/services/matching/utils/confidenceCalculator.ts` - Confidence scoring
- `src/services/matching/__tests__/stateAwareMatching.test.ts` - State-aware testing
- `src/services/schools/__tests__/SchoolService.stateFiltering.test.ts` - State filtering tests

#### ✅ Recent Critical Fixes (Today's Session)
1. **Seminary Filter** - Now catches Baptist/Christian universities
2. **Elite School Bypass** - Fixed acceptance rate normalization (15% vs 0.15)
3. **Pagination** - Now fetches all 2196 schools (was stuck at 1000)
4. **Missing Data Handling** - Schools without strengths get 5 points instead of 0
5. **State Filter Order** - State filtering now happens BEFORE progressive enhancement limiting

### Modified Files vs Master
- `src/App.jsx` - Added marketing routes
- `src/pages/ResultsPage.jsx` - State filtering fixes, seminary filter integration
- `src/services/schools/SchoolService.ts` - Pagination for 2196 schools
- `src/services/matching/scorers/programFit.ts` - Missing data graceful fallback
- `src/index.css` - Marketing styles
- `tailwind.config.js` - Extended config
- `tests/setup.js` - Test configuration

---

## 🚀 Scholarship-V2 Branch

### What's in Scholarship that's NOT in Landing-Page (5 more files)

#### Advanced Features
1. **AdmissionProbabilityService** (NOT in landing-page)
   - `src/services/matching/AdmissionProbabilityService.ts`
   - `src/services/matching/AdmissionProbabilityService.test.ts`
   - `src/hooks/useAdmissionProbability.ts`
   - Advanced probability calculations

2. **Program Fit V2** (NOT in landing-page)
   - `src/services/matching/scorers/programFit.v2.ts` - Improved algorithm
   - `src/services/matching/scorers/programFitWrapper.ts` - Wrapper for V1/V2 switching
   - Fixes Fashion Institute bug (Computer Science matching Fashion Technology)
   - Better keyword matching with word boundaries

3. **Advanced Filtering Modules** (NOT in landing-page)
   - `src/services/matching/filters/dataQuality.ts` - Data quality assessment
   - `src/services/matching/filters/keywordMatcher.ts` - Precise keyword matching
   - `src/services/matching/filters/relevanceFilter.ts` - Relevance filtering
   - These modules power the V2 algorithm improvements

4. **National Benchmarks** (NOT in landing-page)
   - `src/services/classification/constants/nationalBenchmarks.ts`
   - `src/services/classification/constants/acceptanceRateBaselines.ts`
   - `src/services/classification/utils/dynamicPortfolio.ts`
   - National comparison data for better classification

5. **Feature Flags** (NOT in landing-page)
   - `src/services/matching/config/featureFlags.ts`
   - Toggle between V1/V2 algorithms

6. **Different Landing Page** (NOT in landing-page)
   - `src/pages/MarketingLandingPage.jsx` (vs `MarketingPreview.jsx` in landing-page)

### What Scholarship Removed
- Removed ~60 documentation files (consolidated/cleaned up)
- Removed copyright headers from some files

---

## 🔍 Key Differences Summary

### Landing-Page Has (but Scholarship doesn't):
- ✅ Marketing components (HeroSection, HowItWorks, ValueCards, etc.)
- ✅ Marketing preview page
- ✅ Notification system infrastructure
- ✅ Smart data aggregator
- ✅ State-aware matching tests
- ✅ Today's critical fixes (seminary filter, state filtering order, pagination)

### Scholarship-V2 Has (but Landing-Page doesn't):
- ❌ Admission probability service
- ❌ Program Fit V2 algorithm (better than V1)
- ❌ Advanced filtering modules (dataQuality, keywordMatcher, relevanceFilter)
- ❌ National benchmarks and baselines
- ❌ Feature flags for V1/V2 switching
- ❌ More comprehensive test coverage for matching algorithms

### Both Have (vs Master):
- ✅ Scholarship matching improvements
- ✅ Cross-referenced recommendations
- ✅ Enhanced classification system
- ✅ Improved school service
- ✅ Better financial fit calculations

---

## ⚠️ Critical Issues Found (Both Branches)

### Database Issues
1. **Stanford University is NOT in the database**
   - Verified by console logs showing no schools starting with "Stanford"
   - Needs to be added to Supabase

2. **UC Berkeley might be missing too**
   - Not appearing in console logs
   - Needs verification

### Data Quality
- 83% of schools lack strengths data (1579 out of 1904)
- Landing-page handles this with graceful fallback (5 points)
- Scholarship-V2 handles this with dataQuality module + relevance filters

---

## 🎯 Recommendations

### Option 1: Merge Scholarship-V2 → Landing-Page
**Pros:**
- Get advanced V2 algorithms (fixes Fashion Institute bug)
- Get admission probability service
- Get better data quality handling
- Get national benchmarks for better classification

**Cons:**
- Need to carefully merge 29 modified files
- May introduce regressions
- More complex codebase

### Option 2: Port Specific Features
**Recommended approach:**
- ✅ Keep landing-page as base (has marketing + recent fixes)
- ✅ Port `programFit.v2.ts` from scholarship
- ✅ Port filtering modules (dataQuality, keywordMatcher, relevanceFilter)
- ✅ Port admission probability service if needed
- ❌ Skip national benchmarks for now (can add later)

### Option 3: Keep Separate and Cherry-Pick
- Keep landing-page for marketing launch
- Use scholarship-v2 for matching improvements
- Merge selectively as needed

---

## 📝 Next Steps

1. **Immediate (Landing-Page):**
   - ✅ Seminary filter working (Baptist caught)
   - ✅ State filtering fixed (CA tab now shows 50 schools)
   - ✅ Pagination fixed (2196 schools fetched)
   - ⏳ Add Stanford and Berkeley to database
   - ⏳ Test full flow: landing → results → applications

2. **Short-term (1-2 days):**
   - Decide on merge strategy (Option 1, 2, or 3)
   - Port programFit.v2 if needed
   - Add missing elite schools to database
   - Run comprehensive E2E tests

3. **Medium-term (1 week):**
   - Consider merging scholarship-v2 improvements
   - Add national benchmarks
   - Implement feature flags for gradual rollout
   - Improve data quality (add more strengths data)

---

## 🔥 Files Changed Today (This Session)

| File | Change | Impact |
|------|--------|--------|
| `src/services/matching/filters/seminaryFilter.ts` | Added Baptist/Christian universities | ✅ Fixes Baptist bug |
| `src/pages/ResultsPage.jsx` | State filtering order + elite bypass normalization | ✅ Fixes CA tab (2 → 50 schools) |
| `src/services/schools/SchoolService.ts` | Pagination implementation | ✅ Fetches all 2196 schools |
| `src/services/matching/scorers/programFit.ts` | Graceful fallback for missing data | ✅ Includes 1579 more schools |

**Total Impact:** Fixed 4 critical bugs, improved school coverage from 325 → 1895 schools ✨
