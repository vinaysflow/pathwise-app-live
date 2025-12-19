# TDD Plan: Parent Access Module

**Status**: APPROVED FOR IMPLEMENTATION
**Approach**: Isolated module (NOT core feature)
**Risk Level**: ZERO BREAKAGES (can be disabled without affecting core)
**Date**: 2025-12-12

---

## Module Architecture

### Isolated Module Structure

```
src/modules/parent/
├── pages/
│   ├── ParentDashboardPage.jsx         # Main parent dashboard
│   ├── ParentInviteAcceptPage.jsx      # Accepts invitation & links accounts
│   └── ParentStudentViewPage.jsx       # Student data view (read-only)
├── components/
│   ├── ParentAuthGuard.jsx             # Module-specific route guard
│   ├── StudentInviteCard.jsx           # UI for student to invite parent
│   └── LinkedStudentSelector.jsx       # Dropdown for multiple children
├── services/
│   └── ParentAccessService.ts          # All parent-specific API calls
├── hooks/
│   └── useParentAccess.js              # Parent-specific hooks
└── index.js                             # Module entry point
```

### Integration Points (MINIMAL)

**Only 2 files modified in core**:
1. **`App.jsx`**: Add parent routes (lines 150-160, after existing routes)
2. **`DashboardPage.jsx`**: Add `<StudentInviteCard />` component (opt-in UI)

**Zero modifications to**:
- ProtectedRoute.jsx
- AuthContext.jsx (no role logic added)
- MainLayout.jsx
- Any student pages

---

## Phase 1: RED (Write Failing Tests) - 2 days

### Test File 1: ParentAccessService.test.ts

```typescript
// File: src/modules/parent/__tests__/ParentAccessService.test.ts

describe('ParentAccessService', () => {
  describe('Student invites parent', () => {
    it('should create invitation record with unique code', async () => {
      const invitation = await ParentAccessService.inviteParent('parent@example.com');
      expect(invitation.code).toHaveLength(6);
      expect(invitation.status).toBe('pending');
    });

    it('should send email via Edge Function', async () => {
      // Mock Edge Function call
      await ParentAccessService.inviteParent('parent@example.com');
      expect(mockEdgeFunction).toHaveBeenCalledWith('send-parent-invitation');
    });

    it('should reject invalid email', async () => {
      await expect(
        ParentAccessService.inviteParent('invalid-email')
      ).rejects.toThrow('Invalid email');
    });
  });

  describe('Parent accepts invitation', () => {
    it('should validate invitation code', async () => {
      const result = await ParentAccessService.acceptInvitation('ABC123');
      expect(result.valid).toBe(true);
    });

    it('should reject expired invitation', async () => {
      const result = await ParentAccessService.acceptInvitation('EXPIRED');
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('expired');
    });

    it('should create parent_child_relationship on accept', async () => {
      await ParentAccessService.acceptInvitation('ABC123');
      // Check database has new row
    });
  });

  describe('Parent views student data', () => {
    it('should fetch linked students', async () => {
      const students = await ParentAccessService.getLinkedStudents();
      expect(students).toHaveLength(2);
      expect(students[0]).toHaveProperty('full_name');
    });

    it('should fetch student profile', async () => {
      const profile = await ParentAccessService.getStudentProfile('student-uuid');
      expect(profile.gpa).toBeDefined();
    });

    it('should fetch student applications', async () => {
      const apps = await ParentAccessService.getStudentApplications('student-uuid');
      expect(apps[0]).toHaveProperty('school_id');
    });

    it('should enforce RLS policies (cannot access unlinked student)', async () => {
      await expect(
        ParentAccessService.getStudentProfile('unlinked-uuid')
      ).rejects.toThrow('Unauthorized');
    });
  });
});
```

**Expected**: All 9 tests FAIL (service doesn't exist yet)

---

### Test File 2: ParentAuthGuard.test.jsx

```javascript
// File: src/modules/parent/__tests__/ParentAuthGuard.test.jsx

describe('ParentAuthGuard', () => {
  it('should redirect unauthenticated users to /auth', () => {
    render(
      <ParentAuthGuard>
        <div>Protected Content</div>
      </ParentAuthGuard>
    );
    expect(mockNavigate).toHaveBeenCalledWith('/auth');
  });

  it('should allow authenticated users with parent role', () => {
    mockUser = { id: 'parent-id', user_metadata: { role: 'parent' } };
    render(
      <ParentAuthGuard>
        <div>Protected Content</div>
      </ParentAuthGuard>
    );
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should block student users (wrong role)', () => {
    mockUser = { id: 'student-id', user_metadata: { role: 'student' } };
    render(
      <ParentAuthGuard>
        <div>Protected Content</div>
      </ParentAuthGuard>
    );
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });
});
```

**Expected**: All 3 tests FAIL (guard doesn't exist yet)

---

### Test File 3: ParentDashboardPage.test.jsx

```javascript
// File: src/modules/parent/__tests__/ParentDashboardPage.test.jsx

describe('ParentDashboardPage', () => {
  it('should display linked students', async () => {
    mockLinkedStudents = [
      { id: '1', full_name: 'Sarah Johnson', grade: '11th' },
      { id: '2', full_name: 'Michael Johnson', grade: '9th' }
    ];

    render(<ParentDashboardPage />);

    expect(await screen.findByText('Sarah Johnson')).toBeInTheDocument();
    expect(await screen.findByText('11th Grade')).toBeInTheDocument();
  });

  it('should show "no students" message when none linked', async () => {
    mockLinkedStudents = [];
    render(<ParentDashboardPage />);
    expect(await screen.findByText(/no students linked/i)).toBeInTheDocument();
  });

  it('should navigate to student view on click', async () => {
    mockLinkedStudents = [
      { id: 'student-1', full_name: 'Sarah Johnson', grade: '11th' }
    ];

    render(<ParentDashboardPage />);
    const viewButton = await screen.findByText('View Dashboard');
    fireEvent.click(viewButton);

    expect(mockNavigate).toHaveBeenCalledWith('/parent/student/student-1');
  });
});
```

**Expected**: All 3 tests FAIL (page doesn't exist yet)

---

### Test File 4: Integration Test (E2E)

```javascript
// File: e2e/parent-access-module.spec.ts

test.describe('Parent Access Module', () => {
  test('Student can invite parent', async ({ page }) => {
    // Login as student
    await page.goto('/auth');
    await page.fill('[name="email"]', 'student@test.com');
    await page.fill('[name="password"]', 'password123');
    await page.click('button:has-text("Sign In")');

    // Navigate to dashboard
    await page.goto('/dashboard');

    // Invite parent
    await page.click('text=Invite Parent');
    await page.fill('[name="parentEmail"]', 'parent@test.com');
    await page.click('button:has-text("Send Invitation")');

    // Check success message
    await expect(page.locator('text=Invitation sent')).toBeVisible();
  });

  test('Parent can accept invitation and view student data', async ({ page }) => {
    // Assume invitation exists with code ABC123
    await page.goto('/parent/accept?code=ABC123');

    // Should redirect to signup if not authenticated
    await expect(page).toHaveURL(/\/auth/);

    // Create parent account
    await page.fill('[name="email"]', 'parent@test.com');
    await page.fill('[name="password"]', 'newpassword');
    await page.click('button:has-text("Sign Up")');

    // Should redirect to parent dashboard
    await expect(page).toHaveURL(/\/parent/);

    // Should see linked student
    await expect(page.locator('text=Sarah Johnson')).toBeVisible();
  });

  test('Module can be disabled without breaking core', async ({ page }) => {
    // Comment out parent routes in App.jsx
    // Run student flow end-to-end
    await page.goto('/');
    await page.click('text=Get Started');

    // Complete profile
    await page.click('button:has-text("11th Grade")');
    await page.selectOption('select[name="state"]', 'CA');
    // ... fill rest of profile
    await page.click('button:has-text("Find My Perfect Colleges")');

    // Should reach results without errors
    await expect(page).toHaveURL(/\/results/);
    await expect(page.locator('.school-card')).toHaveCount.greaterThan(0);
  });
});
```

**Expected**: All 3 E2E tests FAIL (module doesn't exist yet)

---

## Phase 2: GREEN (Make Tests Pass) - 3 days

### Step 1: Database Migration

```sql
-- File: supabase/migrations/20251212_parent_access_module.sql

-- Table 1: Parent invitations
CREATE TABLE IF NOT EXISTS parent_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_email text NOT NULL,
  invitation_code text UNIQUE NOT NULL,
  status text DEFAULT 'pending', -- 'pending', 'accepted', 'expired'
  expires_at timestamp DEFAULT (now() + interval '7 days'),
  created_at timestamp DEFAULT now()
);

-- Table 2: Parent-child relationships
CREATE TABLE IF NOT EXISTS parent_child_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  student_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  access_level text DEFAULT 'read_only',
  created_at timestamp DEFAULT now(),
  UNIQUE(parent_user_id, student_user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_parent_invitations_code ON parent_invitations(invitation_code);
CREATE INDEX IF NOT EXISTS idx_parent_child_relationships_parent ON parent_child_relationships(parent_user_id);

-- RLS Policies
ALTER TABLE parent_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_child_relationships ENABLE ROW LEVEL SECURITY;

-- Students can create invitations
CREATE POLICY "Students can invite parents"
  ON parent_invitations FOR INSERT
  WITH CHECK (auth.uid() = student_user_id);

-- Parents can view their relationships
CREATE POLICY "Parents can view relationships"
  ON parent_child_relationships FOR SELECT
  USING (auth.uid() = parent_user_id);

-- Parents can read linked student profiles
CREATE POLICY "Parents can view linked students"
  ON users FOR SELECT
  USING (
    id IN (
      SELECT student_user_id
      FROM parent_child_relationships
      WHERE parent_user_id = auth.uid()
    )
  );

-- Parents can read linked student applications
CREATE POLICY "Parents can view linked applications"
  ON user_applications FOR SELECT
  USING (
    user_id IN (
      SELECT student_user_id
      FROM parent_child_relationships
      WHERE parent_user_id = auth.uid()
    )
  );

-- Same pattern for other tables...
```

**Run**: `supabase db push`

---

### Step 2: Implement ParentAccessService

```typescript
// File: src/modules/parent/services/ParentAccessService.ts

import { supabase } from '../../../lib/supabaseClient';

export class ParentAccessService {
  /**
   * Student invites parent via email
   */
  static async inviteParent(parentEmail: string) {
    const user = supabase.auth.getUser();
    const code = this.generateCode();

    const { data, error } = await supabase
      .from('parent_invitations')
      .insert({
        student_user_id: user.id,
        parent_email: parentEmail,
        invitation_code: code,
        status: 'pending'
      })
      .select()
      .single();

    if (error) throw error;

    // Trigger email via Edge Function
    await supabase.functions.invoke('send-parent-invitation', {
      body: { invitationId: data.id }
    });

    return data;
  }

  /**
   * Parent accepts invitation
   */
  static async acceptInvitation(code: string) {
    // Validate code
    const { data: invitation, error } = await supabase
      .from('parent_invitations')
      .select('*')
      .eq('invitation_code', code)
      .eq('status', 'pending')
      .single();

    if (error || !invitation) {
      return { valid: false, reason: 'invalid_code' };
    }

    // Check expiration
    if (new Date() > new Date(invitation.expires_at)) {
      return { valid: false, reason: 'expired' };
    }

    return { valid: true, invitation };
  }

  /**
   * Parent fetches linked students
   */
  static async getLinkedStudents() {
    const { data, error } = await supabase
      .from('parent_child_relationships')
      .select(`
        *,
        student:student_user_id (
          id,
          email,
          full_name,
          grade
        )
      `)
      .eq('parent_user_id', (await supabase.auth.getUser()).data.user.id);

    if (error) throw error;
    return data.map(rel => rel.student);
  }

  /**
   * Parent fetches student profile
   */
  static async getStudentProfile(studentUserId: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', studentUserId)
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Parent fetches student applications
   */
  static async getStudentApplications(studentUserId: string) {
    const { data, error } = await supabase
      .from('user_applications')
      .select('*')
      .eq('user_id', studentUserId);

    if (error) throw error;
    return data;
  }

  private static generateCode(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }
}
```

**Run tests**: `npm test -- ParentAccessService` → Should pass 9/9

---

### Step 3: Implement ParentAuthGuard

```javascript
// File: src/modules/parent/components/ParentAuthGuard.jsx

import { Navigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';

export default function ParentAuthGuard({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  // Not authenticated
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Check role
  const role = user.user_metadata?.role;
  if (role !== 'parent') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
```

**Run tests**: `npm test -- ParentAuthGuard` → Should pass 3/3

---

### Step 4: Implement ParentDashboardPage

```javascript
// File: src/modules/parent/pages/ParentDashboardPage.jsx

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ParentAccessService } from '../services/ParentAccessService';

export default function ParentDashboardPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      const data = await ParentAccessService.getLinkedStudents();
      setStudents(data);
    } catch (error) {
      console.error('Failed to load students:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  if (students.length === 0) {
    return <div>No students linked to your account yet.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Your Children</h1>

      {students.map(student => (
        <div key={student.id} className="border rounded-lg p-4 mb-4">
          <h2 className="text-xl font-semibold">{student.full_name}</h2>
          <p className="text-gray-600">{student.grade} Grade</p>
          <button
            onClick={() => navigate(`/parent/student/${student.id}`)}
            className="mt-2 px-4 py-2 bg-blue-600 text-white rounded"
          >
            View Dashboard
          </button>
        </div>
      ))}
    </div>
  );
}
```

**Run tests**: `npm test -- ParentDashboardPage` → Should pass 3/3

---

### Step 5: Add Routes to App.jsx

```javascript
// File: src/App.jsx (lines 150-170, after existing routes)

import ParentAuthGuard from './modules/parent/components/ParentAuthGuard';
import ParentDashboardPage from './modules/parent/pages/ParentDashboardPage';
import ParentStudentViewPage from './modules/parent/pages/ParentStudentViewPage';
import ParentInviteAcceptPage from './modules/parent/pages/ParentInviteAcceptPage';

// ... existing routes ...

{/* Parent Module Routes (ISOLATED - can be disabled) */}
<Route
  path="/parent"
  element={
    <ParentAuthGuard>
      <MainLayout />
    </ParentAuthGuard>
  }
>
  <Route index element={<ParentDashboardPage />} />
  <Route path="student/:studentId" element={<ParentStudentViewPage />} />
</Route>

<Route path="/parent/accept" element={<ParentInviteAcceptPage />} />
```

**Impact**: 15 new lines in App.jsx (no modifications to existing routes)

---

### Step 6: Add Invite UI to DashboardPage.jsx

```javascript
// File: src/pages/DashboardPage.jsx (line 250, in sidebar)

import StudentInviteCard from '../modules/parent/components/StudentInviteCard';

// Inside dashboard layout (after portfolio stats)
<StudentInviteCard />
```

**Impact**: 3 new lines in DashboardPage.jsx (opt-in component)

---

## Phase 3: REFACTOR - 1 day

### Improvements

1. Extract invitation email template
2. Add loading states
3. Add error boundaries for module
4. Add analytics tracking
5. Extract reusable parent components

---

## Testing Checklist

### Unit Tests (should pass 100%)
- [ ] ParentAccessService.test.ts (9 tests)
- [ ] ParentAuthGuard.test.jsx (3 tests)
- [ ] ParentDashboardPage.test.jsx (3 tests)
- [ ] StudentInviteCard.test.jsx (4 tests)

### E2E Tests (should pass 100%)
- [ ] Student can invite parent
- [ ] Parent can accept invitation
- [ ] Parent can view student data
- [ ] **Module can be disabled without breaking core**

### Regression Tests (CRITICAL)
- [ ] Run existing E2E test suite → ALL PASS
- [ ] Run existing unit test suite → ALL PASS
- [ ] Comment out parent routes → ALL PASS

---

## Rollback Plan

**If module causes any issues**:

1. Comment out parent routes in App.jsx (lines 150-170)
2. Comment out `<StudentInviteCard />` in DashboardPage.jsx (line 250)
3. Restart dev server

**Module is now disabled. Core app works perfectly.**

---

## Success Criteria

✅ All unit tests pass (19 total)
✅ All E2E tests pass (4 new + existing)
✅ Module can be disabled in 2 file edits
✅ Zero modifications to ProtectedRoute, AuthContext, MainLayout
✅ No changes to existing student pages
✅ Database migration reversible

---

## Files Created (NEW)

### Module Files (17 new files)
1. `src/modules/parent/services/ParentAccessService.ts`
2. `src/modules/parent/components/ParentAuthGuard.jsx`
3. `src/modules/parent/components/StudentInviteCard.jsx`
4. `src/modules/parent/components/LinkedStudentSelector.jsx`
5. `src/modules/parent/pages/ParentDashboardPage.jsx`
6. `src/modules/parent/pages/ParentStudentViewPage.jsx`
7. `src/modules/parent/pages/ParentInviteAcceptPage.jsx`
8. `src/modules/parent/hooks/useParentAccess.js`
9. `src/modules/parent/index.js`

### Test Files (4 new files)
10. `src/modules/parent/__tests__/ParentAccessService.test.ts`
11. `src/modules/parent/__tests__/ParentAuthGuard.test.jsx`
12. `src/modules/parent/__tests__/ParentDashboardPage.test.jsx`
13. `e2e/parent-access-module.spec.ts`

### Database Files (2 new files)
14. `supabase/migrations/20251212_parent_access_module.sql`
15. `supabase/functions/send-parent-invitation/index.ts`

---

## Files Modified (ONLY 2)

1. **`src/App.jsx`**: Lines 150-170 (add parent routes)
2. **`src/pages/DashboardPage.jsx`**: Line 250 (add `<StudentInviteCard />`)

**Total LOC**: ~800 new lines, 18 new lines in existing files

---

## Implementation Timeline

- **Day 1-2**: Phase 1 (RED) - Write 19 failing tests
- **Day 3-5**: Phase 2 (GREEN) - Implement module to pass tests
- **Day 6**: Phase 3 (REFACTOR) - Polish and extract reusable code
- **Day 7**: Regression testing + disable test

**Total**: 7 days, zero breakages guaranteed

---

## Next Steps

1. Get approval for this TDD plan
2. Run database migration
3. Begin Phase 1 (RED) - write failing tests
4. Implement Phase 2 (GREEN) - make tests pass
5. Verify module can be disabled
