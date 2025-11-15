# Feature: Remove School from Applications

**Status:** Planned for Post-Phase 1
**Priority:** Medium
**Estimated Effort:** 2-3 hours
**Risk:** Low (uses existing ApplicationsService.delete())

---

## Overview

Allow users to remove schools from their applications list with automatic portfolio balance updates.

## Requirements

### Functional:
- [x] Remove from applications list
- [x] Update portfolio balance (reach/match/safety counts)
- [x] Confirmation dialog before deletion
- [x] Toast notification on success/failure
- [x] Support both guest mode (localStorage) and authenticated mode (database)

### Non-Functional:
- [x] No regressions to existing features
- [x] Portfolio balance auto-updates (no manual refresh needed)
- [x] Data integrity maintained across guest/auth modes

---

## Implementation Plan

### Files to Modify:
1. `src/pages/ApplicationsPage.jsx`
   - Add `handleRemoveApplication` function
   - Add trash icon button to application cards
   - Import `toast` from react-hot-toast

### Files NOT to Modify:
- `src/services/applications/ApplicationsService.ts` (delete() method already exists)
- `src/pages/DashboardPage.jsx` (portfolio balance auto-updates via useMemo)
- `src/components/portfolio/PortfolioBalanceCard.jsx` (no changes needed)

---

## Code Implementation

### Step 1: Add function to ApplicationsPage.jsx

```javascript
const handleRemoveApplication = async (appId, schoolName, category) => {
  const confirmed = window.confirm(
    `Remove "${schoolName}" from your applications?\n\nThis will:\n• Delete the application\n• Update your portfolio balance\n\nThis cannot be undone.`
  );

  if (!confirmed) return;

  try {
    setUpdating(appId);
    console.log(`🗑️ Removing application: ${schoolName} (ID: ${appId}, Category: ${category})`);

    const isGuest = StorageHelper.isGuest(user);

    if (isGuest) {
      const apps = StorageHelper.load('applications') || [];
      const updated = apps.filter(app => app.id !== appId);
      StorageHelper.save('applications', updated);
    } else {
      await ApplicationsService.delete(appId);
    }

    setApplications(prev => prev.filter(app => app.id !== appId));

    toast.success(`${schoolName} removed from applications`, {
      duration: 2500,
      icon: '🗑️',
    });

  } catch (err) {
    console.error('Failed to remove application:', err);
    toast.error('Failed to remove application. Please try again.', {
      duration: 3000,
    });
  } finally {
    setUpdating(null);
  }
};
```

### Step 2: Add trash button to UI

```jsx
<div className="flex items-center gap-3">
  <select ...status dropdown... />

  <button
    onClick={() => handleRemoveApplication(app.id, app.school_name, app.category)}
    disabled={updating === app.id}
    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all disabled:opacity-50"
    title="Remove from applications"
  >
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  </button>
</div>
```

---

## Testing Protocol

### Test 1: Guest Mode Removal
1. Add 3 schools (1 reach, 1 match, 1 safety)
2. Check /dashboard → portfolio balance (1/1/1)
3. Go to /applications, remove match school
4. Check /dashboard → portfolio balance (1/0/1) ✓

### Test 2: Authenticated Mode Removal
1. Login, add 2 reach schools
2. Check /dashboard → portfolio balance (2/0/0)
3. Remove one reach school
4. Check /dashboard → portfolio balance (1/0/0) ✓
5. Check database → record deleted ✓

### Test 3: Regression Tests
- [ ] Portfolio balance recalculates correctly
- [ ] Other application cards still work
- [ ] Status/deadline updates still work
- [ ] No console errors

---

## Phase 1 Compatibility Notes

### Features that must NOT conflict:
- ✅ Feature 3 (Persist State): Won't conflict - only saves ResultsPage state
- ✅ Feature 4 (Financial Aid): Won't conflict - only adds display fields
- ✅ Feature 5 (Comparison): Won't conflict - separate page/component

### Why no conflicts:
1. ApplicationsService.delete() already exists
2. Portfolio balance auto-updates via useMemo dependency
3. Remove feature only touches ApplicationsPage.jsx UI
4. Phase 1 features don't modify ApplicationsPage logic

---

## Risk Assessment

**Risk Level:** LOW

**Reasons:**
- Uses existing, tested ApplicationsService.delete() method
- Portfolio balance already reactive (useMemo)
- Minimal code changes (one function + one button)
- No database schema changes
- No breaking changes to existing features

**Potential Issues:**
- None identified - very straightforward feature

---

## Post-Implementation Checklist

- [ ] Guest mode removal works
- [ ] Authenticated mode removal works
- [ ] Portfolio balance updates correctly
- [ ] Confirmation dialog appears
- [ ] Toast notifications work
- [ ] No console errors
- [ ] Database records actually deleted
- [ ] localStorage actually updated
- [ ] Status dropdown still works
- [ ] Deadline picker still works
- [ ] Requirements checklist still works

---

## Decision: Do NOT Re-add to ResultsPage

**Reasoning:**
- Cleaner UX - user deliberately removed it
- User can always browse /results again if they change their mind
- Avoids complex cross-page state management
- Simpler implementation

---

**Ready for implementation after Phase 1 complete**
