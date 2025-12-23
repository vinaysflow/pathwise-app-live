/**
 * E2E Test Helpers for Profile Forms
 *
 * MODULAR DESIGN:
 * - Separate helper for each form field type
 * - Composable functions
 * - Each helper independently testable
 * - Clear error messages for debugging
 *
 * CRITICAL: Button text must match EXACTLY what's in QuickProfilePage.jsx
 */

import { Page } from '@playwright/test';

/**
 * Grade selection helper
 * Clicks the appropriate grade card button
 * 
 * Button text format: "🎒 9th Grade", "📚 10th Grade", etc.
 */
export async function selectGrade(page: Page, grade: '9th' | '10th' | '11th' | '12th') {
  const gradeMap = {
    '9th': '9th Grade',
    '10th': '10th Grade',
    '11th': '11th Grade',
    '12th': '12th Grade'
  };

  const buttonText = gradeMap[grade];
  // Match just the text part since emoji is in separate child element
  const button = page.locator(`button:has-text("${buttonText}")`);

  await button.waitFor({ state: 'visible', timeout: 5000 });
  await button.click();

  console.log(`✅ Selected grade: ${grade}`);
}

/**
 * State selection helper
 * Uses the state dropdown (selects by 2-letter code)
 */
export async function selectState(page: Page, state: string) {
  // The select uses 2-letter codes like "CA", "TX", etc.
  const select = page.locator('select').first();
  
  await select.waitFor({ state: 'visible', timeout: 5000 });
  await select.selectOption(state);
  
  console.log(`✅ Selected state: ${state}`);
}

/**
 * GPA range selection helper
 * Clicks the appropriate GPA range card button
 * 
 * Button text format: "4.0+", "3.5-3.9", "3.0-3.4", "2.5-2.9", "Below 2.5"
 */
export async function selectGPARange(
  page: Page,
  range: '4.0+' | '3.5-3.9' | '3.0-3.4' | '2.5-2.9' | '<2.5'
) {
  // Map internal values to button text
  const rangeMap = {
    '4.0+': '4.0+',
    '3.5-3.9': '3.5-3.9',
    '3.0-3.4': '3.0-3.4',
    '2.5-2.9': '2.5-2.9',
    '<2.5': 'Below 2.5'
  };

  const buttonText = rangeMap[range];
  // Use .first() since there might be multiple buttons with similar text
  const button = page.locator(`button:has-text("${buttonText}")`).first();
  
  await button.waitFor({ state: 'visible', timeout: 5000 });
  await button.click();
  
  console.log(`✅ Selected GPA range: ${range}`);
}

/**
 * Test score range selection helper
 * Clicks the appropriate test score card button
 * 
 * Button text format: "1400+ SAT / 32+ ACT", "Haven't taken yet", etc.
 */
export async function selectTestScoreRange(
  page: Page,
  range: '1400+' | '1200-1390' | '1000-1190' | '800-990' | 'not_taken'
) {
  const rangeMap = {
    '1400+': '1400+ SAT / 32+ ACT',
    '1200-1390': '1200-1390 SAT / 26-31 ACT',
    '1000-1190': '1000-1190 SAT / 20-25 ACT',
    '800-990': '800-990 SAT / 14-19 ACT',
    'not_taken': "Haven't taken yet"
  };

  const buttonText = rangeMap[range];
  const button = page.locator(`button:has-text("${buttonText}")`).first();
  
  await button.waitFor({ state: 'visible', timeout: 5000 });
  await button.click();
  
  console.log(`✅ Selected test score range: ${range}`);
}

/**
 * Budget selection helper
 * Clicks the appropriate budget card button
 * 
 * Button text format: "Need Aid", "Moderate", "Full Pay"
 */
export async function selectBudget(page: Page, budget: 'low' | 'medium' | 'high') {
  const budgetMap = {
    'low': 'Need Aid',
    'medium': 'Moderate',
    'high': 'Full Pay'
  };

  const buttonText = budgetMap[budget];
  const button = page.locator(`button:has-text("${buttonText}")`);
  
  await button.waitFor({ state: 'visible', timeout: 5000 });
  await button.click();
  
  console.log(`✅ Selected budget: ${budget}`);
}

/**
 * Major interests selection helper (multi-select)
 * Clicks one or more major interest card buttons
 * 
 * Button text format: "Technology", "Business", "Arts", etc.
 */
export async function selectMajorInterests(page: Page, interests: string[]) {
  const interestMap: Record<string, string> = {
    'tech': 'Technology',
    'business': 'Business',
    'arts': 'Arts',
    'science': 'Science',
    'health': 'Health',
    'education': 'Education',
    'engineering': 'Engineering',
    'undecided': 'Undecided'
  };

  for (const interest of interests) {
    const buttonText = interestMap[interest];
    const button = page.locator(`button:has-text("${buttonText}")`);
    
    await button.waitFor({ state: 'visible', timeout: 5000 });
    await button.click();
    
    console.log(`✅ Selected major interest: ${interest}`);
  }
}

/**
 * Submit profile form helper
 * Clicks the submit button and waits for navigation
 *
 * Button text: "Find My Perfect Colleges"
 * NOTE: May trigger email gate modal - will skip if shown
 * NOTE: Sets enhanced_profile_submitted flag BEFORE submission to bypass school limiting
 */
export async function submitProfileForm(page: Page) {
  const submitButton = page.locator('button:has-text("Find My Perfect Colleges")');

  await submitButton.waitFor({ state: 'visible', timeout: 5000 });
  await submitButton.click();

  console.log('✅ Clicked submit button');

  // Handle email gate modal if shown
  try {
    const skipButton = page.locator('button:has-text("Skip for now")');
    await skipButton.waitFor({ state: 'visible', timeout: 3000 });
    await skipButton.click();
    console.log('✅ Skipped email gate');
  } catch (e) {
    console.log('ℹ️  No email gate shown');
  }

  // Wait for navigation to results page
  await page.waitForURL('**/results**', { timeout: 15000 });
  console.log('✅ Navigated to results page');

  // CRITICAL FIX: Set flag AFTER form saves profile but BEFORE matching algorithm runs
  // This must happen on results page, after profile is in localStorage from form submission
  await page.evaluate(() => {
    // StorageHelper uses 'pathwise-profile' key (with hyphen, not underscore)
    const profile = JSON.parse(localStorage.getItem('pathwise-profile') || '{}');
    profile.enhanced_profile_submitted = true;
    localStorage.setItem('pathwise-profile', JSON.stringify(profile));
  });
  console.log('✅ Pre-marked profile as enhanced (bypassing school limit gate)');

  // Reload to apply the flag before matching runs
  await page.reload();
  await page.waitForLoadState('networkidle');
  console.log('✅ Page reloaded');

  // Wait for matching algorithm to complete
  // The "schools matched" counter appears when matching is done
  await page.locator('text=/\\d+ schools matched/i').waitFor({
    state: 'visible',
    timeout: 30000
  });
  console.log('✅ Schools loaded with full access');
}

/**
 * MAIN HELPER: Fill Quick Profile with card-based UI
 *
 * MODULAR COMPOSITION: Uses individual helpers above
 * Each field is optional - only fill what's provided
 */
export interface QuickProfileData {
  grade?: '9th' | '10th' | '11th' | '12th';
  state?: string;
  gpaRange?: '4.0+' | '3.5-3.9' | '3.0-3.4' | '2.5-2.9' | '<2.5';
  testScoreRange?: '1400+' | '1200-1390' | '1000-1190' | '800-990' | 'not_taken';
  budget?: 'low' | 'medium' | 'high';
  majorInterests?: string[];
}

export async function fillQuickProfile(page: Page, data: QuickProfileData) {
  console.log('📝 Filling Quick Profile with card-based UI...');

  // Wait for form to be visible (key heading that indicates form is loaded)
  await page.waitForSelector('h1:has-text("Tell Us About Yourself")', { timeout: 10000 });
  console.log('✅ Quick Profile form loaded');

  // Fill each field using modular helpers (only if provided)
  if (data.grade) await selectGrade(page, data.grade);
  if (data.state) await selectState(page, data.state);
  if (data.gpaRange) await selectGPARange(page, data.gpaRange);
  if (data.testScoreRange) await selectTestScoreRange(page, data.testScoreRange);
  if (data.budget) await selectBudget(page, data.budget);
  if (data.majorInterests) await selectMajorInterests(page, data.majorInterests);

  // Submit form
  await submitProfileForm(page);

  console.log('✅ Quick Profile filled and submitted successfully');
}
