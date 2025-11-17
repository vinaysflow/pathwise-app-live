# Missing Features Analysis - Current State

## Summary
Based on conversation review and database inspection, here are the features we identified but haven't fully implemented or are missing data.

---

## ✅ Features We HAVE

### 1. Financial Aid Calculator (EXISTS - FinancialAidPage.jsx)
**Status:** ✅ Fully implemented and working
**Location:** `/financial-aid` route
**What it does:**
- Calculates Expected Family Contribution (EFC) using Federal Methodology
- Collects: parent income, student income, assets, household size
- Estimates net costs for schools in applications
- Saves financial profile to database
- **Behind email gate** (#2 high-impact gate)

### 2. School Pricing Data (EXISTS in database)
**Status:** ✅ Data exists but NOT displayed on Applications page
**Available fields:**
- `tuition_in_state`: e.g., MIT = $60,156
- `tuition_out_of_state`: e.g., MIT = $60,156 (private schools same)
- `total_cost_of_attendance`: Total COA
- `room_and_board`: **⚠️ NULL for MIT** (needs data enrichment)
- `average_net_price_by_income`: Income-based pricing

### 3. Major/Program Data (EXISTS in database)
**Status:** ✅ Data exists but limited
**Available fields:**
- `programs`: JSON object with % distribution (e.g., MIT: 35% Engineering, 30% Computer, 9% Math)
- `majors`: Array field (currently empty for MIT)

**Sample MIT programs data:**
```json
{
  "computer": 0.3002,      // 30% Computer Science
  "engineering": 0.3517,    // 35% Engineering
  "mathematics": 0.0864,    // 9% Math
  "biological": 0.041,      // 4% Biology
  "physics_science": 0.0707 // 7% Physics
}
```

---

## ❌ Features We DON'T HAVE (Need to Build)

### 1. School Comparison Tool
**Status:** ❌ Not implemented
**From:** Reddit feedback + competitive analysis
**What it needs:**
- Side-by-side comparison of 2-3 schools
- Compare: acceptance rate, cost, financial aid, programs, location
- Visual table/cards showing strengths/weaknesses
- Potentially behind email gate

**Example use case:**
> "Compare MIT vs. Stanford vs. UC Berkeley"

**Implementation effort:** Medium (2-3 days)

---

### 2. Cost Display on Applications Page
**Status:** ❌ Not showing pricing
**Current state:** Applications page shows:
- School name
- Status dropdown
- Deadline picker
- Progress tracking
- **NO pricing information shown**

**What's missing:**
- Total Cost of Attendance (COA)
- In-state vs. out-of-state pricing (based on user's home state)
- Room & board
- Estimated net cost (if EFC calculator completed)
- Financial fit indicator

**Data we have but don't display:**
```javascript
// Available in database
tuition_in_state: 60156
tuition_out_of_state: 60156
average_net_price_by_income: {
  "0-30000": 5500,
  "30001-48000": 6800,
  "48001-75000": 8200,
  // ...
}
```

**Implementation effort:** Small (1 day)
- Fetch school data when loading applications
- Display cost breakdown on each application card
- Show in-state/out-of-state based on user's home state
- Calculate estimated net price if EFC available

---

### 3. Major Details on School Pages
**Status:** ⚠️ Partial data, not prominently displayed
**Current state:**
- Programs data exists (% distribution)
- Not displayed on ResultsPage school cards
- Not displayed on Applications page
- No detailed major pages

**What we could add:**
- Show top 5 programs for each school
- "Strong in: Engineering (35%), Computer Science (30%), Math (9%)"
- Link to detailed major information
- Match with student's intended major

**Implementation effort:** Small-Medium (1-2 days)

---

## 🔄 Data Completeness Issues

### Room & Board Data
**Problem:** `room_and_board` is NULL for many schools (including MIT)
**Impact:** Can't show complete COA breakdown
**Solution options:**
1. Run data enrichment script to fill from College Scorecard API
2. Use fallback estimates based on school type/region
3. Mark as "Data unavailable" when NULL

### Major Data Completeness
**Problem:** `majors` array is empty for many schools
**Current:** Only have `programs` % distribution
**Solution:** Enrich from NCES/IPEDS data or College Scorecard

---

## 📊 Priority Ranking

Based on impact and effort:

### Priority 1: Cost Display on Applications Page (HIGH IMPACT, LOW EFFORT)
**Why:** You already asked about this - users need to see costs
**Effort:** 1 day
**Impact:** High - core feature gap
**Data:** Already have most data needed

### Priority 2: School Comparison Tool (MEDIUM IMPACT, MEDIUM EFFORT)
**Why:** Reddit feedback identified this as a key differentiator
**Effort:** 2-3 days
**Impact:** Medium-High - competitive advantage
**Data:** Have all data needed

### Priority 3: Major Information Display (MEDIUM IMPACT, LOW EFFORT)
**Why:** Students care about programs offered
**Effort:** 1 day to display existing data, 2-3 days if enriching
**Impact:** Medium - nice-to-have
**Data:** Have programs %, missing detailed majors

### Priority 4: Room & Board Data Enrichment (LOW IMPACT, MEDIUM EFFORT)
**Why:** Completes the cost picture
**Effort:** 2 days (API calls + data processing)
**Impact:** Low-Medium - enhances existing feature
**Data:** Need to fetch from external API

---

## 🎯 Recommended Next Steps

1. **Add cost display to Applications page** (quick win)
   - Show tuition (in-state vs. out-of-state)
   - Show total COA if available
   - Calculate net price if user completed EFC calculator
   - Badge: "💰 Affordable" or "💸 High Cost"

2. **Build school comparison tool** (Reddit feedback)
   - Modal/page for side-by-side comparison
   - Compare up to 3 schools
   - Email gate for guests

3. **Display major strengths on school cards**
   - "Strong in: Engineering, Computer Science, Math"
   - Use existing `programs` data

---

## ✅ What Already Works Well

1. ✅ Financial Aid Calculator (EFC estimator)
2. ✅ Applications tracking system
3. ✅ Residency-aware pricing in matching algorithm
4. ✅ Email gate system (all 5 gates working)
5. ✅ Scholarship matching engine
6. ✅ Portfolio balance recommendations

---

## 🚀 Quick Implementation: Cost Display

Here's what to add to Applications page:

```jsx
// Fetch school details
const schoolDetails = await SchoolService.getById(app.school_id);

// Determine user's residency
const isInState = userProfile.state === schoolDetails.state;
const tuition = isInState ? schoolDetails.tuition_in_state : schoolDetails.tuition_out_of_state;

// Display
<div className="cost-breakdown">
  <div>💵 Tuition: ${tuition?.toLocaleString()}/year</div>
  {schoolDetails.room_and_board && (
    <div>🏠 Room & Board: ${schoolDetails.room_and_board?.toLocaleString()}/year</div>
  )}
  <div className="font-bold">
    💰 Total COA: ${schoolDetails.total_cost_of_attendance?.toLocaleString()}/year
  </div>

  {/* If user completed EFC calculator */}
  {userEFC && (
    <div className="text-green-500">
      ✨ Estimated Net Price: ${estimatedNetPrice?.toLocaleString()}/year
    </div>
  )}
</div>
```

---

Would you like me to implement any of these features?
