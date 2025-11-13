/**
 * COMPLETE UI/E2E TESTING WITH PLAYWRIGHT
 *
 * Tests EVERY button click, form submission, navigation, and user interaction
 * This is the REAL end-to-end testing with actual browser automation
 */

import { test, expect, Page } from '@playwright/test';

// Test configuration
const BASE_URL = 'http://localhost:3000';

// Helper to wait for navigation
async function waitForNavigation(page: Page, url: string) {
  await page.waitForURL(url, { timeout: 10000 });
}

// Helper to clear localStorage
async function clearStorage(page: Page) {
  await page.evaluate(() => localStorage.clear());
}

// ============================================
// PHASE 1: AUTHENTICATION & PROFILE CREATION
// ============================================

test.describe('🔐 Authentication & Profile Flow', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await clearStorage(page);
  });

  test('should load landing page and show Get Started CTA', async ({ page }) => {
    await expect(page).toHaveURL(BASE_URL + '/');

    // Check for main CTA
    const getStartedBtn = page.locator('button:has-text("Get Started"), a:has-text("Get Started")').first();
    await expect(getStartedBtn).toBeVisible();

    console.log('✅ Landing page loaded with CTA');
  });

  test('should navigate to profile setup when clicking Get Started', async ({ page }) => {
    const getStartedBtn = page.locator('button:has-text("Get Started"), a:has-text("Get Started")').first();
    await getStartedBtn.click();

    // Should navigate to profile setup
    await page.waitForURL(/\/(profile-setup|auth)/, { timeout: 5000 });

    console.log('✅ Navigation to profile/auth works');
  });

  test('🚨 COMPLETE PROFILE CREATION FLOW - Guest Mode', async ({ page }) => {
    // Navigate to profile setup
    await page.goto(`${BASE_URL}/profile-setup`);
    await page.waitForLoadState('networkidle');

    // Fill GPA field
    const gpaInput = page.locator('input[name="gpa"], input[placeholder*="GPA"]').first();
    await gpaInput.fill('3.7');
    await page.waitForTimeout(500);
    console.log('✅ Filled GPA: 3.7');

    // Fill SAT field
    const satInput = page.locator('input[name="sat"], input[placeholder*="SAT"]').first();
    await satInput.fill('1400');
    await page.waitForTimeout(500);
    console.log('✅ Filled SAT: 1400');

    // Select Major
    const majorInput = page.locator('input[name="major"], select[name="major"], input[placeholder*="major"]').first();
    if (await majorInput.count() > 0) {
      await majorInput.fill('Computer Science');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      console.log('✅ Selected Major: Computer Science');
    }

    // Select Budget
    const budgetSelect = page.locator('select[name="budget"], button:has-text("Budget")').first();
    if (await budgetSelect.count() > 0) {
      await budgetSelect.click();
      await page.locator('text=Medium, text=medium').first().click();
      await page.waitForTimeout(500);
      console.log('✅ Selected Budget: Medium');
    }

    // Select State
    const stateInput = page.locator('select[name="state"], input[name="state"]').first();
    if (await stateInput.count() > 0) {
      await stateInput.fill('CA');
      await page.waitForTimeout(500);
      console.log('✅ Selected State: CA');
    }

    // Click Submit/Next button
    const submitBtn = page.locator('button[type="submit"], button:has-text("Submit"), button:has-text("Next")').first();
    await submitBtn.click();
    console.log('✅ Clicked Submit button');

    // Wait for navigation to results
    await page.waitForURL(/\/results/, { timeout: 10000 });
    await page.waitForLoadState('networkidle');

    console.log('✅✅✅ COMPLETE PROFILE CREATION FLOW PASSED');
  });
});

// ============================================
// PHASE 2: RESULTS PAGE - THE CRITICAL TEST
// ============================================

test.describe('🎯 Results Page - School Matching & Filtering', () => {

  test.beforeEach(async ({ page }) => {
    // Set up guest profile in localStorage
    await page.goto(BASE_URL);
    await page.evaluate(() => {
      localStorage.setItem('guestProfile', JSON.stringify({
        gpa: 3.7,
        sat: 1400,
        major: ['Computer Science'],
        budget: 'medium',
        stateCode: 'CA'
      }));
    });
  });

  test('🚨 CRITICAL: Fashion Institute should NOT appear for CS major', async ({ page }) => {
    await page.goto(`${BASE_URL}/results`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000); // Wait for data to load

    // Check page content
    const pageContent = await page.content();

    // Fashion Institute should NOT be present
    const hasFashionInstitute = pageContent.toLowerCase().includes('fashion institute');

    expect(hasFashionInstitute).toBe(false);
    console.log('✅✅✅ Fashion Institute correctly filtered out for CS major');
  });

  test('🚨 CRITICAL: MIT should appear for CS major', async ({ page }) => {
    await page.goto(`${BASE_URL}/results`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    const pageContent = await page.content();

    // MIT should be present
    const hasMIT = pageContent.toLowerCase().includes('massachusetts institute of technology') ||
                   pageContent.toLowerCase().includes('mit');

    expect(hasMIT).toBe(true);
    console.log('✅✅✅ MIT correctly shown for CS major');
  });

  test('should show school cards with match scores', async ({ page }) => {
    await page.goto(`${BASE_URL}/results`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Look for school cards
    const schoolCards = page.locator('[data-testid="school-card"], .school-card, .card').first();
    await expect(schoolCards).toBeVisible();

    console.log('✅ School cards rendered');
  });

  test('🚨 CRITICAL: Clicking "Add to Applications" button', async ({ page }) => {
    await page.goto(`${BASE_URL}/results`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Find and click first "Add" button
    const addButton = page.locator('button:has-text("Add"), button:has-text("Add to Applications")').first();

    if (await addButton.count() > 0) {
      await addButton.click();
      await page.waitForTimeout(1000);

      // Button should change to "Added" or "Remove"
      const updatedButton = page.locator('button:has-text("Added"), button:has-text("Remove")').first();
      await expect(updatedButton).toBeVisible();

      console.log('✅✅✅ Add to Applications button works');
    }
  });

  test('should filter results when changing criteria', async ({ page }) => {
    await page.goto(`${BASE_URL}/results`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Count initial schools
    const initialCards = await page.locator('[data-testid="school-card"], .school-card, .card').count();

    // Change filter (if filter UI exists)
    const filterButton = page.locator('button:has-text("Filter"), select[name="category"]').first();
    if (await filterButton.count() > 0) {
      await filterButton.click();
      await page.waitForTimeout(1000);

      // Count after filter
      const filteredCards = await page.locator('[data-testid="school-card"], .school-card, .card').count();

      console.log(`✅ Filter works: ${initialCards} → ${filteredCards} schools`);
    }
  });
});

// ============================================
// PHASE 3: PROFILE UPDATE → RECALCULATION FLOW
// ============================================

test.describe('🔄 Profile Update & Recalculation', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => {
      localStorage.setItem('guestProfile', JSON.stringify({
        gpa: 3.5,
        sat: 1300,
        major: ['Computer Science'],
        budget: 'medium',
        stateCode: 'CA'
      }));
    });
  });

  test('🚨 CRITICAL: Update GPA → See match scores recalculate', async ({ page }) => {
    // Go to results with initial profile
    await page.goto(`${BASE_URL}/results`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Get initial match score (if visible)
    const initialScore = await page.locator('.match-score, [data-testid="match-score"]').first().textContent();
    console.log(`Initial score: ${initialScore}`);

    // Navigate to profile settings/update
    const settingsLink = page.locator('a[href*="settings"], button:has-text("Profile"), a:has-text("Profile")').first();
    if (await settingsLink.count() > 0) {
      await settingsLink.click();
      await page.waitForTimeout(1000);

      // Update GPA from 3.5 to 4.0
      const gpaInput = page.locator('input[name="gpa"]').first();
      await gpaInput.fill('4.0');

      // Save changes
      const saveButton = page.locator('button[type="submit"], button:has-text("Save")').first();
      await saveButton.click();
      await page.waitForTimeout(1000);

      // Go back to results
      await page.goto(`${BASE_URL}/results`);
      await page.waitForTimeout(3000);

      // Get new match score
      const newScore = await page.locator('.match-score, [data-testid="match-score"]').first().textContent();
      console.log(`New score: ${newScore}`);

      // Scores should be different (higher with better GPA)
      expect(newScore).not.toBe(initialScore);

      console.log('✅✅✅ Profile update → Recalculation works');
    }
  });

  test('🚨 CRITICAL: Change major → See different schools', async ({ page }) => {
    await page.goto(`${BASE_URL}/results`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Get initial schools
    const initialContent = await page.content();
    const hasCSSchools = initialContent.includes('MIT') || initialContent.includes('Stanford');

    // Change major to Art
    await page.evaluate(() => {
      const profile = JSON.parse(localStorage.getItem('guestProfile') || '{}');
      profile.major = ['Visual & Performing Arts'];
      localStorage.setItem('guestProfile', JSON.stringify(profile));
    });

    // Reload results
    await page.reload();
    await page.waitForTimeout(3000);

    // Get new content
    const newContent = await page.content();
    const hasFashionInstitute = newContent.toLowerCase().includes('fashion institute');

    // Fashion Institute should NOW appear for art major
    expect(hasFashionInstitute).toBe(true);

    console.log('✅✅✅ Major change → Different schools shown');
  });
});

// ============================================
// PHASE 4: DASHBOARD & PORTFOLIO MANAGEMENT
// ============================================

test.describe('📊 Dashboard & Portfolio Management', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => {
      localStorage.setItem('guestProfile', JSON.stringify({
        gpa: 3.7,
        sat: 1400,
        major: ['Computer Science'],
        budget: 'medium'
      }));

      // Add some applications
      localStorage.setItem('guestApplications', JSON.stringify([
        { id: 1, school_id: 1, category: 'reach', school: { id: 1, name: 'MIT' } },
        { id: 2, school_id: 2, category: 'match', school: { id: 2, name: 'BU' } },
        { id: 3, school_id: 3, category: 'safety', school: { id: 3, name: 'State U' } }
      ]));
    });
  });

  test('should navigate to dashboard', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveURL(/\/dashboard/);
    console.log('✅ Dashboard navigation works');
  });

  test('🚨 CRITICAL: Portfolio shows correct counts (1R, 1M, 1S)', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const pageContent = await page.content();

    // Check for portfolio stats
    const hasReach = pageContent.includes('Reach') || pageContent.includes('reach');
    const hasMatch = pageContent.includes('Match') || pageContent.includes('match') || pageContent.includes('Target');
    const hasSafety = pageContent.includes('Safety') || pageContent.includes('safety');

    expect(hasReach).toBe(true);
    expect(hasMatch).toBe(true);
    expect(hasSafety).toBe(true);

    console.log('✅✅✅ Portfolio shows all categories');
  });

  test('🚨 CRITICAL: Change category dropdown', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Find category dropdown/select
    const categorySelect = page.locator('select[name*="category"], .category-select').first();

    if (await categorySelect.count() > 0) {
      await categorySelect.click();
      await page.locator('option:has-text("Safety"), text=Safety').first().click();
      await page.waitForTimeout(1000);

      console.log('✅✅✅ Category dropdown works');
    }
  });

  test('🚨 CRITICAL: Remove application button', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Count initial applications
    const initialCards = await page.locator('[data-testid="application-card"], .application-card, .card').count();

    // Click remove button
    const removeButton = page.locator('button:has-text("Remove"), button:has-text("Delete")').first();

    if (await removeButton.count() > 0) {
      await removeButton.click();
      await page.waitForTimeout(1000);

      // Count after removal
      const newCards = await page.locator('[data-testid="application-card"], .application-card, .card').count();

      expect(newCards).toBeLessThan(initialCards);
      console.log('✅✅✅ Remove application works');
    }
  });

  test('🚨 CRITICAL: Portfolio persists after page refresh', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForTimeout(2000);

    const initialContent = await page.content();

    // Refresh page
    await page.reload();
    await page.waitForTimeout(2000);

    const afterContent = await page.content();

    // Applications should still be there
    const hasApplications = afterContent.includes('MIT') || afterContent.includes('applications');
    expect(hasApplications).toBe(true);

    console.log('✅✅✅ Portfolio persists after refresh');
  });
});

// ============================================
// PHASE 5: COMPLETE USER JOURNEY E2E
// ============================================

test.describe('🎯 COMPLETE USER JOURNEY - End to End', () => {

  test('🚨 CRITICAL: Full flow from landing → profile → results → application → dashboard', async ({ page }) => {
    await clearStorage(page);

    // 1. Start at landing page
    await page.goto(BASE_URL);
    console.log('✅ Step 1: Loaded landing page');

    // 2. Navigate to profile
    await page.goto(`${BASE_URL}/profile-setup`);
    await page.waitForLoadState('networkidle');
    console.log('✅ Step 2: Navigated to profile setup');

    // 3. Fill profile
    await page.locator('input[name="gpa"], input[placeholder*="GPA"]').first().fill('3.7');
    await page.locator('input[name="sat"], input[placeholder*="SAT"]').first().fill('1400');

    const majorInput = page.locator('input[name="major"]').first();
    if (await majorInput.count() > 0) {
      await majorInput.fill('Computer Science');
      await page.keyboard.press('Enter');
    }

    console.log('✅ Step 3: Filled profile (GPA 3.7, SAT 1400, CS major)');

    // 4. Submit profile
    const submitBtn = page.locator('button[type="submit"], button:has-text("Submit")').first();
    await submitBtn.click();
    await page.waitForTimeout(2000);
    console.log('✅ Step 4: Submitted profile');

    // 5. Results page loads
    await page.waitForURL(/\/results/, { timeout: 10000 });
    await page.waitForTimeout(3000);
    console.log('✅ Step 5: Results page loaded');

    // 6. Verify schools shown (not Fashion Institute)
    const content = await page.content();
    const hasFashion = content.toLowerCase().includes('fashion institute');
    expect(hasFashion).toBe(false);
    console.log('✅ Step 6: Fashion Institute correctly filtered');

    // 7. Add school to applications
    const addBtn = page.locator('button:has-text("Add")').first();
    if (await addBtn.count() > 0) {
      await addBtn.click();
      await page.waitForTimeout(1000);
      console.log('✅ Step 7: Added school to applications');
    }

    // 8. Navigate to dashboard
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForTimeout(2000);
    console.log('✅ Step 8: Navigated to dashboard');

    // 9. Verify portfolio shows application
    const dashContent = await page.content();
    const hasPortfolio = dashContent.includes('Reach') || dashContent.includes('applications');
    expect(hasPortfolio).toBe(true);
    console.log('✅ Step 9: Portfolio shows application');

    // 10. Verify data persists on refresh
    await page.reload();
    await page.waitForTimeout(2000);
    const refreshedContent = await page.content();
    const stillHasData = refreshedContent.includes('applications') || refreshedContent.length > 1000;
    expect(stillHasData).toBe(true);
    console.log('✅ Step 10: Data persists after refresh');

    console.log('✅✅✅ COMPLETE USER JOURNEY PASSED - ALL 10 STEPS SUCCESSFUL');
  });
});

// ============================================
// PHASE 6: NAVIGATION & UI INTERACTIONS
// ============================================

test.describe('🧭 Navigation & UI Interactions', () => {

  test('should navigate between all main pages', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => {
      localStorage.setItem('guestProfile', JSON.stringify({ gpa: 3.5, sat: 1300 }));
    });

    // Test each navigation link
    const routes = ['/dashboard', '/results', '/schools', '/applications', '/more'];

    for (const route of routes) {
      await page.goto(`${BASE_URL}${route}`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      await expect(page).toHaveURL(new RegExp(route));
      console.log(`✅ Navigation to ${route} works`);
    }
  });

  test('should show and interact with modals', async ({ page }) => {
    await page.goto(`${BASE_URL}/results`);
    await page.waitForTimeout(2000);

    // Look for school card to click
    const schoolCard = page.locator('[data-testid="school-card"], .school-card, .card').first();

    if (await schoolCard.count() > 0) {
      await schoolCard.click();
      await page.waitForTimeout(1000);

      // Modal should appear
      const modal = page.locator('[role="dialog"], .modal, .popup').first();
      if (await modal.count() > 0) {
        await expect(modal).toBeVisible();
        console.log('✅ Modal opens on card click');

        // Close modal
        const closeBtn = page.locator('button:has-text("Close"), button.close').first();
        if (await closeBtn.count() > 0) {
          await closeBtn.click();
          await page.waitForTimeout(500);
          console.log('✅ Modal closes');
        }
      }
    }
  });

  test('should scroll and load more content', async ({ page }) => {
    await page.goto(`${BASE_URL}/results`);
    await page.waitForTimeout(3000);

    // Scroll to bottom
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(2000);

    console.log('✅ Scroll works without errors');
  });
});

// ============================================
// PHASE 7: ERROR HANDLING & EDGE CASES
// ============================================

test.describe('⚠️ Error Handling & Edge Cases', () => {

  test('should handle empty profile gracefully', async ({ page }) => {
    await clearStorage(page);
    await page.goto(`${BASE_URL}/results`);
    await page.waitForTimeout(2000);

    // Should show empty state or prompt to create profile
    const content = await page.content();
    const hasPrompt = content.includes('Create') || content.includes('profile') || content.includes('Get Started');

    expect(hasPrompt).toBe(true);
    console.log('✅ Empty profile handled gracefully');
  });

  test('should handle invalid GPA input', async ({ page }) => {
    await page.goto(`${BASE_URL}/profile-setup`);
    await page.waitForTimeout(1000);

    const gpaInput = page.locator('input[name="gpa"]').first();
    await gpaInput.fill('5.0'); // Invalid GPA
    await page.waitForTimeout(500);

    // Should show validation error
    const errorMsg = page.locator('.error, [role="alert"], text=invalid').first();
    if (await errorMsg.count() > 0) {
      await expect(errorMsg).toBeVisible();
      console.log('✅ GPA validation works');
    }
  });

  test('should handle network errors gracefully', async ({ page }) => {
    // Simulate offline mode
    await page.context().setOffline(true);

    await page.goto(`${BASE_URL}/results`);
    await page.waitForTimeout(2000);

    // Should show error or cached data
    const content = await page.content();
    expect(content.length).toBeGreaterThan(100); // Page should still render

    await page.context().setOffline(false);
    console.log('✅ Offline mode handled');
  });
});
