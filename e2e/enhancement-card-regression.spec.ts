import { test, expect } from '@playwright/test';

/**
 * Test for Enhancement Card Regression
 *
 * USER FLOW:
 * 1. Complete quick search
 * 2. See results with enhancement card
 * 3. Click enhance profile
 * 4. Submit enhanced profile (even without filling optional fields)
 * 5. Navigate back to results
 * 6. EXPECTED: Enhancement card should NOT appear
 * 7. ACTUAL (before fix): Enhancement card still appears
 */

test.describe('Enhancement Card Regression', () => {
  test('Enhancement card disappears after submitting enhanced profile', async ({ page }) => {
    // Step 1: Complete quick search
    await page.goto('http://localhost:3003/profile-setup');

    // Fill quick profile
    await page.selectOption('select[name="grade"]', '12');
    await page.selectOption('select[name="state"]', 'CA');
    await page.fill('input[name="gpa"]', '3.5');
    await page.selectOption('select[name="test_type"]', 'SAT');
    await page.fill('input[name="sat_score"]', '1400');
    await page.check('input[value="Computer Science"]');
    await page.selectOption('select[name="budget"]', '30000-50000');

    await page.click('button:has-text("Find My Colleges")');

    // Wait for results page
    await page.waitForURL('**/results');
    await page.waitForTimeout(3000); // Wait for matching to complete

    // Step 2: Verify enhancement card appears
    const enhancementCardBefore = await page.locator('text=Get Better Matches').isVisible();
    expect(enhancementCardBefore).toBe(true);
    console.log('✓ Enhancement card visible before enhancement');

    // Step 3: Click enhance profile
    await page.click('button:has-text("Add Basic Info")');

    // Wait for enhanced profile page
    await page.waitForURL('**/profile-setup');

    // Step 4: Submit form WITHOUT filling optional fields
    await page.click('button:has-text("Continue")');

    // Wait for navigation back to results
    await page.waitForURL('**/results');
    await page.waitForTimeout(2000); // Wait for profile reload

    // Step 5: Verify enhancement card does NOT appear
    const enhancementCardAfter = await page.locator('text=Get Better Matches').isVisible();
    expect(enhancementCardAfter).toBe(false);
    console.log('✓ Enhancement card hidden after enhancement');
  });

  test('Portfolio recommendations still work after fix', async ({ page }) => {
    // Quick test that portfolio recommendations aren't broken
    await page.goto('http://localhost:3003/profile-setup');

    // Complete quick search
    await page.selectOption('select[name="grade"]', '12');
    await page.selectOption('select[name="state"]', 'CA');
    await page.fill('input[name="gpa"]', '3.5');
    await page.check('input[value="Computer Science"]');
    await page.selectOption('select[name="budget"]', '30000-50000');

    await page.click('button:has-text("Find My Colleges")');
    await page.waitForURL('**/results');
    await page.waitForTimeout(3000);

    // Add a school to applications
    const addButton = await page.locator('button:has-text("Add to Applications")').first();
    await addButton.click();
    await page.waitForTimeout(1000);

    // Navigate to dashboard
    await page.goto('http://localhost:5173/dashboard');
    await page.waitForTimeout(2000);

    // Verify portfolio recommendations component renders
    const portfolioCard = await page.locator('text=Portfolio Balance').isVisible();
    expect(portfolioCard).toBe(true);
    console.log('✓ Portfolio recommendations visible on dashboard');
  });
});
