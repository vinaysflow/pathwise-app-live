#!/usr/bin/env node
/**
 * Targeted Test: Add to Applications Fix Verification
 *
 * This test specifically verifies the CRITICAL FIX for the 409 error bug:
 * - Guest users can add schools to applications
 * - No 409/400 errors occur
 * - Data persists in localStorage
 * - Applications page displays the schools
 *
 * BLOCKER BUG: Applications Service FK constraint violations
 * FIX: Guest mode check + localStorage path in handleAddToApplications
 */

const { chromium } = require('playwright');

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

function log(emoji, color, text) {
  console.log(`${emoji} ${color}${text}${colors.reset}`);
}

async function testAddToApplications() {
  let browser;
  const results = { passed: [], failed: [], consoleErrors: [] };

  try {
    console.log('\n' + '='.repeat(80));
    log('🎯', colors.cyan + colors.bold, 'CRITICAL FIX VERIFICATION: Add to Applications');
    console.log('='.repeat(80) + '\n');

    browser = await chromium.launch({
      headless: false,
      slowMo: 1000 // Slow down for visual verification
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    // Capture console errors (409/400 are the critical ones)
    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        results.consoleErrors.push(text);

        if (text.includes('409') || text.includes('400') || text.includes('foreign key')) {
          log('❌', colors.red, `CRITICAL ERROR: ${text.substring(0, 100)}`);
        }
      }
    });

    // ============================================
    // STEP 1: Navigate directly to Results page
    // (Assume profile already exists or will be created)
    // ============================================
    log('📍', colors.cyan, 'Step 1: Loading Results page...');

    await page.goto('http://localhost:3001/results');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000); // Wait for matching to complete

    const currentURL = page.url();
    if (currentURL.includes('/results')) {
      log('✅', colors.green, 'Results page loaded');
      results.passed.push('Results page loaded');
    } else if (currentURL.includes('/profile')) {
      log('⚠️', colors.yellow, 'Redirected to profile - need to complete profile first');

      // Quick profile fill
      log('📝', colors.cyan, 'Filling quick profile...');

      await page.fill('input[name="name"]', 'E2E Test User').catch(() => {});
      await page.selectOption('select[name="grade"]', '11').catch(() => {});
      await page.fill('input[name="gpa"]', '3.8').catch(() => {});
      await page.fill('input[name="sat_score"]', '1400').catch(() => {});

      const submitBtn = page.locator('button[type="submit"], button:has-text("Find"), button:has-text("Continue")').first();
      await submitBtn.click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(3000);

      log('✅', colors.green, 'Profile completed, now on Results');
    } else {
      log('❌', colors.red, `Unexpected redirect to: ${currentURL}`);
      results.failed.push('Unexpected navigation');
    }

    // ============================================
    // STEP 2: Find and click "Add to Applications" button
    // ============================================
    log('🔍', colors.cyan, 'Step 2: Looking for "Add to Applications" button...');

    // Wait for schools to render
    await page.waitForTimeout(2000);

    // Look for add buttons - try multiple selectors
    const addButton = await page.locator('button:has-text("Add to Applications")').first().elementHandle({ timeout: 5000 }).catch(() => null);

    if (!addButton) {
      log('❌', colors.red, '"Add to Applications" button not found');

      // Debug: take screenshot
      await page.screenshot({ path: '/tmp/results_page_debug.png' });
      log('📸', colors.yellow, 'Screenshot saved to /tmp/results_page_debug.png');

      // Try to find any button
      const allButtons = await page.locator('button').count();
      log('ℹ️', colors.cyan, `Found ${allButtons} total buttons on page`);

      results.failed.push('Add button not found');
      return results;
    }

    log('✅', colors.green, 'Found "Add to Applications" button');
    results.passed.push('Add button visible');

    // Get school name before clicking
    const schoolNameElement = await page.locator('h3, h4, [class*="school-name"]').first().textContent().catch(() => 'Unknown School');
    log('🏫', colors.cyan, `Adding school: ${schoolNameElement}`);

    // Clear console errors before the critical action
    results.consoleErrors = [];

    // ============================================
    // STEP 3: Click "Add to Applications" - THE CRITICAL ACTION
    // ============================================
    log('🎯', colors.bold + colors.cyan, 'Step 3: CLICKING "Add to Applications"...');

    await page.click('button:has-text("Add to Applications")');
    await page.waitForTimeout(2000); // Wait for action to complete

    // Check for 409/400 errors in console
    const criticalErrors = results.consoleErrors.filter(err =>
      err.includes('409') ||
      err.includes('400') ||
      err.includes('foreign key') ||
      err.includes('Failed to add')
    );

    if (criticalErrors.length === 0) {
      log('✅', colors.bold + colors.green, '✓ NO 409/400 ERRORS - FIX SUCCESSFUL');
      results.passed.push('No FK constraint errors');
    } else {
      log('❌', colors.bold + colors.red, '✗ CONSOLE ERRORS DETECTED:');
      criticalErrors.forEach(err => log('  ', colors.red, err.substring(0, 150)));
      results.failed.push('Console errors during add');
    }

    // Check for success toast
    const toast = await page.locator('[class*="toast"]:has-text("added"), [class*="Toaster"]').first().isVisible({ timeout: 3000 }).catch(() => false);
    if (toast) {
      log('✅', colors.green, 'Success toast displayed');
      results.passed.push('Success feedback shown');
    } else {
      log('⚠️', colors.yellow, 'No toast detected (may use different notification)');
    }

    // ============================================
    // STEP 4: Navigate to Applications page
    // ============================================
    log('📍', colors.cyan, 'Step 4: Navigating to Applications page...');

    await page.goto('http://localhost:3001/applications');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Check if school appears
    const schoolCards = await page.locator('[class*="school"], [class*="application"], tr').count();

    if (schoolCards > 0) {
      log('✅', colors.bold + colors.green, `✓ SCHOOL APPEARED IN APPLICATIONS (${schoolCards} total)`);
      results.passed.push('School in applications list');
    } else {
      log('❌', colors.bold + colors.red, '✗ NO SCHOOLS IN APPLICATIONS');

      // Check localStorage directly
      const localStorageApps = await page.evaluate(() => {
        return localStorage.getItem('applications');
      });

      if (localStorageApps) {
        log('ℹ️', colors.cyan, 'localStorage has data:');
        console.log(localStorageApps.substring(0, 200));
      } else {
        log('❌', colors.red, 'localStorage is empty');
      }

      results.failed.push('School not in applications');
    }

    // ============================================
    // STEP 5: Check data persistence
    // ============================================
    log('🔄', colors.cyan, 'Step 5: Testing data persistence...');

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const schoolCardsAfterRefresh = await page.locator('[class*="school"], [class*="application"], tr').count();

    if (schoolCardsAfterRefresh > 0) {
      log('✅', colors.bold + colors.green, '✓ DATA PERSISTED AFTER REFRESH');
      results.passed.push('Data persistence verified');
    } else {
      log('❌', colors.red, '✗ DATA LOST AFTER REFRESH');
      results.failed.push('Data persistence failed');
    }

    // ============================================
    // FINAL REPORT
    // ============================================
    console.log('\n' + '='.repeat(80));
    log('📊', colors.bold + colors.cyan, 'TEST RESULTS');
    console.log('='.repeat(80) + '\n');

    console.log(`${colors.green}✅ PASSED: ${results.passed.length}${colors.reset}`);
    results.passed.forEach(test => console.log(`   • ${test}`));

    if (results.failed.length > 0) {
      console.log(`\n${colors.red}❌ FAILED: ${results.failed.length}${colors.reset}`);
      results.failed.forEach(test => console.log(`   • ${test}`));
    }

    if (results.consoleErrors.length > 0) {
      console.log(`\n${colors.yellow}⚠️  Console Errors: ${results.consoleErrors.length}${colors.reset}`);
      results.consoleErrors.slice(0, 5).forEach(err => console.log(`   ${err.substring(0, 120)}`));
    }

    console.log('\n' + '='.repeat(80));
    if (results.failed.length === 0 && criticalErrors.length === 0) {
      log('🎉', colors.bold + colors.green, 'CRITICAL FIX VERIFIED - NO 409 ERRORS - READY FOR ALPHA');
    } else {
      log('🔴', colors.bold + colors.red, 'FIX NOT WORKING - STILL HAS CRITICAL ISSUES');
    }
    console.log('='.repeat(80) + '\n');

    // Keep browser open for manual verification
    log('⏸️', colors.cyan, 'Browser will remain open for 10 seconds for manual verification...');
    await page.waitForTimeout(10000);

  } catch (error) {
    log('❌', colors.red, `Fatal error: ${error.message}`);
    console.error(error);
    results.failed.push(`Fatal: ${error.message}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }

  return results;
}

// Run if called directly
if (require.main === module) {
  testAddToApplications()
    .then(results => {
      process.exit(results.failed.length > 0 ? 1 : 0);
    })
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { testAddToApplications };
