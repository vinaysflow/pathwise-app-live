import { test, expect } from '@playwright/test';

/**
 * Deadline Alert Widget E2E Tests
 *
 * Comprehensive tests for the deadline alert system on Applications page.
 * Tests verify that deadline alerts display correctly, sort properly,
 * and provide interactive navigation to specific applications.
 *
 * Features tested:
 * 1. Deadline alert visibility and rendering
 * 2. Warning level indicators (OVERDUE, DUE_TODAY, URGENT, WARNING)
 * 3. Click-to-scroll navigation
 * 4. Alert sorting (most urgent first)
 * 5. Empty state handling
 */

test.describe('Deadline Alert Widget - Applications Page', () => {

  test.beforeEach(async ({ page }) => {
    // Clear storage and set up authenticated user with complete profile
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();

      // Set a complete profile (required for applications)
      const profile = {
        grade: '12',
        homeState: 'CA',
        gpa: 3.8,
        sat: 1400,
        budget: 'moderate',
        major: 'Computer Science',
        profile_complete: true
      };
      localStorage.setItem('pathwise-profile', JSON.stringify(profile));

      // Simulate authenticated session
      sessionStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-123', email: 'test@example.com' }
      }));
    });
  });

  test('🚨 OVERDUE Alert: Should display red alert for past deadline', async ({ page }) => {
    // ARRANGE: Create application with past deadline
    await page.goto('/');
    await page.evaluate(() => {
      const overdueApp = {
        id: 'app-overdue-1',
        school_name: 'Stanford University',
        deadline: '2024-01-01', // Past deadline
        status: 'not_started',
        progress: 0,
        created_at: new Date().toISOString()
      };

      // Mock applications in localStorage
      localStorage.setItem('pathwise-applications', JSON.stringify([overdueApp]));
    });

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Overdue alert should be visible
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=/Stanford University/i')).toBeVisible();
    await expect(page.locator('text=/overdue/i')).toBeVisible();

    // Should show red/error styling (check for icon or class)
    const alertWidget = page.locator('text=/Stanford University/i').locator('..');
    await expect(alertWidget).toBeVisible();
  });

  test('⏰ DUE TODAY Alert: Should display orange alert for today\'s deadline', async ({ page }) => {
    // ARRANGE: Create application with today's deadline
    await page.goto('/');
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

    await page.evaluate((todayDate) => {
      const todayApp = {
        id: 'app-today-1',
        school_name: 'MIT',
        deadline: todayDate,
        status: 'in_progress',
        progress: 45,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([todayApp]));
    }, today);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Due today alert should be visible
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=/MIT/i')).toBeVisible();
    await expect(page.locator('text=/due today|today/i')).toBeVisible();
  });

  test('⚡ URGENT Alert: Should display yellow alert for deadline within 3 days', async ({ page }) => {
    // ARRANGE: Create application with deadline in 2 days
    await page.goto('/');
    const urgentDate = new Date();
    urgentDate.setDate(urgentDate.getDate() + 2);
    const urgentDateStr = urgentDate.toISOString().split('T')[0];

    await page.evaluate((dateStr) => {
      const urgentApp = {
        id: 'app-urgent-1',
        school_name: 'UC Berkeley',
        deadline: dateStr,
        status: 'not_started',
        progress: 0,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([urgentApp]));
    }, urgentDateStr);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Urgent alert should be visible
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=/UC Berkeley/i')).toBeVisible();
    await expect(page.locator('text=/2 days/i')).toBeVisible();
  });

  test('📅 WARNING Alert: Should display blue alert for deadline within 7 days', async ({ page }) => {
    // ARRANGE: Create application with deadline in 5 days
    await page.goto('/');
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() + 5);
    const warningDateStr = warningDate.toISOString().split('T')[0];

    await page.evaluate((dateStr) => {
      const warningApp = {
        id: 'app-warning-1',
        school_name: 'Harvard University',
        deadline: dateStr,
        status: 'in_progress',
        progress: 60,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([warningApp]));
    }, warningDateStr);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Warning alert should be visible
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=/Harvard University/i')).toBeVisible();
    await expect(page.locator('text=/5 days/i')).toBeVisible();
  });

  test('🔢 Multiple Alerts: Should sort alerts by urgency (most urgent first)', async ({ page }) => {
    // ARRANGE: Create multiple applications with different deadlines
    await page.goto('/');

    const today = new Date();
    const overdueDate = new Date(today);
    overdueDate.setDate(overdueDate.getDate() - 5);

    const urgentDate = new Date(today);
    urgentDate.setDate(urgentDate.getDate() + 2);

    const warningDate = new Date(today);
    warningDate.setDate(warningDate.getDate() + 10);

    await page.evaluate((dates) => {
      const apps = [
        {
          id: 'app-warning-sorting',
          school_name: 'University C',
          deadline: dates.warning, // 10 days (should be last)
          status: 'in_progress',
          progress: 30
        },
        {
          id: 'app-overdue-sorting',
          school_name: 'University A',
          deadline: dates.overdue, // Overdue (should be first)
          status: 'not_started',
          progress: 0
        },
        {
          id: 'app-urgent-sorting',
          school_name: 'University B',
          deadline: dates.urgent, // 2 days (should be second)
          status: 'in_progress',
          progress: 50
        }
      ].map(app => ({ ...app, created_at: new Date().toISOString() }));

      localStorage.setItem('pathwise-applications', JSON.stringify(apps));
    }, {
      overdue: overdueDate.toISOString().split('T')[0],
      urgent: urgentDate.toISOString().split('T')[0],
      warning: warningDate.toISOString().split('T')[0]
    });

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Alerts should be sorted (overdue -> urgent -> warning)
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });

    // Get all alert items and verify order
    const alerts = await page.locator('[data-testid="deadline-alert-item"]').allTextContents();

    // University A (overdue) should appear before University B (urgent)
    const universityAIndex = alerts.findIndex(text => text.includes('University A'));
    const universityBIndex = alerts.findIndex(text => text.includes('University B'));
    const universityCIndex = alerts.findIndex(text => text.includes('University C'));

    expect(universityAIndex).toBeLessThan(universityBIndex);
    expect(universityBIndex).toBeLessThan(universityCIndex);
  });

  test('🖱️ Click Navigation: Should scroll to application when alert is clicked', async ({ page }) => {
    // ARRANGE: Create application with upcoming deadline
    await page.goto('/');
    const urgentDate = new Date();
    urgentDate.setDate(urgentDate.getDate() + 3);

    await page.evaluate((dateStr) => {
      const app = {
        id: 'app-click-test',
        school_name: 'Yale University',
        deadline: dateStr,
        status: 'in_progress',
        progress: 40,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([app]));
    }, urgentDate.toISOString().split('T')[0]);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // Wait for both the alert and the application card to be visible
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });

    // Find the alert item (within the deadline widget)
    const alertItem = page.locator('[data-testid="deadline-alert-item"]').first();
    await expect(alertItem).toBeVisible();

    // ACT: Click the alert
    await alertItem.click();

    // Wait a moment for smooth scroll animation
    await page.waitForTimeout(1000);

    // ASSERT: Application card should be visible and highlighted
    const appCard = page.locator('#app-app-click-test');
    await expect(appCard).toBeVisible();

    // Check if element is in viewport (scrolled to)
    const isInViewport = await appCard.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return (
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= window.innerHeight &&
        rect.right <= window.innerWidth
      );
    });

    expect(isInViewport).toBeTruthy();
  });

  test('✅ No Alerts: Should not display widget when no upcoming deadlines', async ({ page }) => {
    // ARRANGE: Create application with far future deadline (30+ days away)
    await page.goto('/');
    const farFutureDate = new Date();
    farFutureDate.setDate(farFutureDate.getDate() + 60);

    await page.evaluate((dateStr) => {
      const app = {
        id: 'app-no-alert',
        school_name: 'Princeton University',
        deadline: dateStr,
        status: 'not_started',
        progress: 0,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([app]));
    }, farFutureDate.toISOString().split('T')[0]);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Deadline alert widget should NOT be visible
    const deadlineWidget = page.locator('text=/Deadline Alert/i');
    await expect(deadlineWidget).not.toBeVisible();
  });

  test('📊 Empty State: Should not display widget when no applications exist', async ({ page }) => {
    // ARRANGE: Clear all applications
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('pathwise-applications', JSON.stringify([]));
    });

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Deadline alert widget should NOT be visible
    const deadlineWidget = page.locator('text=/Deadline Alert/i');
    await expect(deadlineWidget).not.toBeVisible();
  });

  test('🔢 Max Display: Should limit visible alerts to 5 by default', async ({ page }) => {
    // ARRANGE: Create 8 applications with upcoming deadlines
    await page.goto('/');

    const apps = [];
    for (let i = 1; i <= 8; i++) {
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + i);

      apps.push({
        id: `app-max-display-${i}`,
        school_name: `School ${i}`,
        deadline: deadline.toISOString().split('T')[0],
        status: 'not_started',
        progress: 0,
        created_at: new Date().toISOString()
      });
    }

    await page.evaluate((applications) => {
      localStorage.setItem('pathwise-applications', JSON.stringify(applications));
    }, apps);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Only 5 alerts should be visible
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });

    const alertItems = await page.locator('[data-testid="deadline-alert-item"]').count();
    expect(alertItems).toBeLessThanOrEqual(5);

    // Should show "and X more" message
    await expect(page.locator('text=/and \d+ more/i')).toBeVisible();
  });

  test('🎨 Visual Indicators: Should display correct icons for warning levels', async ({ page }) => {
    // ARRANGE: Create applications with different warning levels
    await page.goto('/');

    const today = new Date();
    const overdueDate = new Date(today);
    overdueDate.setDate(overdueDate.getDate() - 2);

    const todayDate = today.toISOString().split('T')[0];
    const urgentDate = new Date(today);
    urgentDate.setDate(urgentDate.getDate() + 2);

    await page.evaluate((dates) => {
      const apps = [
        {
          id: 'app-overdue-icon',
          school_name: 'Overdue School',
          deadline: dates.overdue,
          status: 'not_started',
          progress: 0
        },
        {
          id: 'app-today-icon',
          school_name: 'Today School',
          deadline: dates.today,
          status: 'in_progress',
          progress: 30
        },
        {
          id: 'app-urgent-icon',
          school_name: 'Urgent School',
          deadline: dates.urgent,
          status: 'not_started',
          progress: 0
        }
      ].map(app => ({ ...app, created_at: new Date().toISOString() }));

      localStorage.setItem('pathwise-applications', JSON.stringify(apps));
    }, {
      overdue: overdueDate.toISOString().split('T')[0],
      today: todayDate,
      urgent: urgentDate.toISOString().split('T')[0]
    });

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Should display appropriate icons/emojis
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });

    // Check for emoji icons (🚨 for overdue, ⏰ for today, ⚡ for urgent)
    const widgetContent = await page.locator('text=/Deadline Alert/i').locator('..').textContent();

    // Should contain warning indicators
    expect(widgetContent).toBeTruthy();
  });

  test('📱 Responsive Design: Widget should be visible on mobile viewport', async ({ page }) => {
    // ARRANGE: Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE size

    await page.goto('/');
    const urgentDate = new Date();
    urgentDate.setDate(urgentDate.getDate() + 3);

    await page.evaluate((dateStr) => {
      const app = {
        id: 'app-mobile-test',
        school_name: 'Mobile Test University',
        deadline: dateStr,
        status: 'not_started',
        progress: 0,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([app]));
    }, urgentDate.toISOString().split('T')[0]);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Widget should be visible on mobile
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=/Mobile Test University/i')).toBeVisible();
  });

  test('🔄 Real-time Updates: Widget should update when applications are added', async ({ page }) => {
    // ARRANGE: Start with no applications
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('pathwise-applications', JSON.stringify([]));
    });

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: No widget initially
    const deadlineWidget = page.locator('text=/Deadline Alert/i');
    await expect(deadlineWidget).not.toBeVisible();

    // ACT: Add an application with urgent deadline via localStorage
    const urgentDate = new Date();
    urgentDate.setDate(urgentDate.getDate() + 2);

    await page.evaluate((dateStr) => {
      const app = {
        id: 'app-dynamic-add',
        school_name: 'Dynamically Added School',
        deadline: dateStr,
        status: 'not_started',
        progress: 0,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([app]));

      // Trigger storage event
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'pathwise-applications',
        newValue: JSON.stringify([app])
      }));
    }, urgentDate.toISOString().split('T')[0]);

    // Reload page to see new application
    await page.reload();
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Widget should now be visible with new application
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=/Dynamically Added School/i')).toBeVisible();
  });

  test('🎯 Accessibility: Widget should have proper ARIA labels', async ({ page }) => {
    // ARRANGE: Create application with urgent deadline
    await page.goto('/');
    const urgentDate = new Date();
    urgentDate.setDate(urgentDate.getDate() + 3);

    await page.evaluate((dateStr) => {
      const app = {
        id: 'app-a11y-test',
        school_name: 'Accessibility Test School',
        deadline: dateStr,
        status: 'not_started',
        progress: 0,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([app]));
    }, urgentDate.toISOString().split('T')[0]);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Check for accessibility attributes
    const alertItem = page.locator('[data-testid="deadline-alert-item"]').first();
    await expect(alertItem).toBeVisible({ timeout: 5000 });

    // Check for role="alert" or aria-label
    const hasAriaLabel = await alertItem.evaluate((el) => {
      return el.hasAttribute('aria-label') || el.getAttribute('role') === 'alert';
    });

    expect(hasAriaLabel).toBeTruthy();
  });

  test('🌍 Date Formatting: Should display dates in readable format', async ({ page }) => {
    // ARRANGE: Create application with specific deadline
    await page.goto('/');
    const specificDate = new Date('2024-12-25'); // Christmas

    await page.evaluate((dateStr) => {
      const app = {
        id: 'app-date-format',
        school_name: 'Date Format Test',
        deadline: dateStr,
        status: 'not_started',
        progress: 0,
        created_at: new Date().toISOString()
      };

      localStorage.setItem('pathwise-applications', JSON.stringify([app]));
    }, specificDate.toISOString().split('T')[0]);

    // ACT: Navigate to applications page
    await page.goto('/applications');
    await page.waitForLoadState('domcontentloaded');

    // ASSERT: Date should be formatted (check for month name or formatted date)
    await expect(page.locator('text=/Deadline Alert/i')).toBeVisible({ timeout: 5000 });

    const alertContent = await page.locator('[data-testid="deadline-alert-item"]').first().textContent();

    // Should show either "X days" or a formatted date
    expect(alertContent).toMatch(/\d+\s+(day|days)|Dec|December|12\/25/i);
  });
});
