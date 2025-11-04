# 🎯 TDD-DRIVEN IMPLEMENTATION PLAN
## Profile Form Reconstruction & Matching Algorithm Restoration

**Generated:** 2025-11-03  
**Methodology:** Test-Driven Development + Top 1% Engineering Practices  
**Validation:** 100% test coverage before production deployment

---

## Table of Contents

1. [Research Phase](#research-phase)
2. [Test Specifications](#test-specifications)
3. [Architecture Design](#architecture-design)
4. [Implementation Roadmap](#implementation-roadmap)
5. [Validation Criteria](#validation-criteria)

---

# PART 1: RESEARCH PHASE

## 1.1 Requirements Analysis

### Business Requirements
- **Primary Goal:** Collect sufficient profile data for accurate school matching
- **User Experience Goal:** <10 minutes to complete profile
- **Accuracy Target:** 80-90% match accuracy
- **Conversion Goal:** 70%+ completion rate

### Functional Requirements

**Must Have (P0):**
1. Multi-step form wizard (3 steps minimum)
2. Progress indicator showing completion status
3. Field validation per step before allowing navigation
4. LocalStorage persistence (guest mode)
5. Database persistence (authenticated users)
6. Profile data used by matching algorithm
7. Responsive design (mobile + desktop)

**Should Have (P1):**
8. Conditional field rendering (SAT/ACT based on selection)
9. Smart defaults for optional fields
10. Form state recovery on page refresh
11. Accessibility (WCAG 2.1 AA compliance)

**Could Have (P2):**
12. Progress autosave every 30 seconds
13. Field-level help tooltips
14. Keyboard navigation support

### Non-Functional Requirements

**Performance:**
- Form renders in <500ms
- Step transitions in <200ms
- Save operations in <100ms (localStorage) / <2s (database)

**Reliability:**
- Zero data loss on navigation
- Graceful degradation if localStorage full
- Fallback for missing user input

**Usability:**
- Mobile-first responsive design
- Touch-friendly inputs (min 44px tap targets)
- Clear error messages
- Visual feedback for all actions

---

## 1.2 Data Model Analysis

### Current State (Broken)

```typescript
// ProfileSetupPage.jsx - Current (4 fields)
interface CurrentProfileData {
  full_name: string;
  grade: string;
  graduation_year: number;
  high_school: string;
}
```

### Required State (from StudentProfile interface)

```typescript
// From src/services/matching/types/MatchingAlgorithm.types.ts
interface StudentProfile {
  // Academic (30 points in matching)
  satScore?: number;          // 400-1600
  actScore?: number;          // 1-36
  gpa?: number;               // 0.0-4.0

  // Financial (25 points in matching)
  budget?: string | number;   // Annual budget $0-$100K
  familyIncome?: string | number;
  homeState?: string;         // 2-letter state code

  // Program (20 points in matching)
  major?: string | string[];  // Career path + specific majors
  careerEarningsGoal?: number;

  // Campus (15 points in matching)
  preferredSize?: 'small' | 'medium' | 'large';
  preferredClassSize?: 'small' | 'medium' | 'large';
  firstGeneration?: boolean;

  // Demographics (10 points in matching)
  demographics?: string;
  ecDepth?: Array<{ name: string; [key: string]: any }>;
}
```

### Gap Analysis

**Missing Critical Fields:**
- GPA (academic fit)
- SAT/ACT scores (admission probability)
- Budget (financial filtering)
- Home state (in-state tuition)
- Major (program matching)
- School size preference (campus fit)
- Location preference (geographic filtering)

**Impact:** Without these fields, matching algorithm cannot function.

---

## 1.3 Alpha Version Analysis

### Alpha Form Structure (Working Reference)

**Step 1: Basic Info + Major (from index.html.backup lines 13604-13732)**
- Full name (text input)
- Home state (dropdown: 50 states)
- Career path (6 button options: pre-med, pre-law, engineering, business, liberal-arts, undecided)
- Actual major (multi-select based on career path)

**Step 2: Academic Profile (lines 13736-14033)**
- GPA (slider: 2.0-5.0, step 0.1)
- Test type (radio: SAT/ACT/Neither)
- SAT score (conditional slider: 400-1600, step 10)
- ACT score (conditional slider: 1-36, step 1)
- Class rank (optional number input)
- Class size (optional number input)

**Step 3: Preferences (lines 14036-14352)**
- Budget (slider: $0-$100K, step 1000)
- School size (radio: Small <5K, Medium 5-15K, Large >15K)
- Location (checkboxes: Northeast, Southeast, Midwest, Southwest, West)
- Campus type (optional: Urban/Suburban/Rural)
- Religious affiliation (optional dropdown)

**Step 4: Preferred Schools (lines 14355+)**
- Wishlist of schools (optional)

### Validation Logic (from lines 11899-11968)

```javascript
// Step 1 validation
if (!formData.name) {
  showToast('👋 Please enter your name to get started', 'error');
  return;
}
if (!formData.careerPath) {
  showToast('🎯 Please select your career path', 'info');
  return;
}
if (!formData.actualMajor || formData.actualMajor.length === 0) {
  showToast('📚 Please select at least one intended major', 'info');
  return;
}

// Step 2 validation
if (!formData.gpa) {
  showToast('📊 Please enter your GPA', 'error');
  return;
}
if (!formData.testType) {
  showToast('📝 Please select your test type', 'info');
  return;
}
if (formData.testType === 'SAT' && !formData.satScore) {
  showToast('📊 Please enter your SAT score', 'info');
  return;
}
if (formData.testType === 'ACT' && !formData.actScore) {
  showToast('📊 Please enter your ACT score', 'info');
  return;
}

// Step 3 validation
const budgetNum = parseInt(formData.budget);
if (!formData.budget || isNaN(budgetNum) || budgetNum < 0 || budgetNum > 100000) {
  showToast('💰 Please set your annual budget (0 - $100,000)', 'info');
  return;
}
if (!formData.schoolSize || !['Small', 'Medium', 'Large'].includes(formData.schoolSize)) {
  showToast('🏫 Please select your preferred school size', 'info');
  return;
}
if (!formData.location) {
  showToast('📍 Please select at least one location preference', 'info');
  return;
}
```

### Major Categories (from lines 13686-13693, 4318-4321)

```javascript
const CAREER_PATHS = [
  { name: 'pre-med', label: 'Pre-Med', emoji: '⚕️' },
  { name: 'pre-law', label: 'Pre-Law', emoji: '⚖️' },
  { name: 'engineering', label: 'Engineering', emoji: '🏗️' },
  { name: 'business', label: 'Business', emoji: '💼' },
  { name: 'liberal-arts', label: 'Liberal Arts', emoji: '📚' },
  { name: 'undecided', label: 'Undecided', emoji: '🤔' }
];

const MAJORS_BY_CAREER_PATH = {
  'pre-med': ['Biology', 'Chemistry', 'Biochemistry', 'Neuroscience', 'Psychology', 'Public Health'],
  'pre-law': ['Political Science', 'Philosophy', 'History', 'English', 'Economics', 'Criminal Justice'],
  'engineering': ['Computer Science', 'Mechanical Engineering', 'Electrical Engineering', 'Civil Engineering', 'Biomedical Engineering'],
  'business': ['Business Administration', 'Finance', 'Marketing', 'Accounting', 'Economics', 'Entrepreneurship'],
  'liberal-arts': ['English', 'History', 'Psychology', 'Sociology', 'Art', 'Music', 'Theater', 'Philosophy'],
  'undecided': ['Undecided', 'General Studies']
};
```

---

## 1.4 Technical Constraints

### Environment
- React 18.2.0 (functional components, hooks)
- No UI library (vanilla CSS/Tailwind)
- localStorage for guest mode
- Supabase for authenticated users
- Vite for builds

### Browser Support
- Modern browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- Mobile browsers (iOS Safari 14+, Chrome Android 90+)
- No IE11 support required

### Storage Limits
- localStorage: ~5MB per domain
- Profile data estimated: ~5KB
- Safe margin: Use compression if >10KB

### Performance Budgets
- Initial page load: <3s
- Time to Interactive: <5s
- Form interaction latency: <100ms
- Save operation: <2s (database), <100ms (localStorage)

---

# PART 2: TEST SPECIFICATIONS

## 2.1 Unit Test Specifications

### Test Suite 1: Form State Management

**Test File:** `ProfileSetupPage.test.jsx`

```javascript
describe('ProfileSetupPage - Form State', () => {
  describe('Step Navigation', () => {
    test('should start at step 1', () => {
      const { getByText } = render(<ProfileSetupPage />);
      expect(getByText('Step 1 of 3')).toBeInTheDocument();
    });

    test('should not allow next step if validation fails', () => {
      const { getByText, getByRole } = render(<ProfileSetupPage />);
      const nextButton = getByRole('button', { name: /next/i });
      
      fireEvent.click(nextButton);
      
      expect(getByText(/please enter your name/i)).toBeInTheDocument();
      expect(getByText('Step 1 of 3')).toBeInTheDocument(); // Still on step 1
    });

    test('should advance to step 2 when step 1 valid', () => {
      const { getByLabelText, getByRole, getByText } = render(<ProfileSetupPage />);
      
      // Fill step 1
      fireEvent.change(getByLabelText(/full name/i), { target: { value: 'John Doe' } });
      fireEvent.change(getByLabelText(/grade/i), { target: { value: '11th' } });
      fireEvent.change(getByLabelText(/home state/i), { target: { value: 'CA' } });
      fireEvent.click(getByText(/engineering/i)); // Career path
      fireEvent.click(getByText(/computer science/i)); // Major
      
      const nextButton = getByRole('button', { name: /next/i });
      fireEvent.click(nextButton);
      
      expect(getByText('Step 2 of 3')).toBeInTheDocument();
    });

    test('should allow back navigation without validation', () => {
      const { getByRole, getByText } = render(<ProfileSetupPage />);
      
      // Navigate to step 2 (assume valid step 1)
      // ... fill and advance
      
      const backButton = getByRole('button', { name: /back/i });
      fireEvent.click(backButton);
      
      expect(getByText('Step 1 of 3')).toBeInTheDocument();
    });
  });

  describe('Field Validation', () => {
    test('should validate name is not empty', () => {
      const { getByLabelText, getByRole } = render(<ProfileSetupPage />);
      const nameInput = getByLabelText(/full name/i);
      
      fireEvent.change(nameInput, { target: { value: '' } });
      fireEvent.blur(nameInput);
      
      expect(getByText(/name is required/i)).toBeInTheDocument();
    });

    test('should validate GPA is between 0.0 and 4.0', () => {
      // Navigate to step 2
      const { getByLabelText } = render(<ProfileSetupPage />);
      const gpaInput = getByLabelText(/gpa/i);
      
      fireEvent.change(gpaInput, { target: { value: '5.5' } });
      fireEvent.blur(gpaInput);
      
      expect(getByText(/gpa must be between 0.0 and 4.0/i)).toBeInTheDocument();
    });

    test('should validate SAT score is between 400 and 1600', () => {
      const { getByLabelText } = render(<ProfileSetupPage />);
      const satInput = getByLabelText(/sat score/i);
      
      fireEvent.change(satInput, { target: { value: '2000' } });
      fireEvent.blur(satInput);
      
      expect(getByText(/sat score must be between 400 and 1600/i)).toBeInTheDocument();
    });

    test('should validate budget is between 0 and 100000', () => {
      const { getByLabelText } = render(<ProfileSetupPage />);
      const budgetInput = getByLabelText(/budget/i);
      
      fireEvent.change(budgetInput, { target: { value: '150000' } });
      fireEvent.blur(budgetInput);
      
      expect(getByText(/budget must be between/i)).toBeInTheDocument();
    });
  });

  describe('Conditional Rendering', () => {
    test('should show SAT input when SAT selected', () => {
      const { getByLabelText, getByText } = render(<ProfileSetupPage />);
      
      fireEvent.click(getByText(/sat/i)); // Select SAT radio
      
      expect(getByLabelText(/sat score/i)).toBeInTheDocument();
      expect(queryByLabelText(/act score/i)).not.toBeInTheDocument();
    });

    test('should show ACT input when ACT selected', () => {
      const { getByLabelText, getByText } = render(<ProfileSetupPage />);
      
      fireEvent.click(getByText(/act/i)); // Select ACT radio
      
      expect(getByLabelText(/act score/i)).toBeInTheDocument();
      expect(queryByLabelText(/sat score/i)).not.toBeInTheDocument();
    });

    test('should show major options based on career path', () => {
      const { getByText } = render(<ProfileSetupPage />);
      
      fireEvent.click(getByText(/engineering/i)); // Career path
      
      expect(getByText(/computer science/i)).toBeInTheDocument();
      expect(getByText(/mechanical engineering/i)).toBeInTheDocument();
      expect(queryByText(/biology/i)).not.toBeInTheDocument(); // Pre-med major
    });
  });
});
```

### Test Suite 2: Data Persistence

**Test File:** `ProfileSetupPage.persistence.test.jsx`

```javascript
describe('ProfileSetupPage - Data Persistence', () => {
  describe('Guest Mode - localStorage', () => {
    beforeEach(() => {
      localStorage.clear();
      jest.clearAllMocks();
    });

    test('should save form data to localStorage on step completion', () => {
      const { getByLabelText, getByRole } = render(<ProfileSetupPage user={null} />);
      
      // Fill step 1
      fireEvent.change(getByLabelText(/full name/i), { target: { value: 'Jane Doe' } });
      fireEvent.change(getByLabelText(/grade/i), { target: { value: '12th' } });
      
      fireEvent.click(getByRole('button', { name: /next/i }));
      
      const saved = JSON.parse(localStorage.getItem('pathwise-profile'));
      expect(saved).toMatchObject({
        full_name: 'Jane Doe',
        grade: '12th'
      });
    });

    test('should load existing data from localStorage on mount', () => {
      localStorage.setItem('pathwise-profile', JSON.stringify({
        full_name: 'Saved User',
        grade: '11th',
        gpa: 3.8
      }));
      
      const { getByLabelText } = render(<ProfileSetupPage user={null} />);
      
      expect(getByLabelText(/full name/i).value).toBe('Saved User');
      expect(getByLabelText(/grade/i).value).toBe('11th');
    });

    test('should recover form state after page refresh', () => {
      // Simulate partial completion
      localStorage.setItem('pathwise-profile', JSON.stringify({
        full_name: 'John Doe',
        grade: '11th',
        gpa: 3.5,
        satScore: 1400
      }));
      localStorage.setItem('pathwise-profile-step', '2'); // Was on step 2
      
      const { getByText, getByLabelText } = render(<ProfileSetupPage user={null} />);
      
      expect(getByText('Step 2 of 3')).toBeInTheDocument();
      expect(getByLabelText(/gpa/i).value).toBe('3.5');
    });
  });

  describe('Authenticated Mode - Database', () => {
    test('should call updateUserProfile with correct data', async () => {
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const mockUpdateProfile = jest.fn().mockResolvedValue({ error: null });
      
      const { getByLabelText, getByRole } = render(
        <ProfileSetupPage user={mockUser} updateProfile={mockUpdateProfile} />
      );
      
      // Fill form
      fireEvent.change(getByLabelText(/full name/i), { target: { value: 'John Doe' } });
      // ... fill other fields
      
      fireEvent.click(getByRole('button', { name: /submit|complete/i }));
      
      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledWith('user-123', expect.objectContaining({
          full_name: 'John Doe'
        }));
      });
    });

    test('should fallback to localStorage if database fails', async () => {
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const mockUpdateProfile = jest.fn().mockRejectedValue(new Error('Network error'));
      
      const { getByLabelText, getByRole } = render(
        <ProfileSetupPage user={mockUser} updateProfile={mockUpdateProfile} />
      );
      
      // Fill and submit form
      // ...
      
      await waitFor(() => {
        const saved = JSON.parse(localStorage.getItem('pathwise-profile'));
        expect(saved).toBeDefined();
        expect(getByText(/saved locally/i)).toBeInTheDocument();
      });
    });
  });
});
```

### Test Suite 3: StorageHelper

**Test File:** `utils/storage.test.js`

```javascript
describe('StorageHelper', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('save and load', () => {
    test('should save and retrieve profile data', () => {
      const profileData = {
        full_name: 'Test User',
        gpa: 3.7,
        satScore: 1350
      };
      
      const saved = StorageHelper.save('profile', profileData);
      expect(saved).toBe(true);
      
      const loaded = StorageHelper.load('profile');
      expect(loaded).toEqual(profileData);
    });

    test('should handle complex nested objects', () => {
      const complexData = {
        name: 'User',
        major: ['CS', 'Math'],
        preferences: {
          size: 'large',
          location: ['Northeast', 'West']
        }
      };
      
      StorageHelper.save('profile', complexData);
      const loaded = StorageHelper.load('profile');
      
      expect(loaded).toEqual(complexData);
    });

    test('should return null for non-existent key', () => {
      const loaded = StorageHelper.load('non-existent');
      expect(loaded).toBeNull();
    });
  });

  describe('isGuest', () => {
    test('should return true for null user', () => {
      expect(StorageHelper.isGuest(null)).toBe(true);
    });

    test('should return true for guest email', () => {
      expect(StorageHelper.isGuest({ email: 'guest-student@mypathwiz.com' })).toBe(true);
      expect(StorageHelper.isGuest({ email: 'guest123@temp.com' })).toBe(true);
    });

    test('should return false for authenticated user', () => {
      expect(StorageHelper.isGuest({ id: 'user-123', email: 'real@example.com' })).toBe(false);
    });
  });

  describe('edge cases', () => {
    test('should handle localStorage quota exceeded', () => {
      // Mock localStorage.setItem to throw QuotaExceededError
      const mockSetItem = jest.spyOn(Storage.prototype, 'setItem')
        .mockImplementation(() => {
          throw new DOMException('QuotaExceededError');
        });
      
      const saved = StorageHelper.save('profile', { large: 'data' });
      expect(saved).toBe(false);
      
      mockSetItem.mockRestore();
    });

    test('should handle corrupted JSON in localStorage', () => {
      localStorage.setItem('pathwise-profile', 'invalid{json');
      
      const loaded = StorageHelper.load('profile');
      expect(loaded).toBeNull();
    });
  });
});
```

---

## 2.2 Integration Test Specifications

### Test Suite 4: Complete Profile Flow

**Test File:** `ProfileSetupPage.integration.test.jsx`

```javascript
describe('ProfileSetupPage - Complete Flow', () => {
  test('should complete entire profile submission flow', async () => {
    const mockNavigate = jest.fn();
    const { getByLabelText, getByRole, getByText } = render(
      <ProfileSetupPage navigate={mockNavigate} />
    );
    
    // Step 1: Basic Info
    fireEvent.change(getByLabelText(/full name/i), { target: { value: 'Complete Test User' } });
    fireEvent.change(getByLabelText(/grade/i), { target: { value: '12th' } });
    fireEvent.change(getByLabelText(/graduation year/i), { target: { value: '2025' } });
    fireEvent.change(getByLabelText(/high school/i), { target: { value: 'Test High School' } });
    fireEvent.change(getByLabelText(/home state/i), { target: { value: 'CA' } });
    fireEvent.click(getByText(/business/i)); // Career path
    fireEvent.click(getByText(/finance/i)); // Major
    
    fireEvent.click(getByRole('button', { name: /next/i }));
    
    await waitFor(() => {
      expect(getByText('Step 2 of 3')).toBeInTheDocument();
    });
    
    // Step 2: Academic
    fireEvent.change(getByLabelText(/gpa/i), { target: { value: '3.8' } });
    fireEvent.click(getByText(/sat/i)); // Test type
    fireEvent.change(getByLabelText(/sat score/i), { target: { value: '1450' } });
    
    fireEvent.click(getByRole('button', { name: /next/i }));
    
    await waitFor(() => {
      expect(getByText('Step 3 of 3')).toBeInTheDocument();
    });
    
    // Step 3: Preferences
    fireEvent.change(getByLabelText(/budget/i), { target: { value: '60000' } });
    fireEvent.click(getByText(/large/i)); // School size
    fireEvent.click(getByText(/northeast/i)); // Location preference
    
    fireEvent.click(getByRole('button', { name: /complete profile|submit/i }));
    
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/results');
    });
    
    // Verify saved data
    const savedProfile = JSON.parse(localStorage.getItem('pathwise-profile'));
    expect(savedProfile).toMatchObject({
      full_name: 'Complete Test User',
      grade: '12th',
      gpa: 3.8,
      satScore: 1450,
      budget: 60000,
      homeState: 'CA',
      major: ['Finance']
    });
  });

  test('should validate all steps before final submission', async () => {
    const { getByRole, getByText } = render(<ProfileSetupPage />);
    
    // Try to skip to end without filling
    const submitButton = getByRole('button', { name: /complete profile|submit/i });
    fireEvent.click(submitButton);
    
    expect(getByText(/please complete all required fields/i)).toBeInTheDocument();
  });
});
```

### Test Suite 5: Profile Data Usage in Matching

**Test File:** `ResultsPage.integration.test.jsx`

```javascript
describe('ResultsPage - Profile Integration', () => {
  test('should load profile from localStorage for guest user', async () => {
    localStorage.setItem('pathwise-profile', JSON.stringify({
      full_name: 'Guest User',
      gpa: 3.9,
      satScore: 1500,
      budget: 40000,
      homeState: 'NY',
      major: ['Computer Science'],
      preferredSize: 'medium'
    }));
    
    const { getByText } = render(<ResultsPage user={null} />);
    
    await waitFor(() => {
      // Profile data should be used in matching
      expect(getByText(/personalized recommendations/i)).toBeInTheDocument();
    });
  });

  test('should use real profile data in matching algorithm', async () => {
    const profileData = {
      gpa: 3.2,
      satScore: 1100,
      budget: 20000,
      homeState: 'TX'
    };
    localStorage.setItem('pathwise-profile', JSON.stringify(profileData));
    
    const mockCalculateMatchScore = jest.fn().mockReturnValue(75);
    
    render(<ResultsPage user={null} calculateMatchScore={mockCalculateMatchScore} />);
    
    await waitFor(() => {
      expect(mockCalculateMatchScore).toHaveBeenCalledWith(
        expect.objectContaining(profileData),
        expect.any(Object) // School data
      );
    });
  });

  test('should NOT use hardcoded defaults when profile exists', async () => {
    localStorage.setItem('pathwise-profile', JSON.stringify({
      gpa: 2.8,
      satScore: 950,
      budget: 15000,
      homeState: 'FL'
    }));
    
    const { findByText } = render(<ResultsPage user={null} />);
    
    // Should NOT see results based on hardcoded GPA 3.5, SAT 1200
    // Verify actual data was used
    const matchDebug = await findByText(/match calculation/i);
    expect(matchDebug).toContainHTML('gpa: 2.8');
    expect(matchDebug).toContainHTML('satScore: 950');
  });
});
```

---

## 2.3 End-to-End Test Specifications

### Test Suite 6: User Journey Testing

**Test File:** `e2e/profile-to-results.spec.js` (Playwright/Cypress)

```javascript
describe('E2E: Profile Setup to Results Flow', () => {
  test('Guest user completes profile and sees personalized matches', async ({ page }) => {
    await page.goto('/profile-setup');
    
    // Step 1: Basic Info
    await page.fill('[name="full_name"]', 'E2E Test User');
    await page.selectOption('[name="grade"]', '11th');
    await page.selectOption('[name="homeState"]', 'CA');
    await page.click('text=Engineering'); // Career path
    await page.click('text=Computer Science'); // Major
    await page.click('button:has-text("Next")');
    
    // Step 2: Academic
    await page.fill('[name="gpa"]', '3.7');
    await page.click('text=SAT');
    await page.fill('[name="satScore"]', '1380');
    await page.click('button:has-text("Next")');
    
    // Step 3: Preferences
    await page.fill('[name="budget"]', '50000');
    await page.click('text=Medium'); // School size
    await page.click('text=West'); // Location
    await page.click('button:has-text("Complete Profile")');
    
    // Should navigate to results
    await page.waitForURL('/results');
    
    // Should see matched schools
    await expect(page.locator('text=Your College Matches')).toBeVisible();
    await expect(page.locator('[data-testid="school-card"]')).toHaveCount.greaterThan(0);
    
    // Should see personalized content
    await expect(page.locator('text=Based on your profile')).toBeVisible();
    
    // Verify localStorage persistence
    const profile = await page.evaluate(() => {
      return JSON.parse(localStorage.getItem('pathwise-profile'));
    });
    expect(profile.gpa).toBe(3.7);
    expect(profile.satScore).toBe(1380);
  });

  test('User can navigate back and edit profile', async ({ page }) => {
    await page.goto('/profile-setup');
    
    // Complete step 1
    // ...
    await page.click('button:has-text("Next")');
    
    // Go to step 2, then back
    await page.click('button:has-text("Back")');
    
    // Should be on step 1 with data preserved
    await expect(page.locator('[name="full_name"]')).toHaveValue('E2E Test User');
    
    // Edit data
    await page.fill('[name="full_name"]', 'Updated User');
    await page.click('button:has-text("Next")');
    
    // Complete flow
    // ...
    
    // Verify updated data saved
    const profile = await page.evaluate(() => {
      return JSON.parse(localStorage.getItem('pathwise-profile'));
    });
    expect(profile.full_name).toBe('Updated User');
  });

  test('Profile persists across page refreshes', async ({ page }) => {
    await page.goto('/profile-setup');
    
    // Fill step 1
    await page.fill('[name="full_name"]', 'Persistent User');
    await page.selectOption('[name="grade"]', '12th');
    await page.click('button:has-text("Next")');
    
    // Fill step 2
    await page.fill('[name="gpa"]', '3.9');
    
    // Refresh page
    await page.reload();
    
    // Should be on step 2 with data preserved
    await expect(page.locator('text=Step 2 of 3')).toBeVisible();
    await expect(page.locator('[name="gpa"]')).toHaveValue('3.9');
    
    // Can go back and see step 1 data
    await page.click('button:has-text("Back")');
    await expect(page.locator('[name="full_name"]')).toHaveValue('Persistent User');
  });
});
```

---

## 2.4 Accessibility Test Specifications

### Test Suite 7: WCAG 2.1 AA Compliance

**Test File:** `ProfileSetupPage.a11y.test.jsx`

```javascript
import { axe, toHaveNoViolations } from 'jest-axe';
expect.extend(toHaveNoViolations);

describe('ProfileSetupPage - Accessibility', () => {
  test('should have no accessibility violations on step 1', async () => {
    const { container } = render(<ProfileSetupPage />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  test('should have proper form labels', () => {
    const { getByLabelText } = render(<ProfileSetupPage />);
    
    expect(getByLabelText(/full name/i)).toBeInTheDocument();
    expect(getByLabelText(/grade/i)).toBeInTheDocument();
    expect(getByLabelText(/gpa/i)).toBeInTheDocument();
  });

  test('should have keyboard navigation support', () => {
    const { getByRole } = render(<ProfileSetupPage />);
    
    const nextButton = getByRole('button', { name: /next/i });
    nextButton.focus();
    
    expect(nextButton).toHaveFocus();
    
    // Tab through form fields
    userEvent.tab();
    // Verify focus moves to next input
  });

  test('should announce errors to screen readers', () => {
    const { getByRole, getByLabelText } = render(<ProfileSetupPage />);
    
    const nameInput = getByLabelText(/full name/i);
    fireEvent.change(nameInput, { target: { value: '' } });
    fireEvent.blur(nameInput);
    
    // Error should have aria-live="polite"
    const error = getByText(/name is required/i);
    expect(error).toHaveAttribute('role', 'alert');
  });
});
```

---

# PART 3: ARCHITECTURE DESIGN

## 3.1 Component Architecture

### Component Hierarchy

```
<ProfileSetupPage>
  ├── <GuestModeBanner />
  ├── <ProgressIndicator step={currentStep} totalSteps={3} />
  └── <ProfileForm>
      ├── <Step1BasicInfo 
      │     visible={step === 1}
      │     data={formData}
      │     onChange={handleInputChange}
      │     onNext={handleNext}
      │     errors={validationErrors} />
      ├── <Step2Academic 
      │     visible={step === 2}
      │     data={formData}
      │     onChange={handleInputChange}
      │     onNext={handleNext}
      │     onBack={handleBack}
      │     errors={validationErrors} />
      └── <Step3Preferences 
            visible={step === 3}
            data={formData}
            onChange={handleInputChange}
            onSubmit={handleSubmit}
            onBack={handleBack}
            loading={submitting}
            errors={validationErrors} />
```

### State Management

```javascript
// ProfileSetupPage.jsx
const [currentStep, setCurrentStep] = useState(1);
const [formData, setFormData] = useState({
  // Step 1: Basic Info
  full_name: '',
  grade: '',
  graduation_year: new Date().getFullYear() + 4,
  high_school: '',
  homeState: '',
  careerPath: '',
  major: [],

  // Step 2: Academic
  gpa: null,
  testType: '', // 'SAT' | 'ACT' | 'Neither'
  satScore: null,
  actScore: null,

  // Step 3: Preferences
  budget: 50000,
  preferredSize: '',
  locationPreferences: [],
  firstGeneration: false
});
const [validationErrors, setValidationErrors] = useState({});
const [submitting, setSubmitting] = useState(false);
```

### Data Flow

```
User Input → handleInputChange() → setFormData() → localStorage auto-save
                                                   ↓
                                            Validation on blur
                                                   ↓
Next/Submit → validateStep() → handleNext/handleSubmit() → StorageHelper.save()
                                                            ↓
                                                       Navigate to /results
                                                            ↓
                                                  ResultsPage loads profile
                                                            ↓
                                                     Matching algorithm runs
```

---

## 3.2 Interface Definitions

### ProfileFormData Interface

```typescript
// types/ProfileForm.types.ts

export interface ProfileFormData {
  // Step 1: Basic Info
  full_name: string;
  grade: string; // '9th' | '10th' | '11th' | '12th'
  graduation_year: number;
  high_school: string;
  homeState: string; // 2-letter state code
  careerPath: CareerPath;
  major: string[]; // Multiple selection allowed

  // Step 2: Academic
  gpa: number | null; // 0.0-4.0
  testType: TestType; // 'SAT' | 'ACT' | 'Neither'
  satScore: number | null; // 400-1600
  actScore: number | null; // 1-36

  // Step 3: Preferences
  budget: number; // Annual budget $0-$100,000
  preferredSize: CampusSize; // 'small' | 'medium' | 'large'
  locationPreferences: string[]; // Array of regions
  firstGeneration: boolean;
}

export type CareerPath = 
  | 'pre-med'
  | 'pre-law'
  | 'engineering'
  | 'business'
  | 'liberal-arts'
  | 'undecided';

export type TestType = 'SAT' | 'ACT' | 'Neither';

export type CampusSize = 'small' | 'medium' | 'large';

export interface ValidationErrors {
  [key: string]: string;
}

export interface StepProps {
  visible: boolean;
  data: ProfileFormData;
  onChange: (field: keyof ProfileFormData, value: any) => void;
  onNext?: () => void;
  onBack?: () => void;
  onSubmit?: () => void;
  errors: ValidationErrors;
  loading?: boolean;
}
```

### Validation Rules

```typescript
// utils/validation.ts

export interface ValidationRule {
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: any) => boolean;
  message: string;
}

export const PROFILE_VALIDATION_RULES: Record<keyof ProfileFormData, ValidationRule[]> = {
  full_name: [
    { required: true, message: 'Name is required' },
    { min: 2, message: 'Name must be at least 2 characters' }
  ],
  grade: [
    { required: true, message: 'Grade is required' }
  ],
  homeState: [
    { required: true, message: 'Home state is required' }
  ],
  careerPath: [
    { required: true, message: 'Career path is required' }
  ],
  major: [
    { required: true, custom: (val) => val.length > 0, message: 'Select at least one major' }
  ],
  gpa: [
    { required: true, message: 'GPA is required' },
    { min: 0.0, max: 4.0, message: 'GPA must be between 0.0 and 4.0' }
  ],
  testType: [
    { required: true, message: 'Test type is required' }
  ],
  satScore: [
    // Conditionally required if testType === 'SAT'
    { min: 400, max: 1600, message: 'SAT score must be between 400 and 1600' }
  ],
  actScore: [
    // Conditionally required if testType === 'ACT'
    { min: 1, max: 36, message: 'ACT score must be between 1 and 36' }
  ],
  budget: [
    { required: true, message: 'Budget is required' },
    { min: 0, max: 100000, message: 'Budget must be between $0 and $100,000' }
  ],
  preferredSize: [
    { required: true, message: 'School size preference is required' }
  ],
  locationPreferences: [
    { required: true, custom: (val) => val.length > 0, message: 'Select at least one location' }
  ]
};
```

---

## 3.3 Module Structure

```
src/
├── pages/
│   ├── ProfileSetupPage.jsx                 # Main wizard container
│   └── ProfileSetupPage.test.jsx
│
├── components/
│   ├── profile/
│   │   ├── ProfileForm.jsx                  # Form wrapper
│   │   ├── Step1BasicInfo.jsx               # Step 1 component
│   │   ├── Step2Academic.jsx                # Step 2 component
│   │   ├── Step3Preferences.jsx             # Step 3 component
│   │   ├── ProgressIndicator.jsx            # Progress bar
│   │   └── __tests__/
│   │       ├── Step1BasicInfo.test.jsx
│   │       ├── Step2Academic.test.jsx
│   │       └── Step3Preferences.test.jsx
│   │
│   └── ui/
│       └── GuestModeBanner.jsx              # Existing banner
│
├── types/
│   └── ProfileForm.types.ts                 # TypeScript interfaces
│
├── utils/
│   ├── storage.js                           # Existing storage helper
│   ├── storage.test.js
│   ├── validation.js                        # New validation utilities
│   ├── validation.test.js
│   └── constants/
│       ├── majors.js                        # Major categories
│       ├── states.js                        # US states list
│       └── regions.js                       # Geographic regions
│
├── hooks/
│   ├── useProfileForm.js                    # Form state management hook
│   ├── useProfileForm.test.js
│   ├── useFormValidation.js                 # Validation hook
│   └── useFormValidation.test.js
│
└── services/
    └── matching/
        └── types/
            └── MatchingAlgorithm.types.ts   # Existing StudentProfile interface
```

---

# PART 4: IMPLEMENTATION ROADMAP

## 4.1 Phase 1: Foundation & Testing Infrastructure (Day 1)

### Tasks (6 hours)

**4.1.1 Setup Test Environment (1 hour)**
- [ ] Install testing dependencies (@testing-library/react, jest-axe, etc.)
- [ ] Configure Jest for React components
- [ ] Setup test coverage reporting (>80% target)
- [ ] Create test utilities (render helpers, mock data)

**4.1.2 Create Type Definitions (1 hour)**
- [ ] Write ProfileForm.types.ts (interfaces from section 3.2)
- [ ] Write validation.ts (validation rules and functions)
- [ ] Write constants/majors.js (career paths + major mappings)
- [ ] Write constants/states.js (US states dropdown data)
- [ ] Write constants/regions.js (geographic regions)

**4.1.3 Write StorageHelper Tests (2 hours - TDD)**
- [ ] Write failing tests for enhanced save/load with schema validation
- [ ] Write failing tests for data compression (if >10KB)
- [ ] Write failing tests for migration from old schema to new
- [ ] Implement features to pass tests
- [ ] Verify 100% coverage

**4.1.4 Write Validation Utility Tests (2 hours - TDD)**
- [ ] Write failing tests for validateField()
- [ ] Write failing tests for validateStep()
- [ ] Write failing tests for validateForm()
- [ ] Write failing tests for conditional validation (SAT/ACT)
- [ ] Implement validation.js to pass tests
- [ ] Verify 100% coverage

### Deliverables
- ✅ Test infrastructure ready
- ✅ All type definitions complete
- ✅ StorageHelper enhanced with 100% test coverage
- ✅ Validation utility with 100% test coverage

---

## 4.2 Phase 2: Step Components (Day 2-3)

### Tasks (12 hours)

**4.2.1 Step1BasicInfo Component (4 hours - TDD)**

**TDD Cycle:**
1. Write failing test: "renders all step 1 fields"
2. Write minimal JSX to pass
3. Write failing test: "validates name on blur"
4. Implement name validation
5. Write failing test: "shows major options when career path selected"
6. Implement conditional major rendering
7. Write failing test: "disables Next if validation fails"
8. Implement Next button logic
9. Refactor and verify coverage >90%

**Tests to Write:**
- [ ] Renders all inputs (name, grade, graduation year, high school, home state)
- [ ] Career path selection shows correct majors
- [ ] Major multi-select works correctly
- [ ] Field validation triggers on blur
- [ ] Error messages display correctly
- [ ] Next button disabled when invalid
- [ ] Form data passed via onChange callback

**Implementation:**
- [ ] Create Step1BasicInfo.jsx component
- [ ] Implement career path button grid
- [ ] Implement dynamic major selection based on career path
- [ ] Hook up validation
- [ ] Style with Tailwind (mobile-first)

**4.2.2 Step2Academic Component (4 hours - TDD)**

**TDD Cycle:**
1. Write failing test: "renders GPA slider"
2. Implement GPA input
3. Write failing test: "shows SAT input when SAT selected"
4. Implement conditional test score inputs
5. Write failing test: "validates SAT score range"
6. Implement test score validation
7. Write failing test: "Back button works without validation"
8. Implement navigation buttons
9. Refactor and verify coverage >90%

**Tests to Write:**
- [ ] GPA slider works (0.0-4.0, step 0.1)
- [ ] Test type radio buttons work
- [ ] SAT input shows when SAT selected
- [ ] ACT input shows when ACT selected
- [ ] Neither shows no score inputs
- [ ] Score validation enforces ranges
- [ ] Back button navigates without validation
- [ ] Next button validates before advancing

**Implementation:**
- [ ] Create Step2Academic.jsx component
- [ ] Implement GPA range slider with live preview
- [ ] Implement test type radio group
- [ ] Implement conditional SAT/ACT sliders
- [ ] Hook up validation
- [ ] Style with Tailwind

**4.2.3 Step3Preferences Component (4 hours - TDD)**

**TDD Cycle:**
1. Write failing test: "renders budget slider"
2. Implement budget input
3. Write failing test: "school size radio works"
4. Implement school size selection
5. Write failing test: "location checkboxes work"
6. Implement location multi-select
7. Write failing test: "Submit calls onSubmit with complete data"
8. Implement submit logic
9. Refactor and verify coverage >90%

**Tests to Write:**
- [ ] Budget slider works ($0-$100K)
- [ ] School size radio buttons work
- [ ] Location checkboxes allow multiple selection
- [ ] First generation checkbox works
- [ ] Back button works
- [ ] Submit button validates before submitting
- [ ] Submit button shows loading state
- [ ] Calls onSubmit with complete profile data

**Implementation:**
- [ ] Create Step3Preferences.jsx component
- [ ] Implement budget range slider with $ formatting
- [ ] Implement school size radio group
- [ ] Implement location checkbox grid
- [ ] Implement first generation toggle
- [ ] Hook up validation
- [ ] Implement submit with loading state
- [ ] Style with Tailwind

### Deliverables
- ✅ Step1BasicInfo component with >90% test coverage
- ✅ Step2Academic component with >90% test coverage
- ✅ Step3Preferences component with >90% test coverage
- ✅ All components responsive (mobile + desktop)
- ✅ All components accessible (WCAG 2.1 AA)

---

## 4.3 Phase 3: Form Container & Integration (Day 4)

### Tasks (8 hours)

**4.3.1 ProfileSetupPage Container (4 hours - TDD)**

**TDD Cycle:**
1. Write failing test: "starts at step 1"
2. Implement step state
3. Write failing test: "advances to step 2 when step 1 valid"
4. Implement step navigation logic
5. Write failing test: "saves to localStorage on each step"
6. Implement auto-save
7. Write failing test: "loads existing data on mount"
8. Implement data recovery
9. Write failing test: "navigates to /results on final submit"
10. Implement submit + navigation
11. Refactor and verify coverage >90%

**Tests to Write (from Section 2.1):**
- [ ] Step navigation tests (forward/back)
- [ ] Validation prevents invalid advancement
- [ ] Form data persists to localStorage
- [ ] Existing data loads on mount
- [ ] Step recovery after refresh
- [ ] Final submit navigates to /results
- [ ] Guest mode saves to localStorage
- [ ] Authenticated mode saves to database
- [ ] Database failure falls back to localStorage

**Implementation:**
- [ ] Create ProfileSetupPage.jsx main container
- [ ] Implement step state management
- [ ] Implement handleInputChange with auto-save
- [ ] Implement handleNext with validation
- [ ] Implement handleBack (no validation)
- [ ] Implement handleSubmit (final validation + save)
- [ ] Integrate with StorageHelper
- [ ] Integrate with AuthContext
- [ ] Add progress indicator
- [ ] Add GuestModeBanner

**4.3.2 Integration Testing (2 hours)**

**Tests to Write (from Section 2.2):**
- [ ] Complete flow test (fill all 3 steps, verify navigation)
- [ ] Data persistence test (refresh mid-flow, verify recovery)
- [ ] Validation integration test (skip validation, verify blocked)
- [ ] Guest mode end-to-end test
- [ ] Authenticated mode end-to-end test

**4.3.3 Accessibility Audit (2 hours)**

**Tests to Write (from Section 2.4):**
- [ ] Run axe on each step
- [ ] Keyboard navigation test
- [ ] Screen reader announcement test
- [ ] Focus management test
- [ ] Color contrast check
- [ ] Fix all violations

### Deliverables
- ✅ ProfileSetupPage container with >90% test coverage
- ✅ All integration tests passing
- ✅ Zero accessibility violations (axe)
- ✅ Keyboard navigation fully functional
- ✅ Screen reader friendly

---

## 4.4 Phase 4: Matching Algorithm Integration (Day 5)

### Tasks (8 hours)

**4.4.1 Remove Hardcoded Defaults (1 hour - TDD)**

**Test First:**
```javascript
test('should use real profile data from localStorage', () => {
  localStorage.setItem('pathwise-profile', JSON.stringify({
    gpa: 2.8,
    satScore: 950,
    budget: 15000,
    homeState: 'FL',
    major: ['Biology']
  }));
  
  const profile = getUserProfile();
  
  expect(profile.gpa).toBe(2.8); // NOT 3.5 (hardcoded)
  expect(profile.satScore).toBe(950); // NOT 1200 (hardcoded)
  expect(profile.homeState).toBe('FL'); // NOT 'CA' (hardcoded)
});
```

**Implementation:**
- [ ] Remove hardcoded defaults from ResultsPage.jsx (lines 137-147)
- [ ] Use real profile data from localStorage/database
- [ ] Handle missing optional fields (use null, not defaults)

**4.4.2 Re-Enable Matching Algorithm (3 hours - TDD)**

**Test First:**
```javascript
test('should calculate admission probability from real stats', () => {
  const profile = { gpa: 3.9, satScore: 1500 };
  const school = { avgGPA: 3.7, avgSAT: 1400 };
  
  const probability = calculateAdmissionProbability(profile, school);
  
  expect(probability).toBeGreaterThan(70); // High probability
});

test('should classify schools correctly', () => {
  const profile = { gpa: 3.2, satScore: 1100 };
  const highSchool = { avgGPA: 3.8, avgSAT: 1450 };
  const medSchool = { avgGPA: 3.2, avgSAT: 1100 };
  const lowSchool = { avgGPA: 2.8, avgSAT: 950 };
  
  expect(classifySchool(profile, highSchool)).toBe('reach');
  expect(classifySchool(profile, medSchool)).toBe('match');
  expect(classifySchool(profile, lowSchool)).toBe('safety');
});
```

**Implementation:**
- [ ] Remove temporary shuffle code (ResultsPage.jsx lines 165-208)
- [ ] Restore calculateMatchScore import
- [ ] Restore classifySchool import
- [ ] Implement admission probability calculation
- [ ] Implement school classification logic
- [ ] Add budget filtering
- [ ] Add in-state preference boost
- [ ] Add school size matching
- [ ] Add location filtering

**4.4.3 Matching Algorithm Tests (2 hours)**

**Tests to Write:**
- [ ] Academic fit scoring (GPA + SAT match)
- [ ] Financial fit scoring (budget + in-state)
- [ ] Program fit scoring (major matching)
- [ ] Campus fit scoring (size + location)
- [ ] End-to-end matching with real profile

**4.4.4 Results Page Integration Tests (2 hours)**

**Tests to Write (from Section 2.2):**
- [ ] Profile loads correctly for guest users
- [ ] Matching algorithm receives real profile data
- [ ] Schools categorized correctly (reach/match/safety)
- [ ] Budget filtering works
- [ ] In-state schools prioritized
- [ ] Location preferences applied
- [ ] No hardcoded defaults used

### Deliverables
- ✅ Hardcoded defaults removed
- ✅ Real matching algorithm functional
- ✅ All matching tests passing (>90% coverage)
- ✅ ResultsPage integration tests passing
- ✅ Personalized results for each profile

---

## 4.5 Phase 5: End-to-End Validation (Day 6)

### Tasks (8 hours)

**4.5.1 E2E Test Suite (4 hours)**

**Tests to Write (from Section 2.3):**
- [ ] Complete user journey (profile → results → add school)
- [ ] Profile persistence across refresh
- [ ] Back/forward navigation maintains state
- [ ] Different profiles get different results
- [ ] Guest mode full flow
- [ ] Authenticated mode full flow

**Tools:**
- Playwright or Cypress for browser automation
- Run on Chrome, Firefox, Safari
- Test mobile and desktop viewports

**4.5.2 Manual QA Testing (2 hours)**

**Test Scenarios:**
- [ ] Complete profile with minimum valid data
- [ ] Complete profile with maximum values (4.0 GPA, 1600 SAT, $100K budget)
- [ ] Skip optional fields (verify defaults)
- [ ] Refresh mid-way through form (verify recovery)
- [ ] Try invalid inputs (verify error messages)
- [ ] Use only keyboard (verify accessibility)
- [ ] Use screen reader (verify announcements)
- [ ] Test on mobile device (verify touch UX)

**4.5.3 Performance Testing (1 hour)**

**Metrics to Measure:**
- [ ] ProfileSetupPage initial render: <500ms
- [ ] Step transition: <200ms
- [ ] localStorage save: <100ms
- [ ] Database save: <2s
- [ ] ResultsPage with profile load: <3s
- [ ] Matching algorithm execution: <1s

**Tools:**
- Chrome DevTools Performance tab
- Lighthouse audit
- React DevTools Profiler

**4.5.4 Bug Fixes & Polish (1 hour)**

- [ ] Fix any bugs found in manual testing
- [ ] Fix any performance issues
- [ ] Polish UI animations/transitions
- [ ] Add loading states where needed
- [ ] Final accessibility pass

### Deliverables
- ✅ Complete E2E test suite passing
- ✅ Manual QA checklist 100% complete
- ✅ Performance metrics meet targets
- ✅ All bugs fixed
- ✅ Production-ready code

---

# PART 5: VALIDATION CRITERIA

## 5.1 Functional Validation

### Must Pass (Blocking)

- [ ] ✅ All unit tests passing (>90% coverage per component)
- [ ] ✅ All integration tests passing
- [ ] ✅ All E2E tests passing
- [ ] ✅ Profile form collects 12+ fields
- [ ] ✅ Profile data persists to localStorage (guest mode)
- [ ] ✅ Profile data persists to database (authenticated mode)
- [ ] ✅ Matching algorithm uses real profile data (no hardcoded defaults)
- [ ] ✅ Different profiles produce different results
- [ ] ✅ Budget filtering works
- [ ] ✅ In-state preference works
- [ ] ✅ School size matching works
- [ ] ✅ Location filtering works

### Should Pass (High Priority)

- [ ] ⚠️ Form completion time <10 minutes (measured in user testing)
- [ ] ⚠️ Profile recovery after refresh works
- [ ] ⚠️ Validation messages are clear and helpful
- [ ] ⚠️ Mobile UX smooth (tested on real devices)
- [ ] ⚠️ Accessibility audit passes (zero critical issues)

---

## 5.2 Non-Functional Validation

### Performance

- [ ] ✅ ProfileSetupPage renders in <500ms
- [ ] ✅ Step transitions in <200ms
- [ ] ✅ localStorage operations in <100ms
- [ ] ✅ Database operations in <2s
- [ ] ✅ Matching algorithm executes in <1s
- [ ] ✅ Lighthouse score >90 (performance)

### Reliability

- [ ] ✅ Zero data loss on navigation (tested with refresh/back button)
- [ ] ✅ Graceful degradation if localStorage full
- [ ] ✅ Database failure falls back to localStorage
- [ ] ✅ Form state always recoverable

### Usability

- [ ] ✅ Mobile tap targets >44px
- [ ] ✅ Error messages clear and actionable
- [ ] ✅ Visual feedback on all interactions
- [ ] ✅ Progress indicator accurate
- [ ] ✅ No confusing UI states

### Accessibility

- [ ] ✅ Zero axe violations (critical/serious)
- [ ] ✅ Keyboard navigation fully functional
- [ ] ✅ Screen reader announcements correct
- [ ] ✅ Color contrast >4.5:1 (WCAG AA)
- [ ] ✅ Focus indicators visible

---

## 5.3 Test Coverage Requirements

### Per-Component Coverage

- **Minimum:** 80% line coverage
- **Target:** 90% line coverage
- **Stretch:** 95% line coverage

### Coverage by Type

- Unit tests: 90%+ coverage of utility functions
- Integration tests: 80%+ coverage of component interactions
- E2E tests: 100% coverage of critical user journeys

### Excluded from Coverage

- Third-party code (node_modules)
- Configuration files
- Type definitions (*.types.ts)
- Mock data files

---

## 5.4 Acceptance Criteria

### User Stories

**US-1: As a guest user, I want to complete my profile in <10 minutes**
- Acceptance: User can fill all 3 steps and see results in <10 min
- Measured via: E2E test + manual timing

**US-2: As a student, I want accurate school recommendations**
- Acceptance: 
  - Profile with GPA 4.0, SAT 1500 shows reach schools (Ivy League)
  - Profile with GPA 3.0, SAT 1100 shows match/safety schools
  - No two profiles get identical results
- Measured via: Integration tests with test profiles

**US-3: As a guest user, I don't want to lose my data**
- Acceptance: Data persists across page refreshes, back button, and navigation
- Measured via: E2E persistence tests

**US-4: As a low-income student, I want affordable schools**
- Acceptance: Budget filter excludes schools above budget
- Measured via: Matching algorithm test with low budget

**US-5: As a screen reader user, I want to complete the form**
- Acceptance: Zero blocking accessibility issues, form completable with screen reader
- Measured via: Manual testing with NVDA/VoiceOver

---

## 5.5 Regression Testing

### Before Merge to Main

- [ ] Run full test suite
- [ ] Run E2E tests on 3 browsers (Chrome, Firefox, Safari)
- [ ] Run accessibility audit
- [ ] Run performance benchmark
- [ ] Manual smoke test on mobile device
- [ ] Verify no console errors/warnings

### Regression Test Cases

1. **Profile Setup Flow**
   - Complete 3-step form
   - Verify data in localStorage
   - Navigate to results
   - Verify personalized results shown

2. **Matching Algorithm**
   - Create 3 test profiles (low/medium/high stats)
   - Verify each gets different results
   - Verify categories correct (reach/match/safety)
   - Verify budget filtering applied

3. **Guest Mode CRUD**
   - Complete profile
   - Add school to applications (ResultsPage)
   - View applications (ApplicationsPage)
   - Update application status
   - Verify all persisted to localStorage

4. **Authenticated Mode**
   - Login as real user
   - Complete profile
   - Verify saved to database
   - Verify profile loaded from database on return

---

# EXECUTION CHECKLIST

## Pre-Implementation

- [ ] Read this entire document
- [ ] Understand all test specifications
- [ ] Review architecture design
- [ ] Set up development environment
- [ ] Install all dependencies
- [ ] Configure Jest + testing-library

## During Implementation

- [ ] **ALWAYS write tests first (TDD)**
- [ ] Run tests after every change
- [ ] Commit after each passing test
- [ ] Keep test coverage >90%
- [ ] Document any deviations from plan
- [ ] Update this document if requirements change

## Post-Implementation

- [ ] Run full test suite (must be 100% passing)
- [ ] Run E2E tests on 3 browsers
- [ ] Run accessibility audit (must be zero violations)
- [ ] Run performance benchmark (must meet targets)
- [ ] Manual QA on mobile device
- [ ] Code review
- [ ] Merge to main
- [ ] Deploy to staging
- [ ] Verify in production

---

# CONCLUSION

This TDD-driven plan ensures:

1. **Quality:** 100% test coverage before deployment
2. **Reliability:** Every feature validated by tests
3. **Maintainability:** Tests serve as documentation
4. **Confidence:** No regressions, no guesswork
5. **Speed:** Clear roadmap = faster execution

**Total Estimated Time:** 6 days (48 hours)

**Success Metrics:**
- 100% tests passing
- >90% code coverage
- Zero critical bugs
- 80-90% match accuracy
- <10 minute profile completion time

---

**Next Action:** Begin Phase 1 (Foundation & Testing Infrastructure)

