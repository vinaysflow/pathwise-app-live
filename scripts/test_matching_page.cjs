#!/usr/bin/env node
/**
 * TEST: ResultsPage Quick Matching Functionality
 *
 * Tests if the search/matching is working after residency fixes
 */

const { chromium } = require('playwright');

async function testMatchingPage() {
  console.log('🔍 Testing ResultsPage Quick Matching Functionality\n');

  let browser;
  try {
    browser = await chromium.launch({
      headless: false,
      slowMo: 500
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 }
    });
    const page = await context.newPage();

    // Listen for console messages and errors
    page.on('console', msg => {
      const type = msg.type();
      if (type === 'error' || type === 'warning') {
        console.log(`   [Browser ${type}]:`, msg.text());
      }
    });

    page.on('pageerror', err => {
      console.log(`   ❌ [JavaScript Error]:`, err.message);
    });

    // Step 1: Navigate to Quick Profile
    console.log('📍 Step 1: Navigating to Quick Profile page...');
    await page.goto('http://localhost:3001/quick-profile', {
      waitUntil: 'networkidle',
      timeout: 15000
    });

    await page.waitForTimeout(2000);

    // Step 2: Fill Quick Profile
    console.log('\n📝 Step 2: Filling quick profile form...');

    try {
      // Fill GPA
      const gpaInput = page.locator('input[placeholder*="GPA" i], input[name="gpa"]').first();
      await gpaInput.waitFor({ timeout: 5000 });
      await gpaInput.fill('3.8');
      console.log('   ✅ GPA: 3.8');

      // Fill SAT
      const satInput = page.locator('input[placeholder*="SAT" i], input[name="satScore"]').first();
      await satInput.fill('1400');
      console.log('   ✅ SAT: 1400');

      // Select home state (California)
      const stateSelect = page.locator('select[name="homeState"], select').first();
      await stateSelect.selectOption('CA');
      console.log('   ✅ Home State: CA');

      await page.waitForTimeout(1000);

      // Click Find Matches button
      const findMatchesBtn = page.locator('button:has-text("Find")').first();
      console.log('\n🔍 Step 3: Clicking "Find Matches" button...');
      await findMatchesBtn.click();

      // Wait for navigation to results page
      console.log('   ⏳ Waiting for results page to load...');
      await page.waitForURL('**/results', { timeout: 10000 });
      console.log('   ✅ Navigated to results page');

      await page.waitForTimeout(3000); // Let matching complete

      // Step 4: Check if results are displayed
      console.log('\n📊 Step 4: Checking if schools are displayed...');

      const loadingIndicator = await page.locator('text=/Loading|Matching/i').count();
      if (loadingIndicator > 0) {
        console.log('   ⏳ Still loading/matching... waiting...');
        await page.waitForTimeout(5000);
      }

      // Look for school cards
      const schoolCards = await page.locator('[class*="card"], [class*="school"]').count();
      console.log(`   Found ${schoolCards} potential school elements`);

      // Look for school names
      const schoolNames = await page.locator('h3, h4').allTextContents();
      const validSchoolNames = schoolNames.filter(name =>
        name && name.length > 3 && !name.match(/^(Loading|Error|No |Search)/i)
      );

      console.log(`\n   📚 Found ${validSchoolNames.length} schools:`);
      validSchoolNames.slice(0, 5).forEach(name => {
        console.log(`      - ${name}`);
      });

      if (validSchoolNames.length === 0) {
        console.log('\n   ❌ NO SCHOOLS FOUND - MATCHING IS BROKEN!');

        // Check for error messages
        const errorText = await page.locator('text=/error|failed|wrong/i').allTextContents();
        if (errorText.length > 0) {
          console.log('\n   🚨 Error messages found:');
          errorText.forEach(msg => console.log(`      ${msg}`));
        }

        // Take screenshot
        await page.screenshot({
          path: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/matching-broken.png',
          fullPage: true
        });
        console.log('\n   📸 Screenshot saved: matching-broken.png');

      } else {
        console.log('\n   ✅ MATCHING IS WORKING - Schools are displayed');

        // Step 5: Check for in-state/out-of-state badges
        console.log('\n🏠 Step 5: Checking for residency badges...');

        const inStateBadges = await page.locator('text=/In-State/i').count();
        const outOfStateBadges = await page.locator('text=/Out-of-State/i').count();

        console.log(`   In-State badges: ${inStateBadges}`);
        console.log(`   Out-of-State badges: ${outOfStateBadges}`);

        if (inStateBadges > 0 || outOfStateBadges > 0) {
          console.log('   ✅ Residency badges are displaying');
        } else {
          console.log('   ⚠️  No residency badges found (may be expected if no tuition data)');
        }

        // Take screenshot
        await page.screenshot({
          path: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/matching-working.png',
          fullPage: true
        });
        console.log('\n   📸 Screenshot saved: matching-working.png');
      }

    } catch (error) {
      console.log(`\n   ❌ Error during form filling: ${error.message}`);

      // Take screenshot of error state
      await page.screenshot({
        path: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/matching-error.png',
        fullPage: true
      });
      console.log('   📸 Screenshot saved: matching-error.png');
    }

    console.log('\n' + '='.repeat(80));
    console.log('📊 TEST COMPLETE\n');

    // Wait before closing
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
  testMatchingPage().catch(console.error);
}

module.exports = { testMatchingPage };
