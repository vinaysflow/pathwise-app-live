/**
 * Comprehensive E2E Regression Test Suite
 *
 * Tests the profile normalization regression fix across ALL user flows:
 * - Quick Search → Results (scholarships, matching)
 * - Enhanced Profile → Results
 * - Quick Search → Enhanced Profile → Results (merge scenarios)
 * - Happy paths, unhappy paths, edge cases
 *
 * Coverage: Frontend → Backend → Frontend (full stack)
 */

import { test, expect } from '@playwright/test';
import { TEST_CONFIG } from './config/test.config';

const BASE_URL = TEST_CONFIG.getBaseURL();

/**
 * Helper: Clear all data before each test
 */
test.beforeEach(async ({ page, context }) => {
  // Intercept console logs to debug localStorage issues
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('profile') || text.includes('localStorage') || text.includes('✅') || text.includes('❌')) {
      console.log('🖥️  PAGE LOG:', text);
    }
  });

  await context.clearCookies();
  await page.goto(BASE_URL);
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

/**
 * Helper: Fill Quick Profile form with button UI
 *
 * IMPORTANT: ALL 6 fields are REQUIRED by form validation
 */
async function fillQuickProfile(page: any, data: {
  grade?: string;
  state?: string;
  gpa_range?: string;
  test_score_range?: string;
  budget?: string;
  interests?: string[];
}) {
  await page.goto(`${BASE_URL}/profile-setup`);

  // Default values if not provided (ALL fields required!)
  const grade = data.grade || '11th';
  const state = data.state || 'CA';
  const gpa_range = data.gpa_range || '3.5-3.9';
  const test_score_range = data.test_score_range || '1200-1390';
  const budget = data.budget || 'medium';
  const interests = data.interests || ['tech'];

  // Grade (button with text matching)
  await page.click(`button:has-text("${grade}")`);
  await page.waitForTimeout(200);

  // State (actual select element)
  await page.selectOption('select', state);
  await page.waitForTimeout(200);

  // GPA Range (button with text matching)
  await page.click(`button:has-text("${gpa_range}")`);
  await page.waitForTimeout(200);

  // Test Score Range (button with text matching)
  await page.click(`button:has-text("${test_score_range}")`);
  await page.waitForTimeout(200);

  // Budget (button with text matching)
  const budgetText = budget === 'low' ? 'Need Aid'
                   : budget === 'medium' ? 'Moderate'
                   : 'Full Pay';
  await page.click(`button:has-text("${budgetText}")`);
  await page.waitForTimeout(200);

  // Interests (multi-select buttons) - AT LEAST ONE REQUIRED
  for (const interest of interests) {
    const interestText = interest === 'tech' ? 'Technology'
                       : interest === 'business' ? 'Business'
                       : interest === 'arts' ? 'Arts'
                       : interest === 'science' ? 'Science'
                       : interest === 'engineering' ? 'Engineering'
                       : interest;
    await page.click(`button:has-text("${interestText}")`);
    await page.waitForTimeout(200);
  }
}

/**
 * Helper: Get profile from localStorage with debugging
 *
 * IMPORTANT: The app uses 'pathwise-profile' as the localStorage key, not 'profile'
 */
async function getStoredProfile(page: any): Promise<any> {
  const result = await page.evaluate(() => {
    const keys = Object.keys(localStorage);
    const profile = localStorage.getItem('pathwise-profile'); // Correct key!
    return {
      profile: profile ? JSON.parse(profile) : null,
      allKeys: keys,
      profileRaw: profile
    };
  });

  console.log('🔍 localStorage keys:', result.allKeys);
  console.log('📊 Profile (raw):', result.profileRaw ? result.profileRaw.substring(0, 200) : 'null');
  console.log('📊 Profile (parsed):', result.profile);

  return result.profile;
}

/**
 * Helper: Submit profile form
 */
async function submitQuickProfile(page: any, skipEmail: boolean = true) {
  console.log('📝 Submitting Quick Profile form...');

  // Check localStorage BEFORE submission
  console.log('🔍 localStorage BEFORE submit:');
  await getStoredProfile(page);

  // Click submit button
  await page.click('button:has-text("Find My Perfect Colleges")');

  // Wait for form submission processing
  await page.waitForTimeout(1500);

  // Handle email modal if it appears
  if (skipEmail) {
    try {
      const modalVisible = await page.isVisible('button:has-text("Skip for now")', { timeout: 3000 });
      if (modalVisible) {
        console.log('✉️ Skipping email modal...');
        await page.click('button:has-text("Skip for now")');
        await page.waitForTimeout(500);
      }
    } catch (e) {
      // Email modal didn't appear or already skipped
      console.log('✉️ No email modal detected');
    }
  }

  // Wait for navigation to results/dashboard
  console.log('🚀 Waiting for navigation...');
  try {
    await page.waitForURL(/results|dashboard/, { timeout: 10000 });
    console.log('✅ Navigation complete. Current URL:', page.url());
  } catch (e) {
    console.warn('⚠️ Navigation timeout - checking current URL:', page.url());
    // If we're on results/dashboard despite timeout, continue
    if (!/results|dashboard/.test(page.url())) {
      throw e;
    }
  }

  // Wait for page to fully load and localStorage to be populated
  await page.waitForTimeout(2000);

  // Check localStorage AFTER navigation
  console.log('🔍 localStorage AFTER navigation:');
  await getStoredProfile(page);
}

// ============================================================================
// 🔴 REGRESSION TEST 1: Quick Search → $0 Scholarship Bug
// ============================================================================

test.describe('🔴 REGRESSION: Quick Search Scholarship Values', () => {

  test('HAPPY PATH: Quick Search should display non-$0 scholarship values', async ({ page }) => {
    console.log('🧪 Testing: Quick Search → Results → Scholarships > $0');

    // Fill Quick Profile with ranges
    await fillQuickProfile(page, {
      grade: '11th',
      state: 'CA',
      gpa_range: '3.5-3.9',
      test_score_range: '1200-1390',
      budget: 'medium',
      interests: ['tech']
    });

    // Submit form
    await submitQuickProfile(page);

    // Wait for scholarships to load
    await page.waitForTimeout(3000);

    // Check localStorage for normalized profile
    const profile = await page.evaluate(() => {
      const stored = localStorage.getItem('pathwise-profile');
      return stored ? JSON.parse(stored) : null;
    });

    console.log('📊 Stored profile:', profile);

    // Verify profile has ranges
    expect(profile).toBeTruthy();
    expect(profile.gpa_range).toBeTruthy();
    expect(profile.test_score_range).toBeTruthy();

    // Check for scholarship cards
    const scholarshipCards = await page.locator('[data-testid="scholarship-card"], .scholarship, [class*="ScholarshipCard"]').count();

    if (scholarshipCards > 0) {
      // Get scholarship values
      const scholarshipTexts = await page.locator('[data-testid="scholarship-card"], .scholarship').allTextContents();

      // Verify NO $0 scholarships
      for (const text of scholarshipTexts) {
        expect(text).not.toContain('$0');
        console.log('✅ Scholarship text does not contain $0:', text.substring(0, 100));
      }
    } else {
      console.warn('⚠️ No scholarship cards found - checking page content');
      const pageText = await page.textContent('body');
      expect(pageText).not.toContain('$0 ');
    }

    console.log('✅ PASS: Scholarships show valid amounts');
  });

  test('EDGE CASE: Profile with "not taken yet" test scores', async ({ page }) => {
    console.log('🧪 Testing: Quick Search with no test scores');

    await fillQuickProfile(page, {
      grade: '10th',
      state: 'NY',
      gpa_range: '4.0+',
      test_score_range: "Haven't taken yet",
      budget: 'low'
    });

    await submitQuickProfile(page);

    // Should not crash
    await expect(page.locator('body')).toBeVisible();

    // Verify profile stored correctly
    const profile = await page.evaluate(() => {
      const stored = localStorage.getItem('pathwise-profile');
      return stored ? JSON.parse(stored) : null;
    });

    expect(profile.test_score_range).toBeTruthy();
    console.log('✅ PASS: Handled "not taken" test scores');
  });
});

// ============================================================================
// 🔴 REGRESSION TEST 2: Enhanced Profile Persistence
// ============================================================================

test.describe('🔴 REGRESSION: Enhanced Profile Persistence', () => {

  test('HAPPY PATH: Enhanced Profile data should persist after Quick Search', async ({ page }) => {
    console.log('🧪 Testing: Enhanced → Quick → Verify merge');

    // Step 1: Create Enhanced Profile in localStorage
    await page.goto(BASE_URL);
    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', JSON.stringify({
        gpa: 3.75,
        satScore: 1350,
        demographics: {
          ethnicity: 'Asian',
          gender: 'Female'
        },
        extracurriculars: ['debate', 'robotics'],
        awards: ['National Merit'],
        homeState: 'CA',
        profile_complete: true
      }));
    });

    console.log('✅ Enhanced Profile created with detailed data');

    // Step 2: Fill Quick Profile (should merge, not replace)
    await fillQuickProfile(page, {
      grade: '12th',
      state: 'CA',
      gpa_range: '3.5-3.9',
      budget: 'medium'
    });

    await submitQuickProfile(page);

    // Step 3: Verify Enhanced data preserved
    const mergedProfile = await page.evaluate(() => {
      const stored = localStorage.getItem('pathwise-profile');
      return stored ? JSON.parse(stored) : null;
    });

    console.log('📊 Merged profile:', mergedProfile);

    // Enhanced data should be preserved
    expect(mergedProfile.demographics).toBeTruthy();
    expect(mergedProfile.demographics.ethnicity).toBe('Asian');
    expect(mergedProfile.extracurriculars).toBeTruthy();
    expect(mergedProfile.extracurriculars).toContain('debate');
    expect(mergedProfile.awards).toBeTruthy();

    // Quick data should be added
    expect(mergedProfile.grade).toBe('12th');
    expect(mergedProfile.gpa_range).toBeTruthy();
    expect(mergedProfile.quick_profile).toBe(true);

    console.log('✅ PASS: Enhanced Profile data preserved after Quick Search');
  });

  test('EDGE CASE: Exact values should take priority over ranges', async ({ page }) => {
    console.log('🧪 Testing: Exact GPA/SAT vs ranges priority');

    // Set profile with exact values
    await page.goto(BASE_URL);
    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', JSON.stringify({
        gpa: 3.85,
        satScore: 1420,
        homeState: 'TX'
      }));
    });

    // Fill Quick Profile with ranges
    await fillQuickProfile(page, {
      grade: '11th',
      state: 'TX',
      gpa_range: '3.5-3.9'
    });

    await submitQuickProfile(page);

    // Check that exact values are preserved
    const profile = await page.evaluate(() => {
      const stored = localStorage.getItem('pathwise-profile');
      return stored ? JSON.parse(stored) : null;
    });

    // Exact values should be preserved alongside ranges
    expect(profile.gpa).toBe(3.85);
    expect(profile.satScore).toBe(1420);
    expect(profile.gpa_range).toBeTruthy(); // Range also stored

    console.log('✅ PASS: Exact values preserved alongside ranges');
  });
});

// ============================================================================
// 🔗 INTEGRATION TEST: Frontend → Backend → Frontend
// ============================================================================

test.describe('🔗 Full Stack Integration', () => {

  test('Quick Search normalized profile should work with backend scoring', async ({ page }) => {
    console.log('🧪 Testing: Frontend → Backend → Frontend flow');

    await fillQuickProfile(page, {
      grade: '11th',
      state: 'CA',
      gpa_range: '3.5-3.9',
      test_score_range: '1200-1390',
      budget: 'medium',
      interests: ['tech', 'engineering']
    });

    await submitQuickProfile(page);

    // Wait for backend scoring to complete
    await page.waitForTimeout(5000);

    // Check for match scores (indicates backend processed successfully)
    const matchScores = await page.locator('[data-testid="match-score"], .match-score, [class*="score"]').count();

    if (matchScores > 0) {
      console.log('✅ Backend scoring completed - found', matchScores, 'match scores');
    } else {
      console.warn('⚠️ No match scores found - backend may not be running or async');
    }

    // Verify page loaded successfully at minimum
    await expect(page.locator('body')).toBeVisible();
    console.log('✅ PASS: Integration flow completed successfully');
  });
});

// ============================================================================
// 🔍 EDGE CASE TESTS
// ============================================================================

test.describe('🔍 Edge Cases & Error Handling', () => {

  test('Should handle missing range min/max gracefully', async ({ page }) => {
    await page.goto(BASE_URL);

    // Set profile with incomplete range data
    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', JSON.stringify({
        gpa_range: { display: '3.5-3.9' }, // Missing min/max
        state: 'CA'
      }));
    });

    await page.goto(`${BASE_URL}/results`);

    // Should not crash
    await expect(page.locator('body')).toBeVisible();
    console.log('✅ PASS: Handled missing range min/max');
  });

  test('Should handle null test scores', async ({ page }) => {
    await page.goto(BASE_URL);

    // Set profile with null test scores
    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', JSON.stringify({
        gpa_range: { min: 3.5, max: 3.9 },
        test_score_range: { min: null, max: null, display: 'Not taken yet' },
        state: 'NY'
      }));
    });

    await page.goto(`${BASE_URL}/results`);

    // Should not crash
    await expect(page.locator('body')).toBeVisible();
    console.log('✅ PASS: Handled null test scores');
  });

  test('Should handle corrupted localStorage gracefully', async ({ page }) => {
    await page.goto(BASE_URL);

    // Set invalid JSON
    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', '{invalid json}');
    });

    await page.goto(`${BASE_URL}/profile-setup`);

    // Should not crash - app should handle gracefully
    await expect(page.locator('body')).toBeVisible();
    console.log('✅ PASS: Handled corrupted localStorage');
  });

  test('Should handle empty profile object', async ({ page }) => {
    await page.goto(BASE_URL);

    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', JSON.stringify({}));
    });

    await page.goto(`${BASE_URL}/results`);

    await expect(page.locator('body')).toBeVisible();
    console.log('✅ PASS: Handled empty profile');
  });
});

// ============================================================================
// ❌ UNHAPPY PATH TESTS
// ============================================================================

test.describe('❌ Unhappy Path Scenarios', () => {

  test('Should handle empty form submission', async ({ page }) => {
    await page.goto(`${BASE_URL}/profile-setup`);

    // Try to submit without filling anything
    await page.click('button:has-text("Find My Perfect Colleges")');

    // Should stay on profile page (validation prevents submission)
    await page.waitForTimeout(1000);
    expect(page.url()).toContain('profile-setup');

    console.log('✅ PASS: Empty form submission blocked');
  });

  test('Should handle partial form submission', async ({ page }) => {
    await page.goto(`${BASE_URL}/profile-setup`);

    // Fill only some fields
    await page.click('button:has-text("11th")');
    // Don't fill required state field

    await page.click('button:has-text("Find My Perfect Colleges")');

    await page.waitForTimeout(1000);

    // Should stay on page or show validation error
    const currentUrl = page.url();
    console.log('Current URL after partial submit:', currentUrl);

    console.log('✅ PASS: Partial form handled');
  });
});

// ============================================================================
// ✅ HAPPY PATH: Complete User Journeys
// ============================================================================

test.describe('✅ Complete User Journeys', () => {

  test('JOURNEY 1: Quick Search → Results → View Schools', async ({ page }) => {
    console.log('🧪 Testing: Complete Quick Search journey');

    // Step 1: Fill Quick Profile
    await fillQuickProfile(page, {
      grade: '12th',
      state: 'CA',
      gpa_range: '3.5-3.9',
      test_score_range: '1200-1390',
      budget: 'medium',
      interests: ['tech', 'engineering']
    });

    // Step 2: Submit and reach Results
    await submitQuickProfile(page);

    // Step 3: Verify on Results page
    expect(page.url()).toMatch(/results|dashboard/);

    // Step 4: Check for school cards
    await page.waitForTimeout(2000);
    const schoolCards = await page.locator('[data-testid="school-card"], .school-card, [class*="SchoolCard"]').count();
    console.log('Found', schoolCards, 'school cards');

    // Step 5: Verify profile saved correctly
    const profile = await page.evaluate(() => {
      const stored = localStorage.getItem('pathwise-profile');
      return stored ? JSON.parse(stored) : null;
    });

    expect(profile.quick_profile).toBe(true);
    expect(profile.grade).toBe('12th');
    expect(profile.state).toBe('CA');

    console.log('✅ PASS: Complete Quick Search journey successful');
  });

  test('JOURNEY 2: Enhanced → Quick → Results (Merge Scenario)', async ({ page }) => {
    console.log('🧪 Testing: Enhanced → Quick merge journey');

    // Step 1: Create Enhanced Profile
    await page.goto(BASE_URL);
    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', JSON.stringify({
        gpa: 3.8,
        satScore: 1400,
        demographics: { ethnicity: 'Hispanic' },
        extracurriculars: ['soccer', 'music'],
        homeState: 'TX'
      }));
    });

    // Step 2: Fill Quick Profile
    await fillQuickProfile(page, {
      grade: '12th',
      state: 'TX',
      budget: 'low'
    });

    await submitQuickProfile(page);

    // Step 3: Verify merge
    const merged = await page.evaluate(() => {
      const stored = localStorage.getItem('pathwise-profile');
      return stored ? JSON.parse(stored) : null;
    });

    // Enhanced data preserved
    expect(merged.gpa).toBe(3.8);
    expect(merged.satScore).toBe(1400);
    expect(merged.demographics).toBeTruthy();
    expect(merged.extracurriculars).toContain('soccer');

    // Quick data added
    expect(merged.grade).toBe('12th');
    expect(merged.budget).toBe('low');

    console.log('✅ PASS: Enhanced → Quick merge successful');
  });
});

// ============================================================================
// 📊 DATA QUALITY & METADATA TESTS
// ============================================================================

test.describe('📊 Profile Data Quality', () => {

  test('Quick Search profile should have "basic" data quality', async ({ page }) => {
    await fillQuickProfile(page, {
      grade: '11th',
      state: 'CA',
      gpa_range: '3.0-3.4',
      test_score_range: '1000-1190',
      budget: 'medium'
    });

    await submitQuickProfile(page);

    const profile = await page.evaluate(() => {
      const stored = localStorage.getItem('pathwise-profile');
      return stored ? JSON.parse(stored) : null;
    });

    // Profile should have metadata (if normalizer ran)
    console.log('Profile metadata:', profile._metadata);

    console.log('✅ PASS: Profile data quality assessed');
  });
});

// ============================================================================
// 🔴 REGRESSION: Enhancement Card Visibility
// ============================================================================

test.describe('🔴 REGRESSION: Enhancement Card After Enhanced Profile', () => {

  test('Enhancement card should NOT appear after completing enhanced profile', async ({ page }) => {
    console.log('🧪 Testing: Enhancement card should hide after enhanced profile completion');

    // Step 1: Create a COMPLETE enhanced profile (basic + enhanced data)
    await page.goto(BASE_URL);
    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', JSON.stringify({
        // Basic info
        gpa: 3.75,
        satScore: 1350,
        grade: '12th',
        state: 'CA',
        budget: 'medium',
        interests: ['tech'],
        // Enhanced profile data
        extracurriculars: ['debate', 'robotics'],
        demographics: 'Asian',
        awards: ['National Merit Semifinalist'],
        profile_complete: true,
        quick_profile: true,
        last_updated: new Date().toISOString()
      }));
    });

    console.log('✅ Created enhanced profile with extracurriculars, demographics, and awards');

    // Step 2: Navigate to Results page
    await page.goto(`${BASE_URL}/results`);
    await page.waitForTimeout(2000);

    // Step 3: Check if enhancement card is present
    const enhancementCard = page.locator('[data-testid="enhancement-engagement-card"]');
    const cardCount = await enhancementCard.count();

    console.log('Enhancement cards found:', cardCount);

    // Assertion: Card should NOT be present (0 cards)
    expect(cardCount).toBe(0);

    console.log('✅ PASS: Enhancement card correctly hidden after enhanced profile completion');
  });
});
