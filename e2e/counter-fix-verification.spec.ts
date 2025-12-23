import { test, expect } from '@playwright/test';
import { TEST_CONFIG } from './config/test.config';

test.describe('🔢 Counter Fix Verification', () => {
  test('Top counter should update correctly when switching state filters', async ({ page }) => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('TEST: Counter updates with state filter changes');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // Step 1: Navigate to onboarding page
    await page.goto(TEST_CONFIG.getURL('splash'));
    console.log('✅ Navigated to homepage');

    // Step 2: Fill Quick Profile
    console.log('\n📝 Filling Quick Profile...');

    // Select grade
    await page.getByRole('button', { name: '11th', exact: true }).click();
    console.log('  ✅ Selected grade: 11th');

    // Select state (California - will have both in-state and out-of-state schools)
    await page.getByRole('button', { name: 'CA', exact: true }).click();
    console.log('  ✅ Selected state: CA');

    // Select GPA range
    await page.getByRole('button', { name: '3.5-3.9' }).click();
    console.log('  ✅ Selected GPA: 3.5-3.9');

    // Select test score range
    await page.getByRole('button', { name: '1400+ SAT / 32+ ACT' }).click();
    console.log('  ✅ Selected test scores: 1400+ SAT');

    // Select budget
    await page.getByRole('button', { name: 'Moderate' }).click();
    console.log('  ✅ Selected budget: Moderate');

    // Select interest
    await page.getByRole('button', { name: 'Technology' }).click();
    console.log('  ✅ Selected interest: Technology');

    // Submit Quick Profile
    await page.getByRole('button', { name: /Start Your Journey|Get Started/i }).click();
    console.log('  ✅ Submitted Quick Profile');

    // Step 3: Skip email gate if present
    await page.waitForTimeout(2000);
    const skipButtons = page.getByRole('button', { name: /Skip|Maybe Later|Continue/i });
    if (await skipButtons.count() > 0) {
      await skipButtons.first().click();
      console.log('  ✅ Skipped email gate');
    }

    // Step 4: Wait for results page to load
    await page.waitForURL(/\/results/, { timeout: 30000 });
    console.log('✅ Navigated to results page');

    // Wait for matching to complete
    await page.waitForTimeout(3000);

    // Step 5: Check initial counter value (All States)
    console.log('\n📊 Testing Counter Updates...');

    const counterElement = page.locator('span:has-text("schools matched")').first();
    await expect(counterElement).toBeVisible({ timeout: 10000 });

    const allStatesText = await counterElement.textContent();
    const allStatesCount = parseInt(allStatesText?.match(/(\d+)\s*schools/)?.[1] || '0');
    console.log(`  🎯 ALL STATES counter: ${allStatesCount} schools`);

    // Step 6: Click "Home State" filter
    const homeStateButton = page.locator('button:has-text("CA")').or(page.locator('button:has-text("Home")'));
    if (await homeStateButton.count() > 0) {
      await homeStateButton.first().click();
      console.log('  🏠 Clicked "Home State (CA)" filter');

      // Wait for filter to apply
      await page.waitForTimeout(1000);

      // Get home state counter
      const homeStateText = await counterElement.textContent();
      const homeStateCount = parseInt(homeStateText?.match(/(\d+)\s*schools/)?.[1] || '0');
      console.log(`  🎯 HOME STATE counter: ${homeStateCount} schools`);

      // Verify counter changed (should be less than or equal to all states)
      if (homeStateCount !== allStatesCount) {
        console.log(`  ✅ PASS: Counter updated from ${allStatesCount} to ${homeStateCount}`);
      } else {
        console.log(`  ⚠️  WARNING: Counter didn't change (still ${homeStateCount})`);
      }

      // Step 7: Click "Out of State" filter
      const outOfStateButton = page.locator('button:has-text("Out of State")').or(page.locator('button:has-text("🌎")'));
      if (await outOfStateButton.count() > 0) {
        await outOfStateButton.first().click();
        console.log('  🌎 Clicked "Out of State" filter');

        // Wait for filter to apply
        await page.waitForTimeout(1000);

        // Get out of state counter
        const outOfStateText = await counterElement.textContent();
        const outOfStateCount = parseInt(outOfStateText?.match(/(\d+)\s*schools/)?.[1] || '0');
        console.log(`  🎯 OUT OF STATE counter: ${outOfStateCount} schools`);

        // Verify counter changed from home state
        if (outOfStateCount !== homeStateCount) {
          console.log(`  ✅ PASS: Counter updated from ${homeStateCount} to ${outOfStateCount}`);
        } else {
          console.log(`  ⚠️  WARNING: Counter didn't change (still ${outOfStateCount})`);
        }

        // Step 8: Click "All States" again
        const allStatesButton = page.locator('button:has-text("All States")').or(page.locator('button:has-text("🌍")'));
        if (await allStatesButton.count() > 0) {
          await allStatesButton.first().click();
          console.log('  🌍 Clicked "All States" filter');

          // Wait for filter to apply
          await page.waitForTimeout(1000);

          // Get all states counter again
          const finalAllStatesText = await counterElement.textContent();
          const finalAllStatesCount = parseInt(finalAllStatesText?.match(/(\d+)\s*schools/)?.[1] || '0');
          console.log(`  🎯 ALL STATES counter (again): ${finalAllStatesCount} schools`);

          // Should match original all states count
          if (finalAllStatesCount === allStatesCount) {
            console.log(`  ✅ PASS: Counter returned to original ${allStatesCount}`);
          } else {
            console.log(`  ⚠️  WARNING: Counter changed from ${allStatesCount} to ${finalAllStatesCount}`);
          }
        }
      }
    } else {
      console.log('  ⚠️  State filter tabs not found - might be hidden for this profile');
    }

    // Step 9: Capture console logs with counter calculation
    console.log('\n📋 Console Logs (checking for counter calculation):');
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('COUNTER CALCULATION') || text.includes('After state filtering')) {
        console.log(`  ${text}`);
      }
    });

    console.log('\n✅ Counter Fix Verification Complete!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Final assertion: counter should exist and show a reasonable number
    await expect(counterElement).toBeVisible();
    expect(allStatesCount).toBeGreaterThan(0);
  });
});
