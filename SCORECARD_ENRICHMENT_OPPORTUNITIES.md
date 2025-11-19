# College Scorecard Data Enrichment Opportunities

## Executive Summary

The College Scorecard dataset contains **3,306 fields** with rich data beyond just test scores and acceptance rates. Here are the most valuable fields we should consider importing to enhance MyPathWiz.

## Current Database Coverage

**What we imported**:
- Basic info (name, location, enrollment)
- Admissions (acceptance rate, SAT/ACT scores)
- Type (Public/Private/For-profit)

**What we're missing** (and students care about):
- 💰 Cost & Financial Aid (43 fields available)
- 💼 Post-Graduation Earnings (116 fields available)
- 📚 Graduation & Retention Rates (638 fields available)
- 🏫 Demographics & Diversity (325 fields available)
- 💳 Student Debt (244 fields available)

---

## Priority 1: Critical for Student Decision-Making ⭐⭐⭐

### 1. **Net Price** (Actual Cost After Aid)

**Why It Matters**: Sticker price vs. actual cost can differ by $20K-40K/year

**Fields to Import**:
```
NPT4_PUB     - Net price for public schools (avg family income)
NPT4_PRIV    - Net price for private schools
NPT41_PUB    - Net price for $0-$30K family income (public)
NPT42_PUB    - Net price for $30K-$48K family income
NPT43_PUB    - Net price for $48K-$75K family income
NPT44_PUB    - Net price for $75K-$110K family income
NPT45_PUB    - Net price for $110K+ family income
NPT41_PRIV   - Same breakdowns for private schools
... (similar for PRIV)
```

**Sample Data**:
- Alabama A&M: $14,559 net price (vs. $10,024 in-state tuition)
- UAB: $17,727 net price

**Use Cases**:
- Financial fit calculator
- "Schools under $X net price" filtering
- Income-based affordability matching

**Data Coverage**: ~70-80% of schools (better than test scores!)

---

### 2. **Graduation & Retention Rates**

**Why It Matters**: 29% graduation rate vs. 63% graduation rate = massive difference in ROI

**Fields to Import**:
```
C150_4      - Completion rate within 150% time (6 years for 4-year degree)
C200_4      - Completion rate within 200% time (8 years)
RET_FT4     - First-year retention rate (full-time, 4-year)
RET_FTL4    - First-year retention rate (full-time, less-than-4-year)
```

**Sample Data**:
- Alabama A&M: 28.74% graduation rate, 63.87% retention
- UAB: 62.6% graduation rate, 81.95% retention

**Use Cases**:
- "Likelihood to graduate" indicator
- Quality/support ranking
- Risk assessment for students

**Data Coverage**: ~90%+ (excellent coverage!)

---

### 3. **Post-Graduation Earnings**

**Why It Matters**: $35K salary vs. $65K salary = massive ROI difference

**Fields to Import**:
```
MD_EARN_WNE_P10      - Median earnings 10 years after entry
PCT25_EARN_WNE_P10   - 25th percentile earnings
PCT75_EARN_WNE_P10   - 75th percentile earnings
MN_EARN_WNE_P6       - Mean earnings 6 years after entry
MD_EARN_WNE_P6       - Median earnings 6 years after entry
```

**Sample Data**:
- Alabama A&M: N/A (privacy suppressed)
- UAB: N/A

**Note**: Many schools have this suppressed for privacy, but top schools usually have data

**Use Cases**:
- ROI calculator
- "Expected salary" projections
- Career outcome transparency

**Data Coverage**: ~40-50% (moderate, but includes most popular schools)

---

## Priority 2: Nice to Have for Enhanced Matching 🌟🌟

### 4. **Student Demographics & Diversity**

**Why It Matters**: Students often want to attend schools with diverse/inclusive environments

**Fields to Import**:
```
UGDS_WHITE   - % White students
UGDS_BLACK   - % Black students
UGDS_HISP    - % Hispanic students
UGDS_ASIAN   - % Asian students
UGDS_AIAN    - % American Indian/Alaska Native
UGDS_NHPI    - % Native Hawaiian/Pacific Islander
UGDS_2MOR    - % Two or more races
UGDS_NRA     - % Non-resident alien
```

**Sample Data**:
- Alabama A&M: 90.43% Black, 1.8% White
- UAB: 48.32% White, 26.57% Black, 9.15% Asian

**Use Cases**:
- Diversity matching preferences
- HBCU identification (already have HBCU flag)
- Cultural fit indicators

**Data Coverage**: ~95%+ (excellent!)

---

### 5. **Student Debt**

**Why It Matters**: $50K debt vs. $15K debt dramatically affects post-grad life

**Fields to Import**:
```
GRAD_DEBT_MDN        - Median debt at graduation
GRAD_DEBT_MDN10YR    - Monthly payment on debt (10-year plan)
PCTFLOAN             - % of students with federal loans
DEBT_MDN             - Median debt for all students
```

**Sample Data**:
- Alabama A&M: 58.59% of students have loans (debt amount N/A)
- UAB: 40.97% of students have loans

**Use Cases**:
- "Expected debt" calculator
- Financial planning tools
- School affordability assessment

**Data Coverage**: ~60-70%

---

### 6. **Tuition Breakdown**

**Why It Matters**: In-state vs. out-of-state can be $20K difference

**Fields to Import**:
```
TUITIONFEE_IN        - In-state tuition & fees
TUITIONFEE_OUT       - Out-of-state tuition & fees
COSTT4_A             - Average cost of attendance (tuition + room + board + books)
```

**Sample Data**:
- Alabama A&M: $10,024 in-state, $18,634 out-of-state, $23,751 total COA
- UAB: $8,832 in-state, $21,864 out-of-state, $27,826 total COA

**Use Cases**:
- Residency-aware cost estimates
- "In-state vs. out-of-state" comparisons
- Budget planning

**Data Coverage**: ~85%+

---

## Priority 3: Advanced Features 🌟

### 7. **Field of Study Earnings** (Separate Dataset)

**Files**: `FieldOfStudyData1920_2021_PP.csv` (136MB)

**What It Contains**: Earnings by major for each school

**Sample Fields**:
- Median earnings for Computer Science grads
- Median earnings for Engineering grads
- Median earnings for Business grads
- Debt levels by major

**Use Cases**:
- "Expected salary for CS at MIT vs. CS at state school"
- Major-specific ROI calculations
- Career pathway planning

**Coverage**: Varies by school/major combination

---

## Recommended Implementation Plan

### Phase 1: Financial Essentials (Highest ROI) ⭐
**Time**: 3-4 hours
**Impact**: High - Solves major pain point

**Fields to add**:
1. Net price (by income bracket)
2. In-state / out-of-state tuition
3. Cost of attendance
4. % with federal loans

**Why First**: Financial fit is the #1 concern for most families

---

### Phase 2: Quality Indicators ⭐
**Time**: 2-3 hours
**Impact**: High - Improves matching quality

**Fields to add**:
1. Graduation rate (C150_4)
2. Retention rate (RET_FT4)
3. Median debt at graduation

**Why Second**: These are critical quality signals students need

---

### Phase 3: Outcomes & Demographics 🌟
**Time**: 3-4 hours
**Impact**: Medium-High - Enhances user experience

**Fields to add**:
1. Post-graduation earnings (when available)
2. Demographics breakdown
3. Completion rates by demographics

**Why Third**: Nice-to-have features that differentiate from competitors

---

### Phase 4: Major-Specific Data (Future Enhancement)
**Time**: 6-8 hours
**Impact**: Very High - But complex implementation

**What to add**:
- Field of study earnings by school
- Major-specific graduation rates
- Program-level data

**Why Last**: Requires separate table structure and more complex queries

---

## Database Schema Changes Needed

### Add to `schools` table:

```sql
-- Financial
net_price_public DECIMAL(10, 2),
net_price_private DECIMAL(10, 2),
net_price_low_income DECIMAL(10, 2),      -- $0-30K families
net_price_mid_low_income DECIMAL(10, 2),  -- $30K-48K
net_price_mid_income DECIMAL(10, 2),      -- $48K-75K
net_price_mid_high_income DECIMAL(10, 2), -- $75K-110K
net_price_high_income DECIMAL(10, 2),     -- $110K+
tuition_in_state DECIMAL(10, 2),
tuition_out_of_state DECIMAL(10, 2),
cost_of_attendance DECIMAL(10, 2),

-- Student Outcomes
graduation_rate DECIMAL(5, 4),            -- C150_4
retention_rate DECIMAL(5, 4),             -- RET_FT4
median_earnings_10yr DECIMAL(10, 2),      -- MD_EARN_WNE_P10
median_debt DECIMAL(10, 2),               -- GRAD_DEBT_MDN
pct_with_loans DECIMAL(5, 4),             -- PCTFLOAN

-- Demographics
pct_white DECIMAL(5, 4),
pct_black DECIMAL(5, 4),
pct_hispanic DECIMAL(5, 4),
pct_asian DECIMAL(5, 4),
pct_native_american DECIMAL(5, 4),
pct_pacific_islander DECIMAL(5, 4),
pct_multiracial DECIMAL(5, 4),
pct_international DECIMAL(5, 4)
```

---

## Data Coverage Summary

| Category | Fields Available | Estimated Coverage | Priority |
|----------|-----------------|-------------------|----------|
| Net Price | 43 | 70-80% | ⭐⭐⭐ Critical |
| Tuition | 3 | 85%+ | ⭐⭐⭐ Critical |
| Graduation Rate | 493 | 90%+ | ⭐⭐⭐ Critical |
| Retention Rate | 145 | 90%+ | ⭐⭐⭐ Critical |
| Student Debt | 244 | 60-70% | ⭐⭐ High |
| Earnings | 116 | 40-50% | ⭐⭐ High |
| Demographics | 325 | 95%+ | ⭐⭐ High |
| Programs/Majors | 190 | Varies | ⭐ Medium |

---

## ROI Analysis

### Current State
- Test scores: 41% coverage
- Basic info: 100% coverage
- **Financial data**: 0% coverage ❌
- **Outcomes data**: 0% coverage ❌

### After Phase 1 + 2 Implementation
- Financial data: 70-85% coverage ✅
- Outcomes data: 90%+ coverage ✅
- **Time investment**: 5-7 hours
- **User value**: Massive improvement in decision-making

---

## Competitor Comparison

### What competitors have:
- Common App: Basic info + test scores
- Niche: Basic info + test scores + user reviews
- College Board (BigFuture): Financial calculators + outcomes
- **US News**: Rankings + outcomes + financial data

### Our Opportunity:
By adding Phase 1 + 2 data, we match or exceed College Board's financial tools while maintaining our superior matching algorithm.

---

## Recommended Next Steps

1. **Run coverage analysis** on the fields above (2 hours)
   - Check how many schools have each field populated
   - Identify any data quality issues

2. **Update database schema** (1 hour)
   - Add new columns to schools table
   - Create migration script

3. **Extend importCollegeScorecard.cjs** (3-4 hours)
   - Add field mappings for Phase 1 data
   - Update validation rules
   - Test on 10 schools

4. **Run full import** (15 minutes)
   - Import all 2,000+ schools with new fields

5. **Update frontend** (6-8 hours)
   - Add "Net Price Calculator"
   - Show graduation/retention rates on school cards
   - Update matching algorithm to consider financial fit

6. **Test & validate** (2-3 hours)
   - Verify data accuracy on 20-30 schools
   - Check for NULL handling
   - Test edge cases

**Total Time**: ~15-20 hours for Phase 1 + 2
**Expected Impact**: 10x improvement in user decision-making capability

---

## Conclusion

The College Scorecard dataset is a goldmine. We've only scratched the surface by importing test scores. **Adding financial and outcomes data is far more valuable** than pursuing CDS PDF extraction.

### Recommended Priority Order:
1. ✅ Import financial data (net price, tuition) - **CRITICAL**
2. ✅ Import graduation/retention rates - **CRITICAL**
3. ✅ Import debt data - **HIGH PRIORITY**
4. ⏸️ Consider CDS extraction - **LOWER PRIORITY**
5. 🔮 Major-specific data - **FUTURE ENHANCEMENT**

This data is already validated, standardized, and government-sourced. Much better ROI than scraping PDFs.
