#!/usr/bin/env node
/**
 * Comprehensive E2E Test - Complete User Journey
 *
 * Tests the ENTIRE user flow from Landing → Profile → Results → Applications
 * with focus on "Add to Applications" CTA which was the blocking bug
 *
 * This is a MANUAL verification script that documents the test protocol.
 * For automated tests, see e2e/ folder.
 */

const { chromium } = require('playwright');

// ANSI colors for output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bold: '\x1b[1m',
};

function log(emoji, color, ...args) {
  console.log(`${emoji} ${color}${args.join(' ')}${colors.reset}`);
}

function header(text) {
  console.log(`\n${'='.repeat(80)}`);
  log('🎯', colors.cyan + colors.bold, text);
  console.log(`${'='.repeat(80)}\n`);
}

function pass(text) {
  log('✅', colors.green, text);
}

function fail(text) {
  log('❌', colors.red, text);
}

function warn(text) {
  log('⚠️', colors.yellow, text);
}

function info(text) {
  log('ℹ️', colors.blue, text);
}

async function runE2ETest() {
  let browser;
  let context;
  let page;

  const baseURL = 'http://localhost:3001';
  const results = {
    passed: [],
    failed: [],
    warnings: []
  };

  try {
    header('PHASE 1: Browser Setup');

    browser = await chromium.launch({ headless: false, slowMo: 500 });
    context = await browser.newContext();
    page = await context.newPage();

    // Listen for console errors
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    pass('Browser launched');

    // ============================================
    // TEST 1: Landing Page
    // ============================================
    header('TEST 1: Landing Page');

    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');

    const title = await page.title();
    if (title.includes('PathWise')) {
      pass('Landing page loaded');
      results.passed.push('Landing page loaded');
    } else {
      fail(`Landing page title incorrect: ${title}`);
      results.failed.push('Landing page title');
    }

    // Check for "Get Started" button
    const getStartedBtn = page.locator('button:has-text("Get Started"), a:has-text("Get Started")').first();
    if (await getStartedBtn.isVisible()) {
      pass('"Get Started" button visible');
      results.passed.push('Get Started button visible');
    } else {
      fail('"Get Started" button not found');
      results.failed.push('Get Started button missing');
    }

    // ============================================
    // TEST 2: Profile Creation (Guest Mode)
    // ============================================
    header('TEST 2: Profile Creation - Guest Mode');

    await getStartedBtn.click();
    await page.waitForLoadState('networkidle');

    const currentURL = page.url();
    if (currentURL.includes('/profile')) {
      pass('Navigated to Profile page');
      results.passed.push('Navigation to Profile');
    } else {
      fail(`Expected /profile, got ${currentURL}`);
      results.failed.push('Profile navigation');
    }

    // Fill out profile form
    info('Filling out profile form...');

    // Name
    const nameInput = page.locator('input[name="name"], input[placeholder*="name" i]').first();
    if (await nameInput.isVisible()) {
      await nameInput.fill('Test User E2E');
      pass('Name field filled');
    } else {
      warn('Name field not found - may use different selector');
      results.warnings.push('Name field selector');
    }

    // Grade
    const gradeSelect = page.locator('select[name="grade"], select:has(option:text("11th Grade"))').first();
    if (await gradeSelect.isVisible()) {
      await gradeSelect.selectOption('11');
      pass('Grade selected (11th)');
    } else {
      warn('Grade field not found - may use different selector');
      results.warnings.push('Grade field selector');
    }

    // GPA
    const gpaInput = page.locator('input[name="gpa"], input[placeholder*="GPA" i]').first();
    if (await gpaInput.isVisible()) {
      await gpaInput.fill('3.8');
      pass('GPA filled (3.8)');
    } else {
      warn('GPA field not found - may use different selector');
      results.warnings.push('GPA field selector');
    }

    // SAT
    const satInput = page.locator('input[name="sat"], input[placeholder*="SAT" i]').first();
    if (await satInput.isVisible()) {
      await satInput.fill('1400');
      pass('SAT filled (1400)');
    } else {
      warn('SAT field not found - may use different selector');
      results.warnings.push('SAT field selector');
    }

    // Submit profile
    info('Submitting profile...');
    const submitBtn = page.locator('button:has-text("Find My Matches"), button:has-text("Submit"), button[type="submit"]').first();

    if (await submitBtn.isVisible()) {
      await submitBtn.click();
      await page.waitForLoadState('networkidle');
      pass('Profile submitted');
      results.passed.push('Profile submission');
    } else {
      fail('Submit button not found');
      results.failed.push('Profile submit button');
    }

    // ============================================
    // TEST 3: Results Page - Schools Loaded
    // ============================================
    header('TEST 3: Results Page - Schools Display');

    await page.waitForTimeout(2000); // Wait for matching to complete

    const resultsURL = page.url();
    if (resultsURL.includes('/results')) {
      pass('Navigated to Results page');
      results.passed.push('Navigation to Results');
    } else {
      fail(`Expected /results, got ${resultsURL}`);
      results.failed.push('Results navigation');
    }

    // Check if schools are displayed
    const schoolCards = page.locator('[class*="school-card"], [class*="SchoolCard"], .school-item');
    const schoolCount = await schoolCards.count();

    if (schoolCount > 0) {
      pass(`Found ${schoolCount} school cards`);
      results.passed.push(`${schoolCount} schools displayed`);
    } else {
      fail('No school cards found');
      results.failed.push('No schools displayed');
    }

    // Check for bucket categories
    const reachSection = page.locator('text=/Reach|Reach Schools/i').first();
    const matchSection = page.locator('text=/Match|Match Schools/i').first();
    const safetySection = page.locator('text=/Safety|Safety Schools/i').first();

    if (await reachSection.isVisible()) {
      pass('Reach section visible');
      results.passed.push('Reach bucket displayed');
    }
    if (await matchSection.isVisible()) {
      pass('Match section visible');
      results.passed.push('Match bucket displayed');
    }
    if (await safetySection.isVisible()) {
      pass('Safety section visible');
      results.passed.push('Safety bucket displayed');
    }

    // ============================================
    // TEST 4: "Add to Applications" - THE CRITICAL TEST
    // ============================================
    header('TEST 4: Add to Applications - CRITICAL CTA');

    info('Looking for "Add to Applications" button...');

    // Find first "Add to Applications" button
    const addBtn = page.locator('button:has-text("Add to Applications"), button:has-text("Add to List")').first();

    if (await addBtn.isVisible({ timeout: 5000 })) {
      pass('"Add to Applications" button found');
      results.passed.push('Add button visible');

      // Get school name before clicking
      const schoolCard = addBtn.locator('xpath=ancestor::*[contains(@class, "card") or contains(@class, "School")]').first();
      let schoolName = 'Unknown School';
      try {
        const nameElement = schoolCard.locator('text=/[A-Z][a-z]+ (University|College|Institute)/i').first();
        schoolName = await nameElement.textContent({ timeout: 2000 });
      } catch (e) {
        // School name extraction failed, continue anyway
      }

      info(`Attempting to add: ${schoolName}`);

      // Click the button
      await addBtn.click();
      await page.waitForTimeout(1000); // Wait for toast/state update

      // Check for success toast
      const successToast = page.locator('[class*="toast"], [class*="notification"]:has-text("added"), text=/added.*applications/i').first();

      if (await successToast.isVisible({ timeout: 3000 })) {
        pass('✓ SUCCESS TOAST DISPLAYED');
        results.passed.push('Success toast shown');
      } else {
        warn('No success toast visible (may use different notification system)');
        results.warnings.push('Success toast not detected');
      }

      // Check console for errors
      const addErrors = consoleErrors.filter(err =>
        err.includes('409') ||
        err.includes('400') ||
        err.includes('Failed to add') ||
        err.includes('foreign key')
      );

      if (addErrors.length === 0) {
        pass('✓ NO 409/400 ERRORS IN CONSOLE');
        results.passed.push('No console errors during add');
      } else {
        fail(`✗ CONSOLE ERRORS DETECTED: ${addErrors.join(', ')}`);
        results.failed.push('Console errors during add');
      }

    } else {
      fail('"Add to Applications" button not found');
      results.failed.push('Add button missing');
    }

    // ============================================
    // TEST 5: Applications Page - Verify School Added
    // ============================================
    header('TEST 5: Applications Page - Verify Data');

    // Navigate to Applications
    info('Navigating to Applications page...');
    const appsLink = page.locator('a[href*="/applications"], nav >> text=/Applications/i').first();

    if (await appsLink.isVisible({ timeout: 3000 })) {
      await appsLink.click();
      await page.waitForLoadState('networkidle');
      pass('Navigated to Applications page');
      results.passed.push('Navigation to Applications');
    } else {
      // Try direct navigation
      await page.goto(`${baseURL}/applications`);
      await page.waitForLoadState('networkidle');
      warn('Direct navigation to Applications (link not found)');
      results.warnings.push('Applications nav link not found');
    }

    await page.waitForTimeout(1000); // Wait for data to load

    // Check if school appears in applications
    const appCards = page.locator('[class*="application"], [class*="school-card"]');
    const appCount = await appCards.count();

    if (appCount > 0) {
      pass(`✓ SCHOOL APPEARED IN APPLICATIONS (${appCount} total)`);
      results.passed.push('School in applications list');
    } else {
      fail('✗ NO SCHOOLS IN APPLICATIONS LIST');
      results.failed.push('School not in applications');
    }

    // Check for status dropdown (core functionality)
    const statusDropdown = page.locator('select[name*="status"], select:has(option:text("Not Started"))').first();
    if (await statusDropdown.isVisible({ timeout: 2000 })) {
      pass('Status dropdown visible');
      results.passed.push('Status dropdown present');
    } else {
      warn('Status dropdown not found');
      results.warnings.push('Status dropdown not detected');
    }

    // ============================================
    // TEST 6: Data Persistence Check
    // ============================================
    header('TEST 6: Data Persistence - Guest Mode');

    info('Refreshing page to check persistence...');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const appCountAfterRefresh = await appCards.count();
    if (appCountAfterRefresh > 0) {
      pass('✓ DATA PERSISTED AFTER REFRESH');
      results.passed.push('Data persistence verified');
    } else {
      fail('✗ DATA LOST AFTER REFRESH');
      results.failed.push('Data persistence failed');
    }

    // ============================================
    // TEST 7: Remove School (Optional)
    // ============================================
    header('TEST 7: Remove School - CRUD Complete');

    const removeBtn = page.locator('button:has-text("Remove"), button:has-text("Delete")').first();
    if (await removeBtn.isVisible({ timeout: 2000 })) {
      info('Testing remove functionality...');
      await removeBtn.click();

      // Handle confirmation dialog if exists
      const confirmBtn = page.locator('button:has-text("Confirm"), button:has-text("Yes")').first();
      if (await confirmBtn.isVisible({ timeout: 1000 })) {
        await confirmBtn.click();
      }

      await page.waitForTimeout(1000);

      const appCountAfterRemove = await appCards.count();
      if (appCountAfterRemove < appCount) {
        pass('✓ REMOVE FUNCTIONALITY WORKS');
        results.passed.push('Remove school successful');
      } else {
        warn('Remove button clicked but school still visible');
        results.warnings.push('Remove functionality unclear');
      }
    } else {
      warn('Remove button not found (may be in dropdown/menu)');
      results.warnings.push('Remove button not visible');
    }

    // ============================================
    // FINAL REPORT
    // ============================================
    header('TEST RESULTS SUMMARY');

    console.log(`\n${colors.green}✅ PASSED: ${results.passed.length}${colors.reset}`);
    results.passed.forEach(test => console.log(`   • ${test}`));

    if (results.warnings.length > 0) {
      console.log(`\n${colors.yellow}⚠️  WARNINGS: ${results.warnings.length}${colors.reset}`);
      results.warnings.forEach(test => console.log(`   • ${test}`));
    }

    if (results.failed.length > 0) {
      console.log(`\n${colors.red}❌ FAILED: ${results.failed.length}${colors.reset}`);
      results.failed.forEach(test => console.log(`   • ${test}`));
    }

    // Console errors summary
    if (consoleErrors.length > 0) {
      console.log(`\n${colors.red}🐛 CONSOLE ERRORS (${consoleErrors.length}):${colors.reset}`);
      consoleErrors.slice(0, 10).forEach(err => console.log(`   ${err.substring(0, 100)}...`));
      if (consoleErrors.length > 10) {
        console.log(`   ... and ${consoleErrors.length - 10} more`);
      }
    } else {
      pass('NO CONSOLE ERRORS DETECTED');
    }

    // Overall verdict
    console.log('\n' + '='.repeat(80));
    if (results.failed.length === 0) {
      log('🎉', colors.green + colors.bold, 'ALL CRITICAL TESTS PASSED - READY FOR ALPHA');
    } else if (results.failed.length <= 2 && results.passed.length > 10) {
      log('🟡', colors.yellow + colors.bold, 'MOSTLY WORKING - Minor issues to address');
    } else {
      log('🔴', colors.red + colors.bold, 'CRITICAL ISSUES FOUND - NOT READY FOR ALPHA');
    }
    console.log('='.repeat(80) + '\n');

  } catch (error) {
    fail(`Fatal error during E2E test: ${error.message}`);
    console.error(error);
    results.failed.push(`Fatal: ${error.message}`);
  } finally {
    if (browser) {
      info('Closing browser in 5 seconds...');
      await page.waitForTimeout(5000);
      await browser.close();
      pass('Browser closed');
    }
  }

  // Exit with appropriate code
  process.exit(results.failed.length > 0 ? 1 : 0);
}

// Run the test
if (require.main === module) {
  runE2ETest().catch(console.error);
}

module.exports = { runE2ETest };
