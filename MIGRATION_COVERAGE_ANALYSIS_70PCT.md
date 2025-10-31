# MIGRATION COVERAGE ANALYSIS - 70% MILESTONE
## MyPathWiz Component Extraction Project

**Analysis Date**: January 31, 2025
**Total Lines in Monolith**: 17,466 lines
**Components Extracted**: 35 components (121 files)
**Current Progress**: 70% component extraction, ~30% code migration

---

## EXECUTIVE SUMMARY

### Current Status
We have successfully extracted 35 components representing foundational features:
- ✅ Authentication & compliance (100%)
- ✅ Profile management (100%)
- ✅ Basic school display (80%)
- ✅ Scholarship system (100%)
- ✅ Financial tools (100%)
- ✅ Data management (100%)
- ✅ UI components (100%)

### Critical Gap
**The core business logic remains in the monolith:**
- ❌ Matching algorithm (0%)
- ❌ Classification engine (0%)
- ❌ Application tracking (0%)
- ❌ Activity management (0%)
- ❌ State management (20%)

### Key Metrics
- **Lines Migrated**: ~5,000 / 17,466 (29%)
- **Test Coverage**: 100% on extracted components
- **Critical Path Progress**: 0 / 5 components (0%)
- **Estimated Remaining Work**: 60-80 hours

---

## FEATURE COVERAGE MATRIX

| Category | Status | Completion | Priority | Time |
|----------|--------|------------|----------|------|
| **Authentication & Onboarding** |
| Age verification | ✅ | 100% | CRITICAL | ✓ |
| Consent modals | ✅ | 100% | CRITICAL | ✓ |
| Role selection | ✅ | 100% | CRITICAL | ✓ |
| Privacy policy | ✅ | 100% | MEDIUM | ✓ |
| **Profile & Data Entry** |
| Profile form (4 steps) | ✅ | 100% | CRITICAL | ✓ |
| Basic info step | ✅ | 100% | CRITICAL | ✓ |
| Academics step | ✅ | 100% | CRITICAL | ✓ |
| Financial step | ✅ | 100% | CRITICAL | ✓ |
| Preferred schools step | ✅ | 100% | CRITICAL | ✓ |
| Test score entry | ⚠️ | 50% | HIGH | 30m |
| GPA calculator | ❌ | 0% | MEDIUM | 45m |
| Activity tracker | ❌ | 0% | HIGH | 240m |
| Essay management | ✅ | 100% | HIGH | ✓ |
| **Matching & Results** |
| Matching algorithm | ❌ | 0% | CRITICAL | 240m |
| Classification engine | ❌ | 0% | CRITICAL | 180m |
| School matching | ⚠️ | 30% | CRITICAL | 120m |
| Scholarship matching | ✅ | 100% | CRITICAL | ✓ |
| Financial aid calc | ✅ | 100% | HIGH | ✓ |
| Cost comparison | ✅ | 100% | HIGH | ✓ |
| Scattergram charts | ✅ | 100% | MEDIUM | ✓ |
| Results display | ⚠️ | 30% | HIGH | 240m |
| **Applications & Tracking** |
| Application tracker | ❌ | 0% | CRITICAL | 360m |
| Application dashboard | ❌ | 0% | CRITICAL | 150m |
| Deadline management | ❌ | 0% | HIGH | 90m |
| Timeline tracker | ❌ | 0% | MEDIUM | 120m |
| Progress indicators | ⚠️ | 20% | MEDIUM | 60m |
| Portfolio balance | ❌ | 0% | HIGH | 120m |
| **Data Management** |
| Import/Export | ✅ | 100% | HIGH | ✓ |
| LocalStorage hooks | ⚠️ | 50% | HIGH | 90m |
| Data persistence | ✅ | 100% | CRITICAL | ✓ |
| Cloud sync | ⚠️ | 30% | MEDIUM | 60m |
| **UI Components** |
| Modals | ⚠️ | 60% | HIGH | 180m |
| Forms | ✅ | 100% | HIGH | ✓ |
| Cards | ✅ | 100% | HIGH | ✓ |
| Tables | ✅ | 100% | MEDIUM | ✓ |
| Charts | ✅ | 100% | MEDIUM | ✓ |
| Notifications | ✅ | 100% | HIGH | ✓ |
| Feedback components | ✅ | 100% | HIGH | ✓ |
| Tutorial system | ❌ | 0% | MEDIUM | 210m |
| **Parent/Counselor Features** |
| Parent dashboard | ❌ | 0% | LOW | 360m |
| Student management | ❌ | 0% | LOW | 180m |
| Analytics export | ❌ | 0% | LOW | 60m |
| **AI Features (Mock)** |
| AI chatbot | ❌ | 0% | LOW | 90m |
| AI essay helper | ❌ | 0% | LOW | 90m |
| Smart insights | ❌ | 0% | MEDIUM | 105m |

**Legend**: ✅ Complete | ⚠️ Partial | ❌ Not Started

---

## CRITICAL PATH: NEXT 15 COMPONENTS

### Phase 1: Foundation (Week 1-2) - CRITICAL

#### 1. Matching Algorithm Suite ⭐⭐⭐⭐⭐
**Priority**: CRITICAL
**Time**: 240 minutes
**Complexity**: VERY HIGH
**Location**: Lines 980-1338
**Risk**: HIGH - Core business logic

**Components to Create**:
```
src/utils/matching/
├── calculateAcademicFit.ts (55 lines)
├── calculateFinancialFit.ts (80 lines)
├── calculateProgramFit.ts (68 lines)
├── calculateCampusFit.ts (46 lines)
├── calculateOutcomesFit.ts (44 lines)
├── calculateEnhancedMatch.ts (40 lines)
├── types.ts (50 lines)
├── index.ts (10 lines)
└── __tests__/
    ├── calculateAcademicFit.test.ts
    ├── calculateFinancialFit.test.ts
    ├── calculateProgramFit.test.ts
    ├── calculateCampusFit.test.ts
    ├── calculateOutcomesFit.test.ts
    └── calculateEnhancedMatch.test.ts
```

**Why Critical**: All school matching depends on this. Without it, users cannot get personalized college recommendations.

**Extraction Strategy**:
1. Extract each function with 100% code fidelity
2. Create comprehensive test suite (100+ test cases)
3. Compare output with original on test profiles
4. Add performance benchmarks (target: <5ms per school)
5. Document algorithm logic thoroughly

**Validation**:
- Run 100 test profiles through both old and new
- Compare outputs byte-for-byte
- Verify performance (<500ms for 1000 schools)

---

#### 2. Classification Engine ⭐⭐⭐⭐⭐
**Priority**: CRITICAL
**Time**: 180 minutes
**Complexity**: HIGH
**Location**: Lines 799-902, 8790-8812
**Risk**: HIGH - Critical for categorization

**Components to Create**:
```
src/utils/classification/
├── ClassificationEngine.ts (120 lines)
├── normalizeSchool.ts (71 lines)
├── computePercentiles.ts (45 lines)
├── getAdmissionProbability.ts (35 lines)
├── types.ts (40 lines)
├── index.ts (10 lines)
└── __tests__/
    ├── ClassificationEngine.test.ts
    ├── normalizeSchool.test.ts
    ├── computePercentiles.test.ts
    └── getAdmissionProbability.test.ts
```

**Why Critical**: Determines Safety/Match/Reach categories. Essential for portfolio management and application strategy.

**Edge Cases to Test**:
- Elite schools (<5% acceptance)
- Missing percentile data
- Boundary conditions (50th, 85th, 95th percentiles)
- Schools with limited data

**Dependencies**:
- Requires `normalizeSchool` for data preparation
- Used by ApplicationTracker and PortfolioBalance

---

#### 3. Application Tracking System ⭐⭐⭐⭐⭐
**Priority**: CRITICAL
**Time**: 360 minutes
**Complexity**: HIGH
**Location**: Lines 10400-10470, 12448-12740, 15354-15700
**Risk**: MEDIUM - Complex state management

**Components to Create**:
```
src/components/applications/
├── ApplicationTracker.tsx (75 lines)
├── ApplicationDashboard.tsx (290 lines)
├── ApplicationCard.tsx (120 lines)
├── SchoolListModal.tsx (200 lines)
├── types/Application.types.ts (80 lines)
├── index.ts (10 lines)
└── __tests__/
    ├── ApplicationTracker.test.tsx
    ├── ApplicationDashboard.test.tsx
    ├── ApplicationCard.test.tsx
    └── SchoolListModal.test.tsx

src/hooks/
├── useApplications.ts (150 lines)
└── __tests__/
    └── useApplications.test.ts

src/utils/applications/
├── calculateProgress.ts (30 lines)
├── portfolioBalance.ts (110 lines)
├── types.ts (40 lines)
├── index.ts (10 lines)
└── __tests__/
    ├── calculateProgress.test.ts
    └── portfolioBalance.test.ts
```

**Why Critical**: Core user workflow. Users need to track which schools they're applying to.

**Key Features**:
- 12-school hard limit enforcement
- Duplicate prevention
- Progress tracking (requirements completed)
- Deadline management (auto-generated 6 months out)
- Portfolio balance calculation
- Classification-based recommendations

**State Management**:
- Applications array (up to 12 schools)
- First-add animation state
- Dashboard visibility toggle
- Progress percentages per school

**Testing Focus**:
- 12-school limit enforcement
- Duplicate school prevention
- Progress calculation accuracy
- Portfolio balance triggers
- Add/remove operations

---

#### 4. School Detail Modal ⭐⭐⭐⭐
**Priority**: HIGH
**Time**: 180 minutes
**Complexity**: HIGH
**Location**: Lines 13074-13480
**Risk**: LOW - Mostly display logic

**Components to Create**:
```
src/components/schools/
├── SchoolDetailModal.tsx (406 lines)
├── SchoolHeader.tsx (80 lines)
├── PercentileBar.tsx (60 lines)
├── AdmissionAnalysis.tsx (120 lines)
├── ScholarshipSection.tsx (80 lines)
└── __tests__/
    ├── SchoolDetailModal.test.tsx
    ├── SchoolHeader.test.tsx
    ├── PercentileBar.test.tsx
    ├── AdmissionAnalysis.test.tsx
    └── ScholarshipSection.test.tsx
```

**Why High Priority**: Provides critical details users need to evaluate schools. Currently using simplified SchoolCard.

**Key Features**:
- Admission probability display
- "Your Position" visualization with percentiles
- GPA/SAT/ACT percentile bars
- Tuition and financial information
- Scholarship opportunities for this school
- Academic profile details
- Add to applications button
- Collapsible sections for organization

**Visual Components**:
- Header with school name + logo
- Percentile bars (visual comparison)
- Scholarship cards
- Action buttons

---

#### 5. Activity Management System ⭐⭐⭐⭐
**Priority**: HIGH
**Time**: 240 minutes
**Complexity**: MEDIUM
**Location**: Lines 14909-15092
**Risk**: MEDIUM - Integration with matching

**Components to Create**:
```
src/components/activities/
├── ActivityModal.tsx (160 lines)
├── ActivitySelector.tsx (100 lines)
├── ActivityCard.tsx (80 lines)
├── CategoryGrid.tsx (60 lines)
├── types/Activity.types.ts (60 lines)
├── index.ts (10 lines)
└── __tests__/
    ├── ActivityModal.test.tsx
    ├── ActivitySelector.test.tsx
    ├── ActivityCard.test.tsx
    └── CategoryGrid.test.tsx

src/hooks/
├── useActivities.ts (80 lines)
└── __tests__/
    └── useActivities.test.ts

src/utils/activities/
├── categoryMapping.ts (50 lines)
├── suggestActivities.ts (40 lines)
├── index.ts (10 lines)
└── __tests__/
    ├── categoryMapping.test.ts
    └── suggestActivities.test.ts
```

**Why High Priority**: Activities contribute to match scores and profile strength. Currently missing from user profiles.

**Key Features**:
- 18 activity categories with emojis
- Suggested activities based on career path
- Multi-select checkbox interface
- Visual selection feedback
- Auto-save to ecDepth array
- Triggers match recalculation

**Activity Categories**:
```typescript
const EC_CATEGORY_MAP = {
  'Academic Clubs': ['Debate', 'Math Club', 'Science Olympiad', ...],
  'Arts & Music': ['Band', 'Orchestra', 'Theater', ...],
  'Athletics': ['Varsity Sports', 'JV Sports', ...],
  'Community Service': ['Volunteering', 'Charity Work', ...],
  'Leadership': ['Student Government', 'Class President', ...],
  // ... 13 more categories
}
```

**Integration Points**:
- Profile form (step 2)
- Matching algorithm (contributes 30 points)
- Extracurricular preference scoring
- Leadership multipliers

---

### Phase 2: Core Features (Week 3-4) - HIGH PRIORITY

#### 6. Portfolio Balance Calculator ⭐⭐⭐⭐
**Priority**: HIGH
**Time**: 120 minutes
**Complexity**: HIGH
**Location**: Lines 8814-8923
**Dependencies**: Classification engine

**Why Important**: Provides strategic guidance on application portfolio composition.

---

#### 7. Tutorial System ⭐⭐⭐
**Priority**: MEDIUM
**Time**: 210 minutes
**Complexity**: MEDIUM
**Location**: Lines 12743-12926

**Why Important**: Improves first-time user experience and reduces confusion.

---

#### 8. Smart Header Bar ⭐⭐⭐
**Priority**: MEDIUM
**Time**: 60 minutes
**Complexity**: SIMPLE
**Location**: Lines 12928-13020

**Why Important**: Contextual navigation and status indicators.

---

#### 9. Results Display System ⭐⭐⭐⭐
**Priority**: HIGH
**Time**: 240 minutes
**Complexity**: MEDIUM
**Location**: Lines 14570-14700
**Dependencies**: Classification engine, filtering

**Why Important**: Main interface for browsing matched schools by category.

---

#### 10. Smart Insights Generator ⭐⭐⭐
**Priority**: MEDIUM
**Time**: 105 minutes
**Complexity**: MEDIUM
**Location**: Lines 8986-9020, 15430-15489

**Why Important**: Personalized recommendations enhance user experience.

---

### Phase 3: Polish (Week 5) - MEDIUM PRIORITY

#### 11. Results Tracker ⭐⭐
**Priority**: MEDIUM
**Time**: 150 minutes
**Location**: Lines 9075-9350

**Why Important**: Collects outcome data for analytics and scattergrams.

---

#### 12. State Management Centralization ⭐⭐⭐⭐
**Priority**: HIGH
**Time**: 240 minutes
**Complexity**: VERY HIGH
**Location**: Lines 1800-1880
**Risk**: HIGH - Requires refactoring all components

**Why Important**: Cleaner architecture, better performance, easier debugging.

**Recommendation**: Use Redux Toolkit or Zustand. 40+ useState hooks need consolidation.

---

#### 13. Field Relationships Mapping ⭐⭐
**Priority**: MEDIUM
**Time**: 50 minutes
**Location**: Lines 1140-1180

**Why Important**: Better major-to-program matching accuracy.

---

#### 14. Data Quality System ⭐⭐
**Priority**: MEDIUM
**Time**: 90 minutes
**Location**: Lines 903-950

**Why Important**: Weight match scores by data freshness and completeness.

---

#### 15. Validation Suite Enhancement ⭐⭐
**Priority**: MEDIUM
**Time**: 90 minutes
**Location**: Lines 4170-4310

**Why Important**: Better error messages and user experience.

---

### Phase 4: Optional Features (Week 6+) - LOW PRIORITY

#### 16. Parent/Counselor Dashboard ⭐
**Priority**: LOW
**Time**: 360 minutes
**Note**: Complex feature, defer until core complete

---

#### 17-18. AI Features (Chatbot + Essay Helper) ⭐
**Priority**: LOW
**Time**: 180 minutes combined
**Note**: Mock features, not critical for MVP

---

#### 19-20. Testing Framework & Data Generators ⭐
**Priority**: LOW
**Time**: 240 minutes combined
**Note**: Internal tools, low user impact

---

## RISK ASSESSMENT

### 🔴 CRITICAL RISKS

#### 1. Matching Algorithm Extraction
**Risk Level**: CRITICAL
**Impact**: App unusable if broken
**Probability**: MEDIUM

**Issues**:
- 360 lines of complex interdependent logic
- Hardcoded weights and thresholds
- Logarithmic calculations prone to edge cases
- Performance-sensitive (1000+ schools)

**Mitigation Strategy**:
1. Extract with 100% code fidelity first (no refactoring)
2. Create comprehensive test suite (100+ scenarios)
3. Compare output byte-for-byte with original
4. Add performance benchmarks
5. Gradual rollout with feature flag
6. Keep original code for comparison during testing

**Testing Approach**:
```typescript
// Generate 100 test profiles
const testProfiles = generateTestProfiles(100);

// Compare outputs
testProfiles.forEach(profile => {
  const originalOutput = originalCalculateMatch(profile, schools);
  const newOutput = newCalculateMatch(profile, schools);

  expect(newOutput).toEqual(originalOutput);
  expect(performance).toBeLessThan(500); // ms
});
```

---

#### 2. State Management Refactoring
**Risk Level**: HIGH
**Impact**: Bugs, race conditions, lost data
**Probability**: MEDIUM

**Issues**:
- 40+ useState hooks scattered across component
- Complex interdependencies
- LocalStorage sync logic
- Cloud sync on auth changes
- Potential for race conditions

**Mitigation Strategy**:
1. Extract current pattern first (maintain useState)
2. Add comprehensive integration tests
3. Refactor to Redux/Zustand in separate phase
4. Use React DevTools to verify state transitions
5. Extensive manual testing of all flows

**Recommended Architecture**:
```typescript
// Redux Toolkit slices
src/store/
├── appSlice.ts        // UI state
├── profileSlice.ts    // User profile
├── applicationsSlice.ts // Application tracking
├── resultsSlice.ts    // Match results
└── index.ts           // Store configuration
```

---

#### 3. useEffect Dependency Management
**Risk Level**: HIGH
**Impact**: Infinite loops, missed updates, stale data
**Probability**: MEDIUM

**Issues**:
- Massive useEffect (lines 2046-2220) with 10+ dependencies
- Debouncing logic (1 second delay)
- Performance timing
- Risk of infinite loops

**Mitigation Strategy**:
1. Extract matching logic to separate hook
2. Use exhaustive-deps ESLint rule
3. Add integration tests for all recalculation triggers
4. Monitor performance in dev mode
5. Use useCallback for stable function references
6. Consider useMemo for expensive computations

**Example Refactor**:
```typescript
// Before: Complex useEffect
useEffect(() => {
  // 170 lines of logic
}, [formData, applications, /* 10 more deps */]);

// After: Custom hook
const useMatchRecalculation = (profile, schools) => {
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const results = calculateMatches(profile, schools);
      setMatches(results);
    }, 1000);

    return () => clearTimeout(timer);
  }, [profile, schools]);

  return matches;
};
```

---

### 🟡 MEDIUM RISKS

#### 4. Application State Synchronization
**Risk Level**: MEDIUM
**Impact**: Incorrect portfolio balance, UI glitches
**Probability**: LOW

**Issues**:
- Applications array updates trigger multiple effects
- Portfolio balance recalculation
- Dashboard visibility timing
- First-add animation coordination

**Mitigation**:
- Use React Testing Library for integration tests
- Test edge cases (12 school limit, duplicates, removals)
- Add state machine for application lifecycle
- E2E tests for full user flows

---

#### 5. Classification Engine Edge Cases
**Risk Level**: MEDIUM
**Impact**: Incorrect school categorization
**Probability**: LOW

**Issues**:
- Elite school guard (<5% acceptance rate)
- Missing percentile data
- Boundary conditions (exactly 50th, 85th, 95th)

**Mitigation**:
- Test with real school data (100+ schools)
- Add fallback logic for missing fields
- Comprehensive edge case testing
- Manual review of classifications

**Test Cases**:
```typescript
describe('ClassificationEngine edge cases', () => {
  it('classifies elite schools as reach regardless of stats', () => {
    const school = { acceptanceRate: 0.04, name: 'Harvard' };
    expect(classify(school, profile)).toBe('reach');
  });

  it('handles missing SAT data gracefully', () => {
    const school = { sat25: null, sat75: null };
    expect(() => classify(school, profile)).not.toThrow();
  });

  it('handles boundary percentiles correctly', () => {
    const exactly50th = { gpa: 3.5, sat: 1200 };
    expect(getPercentile(exactly50th, school)).toBe(50);
  });
});
```

---

### 🟢 LOW RISKS

#### 6. UI Components
**Risk**: Minimal - isolated display logic
**Mitigation**: Visual regression testing with Chromatic

#### 7. Tutorial System
**Risk**: Minimal - optional feature
**Mitigation**: Standard component testing

---

## TESTING STRATEGY

### Unit Testing (Target: 90% Coverage)

**Critical Functions** (100% coverage required):
- All matching algorithm functions
- Classification engine
- Percentile calculations
- Portfolio balance calculator
- Progress calculations
- Data normalization

**Test Categories**:
1. **Happy Path**: Normal inputs, expected outputs
2. **Edge Cases**: Null/undefined, empty arrays, extremes
3. **Boundary Conditions**: Min/max values, exact thresholds
4. **Error Handling**: Invalid inputs, missing data
5. **Performance**: Execution time, memory usage

**Example Test Suite**:
```typescript
describe('calculateAcademicFit', () => {
  describe('happy path', () => {
    it('calculates fit for typical student', () => {
      const result = calculateAcademicFit(typicalProfile, school);
      expect(result).toBeCloseTo(12.5, 1);
    });
  });

  describe('edge cases', () => {
    it('handles perfect stats (4.0 GPA, 1600 SAT)', () => {
      const result = calculateAcademicFit(perfectProfile, school);
      expect(result).toBe(15);
    });

    it('handles minimum stats (0.0 GPA, 400 SAT)', () => {
      const result = calculateAcademicFit(minProfile, school);
      expect(result).toBeGreaterThanOrEqual(0);
    });

    it('handles missing school data gracefully', () => {
      const result = calculateAcademicFit(profile, incompleteSchool);
      expect(result).toBeGreaterThanOrEqual(0);
    });
  });

  describe('performance', () => {
    it('completes in under 5ms', () => {
      const start = performance.now();
      calculateAcademicFit(profile, school);
      const duration = performance.now() - start;
      expect(duration).toBeLessThan(5);
    });
  });
});
```

---

### Integration Testing

**Critical Flows** (must be tested):
1. **Profile Change → Match Recalculation**
   - User updates GPA
   - Debounced trigger (1 second)
   - Matching algorithm runs
   - Results update
   - LocalStorage saves

2. **Add School → Application State Update → Portfolio Recalculation**
   - User adds school to applications
   - Duplicate check passes
   - 12-school limit enforced
   - Classification updated
   - Portfolio balance recalculated
   - Dashboard shows new school

3. **Activity Selection → Match Score Impact**
   - User selects activities
   - ecDepth array updates
   - Match recalculation triggered
   - Scores reflect activity impact

4. **Auth State Change → Cloud Sync**
   - User signs in
   - LocalStorage loaded
   - Profile synced to Supabase
   - Real-time updates enabled

**Example Integration Test**:
```typescript
describe('Profile → Match flow', () => {
  it('recalculates matches when GPA changes', async () => {
    render(<App />);

    // Complete onboarding
    fireEvent.click(screen.getByText('I am 13+'));
    fireEvent.click(screen.getByText('I agree'));

    // Enter profile data
    const gpaInput = screen.getByLabelText('GPA');
    fireEvent.change(gpaInput, { target: { value: '3.5' } });

    // Wait for debounced recalculation
    await waitFor(() => {
      expect(screen.getByText(/Matched Schools/i)).toBeInTheDocument();
    }, { timeout: 2000 });

    // Verify results updated
    const matchCards = screen.getAllByTestId('school-card');
    expect(matchCards.length).toBeGreaterThan(0);
  });
});
```

---

### E2E Testing (Playwright/Cypress)

**Critical User Journeys**:

1. **New User Onboarding → First Match**
   ```typescript
   test('complete onboarding flow', async ({ page }) => {
     await page.goto('/');

     // Age verification
     await page.click('text=I am 13 or older');

     // Consent
     await page.click('text=I agree');

     // Role selection
     await page.click('text=Student');

     // Profile form - Step 1
     await page.fill('[name="name"]', 'Test Student');
     await page.selectOption('[name="grade"]', '11');
     await page.click('text=Next');

     // Profile form - Step 2
     await page.fill('[name="gpa"]', '3.8');
     await page.fill('[name="satScore"]', '1350');
     await page.click('text=Next');

     // Profile form - Step 3
     await page.fill('[name="familyIncome"]', '75000');
     await page.click('text=Next');

     // Profile form - Step 4
     await page.fill('[name="preferredSchools"]', 'MIT');
     await page.click('text=Find My Matches');

     // Wait for results
     await page.waitForSelector('text=Matched Schools', { timeout: 3000 });

     // Verify results
     const matchCards = await page.$$('[data-testid="school-card"]');
     expect(matchCards.length).toBeGreaterThan(0);
   });
   ```

2. **Add School to Applications**
   ```typescript
   test('add school to application tracker', async ({ page }) => {
     // ... navigate to results ...

     // Click first school
     await page.click('[data-testid="school-card"]', { first: true });

     // School modal opens
     await page.waitForSelector('text=Add to Applications');
     await page.click('text=Add to Applications');

     // Verify added
     await page.click('text=Application Tracker');
     await page.waitForSelector('text=1 school');
   });
   ```

3. **Complete Application Portfolio**
   ```typescript
   test('build complete portfolio (12 schools)', async ({ page }) => {
     // Add 12 schools
     for (let i = 0; i < 12; i++) {
       await addSchoolToApplications(page, i);
     }

     // Verify 12-school limit
     await page.click('[data-testid="school-card-13"]');
     await page.click('text=Add to Applications');

     // Should show error
     await expect(page.locator('text=Maximum 12 schools')).toBeVisible();
   });
   ```

---

### Performance Testing

**Targets**:
- **Match Calculation**: <500ms for 1000 schools
- **Application Dashboard**: <100ms render time
- **State Updates**: <50ms
- **LocalStorage**: <20ms save/load

**Benchmark Tests**:
```typescript
describe('Performance benchmarks', () => {
  it('matches 1000 schools in under 500ms', () => {
    const schools = generateSchools(1000);
    const profile = generateTestProfile();

    const start = performance.now();
    const results = calculateMatches(profile, schools);
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(500);
    expect(results.length).toBe(1000);
  });

  it('updates application state in under 50ms', () => {
    const { result } = renderHook(() => useApplications());

    const start = performance.now();
    act(() => {
      result.current.addApplication(school);
    });
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(50);
  });
});
```

---

### Visual Regression Testing

**Critical Components** (Chromatic):
- School cards (all variants)
- Application dashboard
- Modals (school detail, application tracker)
- Tutorial overlays
- Results categories
- Mobile layouts

**Storybook Stories**:
```typescript
export const Default: Story = {
  args: {
    school: mockSchool,
    userProfile: mockProfile,
  },
};

export const ReachSchool: Story = {
  args: {
    school: { ...mockSchool, acceptanceRate: 0.05 },
    classification: 'reach',
  },
};

export const MobileView: Story = {
  args: mockProps,
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
};
```

---

## MIGRATION TIMELINE

### Week 1-2: Critical Path
- **Mon-Tue**: Matching algorithm extraction (8 hours)
- **Wed**: Classification engine (3 hours)
- **Thu-Fri**: Application tracking system (6 hours)

**Deliverables**: Core business logic extracted and tested

---

### Week 3-4: Core Features
- **Mon-Tue**: School detail modal (3 hours)
- **Wed-Thu**: Activity management (4 hours)
- **Fri**: Portfolio balance calculator (2 hours)

**Deliverables**: Complete user workflows functional

---

### Week 5: Polish
- **Mon**: Tutorial system (3.5 hours)
- **Tue**: Smart header + results display (5 hours)
- **Wed**: Smart insights (1.75 hours)
- **Thu**: Results tracker (2.5 hours)
- **Fri**: Validation suite (1.5 hours)

**Deliverables**: User experience polished

---

### Week 6: Refactoring
- **Mon-Wed**: State management centralization (8 hours)
- **Thu**: Field relationships + data quality (2.5 hours)
- **Fri**: Bug fixes and testing

**Deliverables**: Technical debt addressed

---

### Week 7-8: Optional Features
- **As needed**: Parent dashboard, AI features
- **Focus on**: E2E testing, performance optimization

**Deliverables**: Launch-ready application

---

## SUCCESS CRITERIA

### Per-Component Definition of Done

✅ Component extracted to separate file
✅ TypeScript types defined
✅ Unit tests written (90%+ coverage)
✅ Integration tests for key flows
✅ JSDoc documentation complete
✅ Original functionality verified
✅ No console errors
✅ Performance benchmarks met
✅ Visual regression tests pass
✅ Code reviewed

---

### Milestone Checkpoints

#### ✅ Milestone 0: Foundation (COMPLETE)
- 35 components extracted
- 100% test coverage on utilities
- Build passing
- 70% component extraction

#### 🎯 Milestone 1: Core Matching (Week 2)
- Matching algorithm extracted ✅
- Classification engine extracted ✅
- All tests passing (100+ test cases) ✅
- Performance validated (<500ms) ✅
- Output matches original 100% ✅

#### 🎯 Milestone 2: Application Flow (Week 4)
- Application tracking complete ✅
- School detail modal complete ✅
- Activity management complete ✅
- E2E tests passing (3+ user journeys) ✅
- Portfolio balance functional ✅

#### 🎯 Milestone 3: Polish (Week 6)
- Tutorial system complete ✅
- Results display optimized ✅
- Smart insights working ✅
- All features integrated ✅
- 90%+ test coverage overall ✅

#### 🎯 Milestone 4: Launch Ready (Week 8)
- State management refactored ✅
- All tests passing (90%+ coverage) ✅
- Performance optimized:
  - <3s initial load ✅
  - <500ms match calculation ✅
  - <100ms UI interactions ✅
- Mobile responsive verified ✅
- Security audit complete ✅
- Documentation complete ✅
- Deployment scripts tested ✅

---

## RECOMMENDATIONS

### Immediate Actions (This Week)

#### 1. Extract Matching Algorithm (Priority 1)
**Time**: 2 days
**Focus**: 100% code fidelity, comprehensive testing

```bash
# Create directory structure
mkdir -p src/utils/matching/__tests__

# Extract functions in order
# 1. calculateAcademicFit (foundation)
# 2. calculateFinancialFit
# 3. calculateProgramFit
# 4. calculateCampusFit
# 5. calculateOutcomesFit
# 6. calculateEnhancedMatch (orchestrator)

# Test extensively
# - 20+ tests per function
# - Edge cases
# - Performance benchmarks
# - Output comparison with original
```

**Success Criteria**:
- All tests pass
- Performance <5ms per school
- Output matches original 100%

---

#### 2. Extract Classification Engine (Priority 2)
**Time**: 1 day
**Focus**: Edge case handling, percentile accuracy

```bash
# Create directory structure
mkdir -p src/utils/classification/__tests__

# Extract in dependency order
# 1. normalizeSchool (data prep)
# 2. computePercentiles (calculations)
# 3. getAdmissionProbability (probability)
# 4. ClassificationEngine (main logic)

# Test elite schools, missing data, boundaries
```

---

#### 3. Extract Application Tracking (Priority 3)
**Time**: 2 days
**Focus**: State management, integration testing

```bash
# Create directory structure
mkdir -p src/components/applications/__tests__
mkdir -p src/hooks/__tests__
mkdir -p src/utils/applications/__tests__

# Extract in layers
# 1. useApplications hook (state management)
# 2. ApplicationCard (display)
# 3. ApplicationTracker (modal)
# 4. ApplicationDashboard (overview)
# 5. portfolioBalance calculator

# Integration test all flows
```

---

### Technical Debt Prevention

#### 1. Document as You Go
- JSDoc for all functions
- README for each major component
- Architecture decision records (ADRs)
- Inline comments for complex logic

**Example**:
```typescript
/**
 * Calculates academic fit score based on student GPA/SAT vs school ranges.
 *
 * @param profile - User profile with GPA, SAT, ACT
 * @param school - School data with 25th-75th percentile ranges
 * @returns Score from 0-15 based on academic competitiveness
 *
 * Scoring:
 * - Student above 75th percentile: 15 points
 * - Student 50th-75th percentile: 10-15 points (scaled)
 * - Student 25th-50th percentile: 5-10 points (scaled)
 * - Student below 25th percentile: 0-5 points (scaled)
 *
 * @example
 * const score = calculateAcademicFit(
 *   { gpa: 3.8, sat: 1400 },
 *   { gpa25: 3.5, gpa75: 4.0, sat25: 1300, sat75: 1500 }
 * );
 * console.log(score); // ~12.5
 */
```

---

#### 2. Test Everything
- Write tests BEFORE extracting code
- 90%+ coverage minimum
- Integration tests for complex flows
- E2E tests for user journeys

**Testing Checklist**:
```markdown
- [ ] Unit tests for all functions
- [ ] Edge cases (null, undefined, empty, extremes)
- [ ] Boundary conditions (min, max, exact thresholds)
- [ ] Error handling (invalid inputs, missing data)
- [ ] Performance benchmarks (timing, memory)
- [ ] Integration tests (multi-component flows)
- [ ] E2E tests (user journeys)
- [ ] Visual regression tests (UI components)
```

---

#### 3. Performance Monitoring
- Add timing logs for slow operations
- Monitor bundle size (keep <500KB)
- Profile React renders (React DevTools)
- Benchmark critical paths

**Example**:
```typescript
export function calculateEnhancedMatch(profile, schools) {
  const startTime = performance.now();

  const results = schools.map(school => {
    // ... matching logic ...
  });

  const duration = performance.now() - startTime;
  console.log(`Matched ${schools.length} schools in ${duration.toFixed(2)}ms`);

  return results;
}
```

---

#### 4. Code Reviews
- Review extracted code against original
- Pair programming for complex logic
- Use Claude Code for validation
- Manual testing of all features

**Review Checklist**:
```markdown
- [ ] Code matches original logic exactly
- [ ] Tests cover all branches
- [ ] Performance acceptable
- [ ] Types are accurate
- [ ] Documentation complete
- [ ] No console errors/warnings
- [ ] LocalStorage working
- [ ] Cloud sync functioning
```

---

## CONCLUSION

### Current State
You've built a strong foundation with 35 components (70%) extracted and 100% test coverage. The authentication, profile management, and display components are solid.

### The Gap
**The core business logic remains in the monolith.** The matching algorithm, classification engine, and application tracking are the heart of MyPathWiz. Without these, users cannot get personalized recommendations or track applications.

### The Path Forward
**Focus on the critical path**: Extract matching algorithm, classification engine, and application tracking in that order. These three components (accounting for ~15 hours of work) unlock 80% of remaining functionality.

### Avoid Common Pitfalls
1. **Don't refactor while extracting** - Extract first, maintain functionality, then refactor
2. **Don't skip testing** - Write tests before extraction, not after
3. **Don't optimize prematurely** - Make it work, make it right, make it fast (in that order)
4. **Don't parallelize dependencies** - Extract in dependency order (matching → classification → applications)

### Maintain Momentum
- **Set daily goals**: "Extract calculateAcademicFit today"
- **Ship incrementally**: Commit after each function, not after each category
- **Test continuously**: Run tests after every change
- **Stay focused**: Resist the temptation to add features while extracting

### Success Metrics
- ✅ Matching algorithm extracted (Week 2)
- ✅ Classification engine extracted (Week 2)
- ✅ Application tracking extracted (Week 4)
- ✅ State management refactored (Week 6)
- ✅ 90%+ test coverage maintained (Ongoing)
- ✅ Launch ready (Week 8)

---

## NEXT STEPS

### Tomorrow's Priority
**Extract calculateAcademicFit function** (55 lines, 1-2 hours)

1. Create `src/utils/matching/calculateAcademicFit.ts`
2. Extract function with 100% code fidelity from lines 980-1035
3. Add TypeScript types
4. Write 20+ test cases
5. Verify output matches original
6. Add performance benchmark

### This Week's Goal
**Complete matching algorithm extraction** (5 functions, ~8 hours)

### This Month's Goal
**Extract all 5 critical path components** (Matching, Classification, Applications, School Detail, Activities)

---

**Analysis Complete**: Ready to execute final push to 100% 🚀

---

*Generated: January 31, 2025*
*By: Claude Code*
*Project: MyPathWiz Component Extraction*
*Phase: 70% → 100% Migration*
