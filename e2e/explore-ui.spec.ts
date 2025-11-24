/**
 * UI EXPLORATION: Understand the real application structure
 *
 * This test will navigate through the app and take screenshots
 * so we can see the actual selectors and UI elements
 */

import { test } from '@playwright/test';

test('Explore the actual UI structure', async ({ page }) => {
  console.log('\n🔍 STARTING UI EXPLORATION\n');

  // Step 1: Load homepage
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'screenshots/01-homepage.png', fullPage: true });
  console.log('✅ Screenshot 1: Homepage');

  // Step 2: Log all visible buttons/links
  const buttons = await page.locator('button, a[href]').all();
  console.log(`\n📋 Found ${buttons.length} clickable elements on homepage:`);
  for (let i = 0; i < Math.min(buttons.length, 20); i++) {
    const text = await buttons[i].textContent();
    const tag = await buttons[i].evaluate(el => el.tagName);
    console.log(`   ${i + 1}. <${tag}>: "${text?.trim()}"`);
  }

  // Step 3: Try to start onboarding
  const startButton = page.locator('button, a').filter({ hasText: /get started|begin|start|continue/i }).first();
  const startButtonText = await startButton.textContent();
  console.log(`\n🚀 Clicking: "${startButtonText}"`);

  await startButton.click();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'screenshots/02-after-start-click.png', fullPage: true });
  console.log('✅ Screenshot 2: After clicking start');

  // Step 4: Log all form inputs
  const inputs = await page.locator('input, select, textarea').all();
  console.log(`\n📝 Found ${inputs.length} form inputs:`);
  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i];
    const type = await input.getAttribute('type') || 'unknown';
    const name = await input.getAttribute('name') || 'no-name';
    const placeholder = await input.getAttribute('placeholder') || '';
    const id = await input.getAttribute('id') || '';
    console.log(`   ${i + 1}. type="${type}" name="${name}" id="${id}" placeholder="${placeholder}"`);
  }

  // Step 5: Try to fill a form if visible
  console.log('\n🔧 Attempting to interact with form...');

  // Look for state/location selector
  const stateSelect = page.locator('select').first();
  if (await stateSelect.isVisible({ timeout: 2000 })) {
    await stateSelect.selectOption({ index: 5 }); // Select California (usually index 5)
    console.log('✅ Selected state');
    await page.screenshot({ path: 'screenshots/03-state-selected.png', fullPage: true });
  }

  // Look for GPA input
  const gpaInput = page.locator('input[type="number"], input[type="text"]').first();
  if (await gpaInput.isVisible({ timeout: 2000 })) {
    await gpaInput.fill('3.8');
    console.log('✅ Filled GPA');
  }

  await page.screenshot({ path: 'screenshots/04-form-filled.png', fullPage: true });

  // Step 6: Click next/continue button
  const nextButton = page.locator('button').filter({ hasText: /next|continue|submit|save/i }).first();
  if (await nextButton.isVisible({ timeout: 2000 })) {
    const nextText = await nextButton.textContent();
    console.log(`\n➡️  Clicking: "${nextText}"`);
    await nextButton.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'screenshots/05-after-next.png', fullPage: true });
    console.log('✅ Screenshot 5: After clicking next');
  }

  // Step 7: Log current URL and page title
  const url = page.url();
  const title = await page.title();
  console.log(`\n📍 Current URL: ${url}`);
  console.log(`📄 Page Title: ${title}`);

  // Step 8: Look for navigation elements
  const navLinks = await page.locator('nav a, [role="navigation"] a, header a').all();
  console.log(`\n🧭 Found ${navLinks.length} navigation links:`);
  for (let i = 0; i < navLinks.length; i++) {
    const text = await navLinks[i].textContent();
    const href = await navLinks[i].getAttribute('href');
    console.log(`   ${i + 1}. "${text?.trim()}" → ${href}`);
  }

  await page.screenshot({ path: 'screenshots/06-final-state.png', fullPage: true });

  console.log('\n✅ UI EXPLORATION COMPLETE');
  console.log('📁 Screenshots saved in screenshots/ directory');
  console.log('\nNow review the screenshots and console output to understand the REAL UI structure.\n');
});
