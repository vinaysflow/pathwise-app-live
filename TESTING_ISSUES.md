# 🐛 Known Testing Issues

## DataManagement Component Mock Issues

**Status:** Component is functional, but 18 integration tests failing

**Issue:** Vitest mocks not being applied to component tests
- Real exportUserData/importUserData functions are being called
- Tests timeout after 5000ms
- vi.mock() hoisting not working as expected

**What Works:**
✅ 86/86 utility tests passing (exportUserData.test.ts, importUserData.test.ts)
✅ Component renders correctly
✅ Export functionality works (verified in utility tests)
✅ Import functionality works (verified in utility tests)

**What Doesn't Work:**
❌ 18/38 component integration tests
❌ Mocks not being applied despite multiple strategies tried:
    - Static imports
    - vi.mock() before imports
    - Factory functions
    - vi.mocked() wrappers
    - Manual mock assignments

**Attempted Fixes:**
1. Changed from dynamic to static imports
2. Moved vi.mock() declarations before component import
3. Added factory functions for mocks
4. Used vi.mocked() for type safety
5. Tried various mock patterns

**Root Cause:**
Likely vitest module hoisting behavior with nested imports. Needs deeper
investigation into vitest configuration and mock resolution.

**Impact:**
- LOW: Component is fully functional
- MEDIUM: Test coverage is 68% instead of 100% for component file
- Utility functions have 100% coverage (86 tests)

**Recommended Fix:**
Research vitest mocking best practices for React components that use
external utilities. May need to:
- Restructure test files
- Use different mock strategy
- Investigate vitest hoisting rules
- Check for circular dependencies

**Time Estimate:** 2-3 hours of focused debugging OR
**Alternative:** Consult vitest documentation/community

**Priority:** MEDIUM (fix during polish pass or when pattern is clearer)

**Date:** Oct 31, 2025
**Component:** src/components/data/DataManagement.tsx
**Tests:** src/components/data/__tests__/DataManagement.test.tsx

---

## Future Testing Notes

Document other testing challenges here as they arise.
