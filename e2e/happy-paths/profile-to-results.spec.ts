import { test, expect, testProfiles } from '../fixtures/test-utils';

async function completeOnboardingIfPresent(page: any) {
  const ageButton = page.getByRole('button', { name: /13\+/i });
  if (await ageButton.isVisible({ timeout: 4000 }).catch(() => false)) {
    await ageButton.click();
  }

  const consentButton = page.getByRole('button', { name: /I Accept/i });
  if (await consentButton.isVisible({ timeout: 4000 }).catch(() => false)) {
    await consentButton.click();
  }
}

test.describe('Happy Path: Profile Setup → Results', () => {
  test.beforeEach(async ({ studentProfile }) => {
    await studentProfile.clearProfile();
  });

  test('Strong CS student should complete full flow and see MIT', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/PathWise|MyPathWiz/i);

    const heroCta = page.locator('[data-testid="marketing-cta-hero"]');
    if (await heroCta.isVisible({ timeout: 5000 }).catch(() => false)) {
      await heroCta.click();
    } else {
      await page.locator('[data-testid="marketing-cta-final"]').click();
    }

    await page.waitForTimeout(2500);
    await completeOnboardingIfPresent(page);

    await expect(page).toHaveURL(/\/profile-setup/);

    await page.evaluate(() => {
      sessionStorage.setItem('guest_mode', 'true');
      sessionStorage.setItem('beta_email', 'test@example.com');
    });

    await page.selectOption('[data-testid="country-select"]', 'US');
    await page.getByTestId('grade-option-12th').click();
    await page.selectOption('[data-testid="state-select"]', 'CA');
    await page.getByTestId('gpa-range-4-0').click();
    await page.getByTestId('test-score-1400').click();
    await page.getByTestId('budget-option-high').click();
    await page.getByTestId('major-interest-tech').click();

    await page.getByTestId('quick-profile-submit').click();

    await expect(page).toHaveURL(/\/results/);
    const cards = page.getByTestId('school-card');
    await expect(cards.first()).toBeVisible({ timeout: 30000 });

    await expect(page.locator('text=/MIT|Massachusetts Institute/i').first()).toBeVisible();
    await expect(page.locator('text=/Great Matches/i')).toBeVisible();
    await expect(page.locator('text=/Reach Schools/i')).toBeVisible();
    await expect(page.locator('text=/Safety Schools/i')).toBeVisible();
  });

  test('User should be able to add school to application list', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);

    await page.goto('/results');
    const cards = page.getByTestId('school-card');
    await expect(cards.first()).toBeVisible({ timeout: 30000 });

    const firstCard = cards.first();
    await firstCard.getByTestId('add-to-applications').click();

    const applications = await page.evaluate(() => {
      try {
        return JSON.parse(localStorage.getItem('pathwise-applications') || '[]');
      } catch (e) {
        return [];
      }
    });
    expect(applications.length).toBeGreaterThan(0);

    await page.goto('/applications');
    await expect(page).toHaveURL(/\/applications/);
    await expect(page.locator('text=All Applications')).toBeVisible();
    await expect(page.locator('text=No Applications Yet')).toHaveCount(0);
  });

  test('India student should see TOEFL requirements', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.indiaStudent);

    await page.goto('/goals/new');
    const goalDrivenCard = page.getByTestId('choice-goal-driven');
    await expect(goalDrivenCard).toContainText(/TOEFL/i);
  });
});
