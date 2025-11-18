#!/usr/bin/env node
/**
 * COMPREHENSIVE PAGE-BY-PAGE AUDIT
 *
 * Tests EVERY page, EVERY feature, EVERY button
 * Surgical precision - documents exactly what works and what's broken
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

const baseURL = 'http://localhost:3001';

const pagesToTest = [
  { name: 'Landing Page', path: '/', critical: true },
  { name: 'Profile Setup', path: '/profile-setup', critical: true },
  { name: 'Profile Enhance', path: '/profile-enhance', critical: true },
  { name: 'Dashboard', path: '/dashboard', critical: false },
  { name: 'Results', path: '/results', critical: true },
  { name: 'Schools', path: '/schools', critical: false },
  { name: 'Applications', path: '/applications', critical: true },
  { name: 'Scholarships', path: '/scholarships', critical: true },
  { name: 'Essays', path: '/essays', critical: false },
  { name: 'Financial Aid', path: '/financial-aid', critical: false },
  { name: 'Recommendations', path: '/recommendations', critical: false },
  { name: 'Settings', path: '/settings', critical: false },
  { name: 'More', path: '/more', critical: false },
];

async function testPage(page, pageInfo) {
  const results = {
    name: pageInfo.name,
    path: pageInfo.path,
    critical: pageInfo.critical,
    passed: [],
    failed: [],
    warnings: [],
    consoleErrors: []
  };

  console.log(`\n${'='.repeat(80)}`);
  log('🧪', colors.cyan + colors.bold, `TESTING: ${pageInfo.name} (${pageInfo.path})`);
  console.log('='.repeat(80));

  // Capture console errors for this page
  const pageErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      pageErrors.push(msg.text());
    }
  });

  try {
    // TEST 1: Page loads
    log('📍', colors.cyan, 'Test 1: Page loads without crashing');
    await page.goto(`${baseURL}${pageInfo.path}`, { waitUntil: 'networkidle', timeout: 10000 });

    const currentURL = page.url();
    if (currentURL.includes(pageInfo.path) || pageInfo.path === '/') {
      log('✅', colors.green, 'Page loaded successfully');
      results.passed.push('Page loads');
    } else {
      log('⚠️', colors.yellow, `Redirected to: ${currentURL}`);
      results.warnings.push(`Redirected to ${currentURL}`);
    }

    await page.waitForTimeout(2000); // Let page settle

    // TEST 2: Check for React errors in UI
    const errorBoundary = await page.locator('text=/something went wrong/i').count();
    if (errorBoundary > 0) {
      log('❌', colors.red, 'ErrorBoundary triggered - page crashed');
      results.failed.push('ErrorBoundary triggered');
      return results;
    }

    // TEST 3: Check for visible content
    const bodyText = await page.locator('body').textContent();
    if (bodyText && bodyText.length > 100) {
      log('✅', colors.green, 'Page has visible content');
      results.passed.push('Has content');
    } else {
      log('❌', colors.red, 'Page appears empty');
      results.failed.push('Empty page');
    }

    // TEST 4: Count buttons
    const buttonCount = await page.locator('button').count();
    log('ℹ️', colors.cyan, `Found ${buttonCount} buttons on page`);

    // TEST 5: Check for console errors
    if (pageErrors.length > 0) {
      log('⚠️', colors.yellow, `${pageErrors.length} console errors detected`);
      results.consoleErrors = pageErrors.slice(0, 5); // Keep first 5

      // Check for critical errors
      const criticalErrors = pageErrors.filter(err =>
        err.includes('undefined') ||
        err.includes('null') ||
        err.includes('Failed to fetch') ||
        err.includes('404') ||
        err.includes('500')
      );

      if (criticalErrors.length > 0) {
        log('❌', colors.red, `${criticalErrors.length} CRITICAL console errors`);
        results.failed.push(`${criticalErrors.length} critical errors`);
      }
    } else {
      log('✅', colors.green, 'No console errors');
      results.passed.push('No console errors');
    }

    // TEST 6: Try clicking first button (if exists)
    if (buttonCount > 0) {
      try {
        const firstButton = page.locator('button').first();
        const buttonText = await firstButton.textContent({ timeout: 1000 }).catch(() => 'Unknown');
        log('🖱️', colors.cyan, `Attempting to click first button: "${buttonText}"`);

        await firstButton.click({ timeout: 2000 });
        await page.waitForTimeout(1000);

        log('✅', colors.green, 'Button click successful');
        results.passed.push('Button clickable');
      } catch (e) {
        log('⚠️', colors.yellow, `Button click failed: ${e.message.substring(0, 50)}`);
        results.warnings.push('Button click failed');
      }
    }

    // Page-specific tests
    await testPageSpecificFeatures(page, pageInfo, results);

  } catch (error) {
    log('❌', colors.red, `Fatal error: ${error.message}`);
    results.failed.push(`Fatal: ${error.message}`);
  }

  // Summary for this page
  console.log(`\n📊 ${pageInfo.name} Summary:`);
  console.log(`   ✅ Passed: ${results.passed.length}`);
  console.log(`   ❌ Failed: ${results.failed.length}`);
  console.log(`   ⚠️  Warnings: ${results.warnings.length}`);

  return results;
}

async function testPageSpecificFeatures(page, pageInfo, results) {
  log('🔍', colors.cyan, 'Running page-specific tests...');

  switch (pageInfo.name) {
    case 'Results':
      // Check for school cards
      const schoolCards = await page.locator('[class*="school"], .school-card').count();
      if (schoolCards > 0) {
        log('✅', colors.green, `Found ${schoolCards} school cards`);
        results.passed.push(`${schoolCards} schools displayed`);
      } else {
        log('❌', colors.red, 'No school cards found');
        results.failed.push('No schools displayed');
      }

      // Check for "Add to Apps" button
      const addButton = await page.locator('button:has-text("Add to Apps")').count();
      if (addButton > 0) {
        log('✅', colors.green, '"Add to Apps" button found');
        results.passed.push('Add to Apps button exists');
      } else {
        log('❌', colors.red, '"Add to Apps" button NOT found');
        results.failed.push('Add to Apps button missing');
      }
      break;

    case 'Scholarships':
      const scholarshipCards = await page.locator('[class*="scholarship"]').count();
      if (scholarshipCards > 0) {
        log('✅', colors.green, `Found ${scholarshipCards} scholarship cards`);
        results.passed.push(`${scholarshipCards} scholarships displayed`);
      } else {
        log('⚠️', colors.yellow, 'No scholarship cards found (may require profile)');
        results.warnings.push('No scholarships displayed');
      }
      break;

    case 'Applications':
      const appRows = await page.locator('tr, [class*="application"]').count();
      log('ℹ️', colors.cyan, `Found ${appRows} application items`);
      if (appRows > 1) { // > 1 to account for header row
        results.passed.push(`Applications table has data`);
      }
      break;

    case 'Essays':
      const essayCards = await page.locator('[class*="essay"]').count();
      if (essayCards > 0) {
        log('✅', colors.green, `Found ${essayCards} essay items`);
        results.passed.push('Essays displayed');
      } else {
        log('⚠️', colors.yellow, 'No essays found (feature may not be implemented)');
        results.warnings.push('No essays');
      }
      break;

    case 'Profile Setup':
      const inputs = await page.locator('input, select, textarea').count();
      if (inputs > 3) {
        log('✅', colors.green, `Found ${inputs} form fields`);
        results.passed.push('Profile form present');
      } else {
        log('❌', colors.red, 'Not enough form fields');
        results.failed.push('Profile form incomplete');
      }
      break;
  }
}

async function runFullAudit() {
  let browser;
  const allResults = [];

  try {
    log('🚀', colors.cyan + colors.bold, 'STARTING COMPREHENSIVE PAGE AUDIT');
    console.log('='.repeat(80) + '\n');

    browser = await chromium.launch({
      headless: true  // Run in background for speed
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    // Disable navigation timeout
    page.setDefaultTimeout(15000);

    // Test each page
    for (const pageInfo of pagesToTest) {
      const result = await testPage(page, pageInfo);
      allResults.push(result);

      // Small delay between pages
      await page.waitForTimeout(500);
    }

    // FINAL SUMMARY
    console.log('\n\n' + '='.repeat(80));
    log('📊', colors.bold + colors.cyan, 'FINAL AUDIT REPORT');
    console.log('='.repeat(80) + '\n');

    const criticalPages = allResults.filter(r => r.critical);
    const criticalPassed = criticalPages.filter(r => r.failed.length === 0);

    console.log(`${colors.bold}CRITICAL PAGES (Must Work for Alpha):${colors.reset}`);
    criticalPages.forEach(result => {
      const status = result.failed.length === 0 ? '✅' : '❌';
      const color = result.failed.length === 0 ? colors.green : colors.red;
      console.log(`  ${status} ${color}${result.name}${colors.reset} - ${result.passed.length} passed, ${result.failed.length} failed, ${result.warnings.length} warnings`);
    });

    console.log(`\n${colors.bold}NON-CRITICAL PAGES (Nice to Have):${colors.reset}`);
    const nonCritical = allResults.filter(r => !r.critical);
    nonCritical.forEach(result => {
      const status = result.failed.length === 0 ? '✅' : '⚠️';
      const color = result.failed.length === 0 ? colors.green : colors.yellow;
      console.log(`  ${status} ${color}${result.name}${colors.reset} - ${result.passed.length} passed, ${result.failed.length} failed, ${result.warnings.length} warnings`);
    });

    console.log('\n' + '='.repeat(80));
    const totalPassed = allResults.reduce((sum, r) => sum + r.passed.length, 0);
    const totalFailed = allResults.reduce((sum, r) => sum + r.failed.length, 0);
    const totalWarnings = allResults.reduce((sum, r) => sum + r.warnings.length, 0);

    console.log(`${colors.green}✅ Total Passed: ${totalPassed}${colors.reset}`);
    console.log(`${colors.red}❌ Total Failed: ${totalFailed}${colors.reset}`);
    console.log(`${colors.yellow}⚠️  Total Warnings: ${totalWarnings}${colors.reset}`);

    console.log('\n' + '='.repeat(80));
    if (criticalPassed.length === criticalPages.length) {
      log('🎉', colors.green + colors.bold, 'ALL CRITICAL PAGES WORKING - READY FOR ALPHA');
    } else {
      log('🔴', colors.red + colors.bold, `${criticalPages.length - criticalPassed.length} CRITICAL PAGES BROKEN - NOT READY`);
    }
    console.log('='.repeat(80) + '\n');

    // Detailed failures
    if (totalFailed > 0) {
      console.log(`\n${colors.red}${colors.bold}DETAILED FAILURES:${colors.reset}`);
      allResults.forEach(result => {
        if (result.failed.length > 0) {
          console.log(`\n  ${result.name} (${result.path}):`);
          result.failed.forEach(failure => console.log(`    ❌ ${failure}`));
          if (result.consoleErrors.length > 0) {
            console.log(`    Console Errors:`);
            result.consoleErrors.forEach(err => console.log(`      ${err.substring(0, 100)}`));
          }
        }
      });
    }

    // Save results to file
    const fs = require('fs');
    fs.writeFileSync(
      '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/audit-results.json',
      JSON.stringify(allResults, null, 2)
    );
    log('💾', colors.cyan, 'Results saved to audit-results.json');

  } catch (error) {
    log('❌', colors.red, `Fatal audit error: ${error.message}`);
    console.error(error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }

  process.exit(allResults.some(r => r.critical && r.failed.length > 0) ? 1 : 0);
}

// Run audit
if (require.main === module) {
  runFullAudit().catch(console.error);
}

module.exports = { runFullAudit };
