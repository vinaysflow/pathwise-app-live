# PathWise Matching Ecosystem Architecture

**Date:** 2025-11-13
**Status:** Production System Documentation

This document explains how ALL matching engines, classification systems, and portfolio analysis tools interact in the PathWise application.

---

## 🏗️ **System Architecture Overview**

```
┌─────────────────────────────────────────────────────────────────┐
│                     STUDENT PROFILE (INPUT)                      │
│  GPA, SAT/ACT, Major, Income, Budget, State, Activities, etc.  │
└────────────┬────────────────────────────────────────────────────┘
             │
             ├──────────────────────────┬──────────────────────────┐
             │                          │                          │
             ▼                          ▼                          ▼
    ┌────────────────┐        ┌────────────────┐        ┌────────────────┐
    │  SCHOOL        │        │ SCHOLARSHIP    │        │ CLASSIFICATION │
    │  MATCHING      │        │ MATCHING       │        │ SYSTEM         │
    │  ENGINE        │        │ ENGINE         │        │                │
    └────┬───────────┘        └───────┬────────┘        └───────┬────────┘
         │                            │                         │
         │ Match Scores               │ Match Scores            │ Reach/Match/Safety
         │ (0-100 points)             │ (0-100 points)          │ + Admission %
         │                            │                         │
         ▼                            ▼                         ▼
    ┌────────────────────────────────────────────────────────────────┐
    │                     RESULTS PAGE                                │
    │  - Ranked Schools (sorted by match score)                      │
    │  - Scholarships per School (cross-referenced)                  │
    │  - Classification Badge (Reach/Match/Safety)                   │
    └────────┬───────────────────────────────────────────────────────┘
             │
             │ User adds schools to application list
             ▼
    ┌────────────────────────────────────────────────────────────────┐
    │                   APPLICATIONS LIST                             │
    │  [School 1, School 2, School 3, ...]                           │
    └────────┬───────────────────────────────────────────────────────┘
             │
             │ Passed to Portfolio Balancer
             ▼
    ┌────────────────────────────────────────────────────────────────┐
    │              PORTFOLIO BALANCE ANALYZER                         │
    │  - Re-classifies ALL schools (using student's current profile)│
    │  - Counts: Reach, Match, Safety, Possible                     │
    │  - Calculates Balance Score (0-100)                           │
    │  - Assigns Risk Level (Low/Moderate/High)                     │
    │  - Generates Recommendations                                   │
    └────────┬───────────────────────────────────────────────────────┘
             │
             ▼
    ┌────────────────────────────────────────────────────────────────┐
    │                   DASHBOARD DISPLAY                             │
    │  📊 Portfolio Balance Widget                                   │
    │     - 4 stat boxes (Reach/Match/Safety/Possible)              │
    │     - Balance score with letter grade (A-F)                    │
    │     - Risk level indicator                                     │
    │     - Actionable recommendations                               │
    └────────────────────────────────────────────────────────────────┘
```

---

## 🎯 **1. School Matching Engine**

**Location:** `src/services/matching/`

### Purpose
Calculates how well a school fits a student's profile across 6 dimensions.

### Input
- **Student Profile:** GPA, SAT/ACT, major, income, budget, state, activities
- **School Data:** 379 schools with acceptance rates, SAT ranges, programs, earnings, etc.

### Algorithm (0-100 points)
```javascript
Total Score = Academic Fit (30) + Financial Fit (25) + Program Fit (20)
              + Campus Fit (15) + Outcomes Fit (10) + Activity Fit (10)
```

### Output
```typescript
{
  totalScore: 85,           // 0-100
  academicFit: 28,          // 0-30
  financialFit: 22,         // 0-25
  programFit: 18,           // 0-20
  campusFit: 12,            // 0-15
  outcomesFit: 8,           // 0-10
  activityFit: 7,           // 0-10
  qualityScore: 85          // Weighted by school quality
}
```

### Where Used
- **ResultsPage:** Ranks all 379 schools by match score
- **useMatching Hook:** Provides real-time matching for React components
- **InstantMatchPreview:** Shows live match preview during onboarding

### Key Functions
- `calculateEnhancedMatch(student, school)` → Full scoring breakdown
- `calculateMatchScore(student, school)` → Legacy total score only

---

## 🎓 **2. Scholarship Matching Engine**

**Location:** `src/services/scholarships/`

### Purpose
Matches scholarships to students and cross-references with their school applications.

### Input
- **Student Profile:** Same as school matching + additional fields
- **Scholarships Database:** 60+ scholarships (federal, state, institutional, external)

### Algorithm (3-Tier System)
```javascript
Tier 1: Likely Aid         // High-confidence estimates (Pell Grant, state aid)
Tier 2: Worth Applying For // Prioritized opportunities (good ROI/effort ratio)
Tier 3: Reach Opportunities// Competitive but high-value
```

### Output
```typescript
{
  likelyAid: {
    total: 15000,              // Estimated amount
    items: [scholarships],
    confidence: 85             // 0-100
  },
  priorityApplications: {
    total: 25000,
    items: [scholarships],
    estimatedHours: 40         // Total application time
  },
  reachOpportunities: {
    total: 50000,
    items: [scholarships]
  }
}
```

### Cross-Reference with Schools
When showing school results, scholarships are filtered by:
1. **School-specific aid:** Institutional scholarships for that school
2. **State aid:** If student's state matches school's state
3. **Universal:** Federal scholarships available at any school

### Where Used
- **ScholarshipsPage:** Main scholarship discovery
- **ResultsPage:** Shows scholarships per school (cross-referenced)
- **ScholarshipMatchingService:** Core matching logic

---

## 🏷️ **3. Classification System**

**Location:** `src/services/classification/`

### Purpose
Classifies schools as **Reach, Match, Safety, or Possible Match** based on admission probability.

### Input
- **Student Profile:** GPA, SAT/ACT scores
- **School Data:** Acceptance rate, SAT/GPA ranges

### Algorithm
```javascript
// Step 1: Calculate student's percentile vs school's admitted students
studentPercentile = (student.SAT - school.SAT_25th) / (school.SAT_75th - school.SAT_25th)

// Step 2: Calculate raw admission probability
rawChance = baseAcceptanceRate × (1 + percentileMultiplier)

// Step 3: Apply guardrails
if (school.acceptanceRate < 5%) {
  // Elite schools: Cap at 30% max
  finalChance = Math.min(rawChance, 0.30)
}

// Step 4: Classify
if (chance >= 60%) → SAFETY
if (chance >= 40%) → MATCH
if (chance >= 20%) → POSSIBLE MATCH
if (chance < 20%)  → REACH
```

### Output
```typescript
{
  label: "Match",            // "Reach" | "Match" | "Safety" | "Possible Match"
  category: "match",         // "reach" | "match" | "safety" | "possible"
  chance: 65,                // Admission probability % (0-100)
  color: "yellow",           // Badge color
  icon: "🎯"                 // Display icon
}
```

### Where Used
- **ResultsPage:** Shows badge on each school card
- **classifySchool():** Single school classification
- **classifySchools():** Batch classification
- **Portfolio Balancer:** Re-classifies all applications

### Key Functions
- `classifySchool(student, school)` → Classification for one school
- `classifySchools(student, schools)` → Batch classification

---

## 📊 **4. Portfolio Balance Analyzer**

**Location:** `src/services/classification/classifyPortfolio.ts`

### Purpose
Analyzes a student's application list to ensure proper balance across reach/match/safety categories.

### Input
- **Applications:** List of schools student is applying to
- **Student Profile:** Current GPA/SAT (may have changed since initial matching)

### Algorithm
```javascript
// Step 1: RE-CLASSIFY all applications with current student profile
applications.forEach(app => {
  const school = findSchoolById(app.school_id); // Get full school data
  app.classification = classifySchool(student, school);
});

// Step 2: Count by category
reach = applications.filter(a => a.classification.category === 'reach').length
match = applications.filter(a => a.classification.category === 'match').length
safety = applications.filter(a => a.classification.category === 'safety').length

// Step 3: Calculate balance score (0-100 points)
score = safetyScore(safety) + matchScore(match) + reachScore(reach)

// Safety scoring (0-35 points):
if (safety === 2-3) → 35 points (ideal)
if (safety === 1)   → 20 points (risky)
if (safety === 0)   → 0 points (very risky)

// Match scoring (0-45 points):
if (match === 4-6)  → 45 points (ideal)
if (match === 2-3)  → 30 points (few)
if (match === 1)    → 15 points (very risky)
if (match === 0)    → 0 points (critical)

// Reach scoring (0-20 points):
if (reach === 2-3)  → 20 points (ideal)
if (reach === 1)    → 15 points (conservative)
if (reach >= 5)     → 5 points (too many)

// Step 4: Assign risk level
if (score >= 70) → LOW RISK (green)
if (score >= 50) → MODERATE RISK (yellow)
if (score < 50)  → HIGH RISK (red)

// Step 5: Generate recommendations
if (safety < 2) → "Add more safety schools"
if (match < 4)  → "Add more match schools"
if (reach > 3)  → "Consider reducing reach schools"
```

### Output
```typescript
{
  safety: 2,                    // Count
  match: 5,                     // Count
  reach: 3,                     // Count
  possible: 0,                  // Count
  total: 10,                    // Total applications
  score: 100,                   // Balance score (0-100)
  riskLevel: "LOW RISK",        // Risk assessment
  riskColor: "green",           // Color indicator
  recommendations: []           // Empty if well-balanced
}
```

### Where Used
- **DashboardPage:** Main portfolio widget
- **ResultsPage:** Quick balance check
- **PortfolioBalanceCard:** Display component

### Key Functions
- `calculatePortfolioBalance(apps, student)` → Full analysis
- `bucketizeSchools(student, schools)` → Group schools by category

---

## 🔄 **5. School Bucketing System**

**Location:** `src/services/classification/classifyPortfolio.ts`

### Purpose
Groups schools by classification category for organized display.

### Input
- **Student Profile**
- **Schools:** Array of schools

### Output
```typescript
{
  safety: [school1, school2],      // Safety schools
  match: [school3, school4, school5],   // Match schools
  reach: [school6, school7],       // Reach schools
  possible: [school8]              // Possible match schools
}
```

### Where Used
- **ResultsPage:** Can filter/sort by category
- **SchoolSelectionFlow:** Organized school browsing

---

## 🔗 **Integration Points & Data Flow**

### **User Journey Flow**

```
1. USER COMPLETES PROFILE
   └─> StorageHelper.save('profile', {...})
   └─> Student profile stored

2. USER NAVIGATES TO RESULTS PAGE
   └─> useMatching(student, schools)
   └─> calculateEnhancedMatch() for each school
   └─> Schools ranked by match score
   └─> classifySchool() for each school
   └─> Reach/Match/Safety badge displayed
   └─> ScholarshipMatchingService.matchToProfile()
   └─> Scholarships cross-referenced with schools

3. USER ADDS SCHOOLS TO APPLICATION LIST
   └─> ApplicationsService.create({ school_id, user_id })
   └─> Stored in Supabase OR localStorage (guest mode)

4. USER VIEWS DASHBOARD
   └─> ApplicationsService.getAll(user.id)
   └─> SchoolService.getAll()  // Fetch full school data
   └─> applications.map(app => ({
         ...app,
         schoolData: schools.find(s => s.id === app.school_id)
       }))
   └─> calculatePortfolioBalance(applicationsWithSchoolData, student)
   └─> Portfolio balance displayed

5. PORTFOLIO BALANCER RE-CLASSIFIES
   └─> For each application:
       └─> classifySchool(student, app.schoolData)
       └─> Uses CURRENT student profile (may have updated GPA/SAT)
       └─> Determines if school is reach/match/safety NOW
   └─> Counts each category
   └─> Calculates balance score
   └─> Shows recommendations
```

---

## 🎯 **Key Design Decisions**

### **1. Why Re-classify in Portfolio Balancer?**
```javascript
// PROBLEM: Student's profile may change after initial matching
Initial match: GPA 3.5, SAT 1200 → Stanford = REACH
Later:         GPA 3.9, SAT 1500 → Stanford = MATCH

// SOLUTION: Always re-classify with current profile
calculatePortfolioBalance(apps, student, reclassify: true)
```

### **2. Why Separate School Matching from Classification?**
```
School Matching:     "How good is the FIT?" (0-100 points, 6 dimensions)
Classification:      "What are your CHANCES?" (Reach/Match/Safety)

EXAMPLE:
School A: Match Score 95 (excellent fit) + REACH (10% chance)
School B: Match Score 60 (decent fit)   + SAFETY (90% chance)

Both systems are independent but complementary!
```

### **3. Why Cross-Reference Scholarships with Schools?**
```
User thinking: "I like USC. What scholarships can I get THERE?"

System response:
- USC Merit Scholarships (institutional)
- California State Grants (state aid)
- Federal Pell Grant (universal)
- TOTAL ESTIMATED AID: $45,000/year

This helps students understand REAL COST, not sticker price!
```

---

## 📁 **File Structure Summary**

```
src/
├── services/
│   ├── matching/                    # 🎯 School Matching Engine
│   │   ├── MatchingService.ts       # Main entry point
│   │   ├── scorers/                 # Individual fit calculators
│   │   │   ├── academicFit.ts
│   │   │   ├── financialFit.ts
│   │   │   ├── programFit.ts
│   │   │   ├── campusFit.ts
│   │   │   ├── outcomesFit.ts
│   │   │   └── activityFit.ts
│   │   ├── utils/                   # NEW: Enhanced scorers (TDD)
│   │   │   ├── dataExtractors.ts    # Level 1 building blocks
│   │   │   └── scoreCalculators.ts  # Level 2 pure logic
│   │   └── types/
│   │
│   ├── classification/              # 🏷️ Reach/Match/Safety System
│   │   ├── classifySchool.ts        # Single school classification
│   │   ├── classifyPortfolio.ts     # Portfolio balance analysis
│   │   ├── utils/
│   │   │   ├── classificationHelpers.ts
│   │   │   └── displayHelpers.ts
│   │   └── constants/
│   │
│   ├── scholarships/                # 🎓 Scholarship Matching
│   │   ├── ScholarshipMatchingService.ts
│   │   ├── ScholarshipService.ts
│   │   ├── core/
│   │   │   ├── ScholarshipMatcher.ts
│   │   │   └── ScholarshipTracker.ts
│   │   └── data/
│   │       └── scholarshipDatabase.ts
│   │
│   └── applications/                # 📝 Application Management
│       └── ApplicationsService.ts
│
├── hooks/
│   └── matching/
│       └── useMatching.ts           # React hook for matching
│
├── pages/
│   ├── ResultsPage.jsx              # School matching + classification
│   ├── DashboardPage.jsx            # Portfolio balance display
│   └── ScholarshipsPage.jsx         # Scholarship discovery
│
└── components/
    └── portfolio/
        ├── PortfolioBalanceCard.jsx     # Main portfolio widget
        ├── PortfolioStatBox.jsx         # Reach/Match/Safety boxes
        ├── BalanceScoreDisplay.jsx      # Score + letter grade
        └── PortfolioRecommendations.jsx # Action items
```

---

## 🚀 **Current vs. Enhanced Systems**

### **Current (Production)**
```
School Matching:  ✅ Working (uses basic school data)
Classification:   ✅ Working (reach/match/safety)
Portfolio Balance:✅ Working (just fixed!)
Scholarships:     ✅ Working (60+ scholarships)
```

### **Enhanced (In Development - TDD)**
```
NEW Enhanced Scorers: 🚧 159 tests passing
├── Level 1: Data Extractors (56 tests) ✅
├── Level 2: Score Calculators (54 tests) ✅
└── Level 3: Enhanced Scorers (49 tests) ✅
    ├── Enhanced Program Fit (17 tests) ✅
    ├── Enhanced Financial Fit (17 tests) ✅
    └── Enhanced Outcomes Fit (15 tests) ✅

NEXT:
└── Diversity Fit scorer (NEW)
└── Integration into main matching engine
└── UI updates for new fields
```

---

## 💡 **How They Work Together**

**Example Student Journey:**

```
STEP 1: Profile Creation
└─> Student: GPA 3.7, SAT 1350, Major: CS, Income: $75K

STEP 2: School Matching (ResultsPage)
└─> Match Engine: Scores all 379 schools
    ├─> MIT:        Match 92, Classification: REACH (15% chance)
    ├─> UC Berkeley: Match 88, Classification: MATCH (45% chance)
    ├─> UC Davis:   Match 82, Classification: SAFETY (75% chance)

STEP 3: Scholarship Cross-Reference
└─> Scholarship Engine: Shows scholarships per school
    ├─> MIT: $0 (unlikely to get aid with $75K income)
    ├─> UC Berkeley: $15K California state aid + $5K grants
    ├─> UC Davis: $18K California state aid + $8K grants

STEP 4: Student Adds to Application List
└─> User adds: MIT, UC Berkeley, Stanford, UCLA, UC Davis, UCSD

STEP 5: Portfolio Balance (Dashboard)
└─> Portfolio Analyzer re-classifies with current profile:
    ├─> Reach: 3 (MIT, Stanford, UC Berkeley)
    ├─> Match: 2 (UCLA, UCSD)
    ├─> Safety: 1 (UC Davis)
    ├─> Score: 75/100 (LOW RISK - green)
    ├─> Letter Grade: B
    └─> Recommendation: "Add 1 more safety school"
```

---

## 🔮 **Future Enhancements**

1. **Integrate Enhanced Scorers into Main Engine**
   - Replace current financial/program/outcomes fit with enhanced versions
   - Use income-based net pricing instead of sticker price
   - Calculate real ROI with career earnings data

2. **Real-Time Portfolio Rebalancing**
   - As student changes profile, auto-suggest which schools to add/remove
   - "Your GPA improved! Stanford moved from REACH to MATCH"

3. **Scholarship Integration with Financial Fit**
   - Factor likely scholarships into affordability calculations
   - Show "True Cost After Aid" in school cards

4. **AI-Powered Recommendations**
   - "Students like you were accepted to these schools..."
   - "Based on your portfolio, consider adding..."

---

**Questions? See:**
- `MATCHING_ENGINE_EVOLUTION.md` - Enhanced matching algorithm details
- `TDD_IMPLEMENTATION_PLAN.md` - Test-driven development approach
- `PORTFOLIO_BALANCER_FLOW_ANALYSIS.md` - Portfolio balancer deep dive
