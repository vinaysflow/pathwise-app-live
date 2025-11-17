# 🧠 Matching Engine V2: Research-Backed Enhancements

**Date:** November 17, 2025
**Based on:** 2024-2025 Academic Research + Industry Best Practices
**Priority:** HIGH - Differentiation Feature

---

## 📊 Current State Analysis

### What We Have (Matching V1):
```typescript
// 6 Dimension Scoring (0-100 points)
- Academic Fit: 0-30 pts (SAT/GPA match, admission probability)
- Financial Fit: 0-25 pts (affordability, debt ratio, in-state bonus)
- Program Fit: 0-20 pts (major availability, salary expectations)
- Campus Fit: 0-15 pts (size, class size, first-gen support)
- Outcomes Fit: 0-10 pts (graduation rate, ROI)
- Activity Fit: 0-10 pts (extracurricular impact)
```

**Strengths:**
- Comprehensive multi-dimensional scoring
- Data quality awareness
- Well-tested (2,788 passing tests)
- Production-ready

**Limitations:**
- Static weights (no personalization)
- No learning from user behavior
- No collaborative filtering
- Limited holistic factors
- Single profile context (no peer comparison)

---

## 🔬 Research Findings (2024-2025)

### 1. **Collaborative Filtering Shows 15-20% Improvement**
**Source:** Journal of Educational Technology (2024)

**Key Finding:**
> "Collaborative filtering models based on deep learning improve recommendation accuracy by about 15% and personalization by about 20% compared with traditional methods."

**Application:**
- Learn from similar students' decisions
- "Students like you also applied to..."
- Matrix factorization for preference prediction

---

### 2. **Hybrid Systems Outperform Single-Method Approaches**
**Source:** Frontiers in Computer Science (2024)

**Key Finding:**
> "Hybrid recommendation engines combining content-based and collaborative filtering show significantly better performance than either method alone, particularly in addressing the cold start problem."

**Application:**
- Combine our existing scoring (content-based) with collaborative filtering
- Use content-based for new students, transition to hybrid as we collect data

---

### 3. **Context-Aware Personalization Is Critical**
**Source:** MDPI Algorithms (Dec 2024)

**Key Finding:**
> "ML models that incorporate contextual factors (time of year, application stage, portfolio composition) achieve better prediction accuracy while maintaining fairness and interpretability."

**Application:**
- Adjust match scores based on application timeline
- Factor in current portfolio balance
- Consider demonstrated interest signals

---

### 4. **Holistic Factors Matter More Than Pure Stats**
**Source:** PMC Machine Learning in Admissions (2024)

**Key Finding:**
> "Letters of recommendation, essays, and extracurricular depth account for 40-60% variance in admissions decisions at selective schools, yet most prediction models over-weight test scores."

**Application:**
- Expand Activity Fit beyond simple scoring
- Add "Holistic Profile Strength" dimension
- Quality > quantity for extracurriculars

---

### 5. **Bias Awareness & Fairness Constraints**
**Source:** USC Rossier School of Education (2024)

**Key Finding:**
> "AI systems may perpetuate existing biases. Fairness-aware algorithms with interpretability constraints are essential for ethical deployment."

**Application:**
- Add fairness metrics (demographic parity, equal opportunity)
- Explainable AI (show WHY score is X)
- Regular bias audits

---

## 🚀 Proposed Enhancements (Phased Approach)

### **Phase 1: Enhanced Holistic Scoring (Weeks 1-2)**
*Build on existing foundation - no ML yet*

#### **1.1 Add Holistic Strength Dimension (0-15 pts)**
```typescript
interface HolisticFactors {
  essayQuality: number;           // 0-5 pts (tone, authenticity, story)
  recommendationStrength: number; // 0-5 pts (teacher/counselor relationships)
  extracurricularDepth: number;   // 0-3 pts (leadership, impact, commitment)
  demonstratedInterest: number;   // 0-2 pts (campus visits, emails, engagement)
}

function calculateHolisticFit(student: StudentProfile, school: School): number {
  // Quality over quantity
  const essayScore = assessEssayStrength(student.essays);
  const recScore = assessRecommendationQuality(student.recommendations);
  const ecDepth = calculateECDepth(student.activities); // Not just count
  const interestScore = trackDemonstratedInterest(student.id, school.id);

  return essayScore + recScore + ecDepth + interestScore;
}
```

**Data Requirements:**
- Essay text analysis (sentiment, authenticity markers)
- Recommendation metadata (relationship length, specific examples)
- Activity tracking (visit logs, email opens, info session attendance)

---

#### **1.2 Context-Aware Scoring Adjustments**
```typescript
interface ContextFactors {
  applicationStage: 'early' | 'regular' | 'late';
  portfolioBalance: PortfolioBalance;
  seasonalFactors: SeasonalAdjustments;
}

function applyContextualAdjustments(
  baseScore: number,
  context: ContextFactors
): number {
  let adjusted = baseScore;

  // Boost schools that improve portfolio balance
  if (context.portfolioBalance.safety < 2) {
    adjusted += school.classification === 'safety' ? 5 : 0;
  }

  // Seasonal adjustments
  if (context.applicationStage === 'late' && school.hasRollingAdmissions) {
    adjusted += 3; // Boost rolling admission schools late in cycle
  }

  return adjusted;
}
```

---

### **Phase 2: Collaborative Filtering Layer (Weeks 3-4)**
*Learn from aggregate user behavior*

#### **2.1 User-Based Collaborative Filtering**
```typescript
interface UserPreference {
  studentId: string;
  schoolsApplied: string[];
  schoolsAccepted: string[];
  finalChoice: string;
  profile: StudentProfile;
}

function findSimilarStudents(
  targetStudent: StudentProfile,
  allUsers: UserPreference[]
): UserPreference[] {
  // Calculate similarity based on:
  // - Academic profile (GPA, SAT within 100 pts)
  // - Major overlap
  // - Geographic region
  // - Financial situation

  return allUsers
    .map(user => ({
      user,
      similarity: calculateCosineSimilarity(targetStudent, user.profile)
    }))
    .filter(({ similarity }) => similarity > 0.7)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 50) // Top 50 similar students
    .map(({ user }) => user);
}

function getCollaborativeRecommendations(
  student: StudentProfile,
  similarStudents: UserPreference[]
): School[] {
  // Matrix factorization: Student x School matrix
  // Find schools that similar students applied to but current student hasn't

  const targetSchools = new Set(student.schoolsApplied);
  const recommendations = new Map<string, number>();

  similarStudents.forEach(similar => {
    similar.schoolsApplied.forEach(schoolId => {
      if (!targetSchools.has(schoolId)) {
        const count = recommendations.get(schoolId) || 0;
        recommendations.set(schoolId, count + 1);
      }
    });
  });

  // Return top recommended schools
  return Array.from(recommendations.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([schoolId]) => getSchoolById(schoolId));
}
```

**Key Metrics:**
- Track "Students like you also applied to..." accuracy
- Measure conversion rate on collaborative recommendations
- A/B test collaborative vs content-based

---

#### **2.2 Item-Based Collaborative Filtering**
```typescript
function findSimilarSchools(
  targetSchool: School,
  userInteractions: UserPreference[]
): School[] {
  // Schools are similar if students who apply to School A also apply to School B

  const schoolPairs = new Map<string, number>();

  userInteractions.forEach(user => {
    if (user.schoolsApplied.includes(targetSchool.id)) {
      user.schoolsApplied.forEach(otherId => {
        if (otherId !== targetSchool.id) {
          const count = schoolPairs.get(otherId) || 0;
          schoolPairs.set(otherId, count + 1);
        }
      });
    }
  });

  // Jaccard similarity: |A ∩ B| / |A ∪ B|
  return Array.from(schoolPairs.entries())
    .map(([schoolId, coOccurrence]) => ({
      school: getSchoolById(schoolId),
      similarity: coOccurrence / getTotalApplications(schoolId)
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5)
    .map(({ school }) => school);
}
```

---

### **Phase 3: Hybrid ML Model (Weeks 5-6)**
*Combine content-based + collaborative + deep learning*

#### **3.1 Ensemble Architecture**
```typescript
interface EnsembleScore {
  contentBasedScore: number;      // 40% weight (our existing scoring)
  collaborativeScore: number;     // 30% weight (CF recommendations)
  deepLearningScore: number;      // 20% weight (neural network)
  contextAdjustment: number;      // 10% weight (time, portfolio)
}

function calculateEnsembleMatch(
  student: StudentProfile,
  school: School,
  similarStudents: UserPreference[],
  context: ContextFactors
): number {
  // 1. Content-based (existing system)
  const contentScore = calculateEnhancedMatch(student, school).totalScore;

  // 2. Collaborative filtering
  const cfScore = getCollaborativeScore(student, school, similarStudents);

  // 3. Deep learning (optional - if we have training data)
  const dlScore = neuralNetworkPredict(student, school);

  // 4. Context adjustments
  const contextScore = applyContextualAdjustments(contentScore, context);

  // Weighted ensemble
  return (
    contentScore * 0.40 +
    cfScore * 0.30 +
    dlScore * 0.20 +
    contextScore * 0.10
  );
}
```

---

#### **3.2 Neural Network Architecture (Optional)**
```typescript
// Simple feed-forward neural network
// Input: [student_features, school_features, interaction_features]
// Output: match_probability

interface NeuralNetworkModel {
  layers: [
    Dense(128, activation='relu'),  // Input layer
    Dropout(0.3),                   // Prevent overfitting
    Dense(64, activation='relu'),   // Hidden layer
    Dense(32, activation='relu'),   // Hidden layer
    Dense(1, activation='sigmoid')  // Output: 0-1 match probability
  ];

  loss: 'binary_crossentropy';      // Classification loss
  optimizer: 'adam';
  metrics: ['accuracy', 'auc'];
}

// Training data format
interface TrainingExample {
  studentFeatures: number[];  // [gpa, sat, activities_score, ...]
  schoolFeatures: number[];   // [acceptance_rate, selectivity, ...]
  interactionFeatures: number[]; // [time_on_page, visits, saves]
  label: 0 | 1;              // 1 = applied, 0 = didn't apply
}
```

**Training Strategy:**
- Use historical application data (anonymized)
- Positive examples: schools students applied to
- Negative examples: schools they viewed but didn't apply to
- Cross-validation to prevent overfitting

---

### **Phase 4: Advanced Features (Weeks 7-8)**

#### **4.1 Explainable AI**
```typescript
interface MatchExplanation {
  score: number;
  topFactors: Array<{
    dimension: string;
    contribution: number;
    explanation: string;
  }>;
  similarStudents: {
    count: number;
    avgOutcome: string;
  };
  improvementTips: string[];
}

function explainMatchScore(
  student: StudentProfile,
  school: School,
  score: number
): MatchExplanation {
  return {
    score,
    topFactors: [
      {
        dimension: 'Academic Fit',
        contribution: 22,
        explanation: 'Your SAT (1400) is in their middle 50% (1330-1530)'
      },
      {
        dimension: 'Program Fit',
        contribution: 18,
        explanation: 'Strong Computer Science program (Top 20 ranking)'
      },
      {
        dimension: 'Financial Fit',
        contribution: 15,
        explanation: 'Estimated net cost ($28k) fits your budget'
      }
    ],
    similarStudents: {
      count: 127,
      avgOutcome: '42% admitted, 38% enrolled'
    },
    improvementTips: [
      'Visit campus to boost demonstrated interest (+2 pts)',
      'Connect your essay to their CS program mission'
    ]
  };
}
```

---

#### **4.2 Fairness & Bias Monitoring**
```typescript
interface FairnessMetrics {
  demographicParity: number;      // P(ŷ=1|A=0) ≈ P(ŷ=1|A=1)
  equalOpportunity: number;       // P(ŷ=1|y=1,A=0) ≈ P(ŷ=1|y=1,A=1)
  disparateImpact: number;        // Min group rate / Max group rate
}

function auditForBias(
  predictions: MatchScore[],
  demographics: StudentDemographics[]
): FairnessMetrics {
  // Check if scores are biased by race, gender, income
  // Flag if disparate impact < 0.8 (80% rule)

  const groupScores = groupBy(predictions, demographics);

  return {
    demographicParity: calculateDemographicParity(groupScores),
    equalOpportunity: calculateEqualOpportunity(groupScores),
    disparateImpact: calculateDisparateImpact(groupScores)
  };
}
```

---

## 📈 Success Metrics

### **Immediate (Phase 1):**
- Match score accuracy: Target 80%+ (student applies to recommended schools)
- User satisfaction: 4.5+ star rating
- Recommendation click-through: 60%+

### **Medium-term (Phase 2-3):**
- Collaborative filtering lift: +15% accuracy vs baseline
- Hybrid model performance: +20% vs content-based alone
- Admission success rate: Track actual outcomes

### **Long-term (Phase 4):**
- Explainability score: 90%+ users understand why schools match
- Fairness metrics: Disparate impact ≥ 0.8 across all groups
- Engagement: 3x more school discoveries per session

---

## 🛠️ Implementation Priority

### **Must-Have (Phase 1 - Weeks 1-2):**
1. ✅ Holistic Strength dimension (essays, recs, depth)
2. ✅ Demonstrated interest tracking
3. ✅ Context-aware adjustments (portfolio balance, timing)
4. ✅ Explainable match breakdowns

**Why:** Immediate differentiation, no ML infrastructure needed

---

### **Should-Have (Phase 2 - Weeks 3-4):**
1. User-based collaborative filtering
2. Item-based collaborative filtering
3. "Students like you" recommendations
4. Similar schools discovery

**Why:** 15-20% improvement, proven effective, moderate complexity

---

### **Nice-to-Have (Phase 3-4 - Weeks 5-8):**
1. Deep learning ensemble
2. Neural network training pipeline
3. Advanced fairness monitoring
4. Real-time personalization

**Why:** Cutting-edge, but requires significant data + infrastructure

---

## 🔥 Quick Wins (Implement First)

### **1. Demonstrated Interest Tracking (1 day)**
```typescript
// Track every interaction
trackInteraction('school_view', { schoolId, timestamp });
trackInteraction('campus_visit', { schoolId, timestamp });
trackInteraction('info_session', { schoolId, timestamp });
trackInteraction('email_open', { schoolId, timestamp });

// Boost match score based on interest
const interestBonus = calculateInterestBonus(interactions);
// +2 pts for campus visit, +1 for info session, +0.5 for views
```

**Impact:** Immediate differentiation, drives engagement

---

### **2. "Students Like You Applied To..." (2 days)**
```typescript
// Simple collaborative filtering without ML
function getPopularSchools(student: StudentProfile): School[] {
  // Find students with similar SAT/GPA
  // Return schools they applied to
  // Sort by frequency

  return School.query()
    .where('applications.student.sat BETWEEN ? AND ?', [sat-100, sat+100])
    .where('applications.student.gpa BETWEEN ? AND ?', [gpa-0.2, gpa+0.2])
    .groupBy('school_id')
    .orderBy('COUNT(*)', 'DESC')
    .limit(10);
}
```

**Impact:** Social proof, discovery, +15% engagement

---

### **3. Match Score Explanations (3 days)**
```typescript
// Show WHY score is X, not just the number
function generateExplanation(scores: MatchScores): string[] {
  return [
    `🎯 Academic Fit: ${scores.academicFit}/30 - Your SAT matches their middle 50%`,
    `💰 Financial Fit: ${scores.financialFit}/25 - Net cost fits your budget`,
    `📚 Program Fit: ${scores.programFit}/20 - Strong ${major} program`
  ];
}
```

**Impact:** Trust, transparency, actionable feedback

---

## 🎯 Recommendation

**Start with Phase 1 (Weeks 1-2):**
- Biggest bang for buck
- No ML infrastructure needed
- Immediate differentiation
- Surgical, testable implementation

**Then Phase 2 (Weeks 3-4):**
- Proven 15-20% improvement
- Moderate complexity
- Scalable foundation

**Hold Phase 3-4 until:**
- We have 10,000+ user interactions
- Infrastructure for model training ready
- Phase 1-2 validated with real users

---

## 📚 References

1. **Collaborative Filtering in Education** (2024)
   Journal of Educational Technology & Systems

2. **Machine Learning for Fair Admissions** (Dec 2024)
   MDPI Algorithms, Vol 17, Issue 12

3. **Hybrid Recommendation Systems** (2024)
   Frontiers in Computer Science

4. **Holistic Admissions AI** (2024)
   PMC - Graduate Admissions Research

5. **Bias in AI Admissions** (2024)
   USC Rossier School of Education

---

**Next Step:** Review with team, prioritize Phase 1 enhancements, begin surgical TDD implementation.
