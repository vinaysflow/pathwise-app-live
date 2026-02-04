import { test, expect, testProfiles } from '../fixtures/test-utils';

test.describe('Happy Path: Navigation', () => {
  test.beforeEach(async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);
    await page.setViewportSize({ width: 390, height: 844 });
  });

  test('Bottom nav should work on all main pages', async ({ page }) => {
    await page.goto('/dashboard');

    const navItems = [
      { label: 'Matches', url: /results/ },
      { label: 'Schools', url: /schools/ },
      { label: 'Apps', url: /applications/ },
      { label: 'More', url: /more/ },
      { label: 'Home', url: /dashboard/ },
    ];

    for (const item of navItems) {
      await page.getByRole('link', { name: item.label }).click();
      await expect(page).toHaveURL(item.url);
    }
  });

  test('Back button should preserve state', async ({ page }) => {
    await page.goto('/results');

    const cards = page.getByTestId('school-card');
    await expect(cards.first()).toBeVisible({ timeout: 30000 });

    const firstCard = cards.first();
    await firstCard.getByRole('button', { name: /compare/i }).click();
    await expect(page).toHaveURL(/\/schools\/compare/);

    await page.goBack();
    await expect(page).toHaveURL(/\/results/);
    await expect(cards.first()).toBeVisible();
  });
});
