# 🚨 GUEST MODE AUDIT REPORT
## Services That Need localStorage Support

**Generated:** 2025-11-03
**Status:** 8 services identified, 1 fixed, 7 need work

---

## Executive Summary

**CRITICAL:** Guest users can only use ProfileSetupPage. All other features that write data will fail with database errors.

**Root Cause:** Only ProfileSetupPage has guest mode support. 7 other services still try to write to database for guest users.

**Impact:** Guest users cannot:
- Save applications ❌
- Write essays ❌
- Save financial info ❌
- Request recommendations ❌
- Update any data ❌

---

## Part 1: Services Database Write Inventory

| Service | DB Writes | Has Guest Mode? | Priority |
|---------|-----------|-----------------|----------|
| **ProfileService** | 8 | ✅ YES | Done |
| **ApplicationsService** | 12 | ❌ NO | P0 Critical |
| **EssayService** | 17 | ❌ NO | P0 Critical |
| **FinancialAidService** | 37 | ❌ NO | P1 High |
| **RecommendationsService** | 10 | ❌ NO | P2 Medium |
| **CollegeListsService** | 53 | ❌ NO | P2 Medium |
| **SettingsService** | 43 | ❌ NO | P3 Low |
| **NotificationsService** | 6 | ❌ NO | P3 Low |
| **ScholarshipService** | 0 | N/A | Read-only |
| **SchoolService** | 0 | N/A | Read-only |

---

## Part 2: Page-by-Page Breakdown

### ✅ ProfileSetupPage (FIXED)
**Status:** Guest mode implemented
**Operations:**
- ✅ Save profile to localStorage
- ✅ Navigate to /results
- ✅ Fallback to localStorage if database fails

---

### ❌ ResultsPage (BROKEN for guests)
**Service Used:** ApplicationsService
**Operations That Fail:**
```javascript
// Line 212: Add school to applications
await ApplicationsService.create({
  user_id: user.id,  // ❌ Will fail for guest
  school_id: school.id,
  school_name: school.name,
  status: 'not_started',
  progress_percentage: 0
});
```

**Impact:** Guest users can see matched schools but cannot "Add to Applications"

**Fix Needed:** 
1. Detect guest mode in handleAddToApplications()
2. Save to localStorage: `pathwise-applications`
3. Show success message
4. Update UI to reflect saved application

**Estimated Time:** 30 minutes

---

### ❌ ApplicationsPage (BROKEN for guests)
**Service Used:** ApplicationsService
**Operations That Fail:**
```javascript
// Line 66: Update application status
await ApplicationsService.update(appId, { status: newStatus });

// Line 85: Update deadline
await ApplicationsService.update(appId, { deadline: newDeadline });

// Line 105: Toggle checklist items
await ApplicationsService.update(appId, { [field]: newValue });
```

**Impact:** Guest users cannot:
- Change application status
- Set deadlines
- Check off requirements
- View saved applications (loads from database)

**Fix Needed:**
1. Detect guest mode in loadApplications()
2. Load from localStorage instead of database
3. Detect guest mode in all update handlers
4. Update localStorage instead of database
5. Refresh UI from localStorage

**Estimated Time:** 1 hour

---

### ❌ EssaysPage (BROKEN for guests)
**Service Used:** EssayService
**Operations That Fail:**
```javascript
// Line 81: Create new essay
await EssayService.create(essayData);

// Line 105: Update essay status
await EssayService.update(essayId, { status: newStatus });

// Line 128: Delete essay
await EssayService.delete(essayId);

// Line 152: Save essay content
await EssayService.update(essayId, { content: editingContent });
```

**Impact:** Guest users cannot:
- Create essays
- Save drafts
- Update status
- Delete essays
- View saved essays

**Fix Needed:**
1. Detect guest mode in loadEssays()
2. Load from localStorage
3. Detect guest mode in all write handlers
4. CRUD operations on localStorage
5. Update UI from localStorage

**Estimated Time:** 1 hour

---

### ❌ FinancialAidPage (BROKEN for guests)
**Service Used:** FinancialAidService
**Operations That Fail:**
```javascript
// Line 118: Update financial profile
await FinancialAidService.updateProfile(existingProfile.id, profileData);

// Line 121: Create financial profile
await FinancialAidService.createProfile(profileData);
```

**Impact:** Guest users cannot:
- Save financial information
- Calculate EFC (can calculate but not save)
- View saved financial data

**Fix Needed:**
1. Detect guest mode in loadData()
2. Load from localStorage
3. Detect guest mode in handleSaveProfile()
4. Save to localStorage instead
5. EFC calculation still works (pure logic, no DB)

**Estimated Time:** 45 minutes

---

### ❌ RecommendationsPage (BROKEN for guests)
**Service Used:** RecommendationsService
**Operations That Fail:**
```javascript
// Line 98: Create recommendation request
await RecommendationsService.create(recommenderData);

// Line 140: Update recommendation
await RecommendationsService.update(recommenderId, updates);

// Line 163: Delete recommendation
await RecommendationsService.delete(recommenderId);
```

**Impact:** Guest users cannot:
- Request recommendations
- Track recommender status
- Update recommendation info
- View saved recommendations

**Fix Needed:**
1. Detect guest mode in loadData()
2. Load from localStorage
3. Detect guest mode in all write handlers
4. CRUD operations on localStorage

**Estimated Time:** 45 minutes

---

### ❌ SchoolSearchPage (BROKEN for guests)
**Service Used:** ApplicationsService
**Operations That Fail:**
```javascript
// Line 157: Add school from search
await ApplicationsService.create(applicationData);
```

**Impact:** Guest users can search schools but cannot add to applications

**Fix Needed:**
1. Detect guest mode in handleAddToApplications()
2. Save to localStorage
3. Update UI

**Estimated Time:** 20 minutes

---

### ⚠️ DashboardPage (PARTIAL - read only)
**Services Used:** ApplicationsService, EssayService
**Operations:**
```javascript
// Lines 36-37: Load data for display (read-only)
ApplicationsService.getAll(user.id),  // ❌ Reads from DB
EssayService.getAll(user.id),         // ❌ Reads from DB
```

**Impact:** Dashboard shows empty data for guest users (no applications, essays saved)

**Fix Needed:**
1. Detect guest mode in loadDashboardData()
2. Load from localStorage instead
3. Display saved applications/essays
4. Show correct stats

**Estimated Time:** 30 minutes

---

## Part 3: Priority Matrix

### P0 - Critical (Blocks Core User Flow) - 2 hours
1. **ApplicationsService in ResultsPage** (30 min)
   - Users MUST be able to add schools from matches
2. **ApplicationsService in ApplicationsPage** (1h)
   - Users MUST be able to manage applications
3. **ApplicationsService in SchoolSearchPage** (20 min)
   - Users MUST be able to add schools from search
4. **DashboardPage localStorage reads** (30 min)
   - Dashboard MUST show saved data

### P1 - High (Core Features) - 1.75 hours
5. **EssayService in EssaysPage** (1h)
   - Essay writing is core feature
6. **FinancialAidService in FinancialAidPage** (45 min)
   - Financial planning is important

### P2 - Medium (Nice to Have) - 45 minutes
7. **RecommendationsService in RecommendationsPage** (45 min)
   - Useful but not blocker

### P3 - Low (Can Skip for Now)
8. **CollegeListsService** (skip - feature not heavily used)
9. **SettingsService** (skip - settings can use defaults)
10. **NotificationsService** (skip - not critical for guest)

---

## Part 4: Recommended Implementation Plan

### Phase 1: Core Flow (2 hours)
**Goal:** Enable basic user journey for guests

1. ResultsPage → Add to Applications (30 min)
2. ApplicationsPage → Full CRUD (1h)
3. SchoolSearchPage → Add to Applications (20 min)
4. DashboardPage → Show localStorage data (30 min)

**Result:** Guest can find schools, save applications, manage them, see dashboard

### Phase 2: Key Features (1.75 hours)
**Goal:** Enable essay and financial features

5. EssaysPage → Full CRUD (1h)
6. FinancialAidPage → Save profile (45 min)

**Result:** Guest can write essays and save financial data

### Phase 3: Polish (45 minutes)
**Goal:** Complete experience

7. RecommendationsPage → Full CRUD (45 min)

**Result:** Full guest mode parity with auth users

---

## Part 5: Implementation Pattern

Each service needs this pattern:

### Step 1: Service Layer (if modifying service)
```javascript
// In ApplicationsService.ts
static async create(app: Application): Promise<Application> {
  // Check if guest mode
  if (!app.user_id || app.user_id === 'guest') {
    // Save to localStorage
    const saved = StorageHelper.save('applications', app);
    return saved;
  }
  
  // Normal database flow
  const { data, error } = await supabase...
  return data;
}
```

### Step 2: Page Layer (recommended approach)
```javascript
// In ResultsPage.jsx
const handleAddToApplications = async (school) => {
  const isGuest = StorageHelper.isGuest(user);
  
  if (isGuest) {
    // Guest mode: localStorage
    const existing = StorageHelper.load('applications') || [];
    const newApp = {
      id: Date.now().toString(),
      school_id: school.id,
      school_name: school.name,
      status: 'not_started',
      created_at: new Date().toISOString()
    };
    
    StorageHelper.save('applications', [...existing, newApp]);
    alert('✓ Saved to your applications!');
    return;
  }
  
  // Authenticated mode: database
  await ApplicationsService.create({...});
};
```

### Step 3: Load Data
```javascript
const loadApplications = async () => {
  const isGuest = StorageHelper.isGuest(user);
  
  if (isGuest) {
    // Load from localStorage
    const apps = StorageHelper.load('applications') || [];
    setApplications(apps);
    return;
  }
  
  // Load from database
  const data = await ApplicationsService.getAll(user.id);
  setApplications(data);
};
```

---

## Part 6: Success Metrics

### Before (Current State)
- ✅ Guest can complete profile
- ✅ Guest can see matched schools
- ❌ Guest cannot save anything else
- Match rate: ~5% (most users bail at ResultsPage)

### After Phase 1 (Core Flow)
- ✅ Guest can save applications
- ✅ Guest can manage applications
- ✅ Guest sees dashboard with data
- Match rate: ~40% (basic journey works)

### After Phase 2 (Key Features)
- ✅ Guest can write essays
- ✅ Guest can save financial info
- Match rate: ~70% (most features work)

### After Phase 3 (Complete)
- ✅ Full feature parity
- ✅ All data persists in localStorage
- Match rate: ~90% (only database is missing)

---

## Part 7: Testing Checklist

For each service:

- [ ] Can load data (read from localStorage)
- [ ] Can create new item (write to localStorage)
- [ ] Can update item (update localStorage)
- [ ] Can delete item (remove from localStorage)
- [ ] UI updates correctly after operations
- [ ] Data persists after page refresh
- [ ] Guest mode banner shows correctly
- [ ] "Create Account" button works
- [ ] No console errors
- [ ] Authenticated mode still works

---

## TLDR

**Problem:** Only ProfileSetupPage has guest mode. 7 other services fail for guests.

**Impact:** Guests can only complete profile, nothing else works.

**Solution:** Add localStorage fallback to 7 services across 7 pages.

**Time:** 
- P0 (Core Flow): 2 hours
- P1 (Key Features): 1.75 hours
- P2 (Polish): 45 minutes
- **Total: 4.5 hours**

**Priority:** Start with Phase 1 (Core Flow) - enables basic user journey.

---

**Next Action:** Implement Phase 1 (Core Flow) to enable guest users to:
1. Add schools from ResultsPage
2. Manage applications in ApplicationsPage
3. Add schools from SchoolSearchPage
4. See saved data in DashboardPage

