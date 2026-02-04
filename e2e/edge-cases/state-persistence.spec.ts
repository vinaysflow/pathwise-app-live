import { test, expect, testProfiles } from '../fixtures/test-utils';

test.describe('Edge Cases: State Persistence', () => {
  test('Profile should persist after page reload', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      ...testProfiles.strongCSStudent,
      gpa: 4.0
    });

    await page.goto('/profile-enhance');
    await page.reload();

    await expect(page.getByTestId('gpa-input')).toHaveValue('4');
  });

  test('Application list should persist after page reload', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);

    await page.goto('/results');
    const firstCard = page.getByTestId('school-card').first();
    await expect(firstCard).toBeVisible({ timeout: 30000 });
    await firstCard.getByRole('button', { name: /add to apps/i }).click();

    await page.reload();

    await page.goto('/applications');
    await expect(page.getByTestId('empty-applications')).toHaveCount(0);
  });

  test('Should handle corrupted localStorage gracefully', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('pathwise-profile', 'not valid json {{{');
    });

    await page.goto('/results');
    await expect(page.locator('body')).not.toBeEmpty();

    expect(errors.filter((err) => err.toLowerCase().includes('json'))).toHaveLength(0);
  });
});
