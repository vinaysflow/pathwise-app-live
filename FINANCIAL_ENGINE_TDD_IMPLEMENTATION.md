# Financial Reality Engine - TDD Implementation Plan (Zero Regression)

**Date**: November 19, 2025
**Approach**: Top 1% Dev + Top 1% QA Standards
**Goal**: Build Financial Engine with 0 regressions, 100% test coverage, production-ready

---

## 🎯 Core Principles

### 1. Test-Driven Development (TDD)
```
RED → GREEN → REFACTOR (repeat)

1. Write failing test first
2. Write minimal code to pass
3. Refactor with confidence
4. Run ALL tests before commit
```

### 2. Zero Regression Strategy
```
✅ Baseline test snapshot BEFORE starting
✅ Feature flags for gradual rollout
✅ Parallel implementation (no modification of existing code)
✅ Integration tests at every layer
✅ E2E smoke tests on every PR
```

### 3. Modular Architecture
```
Core Logic (pure functions) → Services → Components → Pages
     ↓                          ↓           ↓          ↓
  Unit Tests              Integration  Component   E2E Tests
  (100% coverage)           Tests        Tests
```

---

## 📊 Current Test Baseline

### Step 0: Capture Baseline (DO THIS FIRST)
```bash
# Run all existing tests and save results
npm test -- --run --reporter=json > baseline_tests.json

# Run E2E tests
npx playwright test --reporter=json > baseline_e2e.json

# Count passing tests
npm test -- --run | grep "Test Files.*passed" > baseline_count.txt
```

**RULE**: Every commit must maintain or improve these numbers.

---

## 🏗️ Implementation Architecture

### Layer 1: Pure Functions (Core Engine)
**Location**: `src/services/matching/`
**Files**:
- `admissionProbability.js` - Core algorithm (pure function)
- `admissionProbability.test.js` - 100% coverage

**Why Pure Functions?**
- Easiest to test (no side effects)
- No dependencies on React, DB, or UI
- Can test in isolation with Jest
- Predictable, deterministic output

### Layer 2: Services (Data Layer)
**Location**: `src/services/financial-engine/`
**Files**:
- `FinancialEngineService.ts` - Orchestrates DB + calculations
- `FinancialEngineService.test.ts` - Integration with Supabase

### Layer 3: React Hooks (State Management)
**Location**: `src/hooks/`
**Files**:
- `useAdmissionProbability.js` - Hook for components
- `useMoneySaved.js` - Track savings state
- `useAdmissionProbability.test.js` - React Testing Library

### Layer 4: UI Components (Presentation)
**Location**: `src/components/financial-engine/`
**Files**:
- `MoneySavedWidget.jsx` - Main widget
- `SchoolROICard.jsx` - School card with probability
- `MoneySavedWidget.test.jsx` - Component tests
- `SchoolROICard.test.jsx` - Component tests

### Layer 5: Page Integration
**Location**: `src/pages/`
**Modifications**:
- `DashboardPage.jsx` - Add widget (non-breaking)
- `SchoolSearchPage.jsx` - Use new ROI cards (feature flag)
- `ApplicationsPage.jsx` - Enhanced cards (parallel implementation)

### Layer 6: E2E Tests
**Location**: `e2e/financial-engine/`
**Files**:
- `money-saved-widget.spec.js` - Full user flow
- `school-probability.spec.js` - Add/remove schools
- `portfolio-balance.spec.js` - Dashboard integration

---

## 📋 Detailed Implementation Plan

## Phase 1: Foundation (Days 1-2)

### Module 1.1: Core Algorithm (Pure Functions)
**Estimate**: 4 hours

**File**: `src/services/matching/admissionProbability.js`

```javascript
/**
 * Calculate admission probability for a student-school pair
 * Pure function - no side effects, easily testable
 *
 * @param {Object} userProfile - Student's academic profile
 * @param {Object} schoolData - School's admission statistics
 * @returns {Object} { probability, category, factors }
 */
export function calculateAdmissionProbability(userProfile, schoolData) {
  // Implementation following the guide algorithm
}

/**
 * Calculate GPA factor (when school has GPA data)
 * @returns {number} Factor between 0.3-2.0
 */
export function calculateGPAFactor(userGPA, schoolGPA25, schoolGPA75) {
  // Pure calculation
}

/**
 * Calculate GPA factor (when school missing GPA data)
 * Uses acceptance rate as proxy
 * @returns {number} Estimated factor
 */
export function calculateGPAFactorEstimated(userGPA, acceptanceRate) {
  // Fallback calculation
}

/**
 * Calculate test score factor (SAT/ACT)
 * @returns {number} Factor between 0.3-2.0
 */
export function calculateTestScoreFactor(userScore, school25, school75) {
  // Pure calculation
}

/**
 * Classify school into category
 * @returns {string} 'unrealistic' | 'reach' | 'match' | 'safety'
 */
export function classifySchool(probability) {
  if (probability < 0.05) return 'unrealistic';
  if (probability < 0.20) return 'reach';
  if (probability < 0.70) return 'match';
  return 'safety';
}
```

**Test File**: `src/services/matching/admissionProbability.test.js`

```javascript
import { describe, it, expect } from 'vitest';
import {
  calculateAdmissionProbability,
  calculateGPAFactor,
  calculateGPAFactorEstimated,
  calculateTestScoreFactor,
  classifySchool,
} from './admissionProbability';

describe('admissionProbability - Pure Functions', () => {

  // Test 1: GPA factor with real data
  describe('calculateGPAFactor', () => {
    it('should return 2.0 for GPA way above school average', () => {
      const result = calculateGPAFactor(4.0, 3.3, 3.8);
      expect(result).toBe(2.0);
    });

    it('should return 1.5 for GPA above 75th percentile', () => {
      const result = calculateGPAFactor(3.9, 3.3, 3.8);
      expect(result).toBe(1.5);
    });

    it('should return 1.0 for GPA in middle 50%', () => {
      const result = calculateGPAFactor(3.5, 3.3, 3.8);
      expect(result).toBeGreaterThanOrEqual(0.9);
      expect(result).toBeLessThanOrEqual(1.1);
    });

    it('should return 0.5 for GPA below 25th percentile', () => {
      const result = calculateGPAFactor(3.2, 3.3, 3.8);
      expect(result).toBe(0.5);
    });

    it('should return 0.3 for GPA way below school range', () => {
      const result = calculateGPAFactor(2.8, 3.3, 3.8);
      expect(result).toBe(0.3);
    });

    // Edge cases
    it('should handle missing data gracefully', () => {
      const result = calculateGPAFactor(3.5, null, null);
      expect(result).toBe(1.0); // Default to neutral
    });

    it('should handle weighted vs unweighted GPA', () => {
      const weighted = calculateGPAFactor(4.5, 4.0, 4.3);
      const unweighted = calculateGPAFactor(3.5, 3.3, 3.8);
      expect(weighted).toBeGreaterThan(0);
      expect(unweighted).toBeGreaterThan(0);
    });
  });

  // Test 2: GPA factor with estimated data
  describe('calculateGPAFactorEstimated', () => {
    it('should estimate high GPA requirement for elite schools (<10%)', () => {
      const result = calculateGPAFactorEstimated(3.5, 0.05); // Stanford
      expect(result).toBeLessThan(1.0); // User below estimated requirement
    });

    it('should estimate moderate GPA for selective schools (15-35%)', () => {
      const result = calculateGPAFactorEstimated(3.7, 0.25); // UC Berkeley
      expect(result).toBeGreaterThan(0.8);
    });

    it('should estimate lower GPA for less selective (>65%)', () => {
      const result = calculateGPAFactorEstimated(3.2, 0.75);
      expect(result).toBeGreaterThan(1.0); // User above estimated requirement
    });
  });

  // Test 3: Test score factor
  describe('calculateTestScoreFactor', () => {
    it('should return 2.0 for score way above school average', () => {
      const result = calculateTestScoreFactor(1550, 1200, 1400);
      expect(result).toBe(2.0);
    });

    it('should return 1.0 for score in middle 50%', () => {
      const result = calculateTestScoreFactor(1300, 1200, 1400);
      expect(result).toBeGreaterThanOrEqual(0.9);
      expect(result).toBeLessThanOrEqual(1.1);
    });

    it('should return 0.3 for score way below school range', () => {
      const result = calculateTestScoreFactor(1000, 1200, 1400);
      expect(result).toBe(0.3);
    });

    it('should handle ACT scores', () => {
      const result = calculateTestScoreFactor(34, 28, 33);
      expect(result).toBeGreaterThan(1.0);
    });
  });

  // Test 4: School classification
  describe('classifySchool', () => {
    it('should classify <5% as unrealistic', () => {
      expect(classifySchool(0.03)).toBe('unrealistic');
      expect(classifySchool(0.04)).toBe('unrealistic');
    });

    it('should classify 5-20% as reach', () => {
      expect(classifySchool(0.05)).toBe('reach');
      expect(classifySchool(0.15)).toBe('reach');
      expect(classifySchool(0.19)).toBe('reach');
    });

    it('should classify 20-70% as match', () => {
      expect(classifySchool(0.20)).toBe('match');
      expect(classifySchool(0.45)).toBe('match');
      expect(classifySchool(0.69)).toBe('match');
    });

    it('should classify >70% as safety', () => {
      expect(classifySchool(0.70)).toBe('safety');
      expect(classifySchool(0.85)).toBe('safety');
      expect(classifySchool(0.95)).toBe('safety');
    });
  });

  // Test 5: Full admission probability calculation
  describe('calculateAdmissionProbability', () => {
    const mockUserProfile = {
      gpa: 3.7,
      gpa_type: 'unweighted',
      sat_score: 1350,
      act_score: null,
      extracurriculars: [
        { category: 'volunteer', achievement_level: 'regional' },
        { category: 'leadership', achievement_level: 'school' },
      ]
    };

    it('should calculate realistic probability for safety school', () => {
      const safetySchool = {
        name: 'Arizona State University',
        acceptance_rate: 0.88,
        sat_25th: 1120,
        sat_75th: 1360,
        gpa_lower: 3.2,
        gpa_upper: 3.7,
      };

      const result = calculateAdmissionProbability(mockUserProfile, safetySchool);

      expect(result.probability).toBeGreaterThan(0.70);
      expect(result.category).toBe('safety');
      expect(result.factors.gpa).toBeGreaterThan(1.0);
      expect(result.factors.testScore).toBeGreaterThan(1.0);
    });

    it('should calculate realistic probability for match school', () => {
      const matchSchool = {
        name: 'UC Davis',
        acceptance_rate: 0.46,
        sat_25th: 1160,
        sat_75th: 1400,
        gpa_lower: 3.5,
        gpa_upper: 3.9,
      };

      const result = calculateAdmissionProbability(mockUserProfile, matchSchool);

      expect(result.probability).toBeGreaterThan(0.30);
      expect(result.probability).toBeLessThan(0.70);
      expect(result.category).toBe('match');
    });

    it('should calculate realistic probability for reach school', () => {
      const reachSchool = {
        name: 'UCLA',
        acceptance_rate: 0.11,
        sat_25th: 1290,
        sat_75th: 1510,
        gpa_lower: 3.9,
        gpa_upper: 4.0,
      };

      const result = calculateAdmissionProbability(mockUserProfile, reachSchool);

      expect(result.probability).toBeGreaterThan(0.05);
      expect(result.probability).toBeLessThan(0.20);
      expect(result.category).toBe('reach');
    });

    it('should calculate unrealistic probability for elite school', () => {
      const eliteSchool = {
        name: 'Harvard University',
        acceptance_rate: 0.034,
        sat_25th: 1460,
        sat_75th: 1580,
        gpa_lower: 3.95,
        gpa_upper: 4.0,
      };

      const result = calculateAdmissionProbability(mockUserProfile, eliteSchool);

      expect(result.probability).toBeLessThan(0.05);
      expect(result.category).toBe('unrealistic');
    });

    it('should handle schools with missing GPA data (use estimation)', () => {
      const schoolMissingGPA = {
        name: 'Some State U',
        acceptance_rate: 0.65,
        sat_25th: 1100,
        sat_75th: 1300,
        gpa_lower: null,
        gpa_upper: null,
      };

      const result = calculateAdmissionProbability(mockUserProfile, schoolMissingGPA);

      expect(result.probability).toBeGreaterThan(0);
      expect(result.factors.gpa).toBeGreaterThan(0); // Should use estimation
      expect(result.metadata.gpaDataSource).toBe('estimated');
    });

    it('should handle schools with missing test scores', () => {
      const schoolMissingScores = {
        name: 'Test Optional School',
        acceptance_rate: 0.55,
        sat_25th: null,
        sat_75th: null,
        gpa_lower: 3.4,
        gpa_upper: 3.8,
      };

      const result = calculateAdmissionProbability(mockUserProfile, schoolMissingScores);

      expect(result.probability).toBeGreaterThan(0);
      expect(result.factors.testScore).toBe(1.0); // Neutral when missing
      expect(result.metadata.testScoreDataSource).toBe('unavailable');
    });
  });

  // Test 6: Edge cases and error handling
  describe('Edge Cases', () => {
    it('should handle null/undefined inputs gracefully', () => {
      const result = calculateAdmissionProbability(null, null);
      expect(result).toBeDefined();
      expect(result.probability).toBe(0);
      expect(result.error).toBeDefined();
    });

    it('should handle invalid acceptance rates', () => {
      const user = { gpa: 3.5, sat_score: 1200 };
      const school = { acceptance_rate: -0.1 }; // Invalid

      const result = calculateAdmissionProbability(user, school);
      expect(result.error).toBeDefined();
    });

    it('should handle GPA scale conversion (4.0 vs 5.0)', () => {
      const user45 = { gpa: 4.5, gpa_type: 'weighted' };
      const user40 = { gpa: 3.7, gpa_type: 'unweighted' };
      const school = { acceptance_rate: 0.5, gpa_lower: 3.5, gpa_upper: 3.9 };

      const result45 = calculateAdmissionProbability(user45, school);
      const result40 = calculateAdmissionProbability(user40, school);

      // Both should produce valid probabilities
      expect(result45.probability).toBeGreaterThan(0);
      expect(result40.probability).toBeGreaterThan(0);
    });
  });
});
```

**Run Tests**:
```bash
npm test src/services/matching/admissionProbability.test.js

# Expected output:
# ✓ admissionProbability - Pure Functions (45 tests)
#   ✓ calculateGPAFactor (7 tests)
#   ✓ calculateGPAFactorEstimated (3 tests)
#   ✓ calculateTestScoreFactor (4 tests)
#   ✓ classifySchool (4 tests)
#   ✓ calculateAdmissionProbability (7 tests)
#   ✓ Edge Cases (3 tests)
#
# Test Files  1 passed (1)
# Tests  45 passed (45)
# Duration: 125ms
```

---

### Module 1.2: Service Layer (Database Integration)
**Estimate**: 3 hours

**File**: `src/services/financial-engine/FinancialEngineService.ts`

```typescript
import { supabase } from '../../lib/supabase';
import { calculateAdmissionProbability } from '../matching/admissionProbability';

export class FinancialEngineService {

  /**
   * Calculate admission probability for user and school
   * Fetches fresh data from DB, runs calculation, caches result
   */
  static async calculateProbability(userId: string, schoolId: string) {
    // 1. Fetch user profile
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    // 2. Fetch school data
    const { data: school } = await supabase
      .from('schools')
      .select('*')
      .eq('id', schoolId)
      .single();

    // 3. Run pure calculation
    const result = calculateAdmissionProbability(profile, school);

    // 4. Cache result (for performance)
    await this.cacheResult(userId, schoolId, result);

    return result;
  }

  /**
   * Calculate money saved from prevented applications
   */
  static async calculateMoneySaved(userId: string) {
    const { data: prevented } = await supabase
      .from('prevented_applications')
      .select('school_id, application_fee')
      .eq('user_id', userId);

    const totalSaved = prevented.reduce((sum, item) => sum + (item.application_fee || 85), 0);

    return {
      totalSaved,
      preventedCount: prevented.length,
      breakdown: prevented,
    };
  }

  /**
   * Track when user removes unrealistic school
   */
  static async trackPreventedApplication(userId: string, schoolId: string, reason: string) {
    const { data: school } = await supabase
      .from('schools')
      .select('name, application_fee')
      .eq('id', schoolId)
      .single();

    await supabase.from('prevented_applications').insert({
      user_id: userId,
      school_id: schoolId,
      school_name: school.name,
      application_fee: school.application_fee || 85,
      reason,
      prevented_at: new Date().toISOString(),
    });
  }

  // Cache for performance (avoid recalculating)
  private static async cacheResult(userId: string, schoolId: string, result: any) {
    await supabase.from('admission_probability_cache').upsert({
      user_id: userId,
      school_id: schoolId,
      probability: result.probability,
      category: result.category,
      factors: result.factors,
      calculated_at: new Date().toISOString(),
    });
  }
}
```

**Test File**: `src/services/financial-engine/FinancialEngineService.test.ts`

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { FinancialEngineService } from './FinancialEngineService';
import { supabase } from '../../lib/supabase';

describe('FinancialEngineService - Integration', () => {

  let testUserId: string;
  let testSchoolId: string;

  beforeEach(async () => {
    // Create test user
    const { data: user } = await supabase.from('user_profiles').insert({
      gpa: 3.5,
      sat_score: 1300,
    }).select().single();
    testUserId = user.id;

    // Create test school
    const { data: school } = await supabase.from('schools').insert({
      name: 'Test University',
      acceptance_rate: 0.50,
      sat_25th: 1200,
      sat_75th: 1400,
    }).select().single();
    testSchoolId = school.id;
  });

  afterEach(async () => {
    // Clean up test data
    await supabase.from('user_profiles').delete().eq('id', testUserId);
    await supabase.from('schools').delete().eq('id', testSchoolId);
  });

  it('should calculate probability and cache result', async () => {
    const result = await FinancialEngineService.calculateProbability(
      testUserId,
      testSchoolId
    );

    expect(result.probability).toBeGreaterThan(0);
    expect(result.category).toBeDefined();

    // Verify cache was created
    const { data: cached } = await supabase
      .from('admission_probability_cache')
      .select('*')
      .eq('user_id', testUserId)
      .eq('school_id', testSchoolId)
      .single();

    expect(cached).toBeDefined();
    expect(cached.probability).toBe(result.probability);
  });

  it('should calculate money saved', async () => {
    // Add prevented applications
    await supabase.from('prevented_applications').insert([
      { user_id: testUserId, school_id: 'harvard', application_fee: 85 },
      { user_id: testUserId, school_id: 'stanford', application_fee: 80 },
    ]);

    const result = await FinancialEngineService.calculateMoneySaved(testUserId);

    expect(result.totalSaved).toBe(165);
    expect(result.preventedCount).toBe(2);
  });

  it('should track prevented application', async () => {
    await FinancialEngineService.trackPreventedApplication(
      testUserId,
      testSchoolId,
      'unrealistic_probability'
    );

    const { data } = await supabase
      .from('prevented_applications')
      .select('*')
      .eq('user_id', testUserId)
      .eq('school_id', testSchoolId)
      .single();

    expect(data).toBeDefined();
    expect(data.reason).toBe('unrealistic_probability');
  });
});
```

---

## Phase 2: React Integration (Days 3-4)

### Module 2.1: React Hooks
**Estimate**: 3 hours

**File**: `src/hooks/useAdmissionProbability.js`

```javascript
import { useState, useEffect } from 'react';
import { FinancialEngineService } from '../services/financial-engine/FinancialEngineService';

/**
 * Hook to calculate and manage admission probability
 * Usage: const { probability, category, loading } = useAdmissionProbability(userId, schoolId);
 */
export function useAdmissionProbability(userId, schoolId) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userId || !schoolId) return;

    async function fetchProbability() {
      try {
        setLoading(true);
        const result = await FinancialEngineService.calculateProbability(userId, schoolId);
        setData(result);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    }

    fetchProbability();
  }, [userId, schoolId]);

  return { data, loading, error };
}
```

**Test File**: `src/hooks/useAdmissionProbability.test.js`

```javascript
import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useAdmissionProbability } from './useAdmissionProbability';
import { FinancialEngineService } from '../services/financial-engine/FinancialEngineService';

vi.mock('../services/financial-engine/FinancialEngineService');

describe('useAdmissionProbability', () => {
  it('should fetch and return probability data', async () => {
    const mockResult = {
      probability: 0.55,
      category: 'match',
      factors: { gpa: 1.0, testScore: 1.0 },
    };

    FinancialEngineService.calculateProbability.mockResolvedValue(mockResult);

    const { result } = renderHook(() =>
      useAdmissionProbability('user-123', 'school-456')
    );

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(mockResult);
  });

  it('should handle errors gracefully', async () => {
    FinancialEngineService.calculateProbability.mockRejectedValue(
      new Error('Network error')
    );

    const { result } = renderHook(() =>
      useAdmissionProbability('user-123', 'school-456')
    );

    await waitFor(() => {
      expect(result.current.error).toBeDefined();
    });
  });
});
```

---

### Module 2.2: Money Saved Widget Component
**Estimate**: 4 hours

**File**: `src/components/financial-engine/MoneySavedWidget.jsx`

```jsx
import React from 'react';
import { useMoneySaved } from '../../hooks/useMoneySaved';
import { useNavigate } from 'react-router-dom';

/**
 * Money Saved Widget - Shows real-time savings
 * States: New User, Active, First Savings (celebration), Growing Savings
 */
export function MoneySavedWidget({ userId }) {
  const { totalSaved, preventedCount, loading } = useMoneySaved(userId);
  const navigate = useNavigate();

  if (loading) {
    return <WidgetSkeleton />;
  }

  // State 1: New user ($0 saved)
  if (totalSaved === 0) {
    return (
      <div className="money-saved-widget new-user">
        <div className="icon">💰</div>
        <h3>Money Saved with PathWiz</h3>
        <div className="amount">$0.00</div>
        <p>Start building your college list!</p>
        <div className="tip">
          💡 Tip: Add schools to see your personalized reach/match/safety analysis
        </div>
        <button onClick={() => navigate('/schools')}>
          Browse Schools
        </button>
      </div>
    );
  }

  // State 2+: User has savings
  return (
    <div className="money-saved-widget has-savings">
      <div className="icon">💰</div>
      <h3>Money Saved with PathWiz</h3>
      <div className="amount animate-counter">${totalSaved.toFixed(2)}</div>
      <p>by avoiding {preventedCount} unrealistic applications</p>

      <div className="stats-grid">
        <div className="stat">
          <span className="number">{Math.ceil(preventedCount / 2)}</span>
          <span className="label">Smart Apps</span>
        </div>
        <div className="stat">
          <span className="number">{preventedCount}</span>
          <span className="label">Prevented Waste</span>
        </div>
      </div>

      <div className="comparison">
        vs. Private Counseling: {((totalSaved / 4000) * 100).toFixed(1)}%
      </div>

      <button className="secondary" onClick={() => setExpanded(!expanded)}>
        View Breakdown
      </button>
    </div>
  );
}

function WidgetSkeleton() {
  return (
    <div className="money-saved-widget skeleton">
      <div className="skeleton-icon" />
      <div className="skeleton-text" />
      <div className="skeleton-amount" />
    </div>
  );
}
```

**Test File**: `src/components/financial-engine/MoneySavedWidget.test.jsx`

```jsx
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MoneySavedWidget } from './MoneySavedWidget';
import { useMoneySaved } from '../../hooks/useMoneySaved';

vi.mock('../../hooks/useMoneySaved');

describe('MoneySavedWidget', () => {
  it('should render new user state when $0 saved', () => {
    useMoneySaved.mockReturnValue({
      totalSaved: 0,
      preventedCount: 0,
      loading: false,
    });

    render(<MoneySavedWidget userId="user-123" />);

    expect(screen.getByText('$0.00')).toBeInTheDocument();
    expect(screen.getByText('Start building your college list!')).toBeInTheDocument();
    expect(screen.getByText('Browse Schools')).toBeInTheDocument();
  });

  it('should render savings when user has prevented applications', () => {
    useMoneySaved.mockReturnValue({
      totalSaved: 245,
      preventedCount: 3,
      loading: false,
    });

    render(<MoneySavedWidget userId="user-123" />);

    expect(screen.getByText('$245.00')).toBeInTheDocument();
    expect(screen.getByText(/by avoiding 3 unrealistic/)).toBeInTheDocument();
  });

  it('should show loading skeleton while fetching', () => {
    useMoneySaved.mockReturnValue({
      totalSaved: 0,
      preventedCount: 0,
      loading: true,
    });

    render(<MoneySavedWidget userId="user-123" />);

    expect(screen.getByTestId('skeleton')).toBeInTheDocument();
  });

  it('should calculate comparison percentage correctly', () => {
    useMoneySaved.mockReturnValue({
      totalSaved: 200,
      preventedCount: 2,
      loading: false,
    });

    render(<MoneySavedWidget userId="user-123" />);

    // $200 / $4000 = 5.0%
    expect(screen.getByText(/vs\. Private Counseling: 5\.0%/)).toBeInTheDocument();
  });
});
```

---

## Phase 3: Feature Flag & Integration (Days 5-6)

### Module 3.1: Feature Flag System
**Why**: Allows gradual rollout, easy rollback, A/B testing

**File**: `src/utils/featureFlags.js`

```javascript
/**
 * Feature Flag System
 * Allows enabling/disabling features without code deployment
 */
export const FEATURES = {
  FINANCIAL_ENGINE: 'financial_engine',
  MONEY_SAVED_WIDGET: 'money_saved_widget',
  SCHOOL_ROI_CARDS: 'school_roi_cards',
};

export class FeatureFlagService {
  static isEnabled(featureName, userId = null) {
    // Check localStorage for dev testing
    const devFlags = JSON.parse(localStorage.getItem('devFeatureFlags') || '{}');
    if (devFlags[featureName] !== undefined) {
      return devFlags[featureName];
    }

    // Check user-specific flags (from DB)
    if (userId) {
      const userFlags = this.getUserFlags(userId);
      if (userFlags[featureName] !== undefined) {
        return userFlags[featureName];
      }
    }

    // Default: disabled (safe default)
    return false;
  }

  static async getUserFlags(userId) {
    // Fetch from Supabase
    const { data } = await supabase
      .from('user_feature_flags')
      .select('flags')
      .eq('user_id', userId)
      .single();

    return data?.flags || {};
  }

  // Dev helper: Enable flag locally
  static enableDevFlag(featureName) {
    const flags = JSON.parse(localStorage.getItem('devFeatureFlags') || '{}');
    flags[featureName] = true;
    localStorage.setItem('devFeatureFlags', JSON.stringify(flags));
  }
}
```

### Module 3.2: Non-Breaking Dashboard Integration

**File**: `src/pages/DashboardPage.jsx` (MODIFY, don't replace)

```jsx
// BEFORE: Existing dashboard
import GuestModeBanner from '../components/ui/GuestModeBanner';
import PortfolioBalanceCard from '../components/portfolio/PortfolioBalanceCard';

// AFTER: Add Financial Engine (feature flagged)
import GuestModeBanner from '../components/ui/GuestModeBanner';
import PortfolioBalanceCard from '../components/portfolio/PortfolioBalanceCard';
import { MoneySavedWidget } from '../components/financial-engine/MoneySavedWidget'; // NEW
import { FeatureFlagService, FEATURES } from '../utils/featureFlags'; // NEW

const DashboardPage = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);

  // NEW: Check feature flag
  const [showFinancialEngine, setShowFinancialEngine] = useState(false);

  useEffect(() => {
    async function checkFeatureFlags() {
      const enabled = await FeatureFlagService.isEnabled(
        FEATURES.MONEY_SAVED_WIDGET,
        user?.id
      );
      setShowFinancialEngine(enabled);
    }
    checkFeatureFlags();
  }, [user]);

  return (
    <div className="dashboard-page">
      <GuestModeBanner /> {/* UNCHANGED */}

      {/* NEW: Money Saved Widget (conditionally rendered) */}
      {showFinancialEngine && (
        <div className="fixed top-20 right-4 z-50 hidden md:block">
          <MoneySavedWidget userId={user?.id} />
        </div>
      )}

      {/* UNCHANGED: Existing dashboard content */}
      <PortfolioBalanceCard
        applications={applications}
        onAddSchool={handleAddSchool}
      />

      {/* Rest of existing dashboard... */}
    </div>
  );
};
```

**Test**: Verify no regressions

```bash
# Run existing tests - should all still pass
npm test src/pages/DashboardPage.test.jsx

# Expected: All existing tests pass (0 regressions)
# New feature only appears when flag enabled
```

---

## Phase 4: E2E Testing (Day 7)

### E2E Test Suite

**File**: `e2e/financial-engine/money-saved-flow.spec.js`

```javascript
import { test, expect } from '@playwright/test';

test.describe('Financial Engine - Money Saved Flow', () => {

  test.beforeEach(async ({ page }) => {
    // Set up test user with profile
    await page.goto('/auth');
    await page.fill('[data-testid="email"]', 'test@example.com');
    await page.fill('[data-testid="password"]', 'Test123!');
    await page.click('[data-testid="signup-button"]');

    // Complete profile
    await page.fill('[data-testid="gpa"]', '3.5');
    await page.fill('[data-testid="sat"]', '1300');
    await page.click('[data-testid="submit-profile"]');

    // Enable feature flag
    await page.evaluate(() => {
      localStorage.setItem('devFeatureFlags', JSON.stringify({
        financial_engine: true,
        money_saved_widget: true,
      }));
    });

    await page.goto('/dashboard');
  });

  test('should show Money Saved Widget on dashboard', async ({ page }) => {
    const widget = page.locator('[data-testid="money-saved-widget"]');
    await expect(widget).toBeVisible();
    await expect(widget).toContainText('$0.00');
    await expect(widget).toContainText('Start building your college list');
  });

  test('should navigate to schools when clicking Browse Schools', async ({ page }) => {
    await page.click('[data-testid="browse-schools-button"]');
    await expect(page).toHaveURL('/schools');
  });

  test('should show admission probability on school cards', async ({ page }) => {
    await page.goto('/schools');
    await page.fill('[data-testid="search-input"]', 'Harvard');

    const harvardCard = page.locator('[data-testid="school-card-harvard"]');
    await expect(harvardCard).toContainText('Admission Probability');
    await expect(harvardCard).toContainText('%'); // Shows probability
  });

  test('should warn when adding unrealistic school', async ({ page }) => {
    await page.goto('/schools');
    await page.fill('[data-testid="search-input"]', 'Harvard');
    await page.click('[data-testid="add-to-list-harvard"]');

    // Warning modal should appear
    const modal = page.locator('[data-testid="unrealistic-warning-modal"]');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('Low Probability Warning');
    await expect(modal).toContainText('$85'); // Application fee
  });

  test('should update Money Saved Widget when removing unrealistic school', async ({ page }) => {
    // Add Harvard
    await page.goto('/schools');
    await page.fill('[data-testid="search-input"]', 'Harvard');
    await page.click('[data-testid="add-to-list-harvard"]');
    await page.click('[data-testid="add-anyway"]'); // Add despite warning

    // Go to applications
    await page.goto('/applications');

    // Remove Harvard
    await page.click('[data-testid="remove-school-harvard"]');

    // Verify Money Saved Widget updated
    const widget = page.locator('[data-testid="money-saved-widget"]');
    await expect(widget).toContainText('$85.00'); // Should animate from $0 → $85
    await expect(widget).toContainText('by avoiding 1 unrealistic');

    // Verify celebration (confetti, toast, etc.)
    const toast = page.locator('[data-testid="toast-notification"]');
    await expect(toast).toContainText('You saved $85');
  });

  test('should accumulate savings for multiple removed schools', async ({ page }) => {
    // Add 3 unrealistic schools
    const schools = ['Harvard', 'Stanford', 'MIT'];

    for (const school of schools) {
      await page.goto('/schools');
      await page.fill('[data-testid="search-input"]', school);
      await page.click(`[data-testid="add-to-list-${school.toLowerCase()}"]`);
      await page.click('[data-testid="add-anyway"]');
    }

    // Remove all 3
    await page.goto('/applications');
    for (const school of schools) {
      await page.click(`[data-testid="remove-school-${school.toLowerCase()}"]`);
      await page.waitForTimeout(500); // Allow animation
    }

    // Verify total savings
    const widget = page.locator('[data-testid="money-saved-widget"]');
    await expect(widget).toContainText('$245'); // $85 + $80 + $80
    await expect(widget).toContainText('by avoiding 3 unrealistic');
  });

  test('should persist Money Saved across page navigation', async ({ page }) => {
    // Add and remove school to get $85 saved
    await page.goto('/schools');
    await page.fill('[data-testid="search-input"]', 'Harvard');
    await page.click('[data-testid="add-to-list-harvard"]');
    await page.click('[data-testid="add-anyway"]');
    await page.goto('/applications');
    await page.click('[data-testid="remove-school-harvard"]');

    // Navigate to different pages
    await page.goto('/essays');
    let widget = page.locator('[data-testid="money-saved-widget"]');
    await expect(widget).toContainText('$85.00');

    await page.goto('/financial-aid');
    widget = page.locator('[data-testid="money-saved-widget"]');
    await expect(widget).toContainText('$85.00');

    await page.goto('/dashboard');
    widget = page.locator('[data-testid="money-saved-widget"]');
    await expect(widget).toContainText('$85.00');
  });
});
```

**Run E2E Tests**:
```bash
npx playwright test e2e/financial-engine/

# Expected: All tests pass
# Financial Engine works end-to-end with 0 regressions
```

---

## 🔐 Zero Regression Checklist

### Before Every Commit:
```bash
# 1. Run all unit tests
npm test -- --run

# 2. Run all component tests
npm test -- --run src/components/

# 3. Run E2E smoke tests
npx playwright test --grep @smoke

# 4. Check for console errors
npm run dev
# Open browser → Check console for errors

# 5. Visual regression (if using Chromatic/Percy)
npm run chromatic

# 6. Verify feature flag OFF doesn't break anything
localStorage.setItem('devFeatureFlags', '{}')
# Test app manually
```

### Before Merging to Main:
```bash
# 1. Full test suite
npm test -- --run
npx playwright test

# 2. Build check
npm run build

# 3. Coverage check (should be >95%)
npm test -- --coverage

# 4. Lint check
npm run lint

# 5. Type check
npx tsc --noEmit
```

---

## 📊 Success Metrics

### Test Coverage Requirements:
- **Core Algorithm**: 100% coverage (pure functions)
- **Services**: >95% coverage
- **Components**: >90% coverage
- **E2E**: Critical paths covered

### Performance Benchmarks:
- Probability calculation: <50ms
- Component render: <100ms
- Page load (with widget): <1s

### Zero Regression Definition:
```
✅ All existing tests pass (100%)
✅ No new console errors
✅ No performance degradation (>10% slower)
✅ Feature flag OFF = identical to before
✅ Feature flag ON = new features visible
```

---

## 🚀 Rollout Strategy

### Week 1: Alpha (Internal Testing)
- Enable for test accounts only
- Monitor errors, performance
- Fix bugs, iterate on UI

### Week 2: Beta (10% of users)
- Random 10% get feature flag enabled
- A/B test metrics: engagement, savings, satisfaction
- Gather feedback

### Week 3: Gradual Rollout (50% of users)
- Expand to 50% if metrics positive
- Monitor server load, database performance

### Week 4: Full Rollout (100% of users)
- Enable for everyone if no issues
- Announce feature in blog post, email

---

## 📝 Implementation Timeline

| Day | Focus | Deliverable | Tests |
|-----|-------|-------------|-------|
| 1 | Core Algorithm | `admissionProbability.js` | 45 unit tests |
| 2 | Service Layer | `FinancialEngineService.ts` | 12 integration tests |
| 3 | React Hooks | `useAdmissionProbability.js` | 8 hook tests |
| 4 | UI Components | `MoneySavedWidget.jsx` | 15 component tests |
| 5 | Feature Flags | Dashboard integration | 0 regressions verified |
| 6 | E2E Testing | Full user flows | 8 E2E tests |
| 7 | Polish & Deploy | Bug fixes, docs | All tests green |

---

## ✅ Ready to Start?

**Next Command**:
```bash
# Create baseline snapshot
npm test -- --run --reporter=json > baseline_tests.json
echo "$(date): Baseline captured" >> build.log

# Create first module directory
mkdir -p src/services/matching
touch src/services/matching/admissionProbability.js
touch src/services/matching/admissionProbability.test.js

# Start TDD cycle
npm test -- --watch src/services/matching/admissionProbability.test.js
```

**First Test to Write** (RED → GREEN → REFACTOR):
```javascript
// src/services/matching/admissionProbability.test.js
import { describe, it, expect } from 'vitest';
import { calculateGPAFactor } from './admissionProbability';

describe('calculateGPAFactor', () => {
  it('should return 2.0 for GPA way above school average', () => {
    const result = calculateGPAFactor(4.0, 3.3, 3.8);
    expect(result).toBe(2.0);
  });
});

// Run test: npm test
// Expected: ❌ FAIL (function doesn't exist yet - RED phase)

// Now implement minimal code to pass (GREEN phase)
// Then refactor (REFACTOR phase)
```

---

**Status**: Implementation plan complete
**Approach**: TDD, modular, zero regression
**Estimated Duration**: 7 days (40 hours)
**Test Coverage Target**: 95%+
**Ready to Build**: ✅
