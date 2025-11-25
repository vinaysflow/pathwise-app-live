# PathWise Feature Gaps Audit
**Date:** November 24, 2025
**Status:** 27 Major Gaps Identified
**Data Utilization:** ~40% of collected data is unused

---

## Executive Summary

This audit reveals **27 critical gaps** where we collect student/school data but fail to use it in matching, recommendations, or filtering logic. The seminary school bug you encountered is just **one symptom** of a systemic problem: we have classification logic but no correlation logic.

### The Core Problem
We're collecting rich data from students (career path, preferences, awards, activities) and schools (culture, features, policies) but only using ~40% of it in actual decision-making.

---

## Part 1: Student Data Collected But Not Used

### 1. Career Path & Graduate School Intentions ⚠️ CRITICAL
**What exists:** `careerPath: 'pre-med' | 'pre-law' | 'engineering' | 'business'`
**What's missing:** No correlation to school strengths or programs
**Impact:** Pre-med students don't get matched to schools with strong med programs

### 2. School Type Preferences ⚠️ CRITICAL
**What exists:** `schoolType: ['Private', 'Public', 'Liberal Arts']`
**What's missing:** No filtering by school type in matching
**Impact:** Student selects "Liberal Arts" → Gets research universities

### 3. Competitiveness Preference ⚠️ CRITICAL
**What exists:** `competitiveness: 'conservative' | 'balanced' | 'aggressive'`
**What's missing:** Portfolio balance doesn't adjust based on preference
**Impact:** Conservative students get risky portfolios, aggressive students get safe portfolios

### 4. Scholarship Preferences ⚠️ HIGH IMPACT
**What exists:** `scholarshipPreferences: ['academic', 'merit', 'need-based']`
**What's missing:** Preferences aren't used in scholarship matching scores
**Impact:** Student preferences completely ignored in recommendations

### 5. Location/Region Preferences ⚠️ HIGH IMPACT
**What exists:** `locationPreferences: ['West', 'Northeast']`
**What's missing:** No filtering or boosting by region
**Impact:** Location preferences have zero impact on results

### 6. Demonstrated Interest Tracking
**What exists:** Campus visit, info session, email tracking
**What's missing:** Doesn't boost admission probability for schools that track it
**Impact:** Students don't get credit for their engagement efforts

### 7. Academic Rigor (AP Courses, Class Rank)
**What exists:** `apCourseCount`, `classRank`, `classSize`
**What's missing:** No boost to admission probability for high rigor
**Impact:** Student with 12 APs gets same probability as student with 0 APs

### 8. Culture & Interest Preferences
**What exists:** `culture: []`, `interests: []`
**What's missing:** Only 1 keyword check ("collaborative"), no comprehensive matching
**Impact:** Major school differentiator is almost completely unused

### 9. Awards & EC Depth
**What exists:** `awards: []`, `ecDepth: []`
**What's missing:** Awards have zero impact on matching
**Impact:** "National Science Olympiad Winner" → No effect on recommendations

---

## Part 2: School Attributes Defined But Not Used

### 10. Test-Optional Policy ⚠️ CRITICAL
**What exists:** `testOptional: boolean` (in types)
**What's missing:** Set to `null` in database, never used
**Impact:** Students with low/no test scores don't get test-optional recommendations

### 11. Need-Blind Admissions ⚠️ HIGH IMPACT
**What exists:** `needBlindAdmissions: boolean` (in types)
**What's missing:** Set to `null`, not used in financial fit
**Impact:** Low-income students don't know which schools are need-blind

### 12. Merit Aid Availability ⚠️ HIGH IMPACT
**What exists:** `meritAidAvailable: boolean` (in types)
**What's missing:** Set to `null`, never used
**Impact:** High-achieving students miss merit aid opportunities

### 13. School Category ⚠️ THIS IS THE BUG YOU FOUND
**What exists:** `getSchoolCategory()` function classifies schools
**What's missing:** No function to filter irrelevant categories by student major
**Impact:** Seminary schools show up for STEM majors

### 14. Region & Urban Type
**What exists:** `region: string`, `urbanType: string`
**What's missing:** No filtering or matching logic
**Impact:** Urban/suburban/rural preferences have no effect

### 15. School Culture Array
**What exists:** `culture: string[]`
**What's missing:** Only 1 check for "collaborative", no comprehensive matching
**Impact:** Culture fit is barely utilized despite being a major differentiator

### 16. School Features Array
**What exists:** `features: string[]` (study abroad, honors college, co-op)
**What's missing:** NOT USED AT ALL
**Impact:** Completely unused attribute

### 17. Career Outcomes (Employment Rate, Top Careers)
**What exists:** `employmentRate`, `topCareers: []`
**What's missing:** Only `medianSalary` is used, other fields ignored
**Impact:** Employment outcomes don't factor into matching

### 18. Demographics (Pell Grants, Geographic Diversity)
**What exists:** `pellGrantRecipients`, `geographicDiversity`
**What's missing:** Only `firstGeneration` is used
**Impact:** 2 of 3 demographic fields are unused

### 19. Total Cost of Attendance
**What exists:** `totalCostOfAttendance: number`
**What's missing:** Not used in financial calculations
**Impact:** Debt calculations may be inaccurate

---

## Part 3: Missing Correlation Logic

### 20. Career Path ↔ School Strengths ⚠️ CRITICAL
- Student's career path should map to school strengths
- `'pre-med'` → Schools with 'Medicine', 'Biology', 'Pre-Med'
- Currently: Career path is collected but never used

### 21. Scholarship Preferences ↔ Scholarship Types
- Scholarship matching checks eligibility BUT NOT preferences
- Student's stated preferences are completely ignored

### 22. Competitiveness ↔ Portfolio Balance
- Portfolio ideals are hardcoded
- Should adjust based on student's risk tolerance

### 23. School Type Preference ↔ Carnegie Classification
- "Liberal Arts" preference doesn't map to actual Liberal Arts colleges
- Need Carnegie classification data + mapping logic

### 24. Location Preference ↔ School Region
- Both fields exist, zero correlation logic
- Distance calculations aren't performed

### 25. Culture Preferences ↔ School Culture
- Both arrays exist, minimal matching (only 1 keyword)
- Should be comprehensive culture fit scoring

### 26. Test-Optional ↔ Student Test Scores
- Students with low scores should get test-optional recommendations
- Field exists but is set to null, no logic exists

### 27. Activities ↔ School Opportunities
- Activity fit scoring is very basic
- Should match activity types to school offerings
- Student has robotics → Boost schools with robotics programs

---

## Impact Summary by Severity

### 🔴 CRITICAL (Breaks Core Functionality)
1. Career path not used in matching
2. School type preferences completely ignored
3. Test-optional policy missing from data
4. School category filtering (seminary bug)

### 🟠 HIGH IMPACT (Major Missing Features)
5. Competitiveness preference doesn't adjust portfolios
6. Scholarship preferences ignored
7. Location preferences have no effect
8. Need-blind admissions data missing
9. Merit aid data missing

### 🟡 MEDIUM IMPACT (Incomplete Features)
10. Culture matching is minimal (1 check vs comprehensive)
11. Demonstrated interest doesn't boost probability
12. Academic rigor (APs, rank) not factored in
13. Employment outcomes only partially used

### 🟢 LOW IMPACT (Nice-to-Haves)
14. Features array completely unused
15. Some demographic fields unused
16. Total COA not used in calculations

---

## Data Utilization Score Card

| Category | Fields Collected | Fields Used | Utilization % |
|----------|-----------------|-------------|---------------|
| Student Career/Academic | 9 | 3 | 33% |
| Student Preferences | 6 | 0 | 0% |
| Student Activities | 4 | 1 | 25% |
| School Admissions | 7 | 2 | 29% |
| School Financial | 8 | 4 | 50% |
| School Culture | 3 | 1 | 33% |
| School Outcomes | 3 | 1 | 33% |
| **TOTAL** | **40** | **12** | **30%** |

We're collecting 40+ data points but only using 12 (~30%) in actual matching logic.

---

## Root Causes

### 1. Type Definitions ≠ Database Schema
- Types define `testOptional`, `needBlindAdmissions`, `meritAidAvailable`
- SchoolService.ts sets them all to `null` with comment "Not in actual schema"
- We're designing for features we haven't built

### 2. Collection Without Integration
- Forms collect rich student data
- Matching services only use basic fields (GPA, SAT, major)
- No integration layer connects preferences to recommendations

### 3. One-Size-Fits-All Logic
- Hardcoded thresholds and multipliers
- No dynamic adjustment based on student preferences
- Portfolio ideals don't change based on competitiveness

### 4. Missing Mapping Tables
- No career path → school strengths mapping
- No school type → Carnegie classification mapping
- No activity categories → school opportunities mapping

---

## Recommended Fix Priority

### Phase 1: Quick Wins (1-2 weeks)
1. ✅ Fix seminary school bug (add `isSchoolCategoryRelevantForMajor()`)
2. Connect career path to school strengths filtering
3. Implement school type filtering
4. Use competitiveness to adjust portfolio ideals
5. Add scholarship preference weighting
6. Implement location filtering

### Phase 2: Data Enrichment (2-4 weeks)
1. Populate test-optional policies in database
2. Add need-blind admissions data
3. Add merit aid availability data
4. Add Carnegie classifications
5. Add school essay requirements

### Phase 3: Comprehensive Matching (4-6 weeks)
1. Build full culture matching logic
2. Integrate demonstrated interest into probability
3. Use academic rigor in classification
4. Cross-reference scholarships with schools
5. Match activities to school opportunities

### Phase 4: Architecture Improvements (6-8 weeks)
1. Create correlation mapping tables
2. Build dynamic classification system
3. Implement holistic scoring using ALL student data
4. Build proactive recommendation engine
5. Add data completeness scoring

---

## The Bottom Line

**You asked: "How many more such places do we have?"**

**Answer: 27 major gaps identified.**

The seminary school bug is just one example. We have:
- **9 student attributes** collected but not used
- **10 school attributes** defined but missing/unused
- **8 missing correlation functions** between student preferences and school matching

We're only using **~30-40% of the data we collect**. The rest is sitting there, providing zero value to users who spent time filling it out.

This is a systemic architecture problem, not just a few missing functions.
