import { test, expect } from '../fixtures/test-utils';

test.describe('Unhappy Path: Empty States', () => {
  test('Should show empty state when no schools match filters', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      grade: '11th',
      state: 'ZZ',
      residency_country: 'US',
      gpa_range: { min: 1.0, max: 1.0, display: 'Below 2.5' },
      test_score_range: { min: 600, max: 600, display: '800-990 SAT' },
      interests: ['undecided'],
      budget: 'low',
    });

    await page.goto('/results');

    const homeTab = page.getByRole('button', { name: /home/i });
    await expect(homeTab).toBeVisible({ timeout: 30000 });
    await homeTab.click();

    await expect(page.getByTestId('empty-results')).toBeVisible({ timeout: 30000 });
  });

  test('Should show empty state for no applications', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      grade: '11th',
      state: 'CA',
      residency_country: 'US',
    });

    await page.evaluate(() => {
      localStorage.removeItem('pathwise-applications');
      localStorage.removeItem('pathwise-applications-compressed');
      localStorage.removeItem('pathwise-applications-updated');
      localStorage.removeItem('pathwise-applications-original-size');
    });

    await page.goto('/applications');
    await expect(page.getByTestId('empty-applications')).toBeVisible();
  });

  test('Should show empty state for no essays', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      grade: '11th',
      state: 'CA',
      residency_country: 'US',
    });

    await page.route('**/rest/v1/user_essays**', (route) => {
      route.fulfill({ status: 200, body: '[]', contentType: 'application/json' });
    });

    await page.goto('/essays');
    await expect(page.getByTestId('empty-state-essays')).toBeVisible();
  });
});
