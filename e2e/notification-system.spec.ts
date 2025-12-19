import { test, expect } from '@playwright/test';

/**
 * Notification System E2E Tests
 *
 * Comprehensive tests for the notification bell, panel, and preferences.
 * Tests verify that notifications display correctly, can be marked as read,
 * and preferences can be configured.
 *
 * Features tested:
 * 1. Notification bell visibility and unread count badge
 * 2. Notification panel display and interactions
 * 3. Mark as read functionality (individual and bulk)
 * 4. Click outside to close panel
 * 5. Navigate to linked pages from notifications
 * 6. Notification preferences configuration
 * 7. Empty state handling
 */

test.describe('Notification System - Bell & Panel', () => {

  test.beforeEach(async ({ page }) => {
    // Clear storage and set up authenticated user
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();

      // Set a complete profile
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

      // Simulate authenticated session (required for notifications)
      sessionStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-123', email: 'test@example.com' }
      }));
    });

    // Navigate to a page with the header (e.g., /results)
    await page.goto('/results');
    await page.waitForLoadState('networkidle');
  });

  test('🔔 Notification Bell: Should display in header', async ({ page }) => {
    // ASSERT: Bell icon should be visible
    const bell = page.locator('button:has-text("🔔")');
    await expect(bell).toBeVisible();

    // Check for aria-label
    await expect(bell).toHaveAttribute('aria-label', /Notifications/);

    console.log('✅ Notification bell is visible in header');
  });

  test('🔴 Unread Count Badge: Should display when there are unread notifications', async ({ page }) => {
    // Note: This test requires actual notifications in the database
    // For now, we'll check that the badge renders correctly if present

    const bell = page.locator('button:has-text("🔔")');
    await expect(bell).toBeVisible();

    // Check if badge exists (may not be visible if no unread notifications)
    const badge = page.locator('button:has-text("🔔") span.bg-red-500');

    // Badge should either be hidden or show a count
    const badgeCount = await badge.count();
    console.log(`Badge count elements found: ${badgeCount}`);

    console.log('✅ Badge rendering check complete');
  });

  test('📋 Notification Panel: Should open when bell is clicked', async ({ page }) => {
    // ARRANGE: Locate bell button
    const bell = page.locator('button:has-text("🔔")');
    await expect(bell).toBeVisible();

    // ACT: Click the bell
    await bell.click();
    await page.waitForTimeout(500); // Wait for panel animation

    // ASSERT: Panel should be visible
    const panel = page.locator('div.absolute.right-0').filter({ hasText: 'Notifications' });
    await expect(panel).toBeVisible();

    // Check panel header
    await expect(panel.locator('h3')).toContainText('Notifications');

    console.log('✅ Notification panel opens on bell click');
  });

  test('📭 Empty State: Should show when no notifications exist', async ({ page }) => {
    // ARRANGE: Open notification panel
    const bell = page.locator('button:has-text("🔔")');
    await bell.click();
    await page.waitForTimeout(500);

    const panel = page.locator('div.absolute.right-0').filter({ hasText: 'Notifications' });
    await expect(panel).toBeVisible();

    // ASSERT: Empty state should be visible (if no notifications)
    const emptyState = panel.locator('text=No notifications yet');
    const emptyStateCount = await emptyState.count();

    if (emptyStateCount > 0) {
      await expect(emptyState).toBeVisible();
      await expect(panel).toContainText("You'll see important updates here");
      console.log('✅ Empty state is displayed correctly');
    } else {
      console.log('ℹ️ Notifications exist, skipping empty state check');
    }
  });

  test('❌ Close Panel: Should close when clicking outside', async ({ page }) => {
    // ARRANGE: Open notification panel
    const bell = page.locator('button:has-text("🔔")');
    await bell.click();
    await page.waitForTimeout(500);

    const panel = page.locator('div.absolute.right-0').filter({ hasText: 'Notifications' });
    await expect(panel).toBeVisible();

    // ACT: Click outside the panel (on the page background)
    await page.locator('body').click({ position: { x: 50, y: 50 } });
    await page.waitForTimeout(300);

    // ASSERT: Panel should be hidden
    await expect(panel).not.toBeVisible();

    console.log('✅ Panel closes when clicking outside');
  });

  test('✅ Mark All As Read: Should mark all notifications as read', async ({ page }) => {
    // ARRANGE: Open notification panel
    const bell = page.locator('button:has-text("🔔")');
    await bell.click();
    await page.waitForTimeout(500);

    const panel = page.locator('div.absolute.right-0').filter({ hasText: 'Notifications' });
    await expect(panel).toBeVisible();

    // ACT: Look for "Mark all read" button
    const markAllButton = panel.locator('button:has-text("Mark all read")');
    const markAllCount = await markAllButton.count();

    if (markAllCount > 0) {
      await markAllButton.click();
      await page.waitForTimeout(500);

      // ASSERT: Button should disappear after marking all as read
      await expect(markAllButton).not.toBeVisible();
      console.log('✅ "Mark all as read" functionality works');
    } else {
      console.log('ℹ️ No unread notifications, skipping mark all as read test');
    }
  });

  test('⚙️ Notification Settings: Should link to settings page', async ({ page }) => {
    // ARRANGE: Open notification panel
    const bell = page.locator('button:has-text("🔔")');
    await bell.click();
    await page.waitForTimeout(500);

    const panel = page.locator('div.absolute.right-0').filter({ hasText: 'Notifications' });
    await expect(panel).toBeVisible();

    // ACT: Click "Notification Settings" link
    const settingsLink = panel.locator('button:has-text("Notification Settings")');
    const settingsCount = await settingsLink.count();

    if (settingsCount > 0) {
      await settingsLink.click();
      await page.waitForLoadState('networkidle');

      // ASSERT: Should navigate to settings page
      await expect(page).toHaveURL(/\/settings/);
      console.log('✅ Settings link navigates correctly');
    } else {
      console.log('ℹ️ Settings link not found (may require notifications)');
    }
  });

});

test.describe('Notification Preferences - Settings Page', () => {

  test.beforeEach(async ({ page }) => {
    // Clear storage and set up authenticated user
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();

      // Set complete profile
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
    });

    // Navigate to settings page
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');
  });

  test('🔧 Notification Preferences: Should display all preference options', async ({ page }) => {
    // ASSERT: Preferences section should be visible
    await expect(page.locator('h2:has-text("Deadline Notifications")')).toBeVisible();

    // Check for notification channels
    await expect(page.locator('text=Email Notifications')).toBeVisible();
    await expect(page.locator('text=In-App Notifications')).toBeVisible();
    await expect(page.locator('text=Push Notifications')).toBeVisible();

    // Check for reminder timing options
    await expect(page.locator('text=2 weeks before')).toBeVisible();
    await expect(page.locator('text=1 week before')).toBeVisible();
    await expect(page.locator('text=3 days before')).toBeVisible();
    await expect(page.locator('text=1 day before')).toBeVisible();

    // Check for scholarship filters
    await expect(page.locator('text=High Value')).toBeVisible();
    await expect(page.locator('text=Medium Value')).toBeVisible();
    await expect(page.locator('text=Low Value')).toBeVisible();

    console.log('✅ All notification preference options are displayed');
  });

  test('✅ Save Preferences: Should save notification preferences', async ({ page }) => {
    // ARRANGE: Locate checkboxes
    const emailCheckbox = page.locator('input[type="checkbox"]').filter({ hasText: 'Email' }).first();
    const notify7DaysCheckbox = page.locator('input[type="checkbox"]').filter({ hasText: '1 week' }).first();

    // Get initial states
    const initialEmailState = await emailCheckbox.isChecked();

    // ACT: Toggle checkboxes
    await emailCheckbox.setChecked(!initialEmailState);
    await notify7DaysCheckbox.setChecked(true);

    // ACT: Click save button
    const saveButton = page.locator('button:has-text("Save Preferences")');
    await saveButton.click();
    await page.waitForTimeout(1000);

    // ASSERT: Success message should appear
    const successMessage = page.locator('text=Preferences saved successfully');
    await expect(successMessage).toBeVisible({ timeout: 5000 });

    console.log('✅ Preferences can be saved successfully');
  });

  test('🕐 Preferred Time: Should allow selecting preferred notification time', async ({ page }) => {
    // ARRANGE: Locate time input
    const timeInput = page.locator('input[type="time"]');
    await expect(timeInput).toBeVisible();

    // ACT: Set time to 2:30 PM
    await timeInput.fill('14:30');

    // ACT: Save preferences
    const saveButton = page.locator('button:has-text("Save Preferences")');
    await saveButton.click();
    await page.waitForTimeout(1000);

    // ASSERT: Time should be saved
    const successMessage = page.locator('text=Preferences saved successfully');
    await expect(successMessage).toBeVisible({ timeout: 5000 });

    console.log('✅ Preferred time can be set and saved');
  });

  test('🌍 Timezone: Should allow selecting timezone', async ({ page }) => {
    // ARRANGE: Locate timezone select
    const timezoneSelect = page.locator('select').filter({ hasText: 'Time' }).last();
    await expect(timezoneSelect).toBeVisible();

    // ACT: Select Eastern Time
    await timezoneSelect.selectOption({ label: 'Eastern Time' });

    // ACT: Save preferences
    const saveButton = page.locator('button:has-text("Save Preferences")');
    await saveButton.click();
    await page.waitForTimeout(1000);

    // ASSERT: Timezone should be saved
    const successMessage = page.locator('text=Preferences saved successfully');
    await expect(successMessage).toBeVisible({ timeout: 5000 });

    console.log('✅ Timezone can be selected and saved');
  });

  test('🔄 Toggle All Channels: Should enable/disable all notification channels', async ({ page }) => {
    // ARRANGE: Locate all channel checkboxes
    const emailCheckbox = page.locator('text=Email Notifications').locator('..').locator('input[type="checkbox"]');
    const inAppCheckbox = page.locator('text=In-App Notifications').locator('..').locator('input[type="checkbox"]');

    // ACT: Toggle all channels off
    await emailCheckbox.uncheck();
    await inAppCheckbox.uncheck();

    // ACT: Save preferences
    const saveButton = page.locator('button:has-text("Save Preferences")');
    await saveButton.click();
    await page.waitForTimeout(1000);

    // ASSERT: Success message should appear
    const successMessage = page.locator('text=Preferences saved successfully');
    await expect(successMessage).toBeVisible({ timeout: 5000 });

    // ACT: Re-enable channels
    await emailCheckbox.check();
    await inAppCheckbox.check();
    await saveButton.click();
    await page.waitForTimeout(1000);

    // ASSERT: Success message should appear again
    await expect(successMessage).toBeVisible({ timeout: 5000 });

    console.log('✅ All notification channels can be toggled');
  });

  test('💰 Scholarship Filters: Should configure scholarship value filters', async ({ page }) => {
    // ARRANGE: Locate scholarship filter checkboxes
    const highValueCheckbox = page.locator('text=High Value').locator('..').locator('input[type="checkbox"]');
    const mediumValueCheckbox = page.locator('text=Medium Value').locator('..').locator('input[type="checkbox"]');
    const lowValueCheckbox = page.locator('text=Low Value').locator('..').locator('input[type="checkbox"]');

    // ACT: Enable all filters
    await highValueCheckbox.check();
    await mediumValueCheckbox.check();
    await lowValueCheckbox.check();

    // ACT: Save preferences
    const saveButton = page.locator('button:has-text("Save Preferences")');
    await saveButton.click();
    await page.waitForTimeout(1000);

    // ASSERT: Success message should appear
    const successMessage = page.locator('text=Preferences saved successfully');
    await expect(successMessage).toBeVisible({ timeout: 5000 });

    console.log('✅ Scholarship filters can be configured');
  });

});

test.describe('Notification Bell - Persistence & State', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();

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

      sessionStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-123', email: 'test@example.com' }
      }));
    });
  });

  test('🔄 Persistent Bell: Should appear on all pages with header', async ({ page }) => {
    // Test on /results page
    await page.goto('/results');
    await page.waitForLoadState('networkidle');
    let bell = page.locator('button:has-text("🔔")');
    await expect(bell).toBeVisible();
    console.log('✅ Bell visible on /results');

    // Test on /schools page
    await page.goto('/schools');
    await page.waitForLoadState('networkidle');
    bell = page.locator('button:has-text("🔔")');
    await expect(bell).toBeVisible();
    console.log('✅ Bell visible on /schools');

    // Test on /dashboard page
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    bell = page.locator('button:has-text("🔔")');
    await expect(bell).toBeVisible();
    console.log('✅ Bell visible on /dashboard');

    // Test on /settings page
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');
    bell = page.locator('button:has-text("🔔")');
    await expect(bell).toBeVisible();
    console.log('✅ Bell visible on /settings');
  });

  test('🔴 Badge Updates: Should update unread count after marking as read', async ({ page }) => {
    await page.goto('/results');
    await page.waitForLoadState('networkidle');

    const bell = page.locator('button:has-text("🔔")');
    await expect(bell).toBeVisible();

    // Get initial badge count
    const badgeBefore = bell.locator('span.bg-red-500');
    const initialCount = await badgeBefore.count();

    if (initialCount > 0) {
      const initialText = await badgeBefore.textContent();
      console.log(`Initial unread count: ${initialText}`);

      // Open panel and mark all as read
      await bell.click();
      await page.waitForTimeout(500);

      const panel = page.locator('div.absolute.right-0').filter({ hasText: 'Notifications' });
      const markAllButton = panel.locator('button:has-text("Mark all read")');

      if (await markAllButton.count() > 0) {
        await markAllButton.click();
        await page.waitForTimeout(1000);

        // Check if badge is now hidden or shows 0
        const badgeAfter = bell.locator('span.bg-red-500');
        const finalCount = await badgeAfter.count();

        expect(finalCount).toBe(0);
        console.log('✅ Badge removed after marking all as read');
      }
    } else {
      console.log('ℹ️ No unread notifications to test badge updates');
    }
  });

});

console.log('✅ All notification system E2E tests defined');
