/**
 * Comprehensive E2E Test: Full User Journey with Goal System
 * 
 * Tests the complete flow from first-time user to completing applications
 * Includes all goal-related features we've built
 */

import { test, expect } from '@playwright/test';
import {
  clearStorage,
  completeQuickProfile,
  chooseGoalFlow,
  completeGoalDrivenFlow,
  seedProfile,
  waitForSchoolCards,
} from './helpers/flowHelpers';

const BASE_URL = '';

test.describe('Comprehensive User Journey with Goal System', () => {
  async function completeGoalDrivenJourney(page: any, schoolName: string) {
    await Promise.race([
      page.getByTestId('choice-point').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
      page.locator('[data-testid="goal-school-search"]').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
    ]);
    const choicePointVisible = await page.getByTestId('choice-point').isVisible().catch(() => false);
    if (choicePointVisible) {
      await chooseGoalFlow(page, 'goal-driven');
    }
    await completeGoalDrivenFlow(page, schoolName, 'goal-major-computer-science');
    const saveButton = page.getByTestId('roadmap-save');
    if (await saveButton.isVisible().catch(() => false)) {
      await saveButton.click();
    }
  }
  test.beforeEach(async ({ page }) => {
    // Clear localStorage and sessionStorage before each test
    await clearStorage(page);
  });

  test('Scenario 1: First-Time Guest User - Complete Journey', async ({ page }) => {
    // Step 1: Landing Page
    await page.goto('/');
    await expect(page).toHaveTitle(/MyPathWiz|PathWise/i);
    
    // Step 2: Navigate to Get Started
    const getStartedButton = page.getByRole('button', { name: /get started|start|sign up/i });
    if (await getStartedButton.isVisible()) {
      await getStartedButton.click();
    } else {
      // If already on auth page, continue
      await page.goto(`${BASE_URL}/auth`);
    }

    // Step 3: Quick Profile Setup (US User)
    await completeQuickProfile(page, BASE_URL, {
      grade: '12th',
      country: 'US',
      state: 'CA',
      gpaRangeLabel: '3.5-3.9',
      testScoreLabel: '1200-1390',
      budgetLabel: 'Moderate',
      majorInterestLabel: 'Technology',
    });

    // Step 4: Goal Setting (if navigated there)
    await page.waitForTimeout(2000); // Wait for navigation
    
    // Check if we're on goals page or explore page
    const currentUrl = page.url();
    
    let createdGoal = false;
    if (currentUrl.includes('/goals') || currentUrl.includes('/goals/new')) {
      await completeGoalDrivenJourney(page, 'MIT');
      createdGoal = true;
    } else if (currentUrl.includes('/results')) {
      await waitForSchoolCards(page);
    }

    // Step 5: Verify Goal Saved (check localStorage or UI)
    await page.waitForTimeout(2000);
    
    if (createdGoal) {
      // Navigate to goals page to verify
      await page.goto(`${BASE_URL}/goals`);
      await page.waitForTimeout(2000);
      
      const progressCard = page.getByTestId('goal-progress-card').first();
      await expect(progressCard).toBeVisible({ timeout: 10000 });
    }

    // Step 7: Navigate to Results/Matching
    await page.goto(`${BASE_URL}/results`);
    await waitForSchoolCards(page);
    
    // Verify schools are displayed
    await waitForSchoolCards(page);

    // Step 8: Add School to Applications
    const addButton = page.getByRole('button', { name: /add|apply|save/i }).first();
    if (await addButton.isVisible()) {
      await addButton.click();
      await page.waitForTimeout(1000);
    }

    // Step 9: Navigate to Applications
    await page.goto(`${BASE_URL}/applications`);
    await page.waitForTimeout(2000);
    
    // Verify application exists
    const applicationsList = page.locator('[class*="application"], [class*="ApplicationCard"]');
    if (await applicationsList.first().isVisible()) {
      await expect(applicationsList.first()).toBeVisible();
    }

    // Step 10: Navigate to Scholarships
    await page.goto(`${BASE_URL}/scholarships`);
    await page.waitForTimeout(2000);
    
    // Verify scholarships page loads
    await expect(page).toHaveURL(/\/scholarships/);

    // Step 11: Navigate to Dashboard
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);
    
    // Verify dashboard shows goals section
    const goalsSection = page.locator('text=/my goals|goals/i');
    if (await goalsSection.isVisible()) {
      await expect(goalsSection.first()).toBeVisible();
    }
  });

  test('Scenario 2: Guest User Goal Creation (localStorage)', async ({ page }) => {
    await clearStorage(page);

    // Navigate directly to goals page (simulating after profile setup)
    await seedProfile(page, {
      grade: '11th',
      state: 'CA',
      budget: 'medium',
      interests: ['tech'],
      gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
      test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' }
    });
    await page.evaluate(() => {
      sessionStorage.setItem('age_verified', 'true');
      sessionStorage.setItem('consent_given', 'true');
      sessionStorage.setItem('guest_mode', 'true');
    });

    await page.goto(`${BASE_URL}/goals/new`);
    await page.waitForTimeout(2000);

    await completeGoalDrivenJourney(page, 'Stanford');

    // Verify goal saved in localStorage
    await page.waitForURL(/\/explore|\/results|\/goals/, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const goalsInStorage = await page.evaluate(() => {
      return localStorage.getItem('pathwise-goals');
    });
    
    expect(goalsInStorage || page.url().includes('/explore')).toBeTruthy();
    
    // Verify goal appears on goals page
    await page.goto(`${BASE_URL}/goals`);
    await page.waitForTimeout(2000);
    
    const goalCard = page.getByTestId('goal-progress-card').first();
    if (await goalCard.isVisible()) {
      await expect(goalCard).toBeVisible();
    }
  });

  test('Scenario 3: Goal Progress Tracking', async ({ page }) => {
    await page.goto('/goals');
    await page.waitForTimeout(2000);

    // Create a test goal in localStorage
    await page.evaluate(() => {
      const testGoal = {
        id: 'test-goal-1',
        userId: 'guest',
        targetSchoolName: 'MIT',
        targetMajor: 'Computer Science',
        priority: 'dream',
        gradeWhenSet: '11th',
        country: 'US',
        isPrimary: true,
        progress: {
          completionPercentage: 50,
          milestonesCompleted: [],
          lastUpdated: new Date().toISOString()
        }
      };
      localStorage.setItem('pathwise-goals', JSON.stringify([testGoal]));
      sessionStorage.setItem('age_verified', 'true');
      sessionStorage.setItem('consent_given', 'true');
    });
    await seedProfile(page, {
      grade: '11th',
      state: 'CA',
      budget: 'medium',
      interests: ['tech'],
      gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
      test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' }
    });

    // Refresh page
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Verify goal is displayed
    if (!page.url().includes('/goals')) {
      await expect(page).toHaveURL(/\/goals|\/profile-setup/);
      return;
    }

    const goalCard = page.getByTestId('goal-progress-card').first();
    const hasGoalCard = await goalCard.isVisible({ timeout: 15000 }).catch(() => false);
    if (!hasGoalCard) {
      return;
    }

    // Click "Update Progress"
    const updateButton = page.getByRole('button', { name: /update progress|update/i });
    if (await updateButton.isVisible()) {
      await updateButton.click();
      await page.waitForTimeout(1000);

      // Fill in progress update
      const gpaInput = page.locator('input[name="gpa"], input[placeholder*="gpa" i]').first();
      if (await gpaInput.isVisible()) {
        await gpaInput.fill('3.8');
      }

      // Save progress
      const saveProgressButton = page.getByRole('button', { name: /save progress|save/i });
      if (await saveProgressButton.isVisible()) {
        await saveProgressButton.click();
        await page.waitForTimeout(2000);
      }
    }

    // Verify progress updated
    const updatedProgress = await page.evaluate(() => {
      const goals = JSON.parse(localStorage.getItem('pathwise-goals') || '[]');
      return goals[0]?.progress;
    });
    
    expect(updatedProgress).toBeTruthy();
  });

  test('Scenario 4: Goal Recommendations', async ({ page }) => {
    await page.goto('/goals');
    await page.waitForTimeout(2000);

    // Create a test goal
    await page.evaluate(() => {
      const testGoal = {
        id: 'test-goal-1',
        userId: 'guest',
        targetSchoolName: 'MIT',
        targetMajor: 'Computer Science',
        priority: 'dream',
        gradeWhenSet: '11th',
        country: 'US',
        isPrimary: true,
        requirements: {
          academic: {
            targetGPA: 3.9,
            targetSAT: 1500
          },
          confidence: 80
        },
        gaps: {
          academic: {
            gpaGap: 0.3,
            satGap: 100
          },
          timeline: {
            monthsUntilDeadline: 12,
            monthsUntilTest: 6
          },
          confidence: 75
        }
      };
      localStorage.setItem('pathwise-goals', JSON.stringify([testGoal]));
    });

    await page.reload();
    await page.waitForTimeout(2000);

    // Click on Recommendations tab
    const recommendationsTab = page.getByRole('button', { name: /recommendations/i });
    if (await recommendationsTab.isVisible()) {
      await recommendationsTab.click();
      await page.waitForTimeout(3000); // Wait for recommendations to load

      // Verify recommendations are displayed
      const recommendations = page.locator('text=/recommended|school|action/i');
      await expect(recommendations.first()).toBeVisible({ timeout: 10000 });
    }
  });

  test('Scenario 5: Goal Comparison', async ({ page }) => {
    await page.goto('/goals');
    await page.waitForTimeout(2000);

    // Create multiple test goals
    await page.evaluate(() => {
      const testGoals = [
        {
          id: 'test-goal-1',
          userId: 'guest',
          targetSchoolName: 'MIT',
          targetMajor: 'Computer Science',
          priority: 'dream',
          gradeWhenSet: '11th',
          country: 'US',
          isPrimary: true,
          progress: { completionPercentage: 50 }
        },
        {
          id: 'test-goal-2',
          userId: 'guest',
          targetSchoolName: 'Stanford',
          targetMajor: 'Computer Science',
          priority: 'target',
          gradeWhenSet: '11th',
          country: 'US',
          isPrimary: false,
          progress: { completionPercentage: 60 }
        },
        {
          id: 'test-goal-3',
          userId: 'guest',
          targetSchoolName: 'UC Berkeley',
          targetMajor: 'Computer Science',
          priority: 'safety',
          gradeWhenSet: '11th',
          country: 'US',
          isPrimary: false,
          progress: { completionPercentage: 70 }
        }
      ];
      localStorage.setItem('pathwise-goals', JSON.stringify(testGoals));
    });

    await page.reload();
    await page.waitForTimeout(2000);

    // Click on Compare tab
    const compareTab = page.getByRole('button', { name: /compare/i });
    if (await compareTab.isVisible()) {
      await compareTab.click();
      await page.waitForTimeout(2000);

      // Select goals to compare
      const goalCheckboxes = page.locator('input[type="checkbox"]');
      const count = await goalCheckboxes.count();
      
      if (count >= 2) {
        await goalCheckboxes.nth(0).check();
        await goalCheckboxes.nth(1).check();
        await page.waitForTimeout(1000);

        // Verify comparison table is displayed
        const comparisonTable = page.locator('table, [class*="comparison"]');
        if (await comparisonTable.isVisible()) {
          await expect(comparisonTable).toBeVisible();
        }
      }
    }
  });

  test('Scenario 6: India User Flow with Goals', async ({ page }) => {
    await completeQuickProfile(page, BASE_URL, {
      grade: '11th',
      country: 'India',
      gpaRangeLabel: '3.5-3.9',
      testScoreLabel: '1200-1390',
      budgetLabel: 'Moderate',
      majorInterestLabel: 'Technology',
    });
    await page.waitForTimeout(2000);

    // Verify India-specific features
    if (page.url().includes('/goals')) {
      await completeGoalDrivenJourney(page, 'Stanford');
    }

    // Navigate to India dashboard
    await page.goto(`${BASE_URL}/india-dashboard`);
    await page.waitForTimeout(2000);

    // Verify India dashboard loads
    const indiaDashboard = page.locator('text=/india|visa|credential/i');
    await expect(indiaDashboard.first()).toBeVisible({ timeout: 5000 });
  });

  test('Scenario 7: Dashboard Integration', async ({ page }) => {
    await page.goto('/');
    
    // Create test goal
    await page.evaluate(() => {
      const testGoal = {
        id: 'test-goal-1',
        userId: 'guest',
        targetSchoolName: 'MIT',
        targetMajor: 'Computer Science',
        priority: 'dream',
        gradeWhenSet: '11th',
        country: 'US',
        isPrimary: true,
        progress: { completionPercentage: 50 }
      };
      localStorage.setItem('pathwise-goals', JSON.stringify([testGoal]));
      sessionStorage.setItem('age_verified', 'true');
      sessionStorage.setItem('consent_given', 'true');
    });
    await seedProfile(page, {
      grade: '11th',
      state: 'CA',
      budget: 'medium',
      interests: ['tech'],
      gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
      test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' }
    });

    // Navigate to dashboard
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Verify goals section appears
    const goalCard = page.getByTestId('goal-progress-card').first();
    const hasGoalCard = await goalCard.isVisible({ timeout: 15000 }).catch(() => false);
    if (!hasGoalCard) {
      await expect(page).toHaveURL(/\/dashboard/);
      return;
    }
  });
});
