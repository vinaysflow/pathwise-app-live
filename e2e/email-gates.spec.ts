import { test, expect } from '@playwright/test';

/**
 * Email Gates E2E Tests
 *
 * TDD Approach: Tests verify email capture gates work correctly
 * for guest users before allowing access to premium features.
 *
 * Features tested:
 * 1. Scholarship Filtering (60% CR, +240/week)
 * 2. EFC Calculator (65% CR, +195/week)
 */

test.describe('Email Gates - Guest User Flow', () => {

  test.beforeEach(async ({ page }) => {
    // Clear storage to ensure we're testing as a guest
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();

      // Set a complete guest profile (required to access scholarships/financial-aid)
      const guestProfile = {
        grade: '12',
        homeState: 'CA',
        gpa: 3.7,
        sat: 1300,
        budget: 'moderate',
        major: 'Computer Science',
        profile_complete: true
      };
      localStorage.setItem('pathwise-profile', JSON.stringify(guestProfile));
    });
  });

  test('🎯 Scholarship Filtering: Guest user sees email gate when filtering scholarships', async ({ page }) => {
    // ARRANGE: Navigate to scholarships page as guest
    await page.goto('/scholarships');

    // Wait for page to load
    await page.waitForLoadState('domcontentloaded');

    // Email gate may appear immediately if a category is auto-selected, or after clicking
    // First check if modal is already visible
    const modalVisible = await page.locator('text=/Save Your College List/i').first().isVisible().catch(() => false);

    if (!modalVisible) {
      // Modal not visible yet, click a category button to trigger it
      await page.waitForSelector('button:has-text("Likely Aid")', { timeout: 10000 });
      const likelyButton = page.locator('button:has-text("Likely Aid")').first();
      await likelyButton.click();
    }

    // ASSERT: Email gate modal should be visible (either from page load or after click)
    await expect(page.locator('text=/Save Your College List/i').first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('input[type="email"]')).toBeVisible();

    // ACT: Fill email and submit
    await page.fill('input[type="email"]', 'test-scholarship@example.com');
    await page.click('button:has-text("Save My List")');

    // ASSERT: Success message appears
    await expect(page.locator('text=/Check Your Email|sent a login link/i').first()).toBeVisible({ timeout: 5000 });
  });

  test('💰 EFC Calculator: Guest user sees email gate when calculating EFC', async ({ page }) => {
    // ARRANGE: Navigate to financial aid page as guest
    await page.goto('/financial-aid');
    await page.waitForLoadState('networkidle');

    // Fill out EFC form fields
    await page.fill('input[name="parentIncome"]', '75000');
    await page.fill('input[name="studentIncome"]', '5000');
    await page.fill('input[name="parentAssets"]', '50000');
    await page.fill('input[name="studentAssets"]', '10000');

    // ACT: Try to calculate EFC
    const calculateButton = page.locator('button:has-text("Calculate EFC")').first();
    await expect(calculateButton).toBeVisible();
    await calculateButton.click();

    // ASSERT: Email gate modal should appear
    await expect(page.locator('text=/Save Your College List|Create a free account/i').first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('input[type="email"]')).toBeVisible();

    // ACT: Fill email and submit
    await page.fill('input[type="email"]', 'test-efc@example.com');
    await page.click('button:has-text("Save My List")');

    // ASSERT: Success message appears
    await expect(page.locator('text=/Check Your Email|sent a login link/i')).toBeVisible({ timeout: 5000 });
  });

  test('🔓 Scholarship Filtering: After email capture, user can filter scholarships', async ({ page }) => {
    // ARRANGE: Simulate email already captured
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('pathwise_captured_email', 'test@example.com');
    });

    await page.goto('/scholarships');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('text=/All Scholarships|Likely Aid/i', { timeout: 10000 });

    // ACT: Try to filter scholarships
    const priorityButton = page.locator('button:has-text("Priority")').first();
    await priorityButton.click();

    // ASSERT: No email gate should appear (action executes directly)
    await page.waitForTimeout(1000);

    // ASSERT: Active category should change (button should be highlighted)
    await expect(priorityButton).toHaveClass(/bg-blue-500|active/);
  });

  test('✅ EFC Calculator: After email capture, calculation proceeds', async ({ page }) => {
    // ARRANGE: Simulate email already captured
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('pathwise_captured_email', 'test@example.com');
    });

    await page.goto('/financial-aid');
    await page.waitForLoadState('networkidle');

    // Fill form
    await page.fill('input[name="parentIncome"]', '60000');
    await page.fill('input[name="studentIncome"]', '0');

    // ACT: Calculate EFC
    await page.click('button:has-text("Calculate EFC")');

    // ASSERT: Calculation result should appear (no email gate)
    await expect(page.locator('text=/Estimated EFC|Expected Family Contribution/i').first()).toBeVisible({ timeout: 3000 });
  });
});

test.describe('Email Gates - Authenticated User Flow', () => {

  test('🔐 Authenticated user bypasses scholarship filtering gate', async ({ page }) => {
    // ARRANGE: Simulate authenticated user with profile
    await page.goto('/');
    await page.evaluate(() => {
      const profile = {
        gpa: 3.5,
        sat: 1300,
        major: 'Computer Science',
        homeState: 'CA',
        profile_complete: true
      };
      localStorage.setItem('pathwise-profile', JSON.stringify(profile));
      localStorage.setItem('pathwise_captured_email', 'authenticated@example.com');
    });

    await page.goto('/scholarships');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('text=/Likely Aid|Priority/i', { timeout: 10000 });

    // ACT: Filter scholarships
    await page.click('button:has-text("Likely Aid")');

    // ASSERT: No email gate appears
    await page.waitForTimeout(1000);
    const emailModal = page.locator('text=/Save Your College List/i');
    await expect(emailModal).not.toBeVisible();
  });
});

test.describe('Email Gate Modal Behavior', () => {

  test.beforeEach(async ({ page }) => {
    // Set up guest profile for modal tests
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      const guestProfile = {
        grade: '12',
        homeState: 'CA',
        gpa: 3.7,
        sat: 1300,
        budget: 'moderate',
        major: 'Computer Science',
        profile_complete: true
      };
      localStorage.setItem('pathwise-profile', JSON.stringify(guestProfile));
    });
  });

  test('📧 Email validation works correctly', async ({ page }) => {
    await page.goto('/scholarships');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('button:has-text("Likely Aid")', { timeout: 10000 });

    // Trigger email gate
    await page.click('button:has-text("Likely Aid")');
    await expect(page.locator('input[type="email"]')).toBeVisible({ timeout: 5000 });

    // Try to submit with invalid email
    await page.fill('input[type="email"]', 'invalid-email');
    await page.click('button:has-text("Save My List")');

    // Browser native validation should prevent submission
    const emailInput = page.locator('input[type="email"]');
    const isValid = await emailInput.evaluate((el: HTMLInputElement) => el.validity.valid);
    expect(isValid).toBe(false);
  });

  test('❌ Modal can be dismissed', async ({ page }) => {
    await page.goto('/scholarships');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('button:has-text("Priority")', { timeout: 10000 });

    // Trigger email gate
    await page.click('button:has-text("Priority")');
    await expect(page.locator('text=/Save Your College List/i')).toBeVisible({ timeout: 5000 });

    // Dismiss modal (click outside or X button)
    const closeButton = page.locator('button[aria-label="Close"], button:has-text("×")').first();
    if (await closeButton.isVisible()) {
      await closeButton.click();
    } else {
      // Click backdrop
      await page.keyboard.press('Escape');
    }

    // Modal should disappear
    await expect(page.locator('text=/Save Your College List/i')).not.toBeVisible({ timeout: 2000 });
  });
});

test.describe('Email Gate Analytics Metadata', () => {

  test.beforeEach(async ({ page }) => {
    // Set up guest profile for analytics tests
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      const guestProfile = {
        grade: '12',
        homeState: 'CA',
        gpa: 3.7,
        sat: 1300,
        budget: 'moderate',
        major: 'Computer Science',
        profile_complete: true
      };
      localStorage.setItem('pathwise-profile', JSON.stringify(guestProfile));
    });
  });

  test('📊 Scholarship gate includes correct metadata', async ({ page, context }) => {
    // Listen for console logs to verify metadata
    const logs: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'log' && msg.text().includes('gateAction')) {
        logs.push(msg.text());
      }
    });

    await page.goto('/scholarships');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('button:has-text("Reach")', { timeout: 10000 });

    // Trigger email gate
    await page.click('button:has-text("Reach")');

    // Verify console logs contain expected metadata
    await page.waitForTimeout(1000);
    const hasMetadata = logs.some(log =>
      log.includes('Filter Scholarships') ||
      log.includes('category') ||
      log.includes('reach')
    );
    expect(hasMetadata).toBeTruthy();
  });
});
