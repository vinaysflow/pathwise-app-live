/**
 * Capture App Screenshots for Marketing Landing Page
 *
 * This script captures 4 screenshots from the live app:
 * 1. Results page - College matching
 * 2. School search - School details
 * 3. Financial aid - Net price calculator
 * 4. Applications - Application tracker
 *
 * Requirements: npm install playwright
 * Usage: node scripts/captureScreenshots.cjs
 */

const { chromium } = require('playwright');
const path = require('path');

const SCREENSHOTS_DIR = path.join(__dirname, '..', 'public', 'screenshots');
const BASE_URL = 'http://localhost:3000';

const screenshots = [
  {
    name: 'results-page',
    url: `${BASE_URL}/results`,
    title: 'College Matching Results',
    description: 'Navigate after creating test profile'
  },
  {
    name: 'scholarships',
    url: `${BASE_URL}/scholarships`,
    title: 'Scholarship Discovery',
    description: 'Browse scholarships page'
  },
  {
    name: 'financial-aid',
    url: `${BASE_URL}/financial-aid`,
    title: 'Financial Aid Calculator',
    description: 'Net price calculator page'
  },
  {
    name: 'applications',
    url: `${BASE_URL}/applications`,
    title: 'Application Tracker',
    description: 'Application dashboard page'
  }
];

async function captureScreenshots() {
  console.log('🚀 Starting screenshot capture...\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1200, height: 800 }
  });
  const page = await context.newPage();

  console.log('📝 Step 1: Create guest user and profile...');

  // Navigate to home (marketing page)
  await page.goto(`${BASE_URL}/`);

  // Wait for page load
  await page.waitForTimeout(1000);

  // Click CTA
  await page.click('button:has-text("Try it for FREE")');

  // Wait for splash
  await page.waitForTimeout(3500);

  // Step 1: Age verification - click "Yes, I'm 13+"
  await page.click('button:has-text("Yes, I\'m 13+")');
  await page.waitForTimeout(500);

  // Step 2: Consent - click "I Accept - Let's Go!"
  await page.click('button:has-text("I Accept")');
  await page.waitForTimeout(1000);

  // Wait for profile setup
  await page.waitForURL('**/profile-setup', { timeout: 5000 });

  // Fill out profile (card-based UI)
  console.log('📝 Filling profile...');

  // 1. Grade - click "12th Grade" button
  await page.click('button:has-text("12th Grade")');
  await page.waitForTimeout(300);

  // 2. State - select from dropdown
  await page.selectOption('select', 'CA');
  await page.waitForTimeout(300);

  // 3. GPA Range - click "3.5-3.9" button
  await page.click('button:has-text("3.5-3.9")');
  await page.waitForTimeout(300);

  // 4. Test Score - click "1200-1390 SAT" button
  await page.click('button:has-text("1200-1390 SAT")');
  await page.waitForTimeout(300);

  // 5. Budget - click "Moderate" button
  await page.click('button:has-text("Moderate")');
  await page.waitForTimeout(300);

  // 6. Major Interest - click "Technology" button
  await page.click('button:has-text("Technology")');
  await page.waitForTimeout(300);

  // Submit profile
  await page.click('button[type="submit"]');

  // Wait a moment for email modal or navigation
  await page.waitForTimeout(2000);

  // Check if email gate modal appeared - if so, click "Skip for now"
  const skipButton = await page.locator('button:has-text("Skip for now")');
  if (await skipButton.isVisible({timeout: 2000}).catch(() => false)) {
    console.log('📧 Email modal detected - clicking Skip...');
    await skipButton.click();
  }

  // Wait for results
  await page.waitForURL('**/results', { timeout: 10000 });

  // CRITICAL: Wait for matching algorithm to complete and schools to load
  console.log('⏳ Waiting for matching algorithm to complete...');
  await page.waitForTimeout(5000); // Wait for algorithm to finish

  // Wait for school cards to appear
  await page.waitForSelector('.school-card, [class*="rounded"]', { timeout: 10000 });

  console.log('✅ Profile created and results loaded!\n');

  // Now capture screenshots
  for (const screenshot of screenshots) {
    try {
      console.log(`📸 Capturing: ${screenshot.title}...`);

      await page.goto(screenshot.url);
      await page.waitForTimeout(3000); // Let page fully render + load data

      const filePath = path.join(SCREENSHOTS_DIR, `${screenshot.name}.png`);
      await page.screenshot({
        path: filePath,
        fullPage: false // Just viewport
      });

      console.log(`✅ Saved: ${screenshot.name}.png`);
    } catch (error) {
      console.error(`❌ Failed to capture ${screenshot.name}:`, error.message);
    }
  }

  await browser.close();

  console.log('\n🎉 Screenshot capture complete!');
  console.log(`\n📁 Screenshots saved to: ${SCREENSHOTS_DIR}`);
  console.log('\nNext steps:');
  console.log('1. Review screenshots in public/screenshots/');
  console.log('2. Update AppPreview.jsx to use real images');
  console.log('3. Test marketing preview page');
}

// Run the script
captureScreenshots().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
