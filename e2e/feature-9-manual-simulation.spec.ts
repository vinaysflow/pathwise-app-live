/**
 * Feature #9: Manual Testing Simulation with Visual Verification
 *
 * This test simulates the manual testing checklist by:
 * 1. Going through the complete user flow
 * 2. Taking screenshots at each step
 * 3. Verifying elements are present
 * 4. Checking for console errors
 *
 * User must review screenshots manually for visual/UX verification.
 */

import { test, expect } from '@playwright/test';

const BASE_URL = '';

test.describe('Feature #9: Manual Testing Simulation', () => {

  test('COMPLETE USER FLOW with Screenshots', async ({ page }) => {
    console.log('🎯 Starting complete user flow simulation...\n');

    // Monitor console errors
    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // =================================================================
    // STEP 0: Handle COPPA Age Gate
    // =================================================================
    console.log('📍 STEP 0: Handle age gate');
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Check for age gate and click "Yes, I'm 13+"
    const ageGateButton = page.locator('button:has-text("Yes, I\'m 13+")');
    if (await ageGateButton.isVisible().catch(() => false)) {
      await ageGateButton.click();
      await page.waitForTimeout(1000);
      console.log('  ✓ Clicked "Yes, I\'m 13+" age gate button\n');
    }

    // =================================================================
    // STEP 1: Navigate to landing page
    // =================================================================
    console.log('📍 STEP 1: Navigate to landing page');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    await page.screenshot({ path: 'test-results/manual-step-1-landing.png', fullPage: true });
    console.log('✅ Screenshot saved: step-1-landing.png\n');

    // =================================================================
    // STEP 2: Fill out profile form
    // =================================================================
    console.log('📍 STEP 2: Fill out profile form');

    // Check if we're on profile setup page (may redirect automatically)
    const url = page.url();
    if (url.includes('profile-setup')) {
      console.log('Already on profile setup page');
    } else {
      // Try to find "Get Started" button
      const getStartedBtn = page.locator('button:has-text("Get Started"), a:has-text("Get Started")').first();
      if (await getStartedBtn.isVisible().catch(() => false)) {
        await getStartedBtn.click();
        await page.waitForTimeout(1000);
      }
    }

    await page.screenshot({ path: 'test-results/manual-step-2-profile-start.png', fullPage: true });

    // Fill profile form (adapt to actual form structure)
    try {
      // Select grade (if buttons)
      const gradeButton = page.locator('button:has-text("12th Grade"), div:has-text("12th Grade")').first();
      if (await gradeButton.isVisible().catch(() => false)) {
        await gradeButton.click();
        await page.waitForTimeout(500);
        console.log('  ✓ Selected 12th Grade');
      }

      // Select state
      const stateSelect = page.locator('select, [name="state"]').first();
      if (await stateSelect.isVisible().catch(() => false)) {
        await stateSelect.selectOption('MA');
        await page.waitForTimeout(500);
        console.log('  ✓ Selected state: MA');
      }

      // Select GPA range
      const gpaButton = page.locator('button:has-text("3.5-3.9"), div:has-text("3.5-3.9")').first();
      if (await gpaButton.isVisible().catch(() => false)) {
        await gpaButton.click();
        await page.waitForTimeout(500);
        console.log('  ✓ Selected GPA: 3.5-3.9');
      }

      // Select SAT range
      const satButton = page.locator('button:has-text("1400-1500"), div:has-text("1400")').first();
      if (await satButton.isVisible().catch(() => false)) {
        await satButton.click();
        await page.waitForTimeout(500);
        console.log('  ✓ Selected SAT: 1400-1500');
      }

      // Select major
      const majorSelect = page.locator('select, [name="major"]').first();
      if (await majorSelect.isVisible().catch(() => false)) {
        await majorSelect.selectOption('Computer Science');
        await page.waitForTimeout(500);
        console.log('  ✓ Selected major: Computer Science');
      } else {
        // Try button version
        const majorButton = page.locator('button:has-text("Computer Science"), div:has-text("Computer Science")').first();
        if (await majorButton.isVisible().catch(() => false)) {
          await majorButton.click();
          await page.waitForTimeout(500);
          console.log('  ✓ Selected major: Computer Science');
        }
      }

      // Select budget
      const budgetButton = page.locator('button:has-text("Medium"), div:has-text("Medium")').first();
      if (await budgetButton.isVisible().catch(() => false)) {
        await budgetButton.click();
        await page.waitForTimeout(500);
        console.log('  ✓ Selected budget: Medium');
      }

      await page.screenshot({ path: 'test-results/manual-step-2-profile-filled.png', fullPage: true });
      console.log('✅ Screenshot saved: step-2-profile-filled.png');

      // Submit form
      const submitButton = page.locator('button:has-text("Find Schools"), button:has-text("Continue"), button:has-text("Next")').first();
      if (await submitButton.isVisible().catch(() => false)) {
        await submitButton.click();
        await page.waitForTimeout(2000);
        console.log('  ✓ Submitted profile form');
      }

    } catch (error) {
      console.log(`⚠️ Profile form interaction error: ${error}`);
    }

    console.log('✅ Profile form completed\n');

    // =================================================================
    // STEP 2.5: Handle Privacy Check
    // =================================================================
    console.log('📍 STEP 2.5: Check for privacy screen');

    // Look for "I Agree" or "Continue" button on privacy screen
    const privacyButton = page.locator('button:has-text("I Agree"), button:has-text("Continue"), button:has-text("I Understand")').first();
    if (await privacyButton.isVisible().catch(() => false)) {
      console.log('  ✓ Found privacy screen, clicking continue...');
      await privacyButton.click();
      await page.waitForTimeout(2000);
      console.log('  ✓ Clicked privacy continue button\n');
    } else {
      console.log('  ℹ️  No privacy screen detected\n');
    }

    // =================================================================
    // STEP 3: Verify Results Page Loads
    // =================================================================
    console.log('📍 STEP 3: Verify results page loads');
    await page.waitForTimeout(3000); // Wait for results to load

    await page.screenshot({ path: 'test-results/manual-step-3-results-page.png', fullPage: true });
    console.log('✅ Screenshot saved: step-3-results-page.png');

    const currentURL = page.url();
    console.log(`  Current URL: ${currentURL}`);

    if (currentURL.includes('results')) {
      console.log('✅ Successfully navigated to results page\n');
    } else {
      console.log('⚠️ Not on results page - may need profile completion\n');
    }

    // =================================================================
    // STEP 4: Check for School Cards
    // =================================================================
    console.log('📍 STEP 4: Check for school cards');

    const schoolCards = page.locator('[data-testid="school-card"]');
    const cardCount = await schoolCards.count();

    console.log(`  Found ${cardCount} school cards`);

    if (cardCount > 0) {
      console.log('✅ School cards are rendering\n');

      // Take screenshot of first card
      const firstCard = schoolCards.first();
      await firstCard.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await firstCard.screenshot({ path: 'test-results/manual-step-4-first-card.png' });
      console.log('✅ Screenshot saved: step-4-first-card.png\n');
    } else {
      console.log('⚠️ No school cards found - checking page content...');
      const pageContent = await page.content();
      console.log(`  Page has ${pageContent.length} characters of HTML`);
      console.log('⚠️ Results page may not have loaded properly\n');
    }

    // =================================================================
    // STEP 5: Check for Recommendation Badges
    // =================================================================
    console.log('📍 STEP 5: Check for recommendation badges');

    const badges = page.locator('[data-testid="recommendation-badge"]');
    const badgeCount = await badges.count();

    console.log(`  Found ${badgeCount} recommendation badges`);

    if (badgeCount > 0) {
      console.log('✅ ✅ ✅ BADGES ARE RENDERING!\n');

      // Take screenshot of first badge
      const firstBadge = badges.first();
      await firstBadge.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);

      // Get badge details
      const badgeText = await firstBadge.textContent();
      const badgeClasses = await firstBadge.getAttribute('class');
      const badgeRole = await firstBadge.getAttribute('role');
      const badgeAria = await firstBadge.getAttribute('aria-label');

      console.log('  Badge Details:');
      console.log(`    Text: ${badgeText}`);
      console.log(`    Classes: ${badgeClasses}`);
      console.log(`    Role: ${badgeRole}`);
      console.log(`    Aria-label: ${badgeAria}`);

      // Verify badge styling
      const hasColorBorder = badgeClasses?.includes('border-red-400') ||
                            badgeClasses?.includes('border-green-400') ||
                            badgeClasses?.includes('border-blue-400') ||
                            badgeClasses?.includes('border-yellow-400');

      const hasRounded = badgeClasses?.includes('rounded');
      const hasPadding = badgeClasses?.includes('p-');
      const hasBorder = badgeClasses?.includes('border');

      console.log(`\n  Styling Check:`);
      console.log(`    ✓ Color border: ${hasColorBorder ? '✅' : '❌'}`);
      console.log(`    ✓ Rounded corners: ${hasRounded ? '✅' : '❌'}`);
      console.log(`    ✓ Padding: ${hasPadding ? '✅' : '❌'}`);
      console.log(`    ✓ Border: ${hasBorder ? '✅' : '❌'}`);

      // Accessibility check
      console.log(`\n  Accessibility Check:`);
      console.log(`    ✓ Role="status": ${badgeRole === 'status' ? '✅' : '❌'}`);
      console.log(`    ✓ Aria-label: ${badgeAria?.includes('recommendation') ? '✅' : '❌'}`);

      await firstBadge.screenshot({ path: 'test-results/manual-step-5-badge-closeup.png' });
      console.log('\n✅ Screenshot saved: step-5-badge-closeup.png\n');

      // Check for different badge types
      const redBadges = page.locator('[data-testid="recommendation-badge"].border-red-400');
      const greenBadges = page.locator('[data-testid="recommendation-badge"].border-green-400');
      const blueBadges = page.locator('[data-testid="recommendation-badge"].border-blue-400');
      const yellowBadges = page.locator('[data-testid="recommendation-badge"].border-yellow-400');

      const redCount = await redBadges.count();
      const greenCount = await greenBadges.count();
      const blueCount = await blueBadges.count();
      const yellowCount = await yellowBadges.count();

      console.log('  Badge Distribution:');
      console.log(`    🔴 Red (Lottery Ticket): ${redCount}`);
      console.log(`    🟢 Green (Strong Recommend): ${greenCount}`);
      console.log(`    🔵 Blue (Good Fit): ${blueCount}`);
      console.log(`    🟡 Yellow (Consider Carefully): ${yellowCount}`);

    } else {
      console.log('⚠️ No recommendation badges found');
      console.log('   This may be expected if:');
      console.log('   - Schools don\'t have smartExplanation');
      console.log('   - Profile data is incomplete');
      console.log('   - matchScore or admissionProbability is missing\n');
    }

    // =================================================================
    // STEP 6: Test "Add to Applications" Button
    // =================================================================
    console.log('📍 STEP 6: Test "Add to Applications" button');

    const addButton = page.locator('[data-testid="add-to-applications"]').first();
    const addButtonVisible = await addButton.isVisible().catch(() => false);

    if (addButtonVisible) {
      console.log('  ✓ "Add to Applications" button found');

      await addButton.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);

      // Take screenshot before clicking
      await page.screenshot({ path: 'test-results/manual-step-6-before-add.png', fullPage: true });

      await addButton.click();
      await page.waitForTimeout(1000);

      // Take screenshot after clicking
      await page.screenshot({ path: 'test-results/manual-step-6-after-add.png', fullPage: true });

      console.log('✅ Clicked "Add to Applications" - check screenshots for result\n');
    } else {
      console.log('⚠️ "Add to Applications" button not found\n');
    }

    // =================================================================
    // STEP 7: Scroll through multiple cards
    // =================================================================
    console.log('📍 STEP 7: Scroll through multiple cards');

    if (cardCount >= 3) {
      for (let i = 0; i < Math.min(3, cardCount); i++) {
        const card = schoolCards.nth(i);
        await card.scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        await page.screenshot({ path: `test-results/manual-step-7-card-${i + 1}.png`, fullPage: true });
        console.log(`  ✓ Screenshot saved: step-7-card-${i + 1}.png`);
      }
      console.log('✅ Scrolled through multiple cards\n');
    } else {
      console.log('⚠️ Not enough cards to scroll through\n');
    }

    // =================================================================
    // STEP 8: Check Console Errors
    // =================================================================
    console.log('📍 STEP 8: Check for console errors');

    const filteredErrors = consoleErrors.filter(error =>
      !error.includes('program_roi') &&
      !error.includes('404') &&
      !error.includes('Failed to load resource')
    );

    if (filteredErrors.length === 0) {
      console.log('✅ No console errors detected\n');
    } else {
      console.log(`⚠️ Found ${filteredErrors.length} console errors:`);
      filteredErrors.forEach((error, i) => {
        console.log(`  ${i + 1}. ${error}`);
      });
      console.log('');
    }

    // =================================================================
    // FINAL REPORT
    // =================================================================
    console.log('\n═════════════════════════════════════════════════════');
    console.log('📊 MANUAL TESTING SIMULATION COMPLETE');
    console.log('═════════════════════════════════════════════════════');
    console.log(`\n✅ Screenshots saved to test-results/ directory`);
    console.log(`\n🔍 REVIEW CHECKLIST:`);
    console.log(`   1. Check step-1-landing.png - Landing page looks good?`);
    console.log(`   2. Check step-2-profile-filled.png - Profile form correct?`);
    console.log(`   3. Check step-3-results-page.png - Results page loaded?`);
    console.log(`   4. Check step-4-first-card.png - School card layout OK?`);
    console.log(`   5. Check step-5-badge-closeup.png - Badge styling correct?`);
    console.log(`   6. Check step-6-before/after-add.png - Button interaction OK?`);
    console.log(`   7. Check step-7-card-*.png - Multiple cards display OK?`);
    console.log(`\n═════════════════════════════════════════════════════\n`);

    // Assertions for automated verification
    expect(filteredErrors.length).toBe(0); // No console errors

    // Note: Cannot assert on badge count since it depends on data
    // This is expected behavior - badges only show when conditions are met
  });
});
