import { test, expect, testProfiles } from '../fixtures/test-utils';

test.describe('Happy Path: Goal Setting Flow', () => {
  test('9th grader should see encouraging exploration messaging', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.freshman);

    await page.goto('/goals/new');

    const choicePoint = page.getByTestId('choice-point');
    await expect(choicePoint).toBeVisible();
    await expect(choicePoint.getByText(/explore|discover/i)).toBeVisible();
    await expect(choicePoint.getByText(/no pressure|exciting/i)).toBeVisible();

    await page.getByTestId('choice-exploration').click();
    await expect(page.getByTestId('interest-step-1')).toBeVisible();
  });

  test('11th grader should see strategic messaging', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);

    await page.goto('/goals/new');

    const choicePoint = page.getByTestId('choice-point');
    await expect(
      choicePoint.getByRole('heading', { name: /strategy|strategic/i })
    ).toBeVisible();
    await page.getByTestId('choice-goal-driven').click();

    await expect(page.getByTestId('goal-school-search')).toBeVisible();
  });

  test('User should be able to validate a reach school', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.averageStudent);

    await page.goto('/goals/new');

    await page.getByTestId('choice-goal-driven').click();
    await expect(page.getByTestId('goal-school-search')).toBeVisible();
    await page.getByTestId('goal-school-search').fill('MIT');

    const firstResult = page.getByTestId('goal-school-result').first();
    await expect(firstResult).toBeVisible({ timeout: 10000 });
    await firstResult.click();

    await page.getByRole('button', { name: 'Computer Science' }).click();
    await page.getByTestId('goal-input-continue').click();

    await expect(page.getByTestId('validation-badge')).toHaveText(/REACH/i);
    await expect(page.locator('text=/Alternatives to Consider/i')).toBeVisible();
  });
});
