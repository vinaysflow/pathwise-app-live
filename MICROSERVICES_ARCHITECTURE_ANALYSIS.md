# Microservices Architecture Analysis for PathWise

**Date:** November 24, 2025
**Context:** After fixing 5 critical matching algorithm bugs, evaluating if algorithms should be microservices

---

## Current Architecture Problems

### 1. **Tight Coupling**
```
Frontend (React)
  → Direct imports from services/matching
  → Direct imports from services/classification
  → Direct imports from services/scholarships
  → Direct calls to Supabase
```

**Problems:**
- Can't update matching algorithm without rebuilding entire frontend
- Can't A/B test new algorithms
- Can't scale matching independently
- Can't reuse matching logic in other apps (mobile, API)
- Hard to monitor performance of individual algorithms

### 2. **No Versioning**
- If we change matching algorithm, ALL users get new version immediately
- No rollback capability
- No gradual rollout
- Can't compare old vs new algorithm performance

### 3. **Testing Issues**
- Must test entire frontend bundle to test matching
- Can't load test matching algorithm independently
- Can't benchmark algorithm performance in isolation
- Integration tests require full app stack

### 4. **Data Flow Problems**
- Student profile → 7 different services
- Each service transforms data differently
- No consistent API contract
- Hard to track where data mutations happen

---

## Should We Use Microservices?

## ✅ **YES** - But NOT for everything

### What Should Be Microservices:

#### 1. **Matching Algorithm Service** 🎯
**Why:**
- Heavy computation (scores 1000+ schools per student)
- Needs independent scaling during peak times (Dec-Jan)
- Should be versioned (v1, v2, v3)
- Needs A/B testing capability
- Could be reused by mobile app, API partners

**API Design:**
```typescript
POST /api/matching/v2/score-schools
Request:
{
  "student_profile": {
    "gpa": 3.8,
    "sat": 1450,
    "major": "Computer Science",
    "preferences": {...}
  },
  "schools": [...],
  "options": {
    "algorithm_version": "v2",
    "include_explanations": true
  }
}

Response:
{
  "scored_schools": [
    {
      "school_id": "uuid",
      "match_score": 85,
      "category": "match",
      "explanation": "...",
      "breakdown": {
        "program_fit": 20,
        "financial_fit": 18,
        "outcomes_fit": 10,
        "diversity_fit": 8
      }
    }
  ],
  "metadata": {
    "algorithm_version": "v2.1.0",
    "processing_time_ms": 234,
    "schools_scored": 1000
  }
}
```

**Benefits:**
- Can deploy new algorithms without frontend deploy
- Can run v1 and v2 side-by-side for comparison
- Can scale during peak usage
- Can cache results by profile hash
- Can monitor performance separately

---

#### 2. **Classification Service** 📊
**Why:**
- Complex probability calculations
- Uses national benchmarks that change yearly
- Should be independently testable
- May need ML models in future

**API Design:**
```typescript
POST /api/classification/v1/classify-school
Request:
{
  "student_profile": {...},
  "school": {...},
  "options": {
    "use_inference": true,
    "include_confidence": true
  }
}

Response:
{
  "classification": {
    "category": "match",
    "admission_probability": 67,
    "confidence": "high",
    "factors": [
      {"name": "GPA", "impact": "+15%"},
      {"name": "Test Scores", "impact": "+10%"},
      {"name": "Acceptance Rate", "impact": "-8%"}
    ]
  },
  "metadata": {
    "version": "v1.2.0",
    "inference_used": false,
    "benchmark_date": "2025-01-01"
  }
}
```

---

#### 3. **Scholarship Matching Service** 💰
**Why:**
- Independent dataset (scholarships ≠ schools)
- Complex eligibility rules
- Should be callable from multiple contexts
- May integrate with external scholarship APIs

**API Design:**
```typescript
POST /api/scholarships/v1/match
Request:
{
  "student_profile": {...},
  "filters": {
    "min_amount": 5000,
    "types": ["merit", "need-based"],
    "preferences": ["academic"]
  }
}

Response:
{
  "scholarships": [
    {
      "id": "uuid",
      "name": "...",
      "amount": 10000,
      "match_score": 92,
      "eligibility_met": true,
      "deadline": "2025-03-01",
      "effort_level": "moderate"
    }
  ]
}
```

---

### What Should NOT Be Microservices:

#### ❌ **UI Components**
- Keep in frontend bundle
- No benefit to separating
- Would add latency

#### ❌ **Simple CRUD Operations**
- School search, profile updates, application tracking
- Keep as direct Supabase calls
- No complex logic

#### ❌ **Client-Side State**
- Redux/state management
- Stays in frontend

---

## Proposed Hybrid Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      FRONTEND (React)                        │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Profile    │  │    Search    │  │ Applications │     │
│  │     UI       │  │      UI      │  │      UI      │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│           │               │                  │              │
│           └───────────────┴──────────────────┘              │
│                           │                                 │
└───────────────────────────┼─────────────────────────────────┘
                            │
                    ┌───────▼────────┐
                    │  API Gateway   │ (Supabase Edge Functions)
                    │  - Auth        │
                    │  - Rate Limit  │
                    │  - Caching     │
                    └───────┬────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
┌───────▼────────┐ ┌───────▼────────┐ ┌───────▼────────┐
│   Matching     │ │ Classification │ │  Scholarship   │
│   Service      │ │    Service     │ │     Service    │
│                │ │                │ │                │
│  - v1 (legacy) │ │  - Probability │ │  - Eligibility │
│  - v2 (new)    │ │  - Portfolio   │ │  - Matching    │
│  - A/B test    │ │  - Benchmarks  │ │  - Filtering   │
└───────┬────────┘ └───────┬────────┘ └───────┬────────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            │
                    ┌───────▼────────┐
                    │   Supabase     │
                    │   (Database)   │
                    └────────────────┘
```

---

## Implementation Roadmap

### Phase 1: Extract Matching Service (2-3 weeks)
1. Create Supabase Edge Function for matching
2. Move relevanceFilters, EnhancedMatchingService to service
3. Add versioning (v1 = current, v2 = with fixes)
4. Update frontend to call service instead of direct import
5. Add caching layer

### Phase 2: Extract Classification Service (1-2 weeks)
1. Create Edge Function for classification
2. Move classifySchool, calculatePortfolioBalance
3. Add benchmarking and monitoring
4. Update frontend calls

### Phase 3: Extract Scholarship Service (1-2 weeks)
1. Create Edge Function for scholarships
2. Move ScholarshipMatchingService
3. Add eligibility engine
4. Update frontend calls

### Phase 4: Add A/B Testing (1 week)
1. Implement feature flags
2. Route % of users to v2 algorithms
3. Collect metrics (performance, user satisfaction)
4. Gradual rollout

---

## Pros and Cons

### ✅ Pros of Microservices

1. **Independent Deployment**
   - Fix matching bug → deploy just matching service
   - No frontend rebuild/redeploy

2. **Version Control**
   - Run v1 and v2 side-by-side
   - A/B test new algorithms
   - Gradual rollout to users

3. **Scalability**
   - Scale matching service during peak (Dec-Jan)
   - Don't need to scale entire frontend

4. **Reusability**
   - Mobile app can call same matching API
   - API partners can integrate
   - Admin tools can use same services

5. **Testing**
   - Load test matching independently
   - Benchmark algorithm performance
   - Test with production data

6. **Monitoring**
   - Track matching service performance
   - Identify slow algorithms
   - Alert on errors

### ❌ Cons of Microservices

1. **Complexity**
   - More infrastructure to manage
   - More deployment pipelines
   - More monitoring needed

2. **Latency**
   - Network calls add 50-200ms
   - May need caching layer
   - Frontend becomes dependent on service uptime

3. **Development Overhead**
   - Must maintain API contracts
   - Versioning complexity
   - More testing required

4. **Cost**
   - Supabase Edge Functions: $10/1M requests
   - Current: 0 (runs in browser)
   - At 10K users: ~$50/month additional

5. **Debugging**
   - Harder to debug across services
   - Need distributed tracing
   - Error handling more complex

---

## My Recommendation

### **Phase 1 (Now): Keep Current Architecture BUT...**

Fix the immediate issues WITHOUT microservices:

1. ✅ **Relevance filters integrated** (DONE)
2. ✅ **Dynamic portfolio** (DONE)
3. **Add better error boundaries**
4. **Add performance monitoring**
5. **Add integration tests**

### **Phase 2 (Q1 2026): Move to Microservices IF...**

Only move to microservices if you hit these thresholds:

1. **User Scale:** > 10,000 active users
2. **Performance Issues:** Matching takes > 2 seconds
3. **Update Frequency:** Deploying algorithm changes > 2x/week
4. **Multi-Platform:** Building mobile app or API
5. **A/B Testing:** Need to compare algorithm versions

### **Why Wait?**

1. **Current problems are LOGIC bugs, not architecture bugs**
   - Seminary filtering was missing a function call
   - Career path wasn't being used
   - These are code fixes, not architecture fixes

2. **Premature optimization**
   - You have < 1000 users (guessing)
   - Matching runs in browser in < 500ms
   - No scaling issues yet

3. **Development velocity**
   - Microservices slow down iteration
   - Must maintain API contracts
   - Harder to make breaking changes

4. **Cost**
   - Current: $0 (runs in browser)
   - Microservices: $50-200/month

---

## What To Do Right Now

### Immediate Actions (This Week):

1. ✅ **Fix critical bugs** (DONE)
2. **Add comprehensive E2E tests** (IN PROGRESS)
3. **Add error boundaries** to catch runtime errors
4. **Add performance monitoring** (console.time/timeEnd)
5. **Document data flow** clearly

### Short-Term (Next 2-4 weeks):

1. **Refactor services** to be "microservice-ready"
   - Clear input/output contracts
   - No side effects
   - Pure functions where possible

2. **Add service layer abstraction**
   ```typescript
   // Instead of:
   import { calculateMatchScore } from '../services/matching';

   // Do:
   import { MatchingService } from '../services/api';
   const scores = await MatchingService.scoreSchools(profile, schools);
   ```

3. **Add caching**
   - Cache school data in IndexedDB
   - Cache match scores by profile hash
   - Reduces computation

4. **Add monitoring**
   - Track matching performance
   - Log slow operations
   - Alert on errors

### Medium-Term (Q1 2026):

**Re-evaluate microservices** based on:
- User growth
- Performance metrics
- Deployment frequency
- Multi-platform needs

---

## Bottom Line

**Should we use microservices NOW?** ❌ **NO**

**Reasons:**
1. Current issues are logic bugs, not architecture problems
2. No scaling issues (< 1000 users)
3. Would slow down development
4. Would add cost with no immediate benefit
5. Would add complexity for little gain

**Should we use microservices LATER?** ✅ **YES, IF...**
1. User base grows > 10K
2. Need multi-platform (mobile app)
3. Need A/B testing capability
4. Performance becomes bottleneck
5. Frequent algorithm updates

**What to do NOW:**
1. Fix bugs (DONE ✅)
2. Add tests
3. Refactor for clean contracts (microservice-ready)
4. Add monitoring
5. Re-evaluate in Q1 2026

---

**My honest opinion:** Your instinct to ask about microservices shows good architectural thinking. But the real problem wasn't architecture - it was **missing function calls and unused data**. Microservices won't fix that. Clean code and proper testing will.

Let's nail the basics first, then scale the architecture when we need to.
