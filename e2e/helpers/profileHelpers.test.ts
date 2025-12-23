/**
 * Profile Helpers - Isolated Testing
 *
 * PURPOSE: Verify helper module works before using it everywhere
 * This test runs the helper in isolation to catch any issues early
 *
 * TEST STRATEGY:
 * 1. Complete onboarding flow
 * 2. Use fillQuickProfile() helper
 * 3. Verify navigation to results page
 * 4. Verify results are displayed
 */

import { test, expect } from '@playwright/test';
import { fillQuickProfile } from './profileHelpers';
import { TEST_CONFIG } from '../config/test.config';
import { CA_RESIDENT_PROFILE, TX_RESIDENT_PROFILE } from '../config/testProfiles';

test.describe('Profile Helpers - Isolated Testing', () => {
  test.setTimeout(TEST_CONFIG.timeouts.standardTest);

  test('should fill complete profile successfully', async ({ page }) => {
    console.log('🧪 Testing profile helpers in isolation...');

    // Navigate to app entry point
    await page.goto(TEST_CONFIG.getURL('splash'));
    console.log('✅ Navigated to splash page');

    // Complete onboarding flow - be explicit and wait for each step
    // Step 1: Click splash button
    const splashButton = page.locator('button:has-text("Try it for FREE")');
    await splashButton.waitFor({ state: 'visible', timeout: 5000 });
    await splashButton.click();
    console.log('✅ Clicked splash button');

    // Step 2: Handle age verification modal
    const ageButton = page.locator('button:has-text("Yes, I\'m 13+")');
    await ageButton.waitFor({ state: 'visible', timeout: 5000 });
    await ageButton.click();
    console.log('✅ Completed age verification');

    // Step 3: Handle consent dialog
    const consentButton = page.locator('button:has-text("I Accept - Let\'s Go!")');
    await consentButton.waitFor({ state: 'visible', timeout: 5000 });
    await consentButton.click();
    console.log('✅ Completed consent');

    // Wait for Quick Profile page to load
    await page.waitForSelector('h1:has-text("Tell Us About Yourself")', { timeout: 10000 });
    console.log('✅ Quick Profile page loaded');

    // TEST THE HELPER - This is what we're verifying
    // Using centralized test profile for consistency
    await fillQuickProfile(page, CA_RESIDENT_PROFILE);

    // Verify we reached results page
    await expect(page).toHaveURL(/results/);
    console.log('✅ Successfully navigated to results page');

    // Verify schools are actually displayed (not just the counter)
    // The enhanced profile gate may still show, but schools render below it
    // Just verify that at least one school heading (h3) is visible
    await page.locator('h3').first().waitFor({
      state: 'visible',
      timeout: 15000
    });
    console.log('✅ School cards are displayed');

    console.log('🎉 Helper test passed! Module is working correctly.');
  });

  test('should handle partial profile data', async ({ page }) => {
    console.log('🧪 Testing helper with partial data...');

    // Navigate and complete onboarding
    await page.goto(TEST_CONFIG.getURL('splash'));

    // Step 1: Click splash button
    const splashButton = page.locator('button:has-text("Try it for FREE")');
    await splashButton.waitFor({ state: 'visible', timeout: 5000 });
    await splashButton.click();
    console.log('✅ Clicked splash button');

    // Step 2: Handle age verification modal
    const ageButton = page.locator('button:has-text("Yes, I\'m 13+")');
    await ageButton.waitFor({ state: 'visible', timeout: 5000 });
    await ageButton.click();
    console.log('✅ Completed age verification');

    // Step 3: Handle consent dialog
    const consentButton = page.locator('button:has-text("I Accept - Let\'s Go!")');
    await consentButton.waitFor({ state: 'visible', timeout: 5000 });
    await consentButton.click();
    console.log('✅ Completed consent');

    await page.waitForSelector('h1:has-text("Tell Us About Yourself")', { timeout: 10000 });

    // Test with different profile - Texas resident
    await fillQuickProfile(page, TX_RESIDENT_PROFILE);

    // Verify navigation
    await expect(page).toHaveURL(/results/);
    console.log('✅ Partial data test passed!');
  });
});
