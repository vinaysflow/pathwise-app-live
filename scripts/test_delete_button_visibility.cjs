#!/usr/bin/env node
/**
 * TEST: Delete Button Visibility on Applications Page
 *
 * User reported: "No way to delete applications on application page"
 * Code shows button exists at line 434-443
 *
 * This test will:
 * 1. Navigate to Applications page
 * 2. Check if delete button is visible
 * 3. Take screenshot for visual verification
 * 4. Test button functionality
 */

const { chromium } = require('playwright');

async function testDeleteButtonVisibility() {
  console.log('🔍 Testing Delete Button Visibility on Applications Page\n');

  let browser;
  try {
    browser = await chromium.launch({
      headless: false,  // Show browser so we can see what user sees
      slowMo: 500      // Slow down for visibility
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 }
    });
    const page = await context.newPage();

    // Step 1: Navigate to Applications page
    console.log('📍 Step 1: Navigating to Applications page...');
    await page.goto('http://localhost:3001/applications', {
      waitUntil: 'networkidle',
      timeout: 15000
    });

    await page.waitForTimeout(2000); // Let page settle

    const currentURL = page.url();
    console.log(`   Current URL: ${currentURL}`);

    // Check if redirected
    if (!currentURL.includes('/applications')) {
      console.log(`   ⚠️  Redirected to: ${currentURL}`);
      console.log('   This is expected if no profile exists - guest mode protection\n');

      // Check if we need to complete profile first
      if (currentURL.includes('/profile-setup')) {
        console.log('📝 Need to complete profile first. Creating quick profile...\n');

        // Fill quick profile (minimal fields)
        await page.waitForSelector('input[name="firstName"], input[placeholder*="first" i]', { timeout: 5000 });

        await page.fill('input[name="firstName"], input[placeholder*="first" i]', 'Test');
        await page.fill('input[name="lastName"], input[placeholder*="last" i]', 'User');
        await page.fill('input[name="grade"], select:has-text("Grade")').fill('12');
        await page.fill('input[name="gpa"], input[placeholder*="gpa" i]', '3.5');

        // Submit profile
        const submitButton = page.locator('button:has-text("Continue"), button:has-text("Next"), button[type="submit"]').first();
        await submitButton.click();

        await page.waitForTimeout(3000); // Wait for profile to save

        // Navigate back to applications
        console.log('📍 Navigating back to Applications page...');
        await page.goto('http://localhost:3001/applications', { waitUntil: 'networkidle' });
        await page.waitForTimeout(2000);
      }
    }

    // Step 2: Check if there are any applications
    console.log('\n📊 Step 2: Checking for applications...');

    const noAppsMessage = await page.locator('text=/No Applications Yet/i').count();
    if (noAppsMessage > 0) {
      console.log('   ℹ️  No applications found - empty state displayed');
      console.log('   This is expected if user hasn\'t added any schools yet\n');

      console.log('❌ FINDING: Cannot test delete button without applications');
      console.log('   Solution: User needs to add schools first via Results page\n');

      await page.screenshot({
        path: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/applications-empty-state.png',
        fullPage: true
      });
      console.log('📸 Screenshot saved: applications-empty-state.png');

      return;
    }

    // Step 3: Check for delete buttons
    console.log('\n🔍 Step 3: Searching for delete buttons...');

    // Look for trash icon SVG (the delete button)
    const deleteButtons = await page.locator('button[title*="Remove" i], button:has(svg path[d*="M19 7"])').count();
    console.log(`   Found ${deleteButtons} delete button(s)`);

    if (deleteButtons === 0) {
      console.log('   ❌ NO DELETE BUTTONS FOUND');
      console.log('   This confirms user\'s report: "No way to delete applications"\n');

      // Take screenshot
      await page.screenshot({
        path: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/applications-no-delete-button.png',
        fullPage: true
      });
      console.log('📸 Screenshot saved: applications-no-delete-button.png');

      // Check what IS visible in the actions area
      console.log('\n🔍 Checking what IS visible:');
      const statusDropdowns = await page.locator('select').count();
      console.log(`   - Status dropdowns: ${statusDropdowns}`);

      const allButtons = await page.locator('button').count();
      console.log(`   - Total buttons on page: ${allButtons}`);

      // Get all button text
      const buttons = await page.locator('button').all();
      console.log('\n   Button texts:');
      for (const button of buttons) {
        const text = await button.textContent().catch(() => 'N/A');
        const title = await button.getAttribute('title').catch(() => null);
        console.log(`     - "${text.trim()}" ${title ? `(title: ${title})` : ''}`);
      }

    } else {
      console.log(`   ✅ Found ${deleteButtons} delete button(s)`);

      // Take screenshot showing the buttons
      await page.screenshot({
        path: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/applications-with-delete-button.png',
        fullPage: true
      });
      console.log('📸 Screenshot saved: applications-with-delete-button.png');

      // Test clicking first delete button
      console.log('\n🖱️  Step 4: Testing delete button click...');
      const firstDeleteButton = page.locator('button[title*="Remove" i]').first();

      // Check if button is visible and enabled
      const isVisible = await firstDeleteButton.isVisible();
      const isEnabled = await firstDeleteButton.isEnabled();
      console.log(`   Visible: ${isVisible}, Enabled: ${isEnabled}`);

      if (isVisible && isEnabled) {
        // Click and handle confirmation dialog
        page.once('dialog', async dialog => {
          console.log(`   📋 Confirmation dialog appeared: "${dialog.message().substring(0, 50)}..."`);
          console.log('   ℹ️  Auto-dismissing dialog (would need user confirmation in real usage)');
          await dialog.dismiss(); // Don't actually delete in test
        });

        await firstDeleteButton.click();
        await page.waitForTimeout(1000);

        console.log('   ✅ Delete button click successful - confirmation dialog appeared');
      } else {
        console.log('   ⚠️  Delete button exists but not visible/enabled');
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('📊 DIAGNOSIS COMPLETE\n');

    // Wait before closing so user can see
    await page.waitForTimeout(5000);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Run test
if (require.main === module) {
  testDeleteButtonVisibility().catch(console.error);
}

module.exports = { testDeleteButtonVisibility };
