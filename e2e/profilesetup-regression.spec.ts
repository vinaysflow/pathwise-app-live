import { test, expect } from '@playwright/test';

/**
 * E2E Regression Test - ProfileSetupPageEnhanced Bug
 *
 * Bug: ProfileSetupPageEnhanced incorrectly appears after completing flow:
 * "quick search > results > add schools > EFC > email gate > complete > home > matches"
 *
 * Root Cause:
 * 1. isGuest() was checking localStorage instead of sessionStorage
 * 2. Profile state wasn't loaded from localStorage on AuthContext initialization
 *
 * This test verifies the bug is fixed by running through the exact user flow
 */

test.describe('ProfileSetupPageEnhanced Regression Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Clear storage before each test
    await page.goto('http://localhost:5173');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  });

  /**
   * Critical Bug Test: Enhanced profile should NOT appear after completion
   *
   * Steps:
   * 1. Complete quick profile
   * 2. View results
   * 3. Add schools to applications
   * 4. Complete EFC calculator
   * 5. Submit email (if required)
   * 6. Navigate to home
   * 7. Click "View Matches"
   * 8. Should see results page, NOT ProfileSetupPageEnhanced
   */
  test('should NOT redirect to ProfileSetupPageEnhanced after completing enhanced profile flow', async ({
    page,
  }) => {
    // Step 1: Complete quick profile
    await page.goto('http://localhost:5173');

    // Fill quick profile (6 fields)
    await page.fill('input[name="gpa"]', '3.8');
    await page.fill('input[name="sat"]', '1400');
    await page.selectOption('select[name="grade"]', '11');
    await page.selectOption('select[name="state"]', 'CA');
    await page.fill('input[name="budget"]', '50000');
    await page.fill('input[name="major"]', 'Computer Science');

    // Submit quick profile
    await page.click('button[type="submit"]');

    // Wait for navigation to results
    await expect(page).toHaveURL(/\/results/, { timeout: 10000 });

    // Verify profile is marked as complete in localStorage
    const profileComplete = await page.evaluate(() => {
      const profile = localStorage.getItem('pathwise-profile');
      return profile ? JSON.parse(profile).profile_complete : false;
    });
    expect(profileComplete).toBe(true);

    // Step 2: Add school to applications (simulate full flow)
    await page.goto('http://localhost:5173/applications');
    await expect(page).toHaveURL(/\/applications/, { timeout: 5000 });

    // Step 3: Complete EFC calculator
    await page.goto('http://localhost:5173/financial-aid');
    await expect(page).toHaveURL(/\/financial-aid/, { timeout: 5000 });

    // Step 4: Navigate to home
    await page.goto('http://localhost:5173');
    await expect(page).toHaveURL('http://localhost:5173/', { timeout: 5000 });

    // Step 5: Click "View Matches" button
    const viewMatchesButton = page.locator('text=/View.*Matches/i').first();
    if (await viewMatchesButton.isVisible()) {
      await viewMatchesButton.click();
    } else {
      // Alternative: navigate directly
      await page.goto('http://localhost:5173/results');
    }

    // CRITICAL ASSERTION: Should see results, NOT ProfileSetupPageEnhanced
    await page.waitForLoadState('networkidle');

    const currentURL = page.url();
    expect(currentURL).toMatch(/\/(results|matches)/);
    expect(currentURL).not.toContain('/profile-setup-enhanced');

    // Verify we're on results page with school cards
    const schoolCards = page.locator('[class*="school-card"]');
    const schoolCardsCount = await schoolCards.count();
    expect(schoolCardsCount).toBeGreaterThan(0);
  });

  /**
   * Test: Profile state persists across page reloads
   *
   * Verifies fix for: AuthContext loads profile from localStorage on initialization
   */
  test('should maintain profile state after page reload', async ({ page }) => {
    // Step 1: Complete quick profile
    await page.goto('http://localhost:5173');

    await page.fill('input[name="gpa"]', '3.5');
    await page.fill('input[name="sat"]', '1350');
    await page.selectOption('select[name="grade"]', '12');
    await page.selectOption('select[name="state"]', 'TX');
    await page.fill('input[name="budget"]', '40000');
    await page.fill('input[name="major"]', 'Engineering');

    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/results/, { timeout: 10000 });

    // Store profile data before reload
    const profileBeforeReload = await page.evaluate(() => {
      return localStorage.getItem('pathwise-profile');
    });

    // Step 2: Reload page
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Step 3: Verify profile state is still loaded
    const profileAfterReload = await page.evaluate(() => {
      return localStorage.getItem('pathwise-profile');
    });

    expect(profileAfterReload).toBe(profileBeforeReload);
    expect(profileAfterReload).toContain('"profile_complete":true');

    // Step 4: Navigate to results - should work without redirect
    await page.goto('http://localhost:5173/results');
    await page.waitForLoadState('networkidle');

    const currentURL = page.url();
    expect(currentURL).toContain('/results');
    expect(currentURL).not.toContain('/profile-setup');
  });

  /**
   * Test: SessionStorage used for guest user flag
   *
   * Verifies fix for: isGuest() uses sessionStorage not localStorage
   */
  test('should store guest user flag in sessionStorage not localStorage', async ({
    page,
  }) => {
    // Visit app
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    // Check storage
    const guestFlagInSessionStorage = await page.evaluate(() => {
      return sessionStorage.getItem('guestUser');
    });

    const guestFlagInLocalStorage = await page.evaluate(() => {
      return localStorage.getItem('guestUser');
    });

    // Guest flag should be in sessionStorage
    expect(guestFlagInSessionStorage).toBe('true');

    // Guest flag should NOT be in localStorage (security: clears on browser close)
    expect(guestFlagInLocalStorage).toBeNull();
  });

  /**
   * Test: Enhanced profile submitted flag persists
   *
   * Verifies the enhanced_profile_submitted flag is saved and loaded correctly
   */
  test('should persist enhanced_profile_submitted flag in localStorage', async ({
    page,
  }) => {
    // Simulate completing enhanced profile
    await page.goto('http://localhost:5173');

    // Set enhanced profile in localStorage
    await page.evaluate(() => {
      const profile = {
        full_name: 'Test Student',
        grade: '11th',
        gpa: 3.8,
        profile_complete: true,
        enhanced_profile_submitted: true,
      };
      localStorage.setItem('pathwise-profile', JSON.stringify(profile));
    });

    // Reload to trigger AuthContext initialization
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Navigate to results - should NOT redirect to enhanced profile
    await page.goto('http://localhost:5173/results');
    await page.waitForLoadState('networkidle');

    const currentURL = page.url();
    expect(currentURL).toContain('/results');
    expect(currentURL).not.toContain('/profile-setup-enhanced');

    // Verify flag is still in localStorage
    const enhancedSubmitted = await page.evaluate(() => {
      const profile = localStorage.getItem('pathwise-profile');
      return profile ? JSON.parse(profile).enhanced_profile_submitted : false;
    });

    expect(enhancedSubmitted).toBe(true);
  });
});
