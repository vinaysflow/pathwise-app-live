# Project Rules - MANDATORY READING

## Core Philosophy

This project requires **surgical precision** in all implementations:
- ✅ **Surgical**: Minimal changes, isolated to specific areas
- ✅ **Modular**: Use existing working components, extend patterns
- ✅ **Risk-First**: Always analyze and propose least-risky approach first
- ✅ **Test-Driven**: Test each change immediately before moving to next

---

## MANDATORY Process for Feature Implementation

### BEFORE Writing ANY Code:

#### Step 1: Analyze Multiple Approaches (REQUIRED)
When implementing a feature, you MUST:

1. **Identify existing patterns** in the codebase
   - What similar functionality already exists?
   - What services/utilities are already working?
   - How does guest mode vs authenticated mode work currently?

2. **Generate 2-3 alternative approaches**
   - Approach 1: Extend existing patterns (usually lowest risk)
   - Approach 2: Modify core services (higher risk, needs justification)
   - Approach 3: Alternative creative solution

3. **For EACH approach, document:**
   ```
   Risk Level: [Low/Medium/High]
   Effort: [15min / 1hr / 4hrs]
   Pros: [Why this is good]
   Cons: [Why this might be problematic]
   Breaking Changes: [Yes/No - list what breaks]
   Test Complexity: [Simple/Moderate/Complex]
   ```

4. **Present to user BEFORE implementing**
   - Use AskUserQuestion or present in text
   - Wait for approval
   - Document why recommended approach is best

#### Step 2: Create Detailed Plan (REQUIRED)
After approach is approved:
- Use ExitPlanMode to show implementation plan
- Include testing strategy for each step
- List all files that will be modified
- Identify rollback points

#### Step 3: Implement Step-by-Step (REQUIRED)
- One file at a time
- Test after each change
- Mark todo items as completed immediately
- Never batch multiple changes before testing

---

## RED FLAGS - Stop Immediately If You Consider These:

❌ **Modifying core database queries** without analyzing "fetch separately" alternative
❌ **JOINs** when separate fetches using existing services would work
❌ **Changing authentication flows** without considering impact on guest mode
❌ **Modifying ApplicationsService, SchoolService, or storage utils** without checking existing patterns
❌ **Creating new patterns** when existing patterns can be extended
❌ **Implementing without proposing alternatives** to the user

---

## Architecture Patterns to Follow

### Pattern 1: Guest Mode vs Authenticated Mode
```javascript
// ApplicationsPage, ResultsPage, etc. use this pattern:
const isGuest = StorageHelper.isGuest(user);

if (isGuest) {
  // Load from localStorage
  const data = StorageHelper.load('key');
} else {
  // Load from database
  const data = await Service.getAll(user.id);
}
```
**Rule:** Always maintain this dual-mode pattern. Never break guest mode.

### Pattern 2: School Data Fetching
```javascript
// CORRECT: Use existing SchoolService
const school = await SchoolService.getById(schoolId);

// WRONG: Create new database queries
const school = await fetch('...complex JOIN...');
```
**Rule:** SchoolService already works. Use it.

### Pattern 3: Storage Schema
```javascript
// When adding new fields to localStorage:
// 1. Add field to schema
// 2. Add migration logic for existing data
// 3. Test with old data (backward compatibility)
```
**Rule:** Never break existing guest mode data.

---

## Decision Tree for Database Operations

```
Need data from multiple tables?
├─ Is there an existing Service that fetches one table?
│  ├─ YES → Use Promise.all() to fetch separately
│  │         (Lower risk, uses proven code)
│  └─ NO → Consider JOIN
│            ├─ Test foreign key exists
│            ├─ Test with NULL data
│            └─ Have rollback plan
```

---

## Testing Requirements

### After Every Change:
1. ✅ Does existing functionality still work? (Regression)
2. ✅ Does guest mode still work?
3. ✅ Does authenticated mode still work?
4. ✅ What happens with NULL/missing data?
5. ✅ What happens with slow network?
6. ✅ Are there console errors?

### Before Marking Complete:
1. ✅ Run relevant test scripts
2. ✅ Test in browser (guest mode)
3. ✅ Test in browser (authenticated mode)
4. ✅ Check for TypeScript errors
5. ✅ Check for console warnings

---

## Communication Guidelines

### When User Says:
- **"surgical"** → Minimal changes, use existing code
- **"modular"** → Extend patterns, don't rebuild
- **"zero breaks"** → Test everything, maintain backward compatibility
- **"comprehensive testing"** → Test each step, don't batch

### Before Implementing:
- Present approach options with risk analysis
- Explain why you recommend the approach
- Get explicit approval
- Create detailed plan

### During Implementation:
- Update todo list after each step
- Report test results immediately
- Stop if something breaks
- Ask for guidance if stuck

---

## Enforcement

**At the start of complex tasks, Claude should:**
1. Check this file exists
2. Follow the mandatory process
3. Present multiple approaches
4. Get approval before coding

**User should:**
1. Stop Claude if jumping to implementation
2. Ask "Did you analyze other approaches?"
3. Request risk analysis if not provided

---

## Examples

### ✅ GOOD: Surgical Approach
```
User: "Add cost display to applications"

Claude: "I've analyzed 3 approaches:

Approach 1 (RECOMMENDED - Low Risk):
- Fetch school costs using existing SchoolService.getById()
- Add cost display component
- Risk: Low (uses proven code)
- Effort: 2 hours

Approach 2 (Higher Risk):
- Modify ApplicationsService with JOIN query
- Risk: Medium (changes core queries, foreign key dependency)
- Effort: 3 hours

Approach 3 (Alternative):
- Pre-fetch and cache all school data
- Risk: Medium (memory concerns, cache invalidation)
- Effort: 4 hours

I recommend Approach 1 because it uses existing working code
and maintains the dual-mode pattern. Shall I proceed?"
```

### ❌ BAD: Jumping to Implementation
```
User: "Add cost display to applications"

Claude: "I'll modify ApplicationsService to JOIN with schools table..."
[Immediately starts coding without analysis]
```

---

## File Locations Reference

**Services:**
- `src/services/applications/ApplicationsService.ts` - Application CRUD
- `src/services/schools/SchoolService.ts` - School fetching
- `src/utils/storage.js` - Guest mode localStorage

**Pages:**
- `src/pages/ApplicationsPage.jsx` - Application tracking
- `src/pages/ResultsPage.jsx` - Matching results
- `src/pages/SchoolSearchPage.jsx` - School search

**Key Patterns:**
- All pages support guest + authenticated modes
- All use StorageHelper.isGuest(user) check
- All maintain backward compatibility

---

## Success Criteria

✅ Zero breaks to existing functionality
✅ Guest mode works exactly as before
✅ Authenticated mode works exactly as before
✅ NULL data handled gracefully
✅ No console errors or warnings
✅ All tests pass
✅ TypeScript compiles without errors
✅ Code is maintainable and follows existing patterns

---

**This file should be checked at the start of every complex implementation task.**
