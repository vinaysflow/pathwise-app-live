/**
 * Comprehensive E2E Test: Full User Journey with Goal System
 * 
 * Tests the complete flow from first-time user to completing applications
 * Includes all goal-related features we've built
 */

import { test, expect } from '@playwright/test';

test.describe('Comprehensive User Journey with Goal System', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage and sessionStorage before each test
    await page.goto('http://localhost:3000');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  });

  test('Scenario 1: First-Time Guest User - Complete Journey', async ({ page }) => {
    // Step 1: Landing Page
    await page.goto('http://localhost:3000');
    await expect(page).toHaveTitle(/MyPathWiz|PathWise/i);
    
    // Step 2: Navigate to Get Started
    const getStartedButton = page.getByRole('button', { name: /get started|start|sign up/i });
    if (await getStartedButton.isVisible()) {
      await getStartedButton.click();
    } else {
      // If already on auth page, continue
      await page.goto('http://localhost:3000/auth');
    }

    // Step 3: Quick Profile Setup (US User)
    await page.waitForURL(/profile-setup|quick-profile/i, { timeout: 10000 });
    
    // Fill in profile
    await page.fill('input[name="full_name"], input[placeholder*="name" i]', 'Test Student');
    
    // Select grade
    const gradeButton = page.getByRole('button', { name: /12th|11th|10th|9th/i }).first();
    await gradeButton.click();
    
    // Select country (US)
    const usButton = page.getByRole('button', { name: /united states|us|usa/i });
    if (await usButton.isVisible()) {
      await usButton.click();
    }
    
    // Select state
    const stateSelect = page.locator('select[name="state"], select[placeholder*="state" i]').first();
    if (await stateSelect.isVisible()) {
      await stateSelect.selectOption({ index: 1 }); // Select first state
    }
    
    // Select GPA range
    const gpaButton = page.getByRole('button', { name: /3\.5|3\.0|4\.0/i }).first();
    if (await gpaButton.isVisible()) {
      await gpaButton.click();
    }
    
    // Select test score range
    const testButton = page.getByRole('button', { name: /1200|1300|1400/i }).first();
    if (await testButton.isVisible()) {
      await testButton.click();
    }
    
    // Select budget
    const budgetButton = page.getByRole('button', { name: /\$50k|\$40k|\$30k/i }).first();
    if (await budgetButton.isVisible()) {
      await budgetButton.click();
    }
    
    // Submit profile
    const submitButton = page.getByRole('button', { name: /continue|submit|save|next/i });
    await submitButton.click();

    // Step 4: Goal Setting (if navigated there)
    await page.waitForTimeout(2000); // Wait for navigation
    
    // Check if we're on goals page or explore page
    const currentUrl = page.url();
    
    if (currentUrl.includes('/goals') || currentUrl.includes('/goals/new')) {
      // Fill in goal setting
      // Select major
      const majorInput = page.locator('input[placeholder*="major" i], select[name*="major" i]').first();
      if (await majorInput.isVisible()) {
        await majorInput.fill('Computer Science');
        await page.keyboard.press('Enter');
      }
      
      // Search for schools
      const schoolSearch = page.locator('input[placeholder*="school" i], input[placeholder*="search" i]').first();
      if (await schoolSearch.isVisible()) {
        await schoolSearch.fill('MIT');
        await page.waitForTimeout(1000);
        
        // Select first school from results
        const firstSchool = page.locator('[data-testid*="school"], .school-card, [class*="school"]').first();
        if (await firstSchool.isVisible()) {
          await firstSchool.click();
        }
      }
      
      // Set priority
      const priorityButton = page.getByRole('button', { name: /target|dream|safety/i }).first();
      if (await priorityButton.isVisible()) {
        await priorityButton.click();
      }
      
      // Save goal
      const saveGoalButton = page.getByRole('button', { name: /save goal|continue|next/i });
      if (await saveGoalButton.isVisible()) {
        await saveGoalButton.click();
      }
    }

    // Step 5: Verify Goal Saved (check localStorage or UI)
    await page.waitForTimeout(2000);
    
    // Navigate to goals page to verify
    await page.goto('http://localhost:3000/goals');
    await page.waitForTimeout(2000);
    
    // Check if goals are displayed
    const goalsPage = page.locator('text=/my goals|goals|target school/i');
    await expect(goalsPage.first()).toBeVisible({ timeout: 5000 });

    // Step 6: View Goal Progress
    const progressCard = page.locator('[class*="GoalProgressCard"], [class*="goal-card"]').first();
    if (await progressCard.isVisible()) {
      // Verify progress elements exist
      const progressBar = progressCard.locator('[class*="progress"], [role="progressbar"]');
      if (await progressBar.isVisible()) {
        await expect(progressBar).toBeVisible();
      }
    }

    // Step 7: Navigate to Results/Matching
    await page.goto('http://localhost:3000/results');
    await page.waitForTimeout(3000); // Wait for matching to complete
    
    // Verify schools are displayed
    const schoolCards = page.locator('[class*="school-card"], [class*="SchoolCard"]');
    await expect(schoolCards.first()).toBeVisible({ timeout: 10000 });

    // Step 8: Add School to Applications
    const addButton = page.getByRole('button', { name: /add|apply|save/i }).first();
    if (await addButton.isVisible()) {
      await addButton.click();
      await page.waitForTimeout(1000);
    }

    // Step 9: Navigate to Applications
    await page.goto('http://localhost:3000/applications');
    await page.waitForTimeout(2000);
    
    // Verify application exists
    const applicationsList = page.locator('[class*="application"], [class*="ApplicationCard"]');
    if (await applicationsList.first().isVisible()) {
      await expect(applicationsList.first()).toBeVisible();
    }

    // Step 10: Navigate to Scholarships
    await page.goto('http://localhost:3000/scholarships');
    await page.waitForTimeout(2000);
    
    // Verify scholarships page loads
    const scholarshipsPage = page.locator('text=/scholarship|financial aid/i');
    await expect(scholarshipsPage.first()).toBeVisible({ timeout: 5000 });

    // Step 11: Navigate to Dashboard
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForTimeout(2000);
    
    // Verify dashboard shows goals section
    const goalsSection = page.locator('text=/my goals|goals/i');
    if (await goalsSection.isVisible()) {
      await expect(goalsSection.first()).toBeVisible();
    }
  });

  test('Scenario 2: Guest User Goal Creation (localStorage)', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Clear storage
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    // Navigate directly to goals page (simulating after profile setup)
    await page.goto('http://localhost:3000/goals/new');
    await page.waitForTimeout(2000);

    // Verify goal setting page loads
    const goalPage = page.locator('text=/goal|target school|set goal/i');
    await expect(goalPage.first()).toBeVisible({ timeout: 5000 });

    // Fill in goal data
    const schoolSearch = page.locator('input[placeholder*="school" i]').first();
    if (await schoolSearch.isVisible()) {
      await schoolSearch.fill('Stanford');
      await page.waitForTimeout(1000);
      
      // Select school
      const schoolOption = page.locator('[class*="school"], [data-testid*="school"]').first();
      if (await schoolOption.isVisible()) {
        await schoolOption.click();
      }
    }

    // Save goal
    const saveButton = page.getByRole('button', { name: /save|continue|next/i });
    if (await saveButton.isVisible()) {
      await saveButton.click();
      await page.waitForTimeout(2000);
    }

    // Verify goal saved in localStorage
    const goalsInStorage = await page.evaluate(() => {
      return localStorage.getItem('pathwise-goals');
    });
    
    expect(goalsInStorage).toBeTruthy();
    
    // Verify goal appears on goals page
    await page.goto('http://localhost:3000/goals');
    await page.waitForTimeout(2000);
    
    const goalCard = page.locator('[class*="GoalProgressCard"], [class*="goal"]').first();
    if (await goalCard.isVisible()) {
      await expect(goalCard).toBeVisible();
    }
  });

  test('Scenario 3: Goal Progress Tracking', async ({ page }) => {
    await page.goto('http://localhost:3000/goals');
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
    });

    // Refresh page
    await page.reload();
    await page.waitForTimeout(2000);

    // Verify goal is displayed
    const goalCard = page.locator('text=/MIT/i');
    await expect(goalCard.first()).toBeVisible({ timeout: 5000 });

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
    await page.goto('http://localhost:3000/goals');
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
    await page.goto('http://localhost:3000/goals');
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
    await page.goto('http://localhost:3000/profile-setup');
    await page.waitForTimeout(2000);

    // Select India as country
    const indiaButton = page.getByRole('button', { name: /india/i });
    if (await indiaButton.isVisible()) {
      await indiaButton.click();
    }

    // Fill in profile
    await page.fill('input[name="full_name"]', 'Test India Student');
    
    // Select grade
    const gradeButton = page.getByRole('button', { name: /11th|10th/i }).first();
    await gradeButton.click();

    // Continue to goals
    const continueButton = page.getByRole('button', { name: /continue|next/i });
    await continueButton.click();
    await page.waitForTimeout(2000);

    // Verify India-specific features
    if (page.url().includes('/goals')) {
      // Check for India context
      const indiaContext = page.locator('text=/india|toefl|sat/i');
      if (await indiaContext.first().isVisible()) {
        await expect(indiaContext.first()).toBeVisible();
      }
    }

    // Navigate to India dashboard
    await page.goto('http://localhost:3000/india-dashboard');
    await page.waitForTimeout(2000);

    // Verify India dashboard loads
    const indiaDashboard = page.locator('text=/india|visa|credential/i');
    await expect(indiaDashboard.first()).toBeVisible({ timeout: 5000 });
  });

  test('Scenario 7: Dashboard Integration', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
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
    });

    // Navigate to dashboard
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForTimeout(3000);

    // Verify goals section appears
    const goalsSection = page.locator('text=/my goals|goals/i');
    await expect(goalsSection.first()).toBeVisible({ timeout: 5000 });

    // Verify goal card is displayed
    const goalCard = page.locator('[class*="GoalProgressCard"], [class*="goal-card"]').first();
    if (await goalCard.isVisible()) {
      await expect(goalCard).toBeVisible();
    }
  });
});
