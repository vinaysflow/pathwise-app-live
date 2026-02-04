import { test, expect } from '../fixtures/test-utils';

test.describe('Unhappy Path: Network Errors', () => {
  test('Should show error state when API fails', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      grade: '11th',
      state: 'CA',
      residency_country: 'US',
    });

    await page.route('**/rest/v1/schools**', (route) => {
      route.abort('failed');
    });

    await page.goto('/results');

    await expect(page.getByTestId('error-state')).toBeVisible({ timeout: 30000 });
    await expect(page.getByTestId('error-retry')).toBeVisible();
  });

  test('Should handle slow network gracefully', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      grade: '11th',
      state: 'CA',
      residency_country: 'US',
    });

    await page.route('**/rest/v1/schools**', async (route) => {
      await new Promise(resolve => setTimeout(resolve, 3000));
      await route.continue();
    });

    await page.goto('/results');

    await expect(page.getByTestId('loading-state')).toBeVisible();
  });
});
