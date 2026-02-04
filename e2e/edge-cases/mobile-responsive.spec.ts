import { test, expect, testProfiles } from '../fixtures/test-utils';

test.describe('Edge Cases: Mobile Responsive', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('Navigation should work on mobile', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);

    await page.goto('/dashboard');

    await expect(page.getByRole('navigation', { name: /primary navigation/i })).toBeVisible();

    await page.getByRole('link', { name: 'Matches' }).click();
    await expect(page).toHaveURL(/results/);
  });

  test('School cards should be readable on mobile', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);

    await page.goto('/results');
    const firstCard = page.getByTestId('school-card').first();
    await expect(firstCard).toBeVisible({ timeout: 30000 });

    const cardBox = await firstCard.boundingBox();
    expect(cardBox?.width).toBeLessThanOrEqual(375);

    await expect(firstCard.locator('h3').first()).toBeVisible();
  });

  test('Forms should be usable on mobile', async ({ page }) => {
    await page.goto('/profile-enhance');

    const gpaInput = page.getByTestId('gpa-input');
    await expect(gpaInput).toBeVisible();

    await gpaInput.click();
    await gpaInput.fill('3.5');
    await expect(gpaInput).toHaveValue('3.5');
  });
});
