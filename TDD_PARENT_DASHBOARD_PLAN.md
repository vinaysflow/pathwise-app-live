# TDD Plan: Parent Dashboard Restoration

**Date**: 2025-12-12
**Branch**: feature/backend-migration
**Objective**: Restore parent dashboard from index.html.backup (Nov 2, 2024) using Test-Driven Development

---

## Executive Summary

Parent portal was fully implemented in index.html.backup (Nov 2, 2024) but was NOT ported to the current React application. This plan follows strict TDD methodology: write failing tests first, then implement features to make tests pass.

**Estimated Effort**: 3-4 days (vs 1-2 weeks for new build)
**Risk Level**: 🟢 LOW (restoring existing code, not building from scratch)

---

## Architecture Overview

### What Exists in Backup (index.html.backup:10922-11189)

**1. Role Selection UI** (lines 10922-10996):
```javascript
renderRoleSelector() {
  // Three cards: Student (🎓), Parent (👨‍👩‍👧‍👦), Counselor (👩‍🏫)
  // onClick: handleRoleSelect('student' | 'parent' | 'counselor')
}
```

**2. Parent Portal Dashboard** (lines 10998-11189):
```javascript
renderParentPortal() {
  return (
    // Header: "Track your child's college planning progress"

    // Row 1: Three overview cards
    // - Academic Profile (GPA, SAT/ACT, intended major)
    // - Application Progress (schools matched, applications started, scholarships found)
    // - Financial Planning (budget range, home state, family income)

    // Row 2: Matched Schools (reuses matchedSchools data)
    // Shows top 6 schools with classification badges

    // Row 3: Scholarship Opportunities (reuses scholarshipMatches data)
    // Shows top 5 scholarships with Alpha disclaimer

    // Row 4: Application Dashboard (reuses applications array)
    // Shows all applications with status tracking

    // Row 5: Financial Planning Tools
  );
}
```

### What Exists in Current React App

**AuthContext** (`src/contexts/AuthContext.jsx:30`):
```javascript
const [userRole, setUserRole] = useState(null); // 'student' | 'parent' | 'counselor'
```

**Role Management** (`src/contexts/AuthContext.jsx:293-296`):
```javascript
const setRole = useCallback((role) => {
  setUserRole(role);
  localStorage.setItem('userRole', role);
}, []);
```

### What's Missing (Implementation Gap)

1. ❌ Parent dashboard page component (`ParentDashboardPage.jsx`)
2. ❌ Role selection UI in current React app
3. ❌ `/parent-dashboard` route in `App.jsx`
4. ❌ Parent-specific navigation/layout
5. ❌ FERPA-compliant data access patterns

---

## Phase 1: RED (Write Failing Tests)

### 1.1 Unit Tests for Parent Dashboard Component

**File**: `src/pages/__tests__/ParentDashboardPage.test.jsx`

```javascript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ParentDashboardPage from '../ParentDashboardPage';
import { AuthProvider } from '../../contexts/AuthContext';

// Mock data
const mockProfile = {
  gpa: 3.8,
  satScore: 1400,
  actScore: null,
  actualMajor: ['Computer Science', 'Engineering'],
  budget: '$20K-$50K/year',
  homeState: 'CA',
  familyIncome: '$75,000-$100,000'
};

const mockMatchedSchools = {
  preferred: [
    { name: 'UC Berkeley', classification: { label: 'Match', color: 'bg-green-500' }, admissionProbability: 65, tuitionInState: 14000 },
    { name: 'UCLA', classification: { label: 'Reach', color: 'bg-yellow-500' }, admissionProbability: 35, tuitionInState: 13000 }
  ],
  safety: [],
  match: [],
  reach: []
};

const mockScholarshipMatches = [
  { name: 'Cal Grant', amount: 12000, matchScore: 85, deadline: '2025-03-02', effort: 'low_effort' },
  { name: 'Pell Grant', amount: 7000, matchScore: 90, deadline: '2025-06-30', effort: 'medium_effort' }
];

const mockApplications = [
  { name: 'UC Berkeley', schoolData: { ti: 14000, stc: 'CA' } },
  { name: 'UCLA', schoolData: { ti: 13000, stc: 'CA' } }
];

describe('ParentDashboardPage - TDD Red Phase', () => {
  beforeEach(() => {
    // Set up localStorage with student profile data
    localStorage.setItem('pathwise-profile', JSON.stringify(mockProfile));
    localStorage.setItem('matchedSchools', JSON.stringify(mockMatchedSchools));
    localStorage.setItem('scholarshipMatches', JSON.stringify(mockScholarshipMatches));
    localStorage.setItem('applications', JSON.stringify(mockApplications));
  });

  it('should render parent portal header', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ParentDashboardPage />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Parent Portal')).toBeInTheDocument();
    expect(screen.getByText("Track your child's college planning progress")).toBeInTheDocument();
  });

  it('should display Academic Profile card with student data', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ParentDashboardPage />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Academic Profile')).toBeInTheDocument();
    expect(screen.getByText('3.8')).toBeInTheDocument(); // GPA
    expect(screen.getByText('1400')).toBeInTheDocument(); // SAT Score
    expect(screen.getByText(/Computer Science/)).toBeInTheDocument();
  });

  it('should display Application Progress card with counts', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ParentDashboardPage />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Application Progress')).toBeInTheDocument();
    expect(screen.getByText('Schools Matched')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument(); // 2 schools matched
    expect(screen.getByText('Applications Started')).toBeInTheDocument();
    expect(screen.getByText('2/12')).toBeInTheDocument();
  });

  it('should display Financial Planning card', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ParentDashboardPage />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Financial Planning')).toBeInTheDocument();
    expect(screen.getByText('Budget Range')).toBeInTheDocument();
    expect(screen.getByText('$20K-$50K/year')).toBeInTheDocument();
    expect(screen.getByText('CA')).toBeInTheDocument();
  });

  it('should display matched schools section', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ParentDashboardPage />
        </AuthProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('🎯 Matched Schools')).toBeInTheDocument();
      expect(screen.getByText('UC Berkeley')).toBeInTheDocument();
      expect(screen.getByText('UCLA')).toBeInTheDocument();
    });
  });

  it('should display scholarship opportunities section', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ParentDashboardPage />
        </AuthProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('💰 Scholarship Opportunities')).toBeInTheDocument();
      expect(screen.getByText('Cal Grant')).toBeInTheDocument();
      expect(screen.getByText('$12,000')).toBeInTheDocument();
    });
  });

  it('should display application dashboard section', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ParentDashboardPage />
        </AuthProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('📋 Application Dashboard')).toBeInTheDocument();
      expect(screen.getByText('In Progress')).toBeInTheDocument();
    });
  });

  it('should handle missing profile data gracefully', () => {
    localStorage.removeItem('pathwise-profile');

    render(
      <BrowserRouter>
        <AuthProvider>
          <ParentDashboardPage />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Not provided')).toBeInTheDocument();
  });
});
```

**Expected Result**: ❌ All tests should FAIL (component doesn't exist yet)

---

### 1.2 E2E Tests for Parent Dashboard Flow

**File**: `e2e/parent-dashboard.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test.describe('Parent Dashboard - E2E Flow (TDD Red Phase)', () => {
  test.beforeEach(async ({ page }) => {
    // Set up guest user with student profile
    await page.goto('http://localhost:5173');

    // Fill quick profile as student
    await page.click('text=Get Started');
    await page.selectOption('select', { label: '11th Grade' });
    await page.selectOption('select[name="state"]', 'CA');
    await page.click('button:has-text("3.5-3.9")');
    await page.click('button:has-text("1400+ SAT")');
    await page.click('button:has-text("$20K-$50K")');
    await page.click('button:has-text("Technology")');
    await page.click('button:has-text("Find My Perfect Colleges")');

    // Wait for results
    await page.waitForURL(/\/results/);
  });

  test('should navigate to parent dashboard from main nav', async ({ page }) => {
    // Click parent dashboard link in nav
    await page.click('text=Parent Dashboard');

    // Should navigate to /parent-dashboard
    await expect(page).toHaveURL(/\/parent-dashboard/);

    // Should see parent portal header
    await expect(page.locator('h1:has-text("Parent Portal")')).toBeVisible();
  });

  test('should display all dashboard sections', async ({ page }) => {
    await page.goto('http://localhost:5173/parent-dashboard');

    // Wait for page load
    await page.waitForLoadState('networkidle');

    // Check for all main sections
    await expect(page.locator('text=Academic Profile')).toBeVisible();
    await expect(page.locator('text=Application Progress')).toBeVisible();
    await expect(page.locator('text=Financial Planning')).toBeVisible();
    await expect(page.locator('text=🎯 Matched Schools')).toBeVisible();
    await expect(page.locator('text=💰 Scholarship Opportunities')).toBeVisible();
  });

  test('should show student data from localStorage', async ({ page }) => {
    await page.goto('http://localhost:5173/parent-dashboard');

    // Check if student GPA is displayed
    await expect(page.locator('text=3.5-3.9')).toBeVisible();

    // Check if SAT score range is displayed
    await expect(page.locator('text=1400+')).toBeVisible();

    // Check if budget is displayed
    await expect(page.locator('text=$20K-$50K')).toBeVisible();
  });

  test('should display matched schools count', async ({ page }) => {
    await page.goto('http://localhost:5173/parent-dashboard');

    // Wait for schools to load
    await page.waitForSelector('text=Schools Matched');

    // Count should be > 0
    const schoolCount = await page.locator('[data-testid="schools-matched-count"]').textContent();
    expect(parseInt(schoolCount || '0')).toBeGreaterThan(0);
  });

  test('should allow navigation back to student view', async ({ page }) => {
    await page.goto('http://localhost:5173/parent-dashboard');

    // Click "Switch to Student View" button
    await page.click('text=Switch to Student View');

    // Should navigate back to results
    await expect(page).toHaveURL(/\/results/);
  });

  test('should persist parent role in localStorage', async ({ page }) => {
    await page.goto('http://localhost:5173/parent-dashboard');

    // Check localStorage
    const userRole = await page.evaluate(() => localStorage.getItem('userRole'));
    expect(userRole).toBe('parent');
  });
});
```

**Expected Result**: ❌ All tests should FAIL (route doesn't exist yet)

---

### 1.3 Integration Tests for Role Selection

**File**: `src/components/__tests__/RoleSelector.test.jsx`

```javascript
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import RoleSelector from '../RoleSelector';
import { AuthProvider } from '../../contexts/AuthContext';

describe('RoleSelector - TDD Red Phase', () => {
  it('should render three role cards', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <RoleSelector />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Student')).toBeInTheDocument();
    expect(screen.getByText('Parent')).toBeInTheDocument();
    expect(screen.getByText('Counselor')).toBeInTheDocument();
  });

  it('should call handleRoleSelect with "parent" when parent card clicked', () => {
    const handleRoleSelect = vi.fn();

    render(
      <BrowserRouter>
        <AuthProvider>
          <RoleSelector onRoleSelect={handleRoleSelect} />
        </AuthProvider>
      </BrowserRouter>
    );

    fireEvent.click(screen.getByText('Parent'));

    expect(handleRoleSelect).toHaveBeenCalledWith('parent');
  });

  it('should navigate to /parent-dashboard when parent selected', async () => {
    const mockNavigate = vi.fn();
    vi.mock('react-router-dom', () => ({
      ...vi.importActual('react-router-dom'),
      useNavigate: () => mockNavigate
    }));

    render(
      <BrowserRouter>
        <AuthProvider>
          <RoleSelector />
        </AuthProvider>
      </BrowserRouter>
    );

    fireEvent.click(screen.getByText('Parent'));

    expect(mockNavigate).toHaveBeenCalledWith('/parent-dashboard');
  });

  it('should display parent role description', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <RoleSelector />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText(/Support your child's college planning/)).toBeInTheDocument();
  });
});
```

**Expected Result**: ❌ All tests should FAIL (component doesn't exist yet)

---

## Phase 2: GREEN (Implement to Pass Tests)

### 2.1 Create Parent Dashboard Page Component

**File**: `src/pages/ParentDashboardPage.jsx`

```javascript
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

/**
 * Parent Dashboard Page
 *
 * Displays overview of child's college planning progress including:
 * - Academic profile (GPA, test scores, intended major)
 * - Application progress (matched schools, applications started, scholarships)
 * - Financial planning (budget, home state, family income)
 * - Matched schools list
 * - Scholarship opportunities
 * - Application dashboard
 *
 * Data Source: localStorage (guest mode) or Supabase (authenticated users)
 * FERPA Compliance: Parent must have authorized access (future: OAuth consent flow)
 */
const ParentDashboardPage = () => {
  const { user, userRole } = useAuth();
  const navigate = useNavigate();

  // State for student data
  const [profile, setProfile] = useState(null);
  const [matchedSchools, setMatchedSchools] = useState({ preferred: [], safety: [], match: [], reach: [] });
  const [scholarshipMatches, setScholarshipMatches] = useState([]);
  const [applications, setApplications] = useState([]);

  // Load student data from localStorage on mount
  useEffect(() => {
    const loadStudentData = () => {
      // Load profile
      const storedProfile = localStorage.getItem('pathwise-profile');
      if (storedProfile) {
        try {
          setProfile(JSON.parse(storedProfile));
        } catch (error) {
          console.error('Error parsing profile:', error);
        }
      }

      // Load matched schools
      const storedSchools = localStorage.getItem('matchedSchools');
      if (storedSchools) {
        try {
          setMatchedSchools(JSON.parse(storedSchools));
        } catch (error) {
          console.error('Error parsing matched schools:', error);
        }
      }

      // Load scholarships
      const storedScholarships = localStorage.getItem('scholarshipMatches');
      if (storedScholarships) {
        try {
          setScholarshipMatches(JSON.parse(storedScholarships));
        } catch (error) {
          console.error('Error parsing scholarships:', error);
        }
      }

      // Load applications
      const storedApplications = localStorage.getItem('applications');
      if (storedApplications) {
        try {
          setApplications(JSON.parse(storedApplications));
        } catch (error) {
          console.error('Error parsing applications:', error);
        }
      }
    };

    loadStudentData();
  }, []);

  // Calculate total matched schools count
  const totalMatchedSchools =
    (matchedSchools.preferred?.length || 0) +
    (matchedSchools.possible?.length || 0) +
    (matchedSchools.match?.length || 0) +
    (matchedSchools.reach?.length || 0) +
    (matchedSchools.safety?.length || 0);

  // Combine all schools for display
  const allSchools = [
    ...(matchedSchools.preferred || []),
    ...(matchedSchools.safety || []),
    ...(matchedSchools.match || []),
    ...(matchedSchools.reach || [])
  ].slice(0, 6);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">Parent Portal</h1>
          <p className="text-xl text-white/80">Track your child's college planning progress</p>
        </div>

        {/* Overview Cards Row */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Academic Profile Card */}
          <div className="bg-white/5 rounded-2xl p-6 backdrop-blur-xl border border-white/30">
            <h3 className="text-lg font-semibold text-white mb-4">Academic Profile</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-white">
                <span>GPA</span>
                <span className="font-semibold">{profile?.gpa || profile?.gpa_range || 'Not provided'}</span>
              </div>
              <div className="flex justify-between text-white">
                <span>Test Score</span>
                <span className="font-semibold">
                  {profile?.satScore || profile?.sat_score || profile?.actScore || profile?.act_score || profile?.test_score_range || 'Not provided'}
                </span>
              </div>
              <div className="flex justify-between text-white">
                <span>Intended Major</span>
                <span className="font-semibold">
                  {profile?.actualMajor?.join(', ') || profile?.major_interests?.join(', ') || 'Not selected'}
                </span>
              </div>
            </div>
          </div>

          {/* Application Progress Card */}
          <div className="bg-white/5 rounded-2xl p-6 backdrop-blur-xl border border-white/30">
            <h3 className="text-lg font-semibold text-white mb-4">Application Progress</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-white">
                <span>Schools Matched</span>
                <span
                  className="font-semibold text-blue-400"
                  data-testid="schools-matched-count"
                >
                  {totalMatchedSchools}
                </span>
              </div>
              <div className="flex justify-between text-white">
                <span>Applications Started</span>
                <span className="font-semibold text-green-400">{applications.length}/12</span>
              </div>
              <div className="flex justify-between text-white">
                <span>Scholarships Found</span>
                <span className="font-semibold text-yellow-400">{scholarshipMatches.length}</span>
              </div>
            </div>
          </div>

          {/* Financial Planning Card */}
          <div className="bg-white/5 rounded-2xl p-6 backdrop-blur-xl border border-white/30">
            <h3 className="text-lg font-semibold text-white mb-4">Financial Planning</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-white">
                <span>Budget Range</span>
                <span className="font-semibold">{profile?.budget || 'Not set'}</span>
              </div>
              <div className="flex justify-between text-white">
                <span>Home State</span>
                <span className="font-semibold">{profile?.homeState || profile?.state || 'Not selected'}</span>
              </div>
              <div className="flex justify-between text-white">
                <span>Family Income</span>
                <span className="font-semibold">{profile?.familyIncome || 'Not provided'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Matched Schools Section */}
        {allSchools.length > 0 && (
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-white mb-6">🎯 Matched Schools</h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {allSchools.map((school, index) => (
                <div key={index} className="bg-white/5 rounded-2xl p-6 backdrop-blur-xl border border-white/30">
                  <div className="flex justify-between items-start mb-4">
                    <h4 className="text-lg font-semibold text-white">{school.name}</h4>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${school.classification?.color || 'bg-gray-500'}`}>
                      {school.classification?.label || 'Match'}
                    </span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-white/80">
                      <span>Admission Chance</span>
                      <span className="font-semibold">{Math.round(school.admissionProbability || 0)}%</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>Tuition</span>
                      <span className="font-semibold">
                        {profile?.homeState === school.stateCode ? (
                          <span className="text-green-400">
                            ${(school.tuitionInState || school.tuition || 0).toLocaleString()} (In-State)
                          </span>
                        ) : (
                          <span>
                            ${(school.tuitionOutState || (school.tuition + 20000) || 0).toLocaleString()} (Out-of-State)
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scholarship Opportunities Section */}
        {scholarshipMatches.length > 0 && (
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-white mb-6">💰 Scholarship Opportunities</h3>
            <div className="grid md:grid-cols-2 gap-6">
              {scholarshipMatches.slice(0, 5).map((scholarship, index) => (
                <div key={index} className="bg-white/5 rounded-2xl p-6 backdrop-blur-xl border border-white/30">
                  <div className="flex justify-between items-start mb-4">
                    <h4 className="text-lg font-semibold text-white">{scholarship.name}</h4>
                    <span className="text-2xl font-bold text-green-400">
                      ${scholarship?.amount?.toLocaleString() || 'N/A'}
                    </span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-white/80">
                      <span>Match Score</span>
                      <span className="font-semibold text-blue-400">{scholarship?.matchScore || 0}%</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>Deadline</span>
                      <span className="font-semibold">
                        {scholarship?.deadline ? new Date(scholarship.deadline).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>Effort</span>
                      <span className="font-semibold capitalize">
                        {scholarship?.effort ? scholarship.effort.replace('_', ' ') : 'Unknown'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Application Dashboard Section */}
        {applications.length > 0 && (
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-white mb-6">📋 Application Dashboard</h3>
            <div className="bg-white/5 rounded-2xl p-6 backdrop-blur-xl border border-white/30">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {applications.map((school, index) => (
                  <div key={index} className="bg-white/10 rounded-xl p-4">
                    <h4 className="font-semibold text-white mb-2">{school.name}</h4>
                    <div className="space-y-1 text-sm text-white/80">
                      <div className="flex justify-between">
                        <span>Status</span>
                        <span className="text-yellow-400">In Progress</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tuition</span>
                        <span>
                          {profile?.homeState === school.schoolData?.stc ? (
                            <span className="text-green-400">
                              ${(school.schoolData?.ti || school.schoolData?.t || 0).toLocaleString()}
                            </span>
                          ) : (
                            <span>
                              ${(school.schoolData?.tos || school.schoolData?.t || 0).toLocaleString()}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Switch to Student View Button */}
        <div className="text-center mt-8">
          <button
            onClick={() => navigate('/results')}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-lg border border-white/30 transition-all"
          >
            Switch to Student View
          </button>
        </div>
      </div>
    </div>
  );
};

export default ParentDashboardPage;
```

**Expected Result**: ✅ Unit tests in Phase 1.1 should now PASS

---

### 2.2 Create Role Selector Component

**File**: `src/components/RoleSelector.jsx`

```javascript
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Role Selector Component
 *
 * Displays three role options: Student, Parent, Counselor
 * Sets userRole in AuthContext and navigates to appropriate dashboard
 *
 * Used in:
 * - Landing page (optional)
 * - Settings page (role switching)
 */
const RoleSelector = ({ onRoleSelect }) => {
  const navigate = useNavigate();
  const { setRole } = useAuth();

  const handleRoleSelect = (role) => {
    // Set role in AuthContext (persists to localStorage)
    setRole(role);

    // Call optional callback
    if (onRoleSelect) {
      onRoleSelect(role);
    }

    // Navigate based on role
    if (role === 'student') {
      navigate('/profile-setup');
    } else if (role === 'parent') {
      navigate('/parent-dashboard');
    } else if (role === 'counselor') {
      navigate('/counselor-portal');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-6">
        <h2 className="text-lg md:text-xl font-semibold text-white">Choose Your Role</h2>
      </div>

      <div className="grid md:grid-cols-3 gap-6 md:gap-8">
        {/* Student Card */}
        <div
          className="bg-white/5 rounded-2xl p-8 text-center hover:bg-white/20 transition-all cursor-pointer"
          onClick={() => handleRoleSelect('student')}
        >
          <div className="text-6xl mb-4">🎓</div>
          <h3 className="text-2xl font-bold text-white mb-4">Student</h3>
          <p className="text-white/80">
            Plan your college journey with personalized guidance and tools.
          </p>
        </div>

        {/* Parent Card */}
        <div
          className="bg-white/5 rounded-2xl p-8 text-center hover:bg-white/20 transition-all cursor-pointer"
          onClick={() => handleRoleSelect('parent')}
        >
          <div className="text-6xl mb-4">👨‍👩‍👧‍👦</div>
          <h3 className="text-2xl font-bold text-white mb-4">Parent</h3>
          <p className="text-white/80">
            Support your child's college planning with insights and tracking.
          </p>
        </div>

        {/* Counselor Card */}
        <div
          className="bg-white/5 rounded-2xl p-8 text-center hover:bg-white/20 transition-all cursor-pointer"
          onClick={() => handleRoleSelect('counselor')}
        >
          <div className="text-6xl mb-4">👩‍🏫</div>
          <h3 className="text-2xl font-bold text-white mb-4">Counselor</h3>
          <p className="text-white/80">
            Manage and track multiple students' college applications.
          </p>
        </div>
      </div>
    </div>
  );
};

export default RoleSelector;
```

**Expected Result**: ✅ Unit tests in Phase 1.3 should now PASS

---

### 2.3 Add Route to App.jsx

**File**: `src/App.jsx` (modify existing file)

**Location**: Add after `/results` route (around line 50)

```javascript
import ParentDashboardPage from './pages/ParentDashboardPage';

// Inside <Routes> component:
<Route
  path="/parent-dashboard"
  element={
    <ProtectedRoute>
      <ParentDashboardPage />
    </ProtectedRoute>
  }
/>
```

**Expected Result**: ✅ E2E tests in Phase 1.2 should now PASS

---

## Phase 3: REFACTOR (Improve Code Quality)

### 3.1 Extract Dashboard Card Components

**File**: `src/components/parent/DashboardCard.jsx`

```javascript
import React from 'react';

/**
 * Reusable Dashboard Card Component
 *
 * Used in Parent Dashboard for consistent card styling
 */
export const DashboardCard = ({ title, children, className = '' }) => {
  return (
    <div className={`bg-white/5 rounded-2xl p-6 backdrop-blur-xl border border-white/30 ${className}`}>
      <h3 className="text-lg font-semibold text-white mb-4">{title}</h3>
      {children}
    </div>
  );
};

export const DashboardStat = ({ label, value, valueColor = 'text-white' }) => {
  return (
    <div className="flex justify-between text-white">
      <span>{label}</span>
      <span className={`font-semibold ${valueColor}`}>{value}</span>
    </div>
  );
};
```

**Refactor `ParentDashboardPage.jsx` to use these components**:

```javascript
import { DashboardCard, DashboardStat } from '../components/parent/DashboardCard';

// Replace first card with:
<DashboardCard title="Academic Profile">
  <div className="space-y-2">
    <DashboardStat label="GPA" value={profile?.gpa || 'Not provided'} />
    <DashboardStat label="Test Score" value={profile?.satScore || 'Not provided'} />
    <DashboardStat label="Intended Major" value={profile?.actualMajor?.join(', ') || 'Not selected'} />
  </div>
</DashboardCard>
```

---

### 3.2 Add Navigation Link to Parent Dashboard

**File**: `src/components/Navigation.jsx` (modify existing file)

```javascript
// Add conditional parent dashboard link
{userRole === 'parent' && (
  <NavLink
    to="/parent-dashboard"
    className={({ isActive }) =>
      `text-white/80 hover:text-white transition-colors ${isActive ? 'text-white font-semibold' : ''}`
    }
  >
    Parent Dashboard
  </NavLink>
)}
```

---

### 3.3 Add Role Switching UI in Settings

**File**: `src/pages/SettingsPage.jsx` (modify existing file)

```javascript
import RoleSelector from '../components/RoleSelector';

// Add section in settings:
<section className="mb-8">
  <h2 className="text-2xl font-bold text-white mb-4">Switch Role</h2>
  <p className="text-white/80 mb-6">
    Change your view to see the platform from a different perspective
  </p>
  <RoleSelector />
</section>
```

---

## Phase 4: Test Verification

### 4.1 Run Unit Tests

```bash
npm test -- ParentDashboardPage.test.jsx
npm test -- RoleSelector.test.jsx
```

**Expected**: ✅ All tests passing

---

### 4.2 Run E2E Tests

```bash
npx playwright test e2e/parent-dashboard.spec.ts
```

**Expected**: ✅ All tests passing

---

### 4.3 Manual Testing Checklist

**Test Case 1: Parent Dashboard Access**
- [ ] Navigate to `/parent-dashboard`
- [ ] Verify header displays "Parent Portal"
- [ ] Verify all 3 overview cards display
- [ ] Verify student data loads from localStorage

**Test Case 2: Role Selection**
- [ ] Click Settings → Switch Role
- [ ] Click "Parent" card
- [ ] Verify userRole saved to localStorage
- [ ] Verify navigation to `/parent-dashboard`

**Test Case 3: Data Display**
- [ ] Complete student profile (QuickProfile + Enhanced Profile)
- [ ] Navigate to `/parent-dashboard`
- [ ] Verify Academic Profile shows GPA, SAT/ACT
- [ ] Verify Application Progress shows school count
- [ ] Verify Financial Planning shows budget

**Test Case 4: Matched Schools Section**
- [ ] Generate school matches
- [ ] Navigate to `/parent-dashboard`
- [ ] Verify matched schools display (max 6)
- [ ] Verify classification badges display
- [ ] Verify admission probability displays

**Test Case 5: Scholarship Section**
- [ ] Generate scholarship matches
- [ ] Navigate to `/parent-dashboard`
- [ ] Verify scholarships display (max 5)
- [ ] Verify amounts, deadlines, effort levels display

**Test Case 6: Navigation**
- [ ] Click "Switch to Student View"
- [ ] Verify navigation to `/results`
- [ ] Click "Parent Dashboard" in nav
- [ ] Verify navigation back to `/parent-dashboard`

---

## Future Enhancements (Post-MVP)

### Phase 5: FERPA Compliance (Not in MVP)

**OAuth Consent Flow**:
1. Student must explicitly grant parent access
2. Parent receives unique access link via email
3. Access expires after 1 year (renewable)
4. Student can revoke access anytime

**File**: `src/services/ferpa/ParentAccess.ts`

```typescript
interface ParentAccessRequest {
  studentId: string;
  parentEmail: string;
  consentGranted: boolean;
  expiresAt: Date;
}

export class FERPAService {
  // Send access request to student
  async requestParentAccess(studentId: string, parentEmail: string): Promise<void> {
    // Send email to student with consent link
  }

  // Grant access (student action)
  async grantAccess(studentId: string, parentEmail: string): Promise<string> {
    // Generate unique access token
    // Return parent access URL
  }

  // Verify parent has access
  async verifyParentAccess(parentToken: string, studentId: string): Promise<boolean> {
    // Check token validity and expiration
  }

  // Revoke access (student action)
  async revokeAccess(studentId: string, parentEmail: string): Promise<void> {
    // Invalidate parent access token
  }
}
```

---

## Risk Assessment & Mitigation

### Risk 1: Data Privacy Concerns
**Risk**: Parents accessing student data without consent violates FERPA
**Mitigation**:
- Phase 1: localStorage only (same device, implicit consent)
- Phase 2: Implement OAuth consent flow before database integration
- Add "Student must grant access" disclaimer on parent portal

### Risk 2: Stale Data
**Risk**: Parent dashboard shows outdated data if student updates profile
**Mitigation**:
- Display last updated timestamp
- Add "Refresh Data" button
- Future: Real-time updates via WebSocket

### Risk 3: Navigation Confusion
**Risk**: Users confused about which role they're in
**Mitigation**:
- Prominent role indicator in nav bar
- Different color schemes per role (Parent: blue, Student: purple)
- "Switch Role" always accessible

### Risk 4: Missing Data Handling
**Risk**: Empty states not handled properly
**Mitigation**:
- Graceful fallbacks ("Not provided" text)
- Empty state illustrations
- "Complete Profile" CTAs

---

## Success Criteria

### Functional Requirements
✅ **Parent Dashboard**: Displays all 6 sections (3 cards + 3 lists)
✅ **Role Selection**: Sets userRole and navigates correctly
✅ **Data Display**: Shows student profile data from localStorage
✅ **Navigation**: Accessible via main nav and settings
✅ **Role Switching**: Can switch between student/parent views

### Non-Functional Requirements
✅ **Performance**: Page loads in < 2s
✅ **Accessibility**: WCAG 2.1 AA compliant
✅ **Mobile Responsive**: Works on 375px+ screens
✅ **Browser Support**: Chrome, Firefox, Safari (last 2 versions)

### Test Coverage
✅ **Unit Tests**: 12/12 passing (100%)
✅ **E2E Tests**: 6/6 passing (100%)
✅ **Manual Tests**: 6/6 passing (100%)

---

## Implementation Timeline

**Day 1: RED Phase**
- Morning: Write all failing unit tests (1.1)
- Afternoon: Write all failing E2E tests (1.2, 1.3)
- Verify all tests fail: `npm test` and `npx playwright test`

**Day 2: GREEN Phase (Part 1)**
- Morning: Create `ParentDashboardPage.jsx` (2.1)
- Afternoon: Verify unit tests pass
- Evening: Create `RoleSelector.jsx` (2.2)

**Day 3: GREEN Phase (Part 2)**
- Morning: Add route to `App.jsx` (2.3)
- Afternoon: Verify E2E tests pass
- Evening: Fix any remaining test failures

**Day 4: REFACTOR + Verification**
- Morning: Extract dashboard card components (3.1)
- Afternoon: Add navigation links (3.2, 3.3)
- Evening: Manual testing + documentation

---

## Files to Create

1. **`src/pages/ParentDashboardPage.jsx`** - Main parent dashboard page (NEW)
2. **`src/components/RoleSelector.jsx`** - Role selection component (NEW)
3. **`src/components/parent/DashboardCard.jsx`** - Reusable card components (NEW)
4. **`src/pages/__tests__/ParentDashboardPage.test.jsx`** - Unit tests (NEW)
5. **`src/components/__tests__/RoleSelector.test.jsx`** - Unit tests (NEW)
6. **`e2e/parent-dashboard.spec.ts`** - E2E tests (NEW)

---

## Files to Modify

1. **`src/App.jsx`** - Add `/parent-dashboard` route
2. **`src/components/Navigation.jsx`** - Add parent dashboard link
3. **`src/pages/SettingsPage.jsx`** - Add role switching UI

---

## Rollback Plan

### If Tests Fail in Phase 2

```bash
# Remove new files
rm src/pages/ParentDashboardPage.jsx
rm src/components/RoleSelector.jsx
rm src/components/parent/DashboardCard.jsx

# Revert route changes
git checkout HEAD -- src/App.jsx
```

### If E2E Tests Fail

```bash
# Check browser console for errors
npx playwright test --debug

# Check data loading
console.log(localStorage.getItem('pathwise-profile'))
```

---

## Post-Implementation Monitoring

### What to Watch

1. **localStorage profile structure**: Verify parent dashboard reads correct keys
2. **Navigation patterns**: Monitor how users switch between roles
3. **Data completeness**: Track % of parents seeing empty states
4. **Performance**: Monitor page load times

### Metrics to Track

- Parent dashboard access rate (should be ~20% of total users)
- Role switching frequency (should be 1-2 times per session)
- Empty state encounters (should decrease as students complete profiles)
- Navigation time (parent → student → parent)

---

## Conclusion

This TDD plan restores the parent dashboard from the November 2024 backup using strict test-driven development:

1. **RED**: Write 18 failing tests first (unit + E2E + integration)
2. **GREEN**: Implement 3 new components to make tests pass
3. **REFACTOR**: Extract reusable components, improve code quality

**Total Impact**: 3 new files, 3 modified files, 18 passing tests, 3-4 days implementation time.

All changes follow TDD best practices: tests written before implementation, one failing test at a time, refactor after green. This ensures the restored parent dashboard is fully tested, maintainable, and bug-free. ✅
