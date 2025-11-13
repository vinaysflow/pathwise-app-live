# Portfolio Balancer - Quick Reference Guide

## File Organization

| Component | File Path | Purpose | Lines |
|-----------|-----------|---------|-------|
| **Container** | `src/components/portfolio/PortfolioBalanceCard.jsx` | Assembles all portfolio subcomponents | 1-104 |
| **Atomic: Stats** | `src/components/portfolio/PortfolioStatBox.jsx` | Displays one stat box (Reach/Match/Safety/Possible) | 1-86 |
| **Atomic: Score** | `src/components/portfolio/BalanceScoreDisplay.jsx` | Displays balance score + risk level | 1-68 |
| **Atomic: Recs** | `src/components/portfolio/PortfolioRecommendations.jsx` | Displays actionable recommendations | 1-49 |
| **Algorithm** | `src/services/classification/classifyPortfolio.ts` | Core balance calculation logic | 1-269 |
| **Constants** | `src/services/classification/constants/classificationConstants.ts` | Thresholds, weights, and scoring rules | 1-201 |
| **Dashboard** | `src/pages/DashboardPage.jsx` | Where portfolio balance is SHOWN | 1-409 |
| **Results** | `src/pages/ResultsPage.jsx` | Where schools are ADDED (gap: no portfolio shown) | 1-1289 |

---

## User Journey Map

### Entry Points

```
/ (Landing) 
  ├─ FirstTime: Show OnboardingModal → Accept → /profile-setup
  ├─ Returning: Load from storage
  │   ├─ No profile_complete → /profile-setup
  │   └─ profile_complete → /results
  └─ Existing apps: /results

/profile-setup (Quick Profile)
  ├─ 6 fields: Grade, State, GPA Range, Test Range, Budget, Interests
  ├─ Save to localStorage
  └─ Email modal → /results (after email or skip)

/results (School Matching)
  ├─ Load profile & schools
  ├─ Run matching algorithm
  ├─ Show 50+ schools (or limited if not enhanced)
  └─ Add schools → Save to applications array

/dashboard (Portfolio Analysis) ← PORTFOLIO BALANCER HERE
  ├─ Load applications from storage
  ├─ Calculate portfolio balance (useMemo)
  ├─ Render PortfolioBalanceCard
  └─ Show portfolio stats, score, risk, recommendations
```

---

## Data Flow Summary

```
Profile Data:
  {
    grade, state, gpa_range, test_score_range, budget, interests,
    profile_complete: true
  }
  ↓
Applications Array (localStorage):
  [
    { school_id, school_name, status, category, admission_probability },
    ...
  ]
  ↓
calculatePortfolioBalance(applications, student, true):
  - For each app: classifySchool() → category
  - Count by category: reach, match, safety, possible
  - Score calculation:
    * Safety: 0-35 pts (ideal 2-3)
    * Match: 0-45 pts (ideal 4-6)
    * Reach: 0-20 pts (ideal 2-3)
    * Total: 0-100 pts
  - Risk level:
    * 70+: LOW RISK (green)
    * 50-69: MODERATE RISK (yellow)
    * 0-49: HIGH RISK (red)
  - Generate recommendations (if needed)
  ↓
PortfolioBalance Object:
  { safety, match, reach, possible, total, score, riskLevel, riskColor, recommendations }
  ↓
PortfolioBalanceCard renders 4 components:
  - PortfolioStatBox (x4) - Shows count, label, ideal range
  - BalanceScoreDisplay - Shows score/100, risk, total
  - PortfolioRecommendations - Shows action items (if any)
```

---

## Portfolio Scoring Rules

### Safety Schools (0-35 points)

| Count | Points | Status |
|-------|--------|--------|
| 0 | 0 | RISKY |
| 1 | 15 | SINGLE (acceptable) |
| 2-3 | 35 | IDEAL |
| 4 | 25 | ACCEPTABLE |
| 5+ | 0 | NO CASE (falls through) |

### Match Schools (0-45 points)

| Count | Points | Status |
|-------|--------|--------|
| 0 | 0 | VERY RISKY |
| 1 | 15 | SINGLE |
| 2-3 | 30 | FEW |
| 4-6 | 45 | IDEAL |
| 7+ | 35 | MANY (acceptable) |

### Reach Schools (0-20 points)

| Count | Points | Status |
|-------|--------|--------|
| 0 | 10 | SLIGHTLY CONSERVATIVE (OK) |
| 1 | 15 | MODERATE |
| 2-3 | 20 | IDEAL |
| 4 | 15 | MODERATE |
| 5+ | 5 | TOO MANY |

### Total Score Thresholds

| Range | Level | Color | Status |
|-------|-------|-------|--------|
| 70-100 | LOW RISK | Green | ✅ Well Balanced |
| 50-69 | MODERATE RISK | Yellow | ⚠️ Needs Adjustment |
| 0-49 | HIGH RISK | Red | ❌ High Risk |

---

## Classification Thresholds (for Schools)

```
Admission Probability → Category

> 75% → Safety (secure)
60-75% → Match (realistic)
40-60% → Possible (borderline)
< 40% → Reach (ambitious)

Special: Schools with < 5% acceptance rate → Always Reach (elite guard)
```

---

## Key Component Props

### PortfolioBalanceCard

```jsx
<PortfolioBalanceCard portfolioBalance={portfolioBalance} />

// portfolioBalance shape:
{
  safety: number (count),
  match: number (count),
  reach: number (count),
  possible: number (count),
  total: number (count),
  score: number (0-100),
  riskLevel: 'LOW RISK' | 'MODERATE RISK' | 'HIGH RISK',
  riskColor: 'green' | 'yellow' | 'red',
  recommendations: string[]
}

// Renders null if portfolioBalance is null or total === 0
```

### PortfolioStatBox

```jsx
<PortfolioStatBox
  count={2}              // Number to display
  label="Reach"          // Label text
  ideal="2-3 ideal"      // Guidance text
  color="red"            // 'red' | 'yellow' | 'green' | 'amber'
/>
```

### BalanceScoreDisplay

```jsx
<BalanceScoreDisplay
  score={100}            // 0-100
  riskLevel="LOW RISK"   // 'LOW RISK' | 'MODERATE RISK' | 'HIGH RISK'
  riskColor="green"      // 'green' | 'yellow' | 'red'
  total={10}             // Total school count
/>
```

### PortfolioRecommendations

```jsx
<PortfolioRecommendations
  recommendations={[
    'Add 2 more safety schools',
    'Add 1 more match school'
  ]}
/>

// Renders null if recommendations array is empty
```

---

## Happy Path Example

```
User Profile:
- 12th grade, California
- GPA: 3.5-3.9 range
- SAT: 1200-1390 range
- Budget: Moderate ($20-50K/year)
- Interests: Technology, Business

Adds Schools:
- 2 reach schools (MIT, Stanford)
- 5 match schools (UCLA, Berkeley, Michigan, Cornell, Northwestern)
- 2 safety schools (UCSB, UC Davis)

Portfolio Balance Result:
- Safety: 2 ✅ (ideal 2-3)
- Match: 5 ✅ (ideal 4-6)
- Reach: 2 ✅ (ideal 2-3)
- Possible: 0 ✓ (none needed)

Score Calculation:
- Safety (2-3): 35 points
- Match (4-6): 45 points
- Reach (2-3): 20 points
- Total: 100 points ✅

Risk Level: LOW RISK (green) ✅
Recommendations: [] (none needed) ✅

Dashboard Display:
┌─────────────────────────────────┐
│ 📊 Portfolio Balance            │
├─────────────────────────────────┤
│ 2        5        2        0    │
│ Reach    Match    Safety   Pos
│ 2-3 ✓   4-6 ✓    2-3 ✓          │
│
│ Balance Score: 100/100
│ ✅ Well Balanced
│ Total: 9 schools
│
│ (No recommendations!)
└─────────────────────────────────┘
```

---

## Unhappy Path Example

```
User Profile:
Same as above

Adds Schools (UNBALANCED):
- 5 reach schools only (MIT, Stanford, Princeton, Yale, Harvard)

Portfolio Balance Result:
- Safety: 0 ❌ (need 2)
- Match: 0 ❌ (need 4)
- Reach: 5 ❌ (too many, max 3)
- Possible: 0

Score Calculation:
- Safety (0): 0 points
- Match (0): 0 points
- Reach (5): 5 points (too many)
- Total: 5 points ❌

Risk Level: HIGH RISK (red) ❌
Recommendations:
1. Add 2 more safety schools
2. Add 4 more match schools
3. Consider reducing reach schools to 3
4. Aim for 8-12 schools total for best outcomes

Dashboard Display:
┌─────────────────────────────────┐
│ 📊 Portfolio Balance            │
├─────────────────────────────────┤
│ 5        0        0        0    │
│ Reach    Match    Safety   Pos  │
│ 2-3 ❌  4-6 ❌    2-3 ❌         │
│
│ Balance Score: 5/100
│ ❌ High Risk
│ Total: 5 schools
│
│ 💡 Recommendations:
│ • Add 2 more safety schools
│ • Add 4 more match schools
│ • Consider reducing reach schools to 3
│ • Aim for 8-12 schools total...
└─────────────────────────────────┘
```

---

## Where Portfolio Balance Appears (Currently)

### YES - Appears Here

- **Dashboard Page** (`/dashboard`) - DashboardPage.jsx Line 310
  - Only location where portfolio balance is shown
  - Recalculates via useMemo when applications array changes
  - Hidden when applications.length === 0

### NO - Missing Here

- **Results Page** (`/results`) - ⚠️ GAP
  - User adds schools here (no portfolio feedback)
  - Portfolio balance not shown during selection
  - User must navigate to dashboard to see balance

- **Applications Page** (`/applications`) - Assumed no
  - User tracks applications here
  - Portfolio health not visible at a glance

- **Schools Page** (`/schools`) - Assumed no
  - User searches for schools here
  - Portfolio context missing

---

## Known Bugs & Issues

### BUG 1: Safety=5 Fallthrough
- Code doesn't handle `safety >= 5`
- Falls through all cases → Gets 0 points (not 25)
- Fix: Change `else if (safety === 4)` to `else if (safety >= 4)`

### BUG 2: Classification Boundary (75%)
- School with exactly 75% chance → Classified as MATCH (not SAFETY)
- Code uses `>` instead of `>=`
- Should be: `if (chance >= 75)` for SAFETY classification

### BUG 3: No Deduplication
- Adding same school twice counts as 2 different schools
- Portfolio balance inflated by duplicates
- Fix: Deduplicate applications by school_id before processing

### BUG 4: No Real-time Updates
- Portfolio balance only recalculates on dashboard page
- No real-time feedback while adding schools on results page
- User doesn't know if selections are balanced until dashboard

### BUG 5: Recommendations Not Actionable
- Recommendations shown as plain text only
- No clickable buttons to "Add 2 more safety schools"
- User must manually navigate to search and filter

---

## When Portfolio Balance Recalculates

```
USER ACTION                        RECALCULATION?
─────────────────────────────────  ─────────────
Add school on /results             NO ✗
Navigate away from /results        No change yet
Arrive at /dashboard               YES ✓ (useMemo dependency fires)
Load /dashboard again              YES ✓ (unless applications unchanged)
Add school on /dashboard (future)  YES ✓ (if implemented)
Delete school from applications    YES ✓ (useMemo dependency)
```

---

## Testing Checklist

### Happy Path
- [ ] Add 2 reach, 5 match, 2 safety → Score 100 ✅
- [ ] No recommendations shown
- [ ] Risk level is "LOW RISK" (green)

### Unhappy Path: Unbalanced Portfolio
- [ ] Add 5 reach only → Score 5 ❌
- [ ] Shows 3 recommendations
- [ ] Risk level is "HIGH RISK" (red)

### Edge Cases
- [ ] 0 applications → PortfolioBalanceCard returns null (hidden)
- [ ] 1 application → Score ~25 (HIGH RISK)
- [ ] Safety exactly 4 → Gets 25 points (not 0)
- [ ] School exactly 75% chance → Classified as Safety (not Match)
- [ ] 20 schools (4R, 12M, 4S) → Score ~65 (MODERATE RISK)

### Storage
- [ ] Guest mode: Applications persisted in localStorage
- [ ] Authenticated mode: Applications loaded from Supabase
- [ ] Portfolio balance recalculates from both sources

---

## Recommendations Priority

### High Priority (Week 1)
1. Add PortfolioBalanceCard to Results page (real-time feedback)
2. Make recommendations actionable (clickable buttons)
3. Add portfolio validation before submission

### Medium Priority (Week 2-3)
1. Fix classification boundary bugs (75%, safety count)
2. Add rich tooltips explaining categories
3. Real-time balance updates on same page

### Low Priority (Future)
1. Portfolio templates/benchmarking
2. "What-if" scenario planning
3. Multi-user collaboration views

---

**Last Updated**: 2025-11-12
**Analysis Scope**: Complete user flow with Portfolio Balancer
**Files Analyzed**: 20+ component and service files
**Total Lines of Code Reviewed**: 3000+
