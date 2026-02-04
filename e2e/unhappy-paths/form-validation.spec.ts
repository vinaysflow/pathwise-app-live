import { test, expect } from '../fixtures/test-utils';

test.describe('Unhappy Path: Form Validation', () => {
  test('Should show error for GPA > 4.0', async ({ page }) => {
    await page.goto('/profile-enhance');

    await page.getByPlaceholder('Your full name').fill('Test Student');
    await page.locator('select[name="state"]').selectOption('CA');
    await page.getByTestId('gpa-input').fill('5.0');
    await page.locator('form').evaluate(form => form.setAttribute('novalidate', 'true'));
    await page.getByTestId('profile-enhance-submit').click();

    await expect(page.getByTestId('form-error')).toContainText(/GPA must be/i);
    await expect(page).toHaveURL(/\/profile-enhance/);
  });

  test('Should show error for SAT > 1600', async ({ page }) => {
    await page.goto('/profile-enhance');

    await page.getByPlaceholder('Your full name').fill('Test Student');
    await page.locator('select[name="state"]').selectOption('CA');
    await page.getByTestId('test-type-select').selectOption('sat');
    await page.getByTestId('sat-input').fill('1800');
    await page.locator('form').evaluate(form => form.setAttribute('novalidate', 'true'));
    await page.getByTestId('profile-enhance-submit').click();

    await expect(page.getByTestId('form-error')).toContainText(/SAT score must be.*1600/i);
  });

  test('Should show error for empty required fields', async ({ page }) => {
    await page.goto('/profile-enhance');

    await page.getByPlaceholder('Your full name').fill('Test Student');
    await page.locator('select[name="state"]').selectOption('CA');
    await page.locator('form').evaluate(form => form.setAttribute('novalidate', 'true'));
    await page.getByTestId('profile-enhance-submit').click();

    await expect(page.getByTestId('form-error')).toBeVisible();
  });

  test('Should handle invalid email format', async ({ page }) => {
    await page.goto('/auth');

    await page.getByTestId('email-input').fill('notanemail');
    await page.locator('input[type="password"]').fill('TestPassword123!');
    await page.locator('form').evaluate(form => form.setAttribute('novalidate', 'true'));
    await page.getByTestId('submit-button').click();

    await expect(page.getByTestId('auth-error')).toContainText(/valid email/i);
  });
});
