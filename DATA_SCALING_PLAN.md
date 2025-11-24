# MyPathWiz - Data Scaling & Algorithm Enhancement Plan

**Goal:** Scale from ~500 schools to 6,000 schools and 10,000 scholarships
**Status:** Planning Phase
**Branch:** feature/scholarship-matching-v2

---

## 📊 Current State vs Target

| Dataset | Current | Target | Growth |
|---------|---------|--------|--------|
| Schools | ~500 | 6,000 | 12x |
| Scholarships | ~500 | 10,000 | 20x |
| Total Records | ~1,000 | 16,000 | 16x |

---

## 🗂️ Phase 1: Data Collection & Preparation

### **Schools Data (6,000 colleges)**

**Data Sources:**
1. **IPEDS (Integrated Postsecondary Education Data System)** - FREE
   - URL: https://nces.ed.gov/ipeds/datacenter/
   - Coverage: ALL accredited US colleges (~7,000)
   - Fields: Name, location, enrollment, graduation rates, costs

2. **College Scorecard API** - FREE
   - URL: https://collegescorecard.ed.gov/data/
   - Coverage: ~7,000 institutions
   - Fields: Earnings, debt, completion rates, demographics
   - API: `https://api.data.gov/ed/collegescorecard/v1/schools`

3. **Common Data Set (CDS)** - Scraped from individual schools
   - Coverage: ~2,000 top schools publish CDS
   - Fields: Admission rates, SAT/ACT ranges, financial aid

**Required Fields for Each School:**
```typescript
interface EnhancedSchool {
  // Basic Info (from IPEDS)
  id: string;
  name: string;
  city: string;
  state: string;
  zip: string;
  latitude: number;
  longitude: number;

  // Academic (from CDS + Scorecard)
  sat_25th: number;
  sat_75th: number;
  act_25th: number;
  act_75th: number;
  gpa_lower: number;
  gpa_upper: number;
  acceptance_rate: number;

  // Financial (from IPEDS + Scorecard)
  tuition_in_state: number;
  tuition_out_state: number;
  room_board: number;
  avg_net_price_0_30k: number;   // Income brackets
  avg_net_price_30_48k: number;
  avg_net_price_48_75k: number;
  avg_net_price_75_110k: number;
  avg_net_price_110k_plus: number;

  // Outcomes (from Scorecard)
  graduation_rate_4yr: number;
  graduation_rate_6yr: number;
  median_earnings_6yr: number;
  median_earnings_10yr: number;
  employment_rate: number;

  // Programs (from IPEDS)
  majors_offered: string[];
  top_programs: string[];

  // Demographics (from IPEDS)
  total_enrollment: number;
  undergrad_enrollment: number;
  student_faculty_ratio: number;

  // Classification
  school_type: 'public' | 'private' | 'for-profit';
  carnegie_classification: string;
  religious_affiliation?: string;

  // Enhanced Data
  strengths: string[];          // Academic strengths
  campus_setting: string;       // Urban, suburban, rural
  housing_required: boolean;

  // Metadata
  last_updated: timestamp;
  data_quality_score: number;   // 0-100
}
```

### **Scholarships Data (10,000 scholarships)**

**Data Sources:**
1. **Bold.org API** (if available)
2. **Fastweb.com** - Web scraping
3. **Scholarships.com** - Web scraping
4. **College Board Scholarship Search**
5. **State/Federal Programs** - Direct from .gov sites

**Required Fields:**
```typescript
interface EnhancedScholarship {
  // Basic Info
  id: string;
  name: string;
  amount: number;
  amount_type: 'one-time' | 'annual' | 'total';
  renewable: boolean;

  // Classification
  scholarship_type: 'federal' | 'state' | 'school-specific' | 'private' | 'corporate' | 'merit' | 'need-based';

  // Eligibility (Enhanced)
  eligibility_criteria: {
    // Academic
    minGPA?: number;
    minSAT?: number;
    minACT?: number;

    // Demographics
    states?: string[];           // Geographic restriction
    ethnicities?: string[];
    gender?: string;

    // Financial
    maxFamilyIncome?: number;
    minFamilyIncome?: number;

    // Other
    majors?: string[];
    activities?: string[];
    disabilities?: string[];
    military?: boolean;
    first_generation?: boolean;
  };

  // Application
  deadline: date;
  application_url: string;
  application_complexity: 'simple' | 'moderate' | 'complex';
  required_materials: string[];  // Essay, transcript, etc.

  // School Restrictions
  school_restrictions: string[]; // Empty = any school
  school_type_restrictions: ('public' | 'private' | 'for-profit')[];

  // Metadata
  provider: string;
  contact_email?: string;
  last_verified: timestamp;
  popularity_score: number;      // How many students applied
}
```

---

## 🔧 Phase 2: Data Pipeline & ETL

### **Architecture:**

```
Data Sources → ETL Pipeline → Staging DB → Validation → Production DB
```

### **ETL Scripts to Create:**

**1. School Data Import Pipeline**
```bash
scripts/
  ├── data-import/
  │   ├── fetch_ipeds_data.js         # Pull from IPEDS
  │   ├── fetch_scorecard_data.js     # Pull from College Scorecard API
  │   ├── scrape_cds_data.js          # Scrape CDS from schools
  │   ├── merge_school_data.js        # Merge all sources
  │   ├── validate_school_data.js     # Quality checks
  │   └── upload_schools_batch.js     # Batch upload to Supabase
```

**2. Scholarship Data Import Pipeline**
```bash
scripts/
  ├── data-import/
  │   ├── scrape_fastweb.js
  │   ├── scrape_scholarships_com.js
  │   ├── fetch_federal_scholarships.js
  │   ├── fetch_state_scholarships.js
  │   ├── merge_scholarship_data.js
  │   ├── validate_scholarship_data.js
  │   └── upload_scholarships_batch.js
```

**3. Data Validation Rules:**
```javascript
// Validation checks before upload
const validateSchool = (school) => {
  return {
    hasRequiredFields: checkRequired(school),
    hasValidRanges: checkRanges(school),  // SAT 400-1600, etc.
    hasNoMissingData: checkCompleteness(school),
    qualityScore: calculateQuality(school)
  };
};

// Only upload schools with quality_score >= 70
```

---

## 🚀 Phase 3: Database Optimization

### **1. Indexing Strategy**

```sql
-- Schools table indexes
CREATE INDEX idx_schools_state ON schools(state);
CREATE INDEX idx_schools_acceptance ON schools(acceptance_rate);
CREATE INDEX idx_schools_sat ON schools(sat_25th, sat_75th);
CREATE INDEX idx_schools_tuition ON schools(tuition_in_state, tuition_out_state);
CREATE INDEX idx_schools_type ON schools(school_type);

-- Composite index for common queries
CREATE INDEX idx_schools_location_type ON schools(state, school_type);

-- Full-text search on name
CREATE INDEX idx_schools_name_fts ON schools USING GIN(to_tsvector('english', name));

-- Scholarships table indexes
CREATE INDEX idx_scholarships_type ON scholarships(scholarship_type);
CREATE INDEX idx_scholarships_amount ON scholarships(amount);
CREATE INDEX idx_scholarships_deadline ON scholarships(deadline);
CREATE INDEX idx_scholarships_state ON scholarships USING GIN(eligibility_criteria->'states');

-- Full-text search on scholarship name
CREATE INDEX idx_scholarships_name_fts ON scholarships USING GIN(to_tsvector('english', name));
```

### **2. Query Optimization**

**Before (loading all 6k schools):**
```javascript
// ❌ BAD - Loads all 6000 schools at once
const { data: schools } = await supabase
  .from('schools')
  .select('*');
```

**After (pagination + filtering):**
```javascript
// ✅ GOOD - Only load what's needed
const { data: schools } = await supabase
  .from('schools')
  .select('id, name, state, sat_25th, sat_75th, acceptance_rate, tuition_in_state')
  .gte('acceptance_rate', studentProfile.minAcceptance)
  .lte('acceptance_rate', studentProfile.maxAcceptance)
  .range(0, 99)  // Only 100 at a time
  .order('match_score', { ascending: false });
```

### **3. Caching Strategy**

```javascript
// Cache frequently accessed data
const CACHE_CONFIG = {
  schools: {
    ttl: 3600,  // 1 hour
    maxSize: 1000  // Top 1000 schools
  },
  scholarships: {
    ttl: 86400,  // 24 hours
    maxSize: 5000
  }
};

// Use Redis or local cache
import { LRUCache } from 'lru-cache';
const schoolCache = new LRUCache({ max: 1000, ttl: 3600 * 1000 });
```

---

## 🧠 Phase 4: Algorithm Enhancements

### **1. Add Machine Learning Scoring**

**Implement Weighted Ensemble Model:**

```typescript
/**
 * Enhanced Matching Algorithm with ML
 */
class EnhancedMatchingEngine {

  /**
   * Calculate match score using weighted ensemble
   */
  calculateMatchScore(student: StudentProfile, school: School): number {
    // Base scores (existing algorithm)
    const academicFit = this.calculateAcademicFit(student, school);      // 30 pts
    const financialFit = this.calculateFinancialFit(student, school);    // 25 pts
    const programFit = this.calculateProgramFit(student, school);        // 20 pts
    const campusFit = this.calculateCampusFit(student, school);          // 15 pts
    const outcomesFit = this.calculateOutcomesFit(student, school);      // 10 pts

    // New ML-enhanced scores
    const historicalFit = this.calculateHistoricalFit(student, school);  // 10 pts
    const peerComparisonFit = this.calculatePeerFit(student, school);    // 5 pts

    const rawScore =
      academicFit +
      financialFit +
      programFit +
      campusFit +
      outcomesFit +
      historicalFit +
      peerComparisonFit;

    // Apply ML calibration
    return this.mlCalibrateScore(rawScore, student, school);
  }

  /**
   * Historical fit based on past students
   */
  calculateHistoricalFit(student: StudentProfile, school: School): number {
    // Find similar students who applied to this school
    const similarStudents = this.findSimilarStudents(student);
    const acceptanceRate = this.getHistoricalAcceptanceRate(similarStudents, school);

    // Higher score if similar students were accepted
    return acceptanceRate * 10;
  }

  /**
   * Peer comparison fit
   */
  calculatePeerFit(student: StudentProfile, school: School): number {
    // Compare student to school's enrolled students
    const studentPercentile = this.calculatePercentileRank(student, school);

    // Sweet spot: 40th-60th percentile (match school)
    if (studentPercentile >= 40 && studentPercentile <= 60) return 5;
    if (studentPercentile >= 60 && studentPercentile <= 75) return 3;  // Reach
    if (studentPercentile >= 25 && studentPercentile <= 40) return 3;  // Safety
    return 1;
  }

  /**
   * ML calibration using collaborative filtering
   */
  mlCalibrateScore(rawScore: number, student: StudentProfile, school: School): number {
    // Adjust score based on actual acceptance data
    const historicalData = this.getHistoricalData(student, school);
    const adjustmentFactor = this.calculateAdjustment(historicalData);

    return Math.min(100, rawScore * adjustmentFactor);
  }
}
```

### **2. Add Advanced Scholarship Matching**

```typescript
/**
 * Enhanced Scholarship Matcher with ML
 */
class EnhancedScholarshipMatcher {

  /**
   * Match scholarships with confidence scores
   */
  matchScholarships(
    student: StudentProfile,
    scholarships: Scholarship[]
  ): EnhancedScholarshipMatch[] {

    return scholarships
      .map(scholarship => {
        // Basic eligibility (existing)
        const basicMatch = this.evaluateBasicEligibility(student, scholarship);

        // Enhanced matching
        const competitiveScore = this.calculateCompetitiveness(student, scholarship);
        const effortScore = this.calculateEffortROI(scholarship);
        const timingScore = this.calculateTimingScore(scholarship);

        // ML prediction
        const winProbability = this.predictWinProbability(student, scholarship);

        return {
          scholarship,
          eligibilityMet: basicMatch.eligible,
          matchScore: basicMatch.matchScore,
          competitiveScore,        // How competitive is student
          effortScore,             // Effort vs reward
          timingScore,             // Application timing
          winProbability,          // 0-100% chance of winning
          recommendationPriority: this.calculatePriority(
            basicMatch.matchScore,
            competitiveScore,
            winProbability
          )
        };
      })
      .filter(match => match.eligibilityMet)
      .sort((a, b) => b.recommendationPriority - a.recommendationPriority);
  }

  /**
   * Calculate competitiveness
   */
  calculateCompetitiveness(student: StudentProfile, scholarship: Scholarship): number {
    // Compare student to typical winner profile
    const typicalWinner = this.getTypicalWinnerProfile(scholarship);
    const similarityScore = this.calculateProfileSimilarity(student, typicalWinner);

    return similarityScore * 100;
  }

  /**
   * Calculate effort vs reward ROI
   */
  calculateEffortROI(scholarship: Scholarship): number {
    const effort = this.estimateApplicationEffort(scholarship);
    const reward = scholarship.amount;

    // Higher score for high reward, low effort
    return (reward / effort) * 10;
  }

  /**
   * Predict win probability using historical data
   */
  predictWinProbability(student: StudentProfile, scholarship: Scholarship): number {
    // ML model trained on historical winners
    const features = this.extractFeatures(student, scholarship);
    return this.mlModel.predict(features);
  }
}
```

### **3. Add Portfolio Optimization**

```typescript
/**
 * Portfolio Optimizer using Linear Programming
 */
class PortfolioOptimizer {

  /**
   * Find optimal school mix to maximize value
   */
  optimizePortfolio(
    student: StudentProfile,
    allSchools: School[],
    constraints: PortfolioConstraints
  ): OptimizedPortfolio {

    // Objective: Maximize expected value
    // Constraints:
    // - 2-3 safety schools (acceptance rate > 40%)
    // - 3-5 match schools (acceptance rate 15-40%)
    // - 1-2 reach schools (acceptance rate < 15%)
    // - Total applications <= 12
    // - Average net cost <= student budget

    const optimizationResult = this.linearProgram({
      objective: (schools) => this.calculateExpectedValue(schools, student),
      constraints: [
        (schools) => this.countByCategory(schools, 'safety') >= 2,
        (schools) => this.countByCategory(schools, 'safety') <= 3,
        (schools) => this.countByCategory(schools, 'match') >= 3,
        (schools) => this.countByCategory(schools, 'match') <= 5,
        (schools) => this.countByCategory(schools, 'reach') >= 1,
        (schools) => this.countByCategory(schools, 'reach') <= 2,
        (schools) => schools.length <= 12,
        (schools) => this.averageNetCost(schools) <= student.budget
      ]
    });

    return optimizationResult;
  }

  /**
   * Calculate expected value of portfolio
   */
  calculateExpectedValue(schools: School[], student: StudentProfile): number {
    return schools.reduce((total, school) => {
      const admissionProb = this.calculateAdmissionProbability(student, school);
      const value = this.calculateSchoolValue(student, school);
      return total + (admissionProb * value);
    }, 0);
  }
}
```

---

## 📈 Phase 5: Performance Optimization

### **1. Implement Search Pagination**

```typescript
// Frontend component with infinite scroll
const SchoolSearch = () => {
  const [schools, setSchools] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const loadMore = async () => {
    const PAGE_SIZE = 50;
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
      .order('match_score', { ascending: false });

    if (data.length < PAGE_SIZE) setHasMore(false);
    setSchools([...schools, ...data]);
    setPage(page + 1);
  };

  return <InfiniteScroll loadMore={loadMore} hasMore={hasMore} />;
};
```

### **2. Background Processing**

```typescript
// Process large datasets in background worker
import { Worker } from 'worker_threads';

const processScholarships = async (student: StudentProfile) => {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./workers/scholarshipMatcher.js');

    worker.postMessage({ student, scholarshipsCount: 10000 });

    worker.on('message', (matches) => {
      resolve(matches);
    });

    worker.on('error', reject);
  });
};
```

### **3. Database Connection Pooling**

```typescript
// Supabase with connection pooling
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  db: {
    schema: 'public',
  },
  auth: {
    persistSession: false,
  },
  global: {
    headers: {
      'x-connection-pool-size': '20'
    }
  }
});
```

---

## 🎯 Phase 6: Implementation Timeline

### **Week 1-2: Data Collection**
- [ ] Set up IPEDS data download
- [ ] Integrate College Scorecard API
- [ ] Build CDS web scraper
- [ ] Collect state/federal scholarship data

### **Week 3-4: ETL Pipeline**
- [ ] Create data validation scripts
- [ ] Build merge & deduplication logic
- [ ] Set up batch upload scripts
- [ ] Create staging database

### **Week 5-6: Database Migration**
- [ ] Add indexes to production tables
- [ ] Upload 6,000 schools in batches
- [ ] Upload 10,000 scholarships in batches
- [ ] Verify data quality

### **Week 7-8: Algorithm Enhancement**
- [ ] Implement ML scoring models
- [ ] Add historical matching data
- [ ] Enhance scholarship matcher
- [ ] Implement portfolio optimizer

### **Week 9-10: Testing & Optimization**
- [ ] Load testing with 16k records
- [ ] Query performance optimization
- [ ] UI/UX improvements for large datasets
- [ ] Bug fixes and refinements

---

## 💰 Cost Estimate

| Item | Cost | Notes |
|------|------|-------|
| Data Sources | $0 | IPEDS + Scorecard are free |
| Web Scraping Tools | $50/mo | Proxies for large-scale scraping |
| Supabase Storage | $25/mo | For 16k records + indexes |
| Compute (ETL) | $100 | One-time for processing |
| **Total** | **$175** | **One-time + $75/mo** |

---

## 🚨 Risks & Mitigation

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Data quality issues | Medium | Implement validation layer |
| Slow queries with 16k records | High | Add indexes + caching |
| Web scraping blocked | Medium | Use proxies + rate limiting |
| Storage costs increase | Low | Supabase scales affordably |

---

## ✅ Success Metrics

- [ ] 6,000+ schools uploaded with 90%+ data quality
- [ ] 10,000+ scholarships with verified deadlines
- [ ] Search queries return in < 2 seconds
- [ ] Match algorithm accuracy > 85%
- [ ] User engagement increases 2x

---

**Ready to implement?** Let me know which phase to start with!
