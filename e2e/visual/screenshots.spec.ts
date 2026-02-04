import { test, expect, testProfiles } from '../fixtures/test-utils';

const disableAnimations = async (page: any) => {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
        caret-color: transparent !important;
      }
    `
  });
};

const stabilizeRandomness = async (page: any) => {
  await page.addInitScript(() => {
    Math.random = () => 0.42;
  });
};

test.describe('Visual Regression', () => {
  test.use({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });

  test('Landing page should match snapshot', async ({ page }) => {
    await stabilizeRandomness(page);
    await page.goto('/');
    await disableAnimations(page);

    await expect(page).toHaveScreenshot('landing-page.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.1,
    });
  });

  test('Results page should match snapshot', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);
    await stabilizeRandomness(page);
    await page.goto('/results');
    await page.getByTestId('school-card').first().waitFor({ state: 'visible', timeout: 30000 });
    await disableAnimations(page);

    await expect(page).toHaveScreenshot('results-page.png', {
      maxDiffPixelRatio: 0.1,
    });
  });

  test('Goal setting page should match snapshot', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);
    await stabilizeRandomness(page);
    await page.goto('/goals/new');
    await page.getByTestId('choice-point').waitFor({ state: 'visible', timeout: 30000 });
    await disableAnimations(page);

    await expect(page).toHaveScreenshot('goal-setting-page.png', {
      maxDiffPixelRatio: 0.1,
    });
  });

  test('School card component should match snapshot', async ({ page, studentProfile }) => {
    await studentProfile.setProfile(testProfiles.strongCSStudent);
    await stabilizeRandomness(page);
    await page.goto('/results');
    const firstCard = page.getByTestId('school-card').first();
    await firstCard.waitFor({ state: 'visible', timeout: 30000 });
    await disableAnimations(page);

    await expect(firstCard).toHaveScreenshot('school-card.png', {
      maxDiffPixelRatio: 0.05,
    });
  });
});
