# Data Enrichment Sources & Methods

## 📊 Available Data Sources

We have access to **4 major data sources** for enriching school information:

---

## 1. 🏛️ College Scorecard API (Primary Source)

### Status: ✅ Already Implemented
**API Endpoint:** `https://api.data.gov/ed/collegescorecard/v1/schools`
**API Key:** `1kLecHqOOdlOp6Ul2cl5VTpvSmalceKnENivrXiD` (in .env as COLLEGE_SCORECARD_API_KEY)
**Script:** `scripts/fetchEnrichedSchoolData.cjs`

### What We Can Get:

#### 💰 Cost & Financial Aid
- ✅ `tuition_in_state` - Already have
- ✅ `tuition_out_of_state` - Already have
- ❌ **`room_and_board`** - **MISSING** (can fetch!)
- ❌ `books_and_supplies` - Not in our DB
- ✅ `avg_net_price.overall` - Already have
- ✅ `avg_net_price.by_income_level.*` - Income-based pricing (already have)

#### 🎓 Academic Programs
- ✅ `program_percentage.*` - Already have (35% Engineering, 30% CS, etc.)
- ❌ **Detailed major listings** - Not available in Scorecard

#### 📈 Career Outcomes
- ✅ `earnings.6_yrs_after_entry.median` - Have in DB
- ✅ `earnings.8_yrs_after_entry.median` - Have in DB
- ✅ `earnings.10_yrs_after_entry.median` - Have in DB

#### 👥 Demographics
- ✅ Student body diversity (race/ethnicity %)
- ✅ Gender ratio
- ✅ First-generation student %
- ✅ Median family income

#### 🎯 Student Success
- ✅ Retention rate (97% at MIT)
- ✅ 4-year graduation rate
- ✅ 6-year graduation rate

### How to Enrich:
```bash
# Fetch data for all schools
node scripts/fetchEnrichedSchoolData.cjs

# Then generate SQL to update database
node scripts/generateEnrichedDataSQL.cjs
```

**Time to run:** ~2-3 hours for all 2000+ schools (API rate limits)

---

## 2. 📄 Common Data Set (CDS) - Individual School PDFs

### Status: ⚠️ Partially Implemented
**Source:** Each school publishes their own CDS
**Format:** PDF or web pages
**Script:** `scripts/scrapeCDSData.cjs`

### What We Can Get:
- ✅ SAT/ACT score ranges (25th-75th percentile)
- ✅ GPA ranges
- ✅ Acceptance rates (more accurate than Scorecard)
- ✅ **Room & Board costs** (Section G - Financial Aid)
- ✅ Application deadlines
- ✅ Required essays/recommendations
- ✅ Test-optional policies
- ✅ Early Decision/Early Action stats

### Known CDS URLs:
```javascript
MIT: https://ir.mit.edu/common-data-set
Stanford: https://ucomm.stanford.edu/cds/
Harvard: https://oir.harvard.edu/fact-book/common-data-set
Yale: https://oir.yale.edu/common-data-set
Princeton: https://registrar.princeton.edu/.../common_data_set.pdf
```

### Limitations:
- Manual effort - each school has different URL pattern
- PDFs require parsing
- Not all schools publish CDS
- Updated annually (not real-time)

### How to Use:
```bash
# Try to scrape CDS data
node scripts/scrapeCDSData.cjs

# Or prioritize top schools
node scripts/scrapeCDSData_Priority.cjs
```

---

## 3. 🏫 IPEDS (Integrated Postsecondary Education Data System)

### Status: ❌ Not Implemented Yet
**Source:** U.S. Department of Education (NCES)
**API:** Available but not as user-friendly as Scorecard
**Website:** https://nces.ed.gov/ipeds/

### What We Can Get (That Scorecard Doesn't Have):
- ✅ **Detailed major offerings** (specific programs, not just %)
- ✅ Faculty credentials (PhD %)
- ✅ Research expenditures
- ✅ Campus facilities
- ✅ Housing capacity
- ✅ Library holdings
- ✅ Athletic programs (NCAA division)
- ✅ Campus security statistics

### How to Access:
1. **Data Center:** https://nces.ed.gov/ipeds/datacenter/
2. **Download CSV exports** (free, no API key needed)
3. **Or use IPEDS API** (more complex setup)

### Limitations:
- More complex data structure than Scorecard
- Requires understanding IPEDS variable codes
- Annual updates (not real-time)

---

## 4. 🌐 School Websites (Web Scraping)

### Status: ⚠️ Limited Implementation
**Method:** Direct scraping of school websites
**Scripts:** Custom scrapers needed

### What We Can Get:
- ✅ **Current major listings** (most accurate!)
- ✅ Program descriptions
- ✅ Unique programs/certificates
- ✅ Study abroad opportunities
- ✅ Research centers
- ✅ Campus photos/virtual tours
- ✅ Student clubs/organizations
- ✅ Housing options

### Example Sources:
```
MIT Majors: https://www.mit.edu/academics/majors-minors/
Stanford Programs: https://www.stanford.edu/academics/
```

### Limitations:
- Each school has different website structure
- Scraping can break when sites redesign
- Need to respect robots.txt and rate limits
- Labor-intensive to maintain

---

## 📋 Missing Data Summary

### What We're Missing (Prioritized):

#### Priority 1: Room & Board (Can Get Easily)
**Sources:**
1. ✅ College Scorecard API (best option)
2. ✅ CDS Section G
3. School websites

**How to Get:**
```javascript
// College Scorecard field
'latest.cost.roomboard.oncampus'  // On-campus room & board
'latest.cost.roomboard.offcampus' // Off-campus estimate
```

**Implementation:** 1 day
- Update `fetchEnrichedSchoolData.cjs` to include roomboard fields
- Run enrichment script
- Update database

#### Priority 2: Detailed Major Listings
**Sources:**
1. School websites (most current)
2. IPEDS (official but outdated)
3. CDS (limited)

**Challenge:** Each school structures differently

**Options:**
A. **Manual curation** for top 100 schools (1-2 weeks)
B. **Web scraping** for major pages (2-3 weeks to build)
C. **Use program percentages we have** (already available!)

#### Priority 3: Books/Supplies Costs
**Sources:**
1. College Scorecard: `latest.cost.booksupply`
2. CDS Section G
3. School financial aid pages

**Value:** Lower priority - less variance ($1000-$1500 for most schools)

---

## 🚀 Quick Win: Room & Board Enrichment

### Step-by-Step Plan:

**Step 1: Update Fetch Script** (10 minutes)
```javascript
// Add to scripts/fetchEnrichedSchoolData.cjs
const FIELDS = [
  // ... existing fields ...
  'latest.cost.roomboard.oncampus',
  'latest.cost.roomboard.offcampus',
  'latest.cost.booksupply',
  'latest.cost.otherexpense.oncampus',
];
```

**Step 2: Run Enrichment** (2-3 hours)
```bash
node scripts/fetchEnrichedSchoolData.cjs > enriched_data.json
```

**Step 3: Generate SQL** (5 minutes)
```bash
node scripts/generateEnrichedDataSQL.cjs
```

**Step 4: Apply to Database** (1 minute)
Run the generated SQL in Supabase

**Step 5: Add Column if Needed**
```sql
ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS room_and_board_cost NUMERIC,
  ADD COLUMN IF NOT EXISTS books_supplies_cost NUMERIC,
  ADD COLUMN IF NOT EXISTS other_expenses NUMERIC;
```

---

## 💾 Current Database Schema

### What We Already Have:
```sql
-- Pricing (mostly complete)
tuition_in_state          ✅
tuition_out_of_state      ✅
total_cost_of_attendance  ✅
avg_net_price             ✅
average_net_price_by_income (JSON) ✅

-- Academic Programs (partial)
programs (JSON with %)    ✅
majors (ARRAY - empty!)   ❌

-- Student Body
enrollment                ✅
demographics (JSON)       ✅
student_faculty_ratio     ✅

-- Outcomes
four_year_graduation_rate ✅
six_year_graduation_rate  ✅
retention_rate            ✅
median_earnings_*         ✅
```

### What's Missing:
```sql
room_and_board_cost       ❌ (can get from Scorecard!)
books_supplies_cost       ❌ (can get from Scorecard!)
other_expenses            ❌ (can get from Scorecard!)
detailed_majors (ARRAY)   ❌ (need scraping/IPEDS)
```

---

## 📊 Data Quality Issues

### Current State:
- **Room & Board:** NULL for most schools
- **Majors Array:** Empty for most schools
- **Programs JSON:** Good coverage (we have this!)

### After Enrichment:
- **Room & Board:** 90%+ coverage from Scorecard
- **Majors:** Would need web scraping (complex)
- **Total COA:** Can calculate from components

---

## 🎯 Recommended Approach

### Phase 1: Room & Board (This Week - 1 Day)
1. Update fetch script with roomboard fields
2. Run enrichment for all schools
3. Update database
4. **Result:** Can show complete cost breakdown

### Phase 2: Display What We Have (This Week - 1 Day)
1. Show program distribution on school cards
   - "Strong in: Engineering (35%), Computer Science (30%)"
2. Show cost breakdown on Applications page
3. Calculate total COA from components

### Phase 3: Major Listings (Future - 2-3 Weeks)
1. Manual curation for top 100 schools
2. OR build web scraper for major pages
3. OR use IPEDS download

---

## 💡 Smart Workaround: Use What We Have

Instead of waiting for detailed major listings, we can display the **program distribution** we already have in a user-friendly way:

```javascript
// Current data (MIT example)
programs: {
  "computer": 0.3002,      // 30%
  "engineering": 0.3517,   // 35%
  "mathematics": 0.0864,   // 9%
  // ...
}

// Display as:
"Top Programs at MIT:
🏗️ Engineering (35%)
💻 Computer Science (30%)
🔢 Mathematics (9%)
🧬 Biological Sciences (4%)"
```

This is **actually more useful** than a long list of majors because it shows where the school's **strengths** are!

---

## ✅ Action Items

1. **Immediate (1 day):** Enrich room & board data from College Scorecard
2. **This week (1 day):** Display program distribution on UI
3. **Next sprint (optional):** Build major scraper for top schools

Would you like me to start with enriching the room & board data?
