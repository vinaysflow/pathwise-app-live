# 🎯 MASTER BLACK BOX TEST PLAN
**Complete Product Testing - All Flows, All Scenarios, All Edge Cases**

---

## 📊 TEST COVERAGE MATRIX

### User Flows Tested
- ✅ Authentication (Sign Up / Sign In / Sign Out)
- ✅ Profile Creation (Quick Profile)
- ✅ Profile Enhancement (Extended Profile)
- ✅ School Matching & Results
- ✅ Scholarship Matching
- ✅ Application Management (Add/Remove/Update)
- ✅ Portfolio Balancing
- ✅ Dashboard Analytics
- ✅ Settings & Preferences

### Test Types
- ✅ Happy Path (Expected user behavior)
- ✅ Unhappy Path (Invalid inputs, errors)
- ✅ Edge Cases (Boundary conditions, extreme values)
- ✅ Integration (Multiple features working together)
- ✅ Data Integrity (Database consistency)

---

## 1️⃣ AUTHENTICATION FLOW

### 1.1 Sign Up - Happy Path
- [ ] User signs up with valid email
- [ ] User receives confirmation
- [ ] User can log in after signup
- [ ] Profile is created in database

### 1.2 Sign Up - Unhappy Path
- [ ] Invalid email format rejected
- [ ] Duplicate email rejected
- [ ] Weak password rejected
- [ ] Empty fields show error

### 1.3 Sign Up - Edge Cases
- [ ] Email with special characters
- [ ] Very long email (>254 chars)
- [ ] Password with unicode characters
- [ ] Rapid repeated signup attempts

### 1.4 Sign In - Happy Path
- [ ] Valid credentials accepted
- [ ] User redirected to dashboard
- [ ] Session persists on refresh

### 1.5 Sign In - Unhappy Path
- [ ] Wrong password rejected
- [ ] Non-existent email rejected
- [ ] Empty credentials rejected

### 1.6 Sign Out - Happy Path
- [ ] User can sign out
- [ ] Session cleared
- [ ] Redirected to landing page

---

## 2️⃣ PROFILE CREATION (QUICK PROFILE)

### 2.1 Quick Profile - Happy Path
**Required Fields:**
- [ ] GPA: 3.5 → Accepted
- [ ] SAT: 1300 → Accepted
- [ ] Major: "Computer Science" → Accepted
- [ ] Location: "California" → Accepted
- [ ] Budget: "medium" → Accepted
- [ ] State: "CA" → Accepted

**Result:**
- [ ] Profile saved to database
- [ ] User redirected to results page
- [ ] Results show relevant schools

### 2.2 Quick Profile - Unhappy Path
- [ ] GPA < 0 → Rejected
- [ ] GPA > 4.0 → Warning shown
- [ ] SAT < 400 → Rejected
- [ ] SAT > 1600 → Rejected
- [ ] Empty major → Error shown
- [ ] Invalid state code → Rejected

### 2.3 Quick Profile - Edge Cases
- [ ] GPA = 0.0 → Accepted (edge case)
- [ ] GPA = 4.0 → Accepted (boundary)
- [ ] SAT = 400 → Accepted (boundary)
- [ ] SAT = 1600 → Accepted (boundary)
- [ ] ACT only (no SAT) → Accepted
- [ ] SAT only (no ACT) → Accepted
- [ ] Multiple majors → Accepted
- [ ] Unicode characters in major → Handled
- [ ] Very long location name → Truncated

### 2.4 Quick Profile - Data Validation
- [ ] GPA stored correctly in DB
- [ ] SAT converted to standard format
- [ ] Major array stored correctly
- [ ] Location geocoded if needed
- [ ] Budget enum validated

---

## 3️⃣ SCHOOL MATCHING & RESULTS

### 3.1 Matching - Happy Path (Strong Student)
**Student Profile:**
- GPA: 4.0
- SAT: 1550
- Major: Computer Science
- Budget: High

**Expected Results:**
- [ ] Top schools shown (MIT, Stanford, Caltech)
- [ ] Match scores calculated (70-90%)
- [ ] Letter grades assigned (A to B+)
- [ ] All 4 dimensions scored (program, financial, outcomes, diversity)
- [ ] Schools classified (reach, match, safety)
- [ ] Sorted by match score (highest first)

### 3.2 Matching - Happy Path (Average Student)
**Student Profile:**
- GPA: 3.2
- SAT: 1100
- Major: Business
- Budget: Medium

**Expected Results:**
- [ ] Appropriate schools shown
- [ ] Match scores realistic (40-70%)
- [ ] Mix of reach, match, safety
- [ ] No ultra-competitive schools (Harvard, MIT)

### 3.3 Matching - Unhappy Path
- [ ] No major selected → Shows all schools
- [ ] No GPA → Uses default weighting
- [ ] No SAT/ACT → Academic fit skipped
- [ ] No budget → Financial fit uses default
- [ ] Invalid profile → Error handled gracefully

### 3.4 Matching - Edge Cases
- [ ] GPA = 0.0 → Only safety schools shown
- [ ] GPA = 4.0+ → Reach schools included
- [ ] SAT = 400 → Community colleges prioritized
- [ ] SAT = 1600 → Top schools prioritized
- [ ] Very specific niche major → Few results
- [ ] Multiple majors → Broader results
- [ ] Budget = "very low" → Only affordable schools
- [ ] Out of state → Higher costs considered

### 3.5 Program Fit Filter - CRITICAL TESTS
**CS Student Profile:**
- Major: Computer Science

**Expected Filtering:**
- [ ] MIT → INCLUDED (has CS program)
- [ ] Stanford → INCLUDED (has CS program)
- [ ] Caltech → INCLUDED (has CS program)
- [ ] Fashion Institute → EXCLUDED (no CS program)
- [ ] Culinary Institute → EXCLUDED (no CS program)
- [ ] Liberal Arts (with CS) → INCLUDED
- [ ] Liberal Arts (no CS) → EXCLUDED

**Art Student Profile:**
- Major: Visual & Performing Arts

**Expected Filtering:**
- [ ] Fashion Institute → INCLUDED (has art program)
- [ ] RISD → INCLUDED (art school)
- [ ] MIT → EXCLUDED (primarily tech)
- [ ] Engineering schools → EXCLUDED

### 3.6 Match Score Validation
**For Each School, Validate:**
- [ ] Overall score: 0-100
- [ ] ProgramFit: 0-20 points
- [ ] FinancialFit: 0-30 points
- [ ] OutcomesFit: 0-30 points
- [ ] DiversityFit: 0-20 points
- [ ] Letter grade: A+ to F
- [ ] Grade matches score range

### 3.7 Classification Validation
**Reach Schools:**
- [ ] Admission probability < 30%
- [ ] Student below school's averages
- [ ] Labeled as "Reach"

**Match Schools:**
- [ ] Admission probability 30-70%
- [ ] Student near school's averages
- [ ] Labeled as "Match" or "Target"

**Safety Schools:**
- [ ] Admission probability > 70%
- [ ] Student above school's averages
- [ ] Labeled as "Safety"

### 3.8 Results Page - Data Integrity
- [ ] All 379 schools loaded from DB
- [ ] Each school has required fields (id, name)
- [ ] Strengths field populated (not null)
- [ ] Acceptance rate present for most schools
- [ ] No duplicate schools
- [ ] No missing data causes crashes

---

## 4️⃣ SCHOLARSHIP MATCHING

### 4.1 Scholarship Matching - Happy Path
**Student Profile:**
- GPA: 3.8
- Major: STEM
- State: CA
- Ethnicity: Hispanic
- First Generation: Yes

**Expected Results:**
- [ ] Merit-based scholarships shown
- [ ] Need-based scholarships shown
- [ ] State-specific scholarships shown
- [ ] Ethnicity-specific scholarships shown
- [ ] First-gen scholarships shown
- [ ] Sorted by relevance/amount

### 4.2 Scholarship Matching - Edge Cases
- [ ] Very high GPA (4.0+) → Top merit scholarships
- [ ] Very low GPA (<2.0) → Need-based only
- [ ] No GPA → Need-based scholarships
- [ ] International student → Limited options
- [ ] Multiple ethnicities → All relevant shown
- [ ] Non-traditional student → Age-specific

### 4.3 Scholarship Filtering
- [ ] GPA threshold enforced
- [ ] Major requirement checked
- [ ] State residency validated
- [ ] Demographic requirements met
- [ ] Deadline not passed
- [ ] Amount range filtering

### 4.4 Scholarship Categories
- [ ] Likely Aid: High match (>80%)
- [ ] Priority: Medium match (50-80%)
- [ ] Reach: Low match (<50%)
- [ ] Categories sum correctly

---

## 5️⃣ PROFILE ENHANCEMENT

### 5.1 Enhanced Profile - Happy Path
**Adding Optional Fields:**
- [ ] Extracurriculars → Saved correctly
- [ ] Essays → Stored in DB
- [ ] Recommendations → Associated with profile
- [ ] Awards → Listed properly
- [ ] Work experience → Formatted correctly
- [ ] Sports/activities → Categorized

**Result:**
- [ ] Enhanced profile saves to DB
- [ ] Match scores recalculated
- [ ] Better school recommendations
- [ ] More scholarship matches

### 5.2 Enhanced Profile - Edge Cases
- [ ] 10+ extracurriculars → All stored
- [ ] Very long essay (5000+ words) → Accepted
- [ ] Special characters in text → Escaped properly
- [ ] Empty optional fields → Skipped gracefully
- [ ] Updating existing profile → Merge correctly

---

## 6️⃣ APPLICATION MANAGEMENT

### 6.1 Add Application - Happy Path
**Action: Add MIT to Applications**
- [ ] School added to applications table
- [ ] Status: "Not Started"
- [ ] User can see it in dashboard
- [ ] School removed from available results
- [ ] Portfolio stats updated

### 6.2 Add Application - Unhappy Path
- [ ] Duplicate school → Error shown
- [ ] Invalid school ID → Error shown
- [ ] Database error → User notified

### 6.3 Add Application - Edge Cases
- [ ] Adding 20+ schools → All stored
- [ ] Adding while offline → Queued
- [ ] Rapid clicking → No duplicates created
- [ ] Guest mode → Stored in localStorage

### 6.4 Manual Classification
**Action: User sets MIT as "Reach"**
- [ ] Category saved as "reach"
- [ ] Classification NOT auto-changed
- [ ] Portfolio reflects user's choice
- [ ] Refresh doesn't reclassify

### 6.5 Remove Application - Happy Path
**Action: Remove MIT from Applications**
- [ ] School removed from applications
- [ ] School appears in results again
- [ ] Portfolio stats updated
- [ ] No orphaned data in DB

### 6.6 Update Application Status
- [ ] "Not Started" → "In Progress"
- [ ] "In Progress" → "Submitted"
- [ ] "Submitted" → "Accepted"/"Rejected"
- [ ] Status change reflected immediately
- [ ] Timestamps recorded

---

## 7️⃣ PORTFOLIO BALANCING (CRITICAL)

### 7.1 Portfolio Balance - Manual Categories Preserved
**Setup:**
- User adds 3 reach, 3 match, 3 safety manually

**Expected Behavior:**
- [ ] Dashboard shows: 3 reach, 3 match, 3 safety
- [ ] After refresh: STILL 3 reach, 3 match, 3 safety
- [ ] NOT auto-reclassified
- [ ] User's choices respected

### 7.2 Portfolio Balance - Auto Classification
**Setup:**
- User adds schools WITHOUT manual classification

**Expected Behavior:**
- [ ] System auto-classifies based on student stats
- [ ] Reach: Student below averages
- [ ] Match: Student near averages
- [ ] Safety: Student above averages
- [ ] Classification shown to user

### 7.3 Portfolio Balance - Recommendations
**Scenario: 10 reach, 1 match, 0 safety**
- [ ] Warning shown: "Add more safety schools"
- [ ] Recommended balance shown
- [ ] Link to add more schools

**Scenario: 0 reach, 10 safety**
- [ ] Warning shown: "Consider reach schools"
- [ ] Suggestions provided

### 7.4 Portfolio Metrics
- [ ] Total count correct
- [ ] Reach + Match + Safety = Total
- [ ] Percentages calculated correctly
- [ ] Color-coded visualization
- [ ] Balance score calculated

---

## 8️⃣ DASHBOARD ANALYTICS

### 8.1 Dashboard - Happy Path
**User with 10 Applications:**
- [ ] Application count shown (10)
- [ ] Portfolio breakdown shown
- [ ] Recent activity displayed
- [ ] Quick stats visible
- [ ] Navigation works

### 8.2 Dashboard - Edge Cases
- [ ] 0 applications → Empty state shown
- [ ] 50+ applications → Paginated
- [ ] Guest mode → localStorage data shown
- [ ] Offline → Cached data shown

### 8.3 Dashboard - Data Integrity
- [ ] Stats match database
- [ ] No stale data shown
- [ ] Real-time updates work
- [ ] Charts render correctly

---

## 9️⃣ GUEST MODE (NO AUTH)

### 9.1 Guest Mode - Happy Path
**User without account:**
- [ ] Can create profile
- [ ] Results shown
- [ ] Can add applications
- [ ] Data stored in localStorage
- [ ] Persists on refresh

### 9.2 Guest Mode - Limitations
- [ ] Can't save to cloud
- [ ] Data lost if localStorage cleared
- [ ] Prompt to create account shown
- [ ] Migration to account works

### 9.3 Guest Mode - Edge Cases
- [ ] localStorage full → Error handled
- [ ] Multiple browser tabs → Data synced
- [ ] Private browsing → Warning shown
- [ ] localStorage disabled → Fallback

---

## 🔟 DATA INTEGRITY & CONSISTENCY

### 10.1 Database Consistency
- [ ] No orphaned applications
- [ ] No duplicate schools
- [ ] Foreign keys enforced
- [ ] Cascade deletes work
- [ ] Timestamps accurate

### 10.2 Data Validation
- [ ] All GPAs: 0.0 - 4.0
- [ ] All SATs: 400 - 1600
- [ ] All ACTs: 1 - 36
- [ ] All budgets: valid enum
- [ ] All states: valid codes
- [ ] All majors: non-empty strings

### 10.3 Data Completeness
- [ ] All 379 schools have strengths
- [ ] Most schools have acceptance rates
- [ ] Some schools have financial data
- [ ] Missing data handled gracefully
- [ ] No null pointer errors

---

## 1️⃣1️⃣ PERFORMANCE & SCALABILITY

### 11.1 Performance Tests
- [ ] Results page loads < 3 seconds
- [ ] Match calculation < 1 second
- [ ] Portfolio update < 500ms
- [ ] Dashboard renders < 2 seconds

### 11.2 Load Tests
- [ ] 100 concurrent users
- [ ] 1000 schools in database
- [ ] 50 applications per user
- [ ] Large profile data

### 11.3 Edge Cases
- [ ] Slow network → Loading states shown
- [ ] No network → Offline mode
- [ ] Large datasets → Pagination works
- [ ] Many simultaneous updates → No conflicts

---

## 1️⃣2️⃣ ERROR HANDLING

### 12.1 Network Errors
- [ ] Supabase down → Error message shown
- [ ] Timeout → Retry attempted
- [ ] 500 error → User notified
- [ ] Network loss → Queue actions

### 12.2 Input Errors
- [ ] Invalid data → Clear error message
- [ ] Missing required fields → Highlighted
- [ ] Type mismatch → Converted or rejected
- [ ] Injection attempts → Sanitized

### 12.3 Edge Case Errors
- [ ] Concurrent updates → Last write wins
- [ ] Race conditions → Locks used
- [ ] Memory leaks → Cleanup on unmount
- [ ] Infinite loops → Circuit breakers

---

## 1️⃣3️⃣ USER EXPERIENCE

### 13.1 Navigation
- [ ] All links work
- [ ] Back button works
- [ ] Breadcrumbs accurate
- [ ] 404 page shown for invalid routes

### 13.2 Responsiveness
- [ ] Mobile view works
- [ ] Tablet view works
- [ ] Desktop view works
- [ ] Print view formatted

### 13.3 Accessibility
- [ ] Keyboard navigation works
- [ ] Screen reader compatible
- [ ] ARIA labels present
- [ ] Color contrast sufficient

---

## 1️⃣4️⃣ COMPLETE USER JOURNEY

### Journey 1: First-Time User (Happy Path)
1. [ ] Land on homepage
2. [ ] Click "Get Started"
3. [ ] Sign up with email
4. [ ] Verify email
5. [ ] Fill quick profile (GPA, SAT, Major, Budget, State)
6. [ ] Submit profile
7. [ ] See results with 50+ schools
8. [ ] Browse schools
9. [ ] Add 3 schools to applications
10. [ ] Set categories: 1 reach, 1 match, 1 safety
11. [ ] Go to dashboard
12. [ ] See portfolio balance
13. [ ] Browse scholarships
14. [ ] Add 2 scholarships
15. [ ] Enhance profile with extracurriculars
16. [ ] See updated match scores
17. [ ] Sign out
18. [ ] Sign in again
19. [ ] Data persisted correctly

### Journey 2: Guest User → Account Creation
1. [ ] Visit site without account
2. [ ] Create quick profile in guest mode
3. [ ] See results
4. [ ] Add applications (stored in localStorage)
5. [ ] Prompted to create account
6. [ ] Sign up
7. [ ] Data migrated to account
8. [ ] Can access from different device

### Journey 3: Power User (Edge Cases)
1. [ ] User with 50 applications
2. [ ] Multiple profiles/majors tested
3. [ ] Extensive filtering
4. [ ] Manual reclassification of all schools
5. [ ] Export data
6. [ ] Import back
7. [ ] Bulk actions

---

## TEST EXECUTION PLAN

### Phase 1: Critical Path (P0)
- Authentication flows
- Profile creation
- School matching
- Program fit filter (Fashion Institute bug)
- Application management
- Portfolio balancing

### Phase 2: Core Features (P1)
- Scholarship matching
- Profile enhancement
- Dashboard analytics
- Results filtering/sorting

### Phase 3: Edge Cases (P2)
- Boundary conditions
- Invalid inputs
- Error handling
- Performance tests

### Phase 4: Integration (P3)
- Complete user journeys
- Cross-feature interactions
- Data consistency
- Real-world scenarios

---

## SUCCESS CRITERIA

### Must Pass (Blocking)
- ✅ All P0 tests pass (100%)
- ✅ No critical bugs
- ✅ Fashion Institute bug fixed
- ✅ Portfolio balancer works
- ✅ Data integrity maintained

### Should Pass (High Priority)
- ✅ 95%+ of P1 tests pass
- ✅ All happy paths work
- ✅ Error handling graceful
- ✅ Performance acceptable

### Nice to Have (Medium Priority)
- ✅ 90%+ of P2 tests pass
- ✅ Edge cases handled
- ✅ Accessibility compliance
- ✅ Mobile responsive

---

## AUTOMATED TEST COVERAGE

### Unit Tests
- Individual functions
- Scorers (programFit, financialFit, etc.)
- Utilities (formatters, validators)

### Integration Tests
- Service layer interactions
- Database operations
- API calls

### E2E Tests
- Complete user flows
- Multi-step scenarios
- Real database interactions

### Black Box Tests
- Input/output validation
- No knowledge of internals
- User perspective only

---

## TEST REPORT TEMPLATE

```
TEST: [Name]
TYPE: [Happy/Unhappy/Edge]
PRIORITY: [P0/P1/P2/P3]

SETUP:
[Initial conditions]

STEPS:
1. [Action]
2. [Action]
3. [Action]

EXPECTED:
[Expected outcome]

ACTUAL:
[Actual outcome]

STATUS: [PASS/FAIL]

NOTES:
[Additional context]
```

---

## TOTAL TEST COUNT

- **Authentication:** 15 tests
- **Profile Creation:** 25 tests
- **School Matching:** 40 tests
- **Scholarship Matching:** 20 tests
- **Profile Enhancement:** 15 tests
- **Application Management:** 25 tests
- **Portfolio Balancing:** 20 tests
- **Dashboard:** 15 tests
- **Guest Mode:** 15 tests
- **Data Integrity:** 20 tests
- **Performance:** 10 tests
- **Error Handling:** 15 tests
- **User Experience:** 15 tests
- **Complete Journeys:** 10 tests

**GRAND TOTAL: 260+ Test Cases**
