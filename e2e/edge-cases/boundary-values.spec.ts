import { test, expect, testProfiles } from '../fixtures/test-utils';

async function expectResultsOrEmpty(page: any) {
  const cards = page.getByTestId('school-card');
  const empty = page.getByTestId('empty-results');

  await Promise.race([
    cards.first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {}),
    empty.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {}),
  ]);

  const cardCount = await cards.count();
  const emptyVisible = await empty.isVisible().catch(() => false);
  expect(cardCount > 0 || emptyVisible).toBe(true);
}

test.describe('Edge Cases: Boundary Values', () => {
  test('Should handle GPA = 0.0', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      ...testProfiles.strongCSStudent,
      gpa_range: { min: 0.0, max: 0.0, display: 'Below 2.5' },
    });

    await page.goto('/results');
    await expectResultsOrEmpty(page);
  });

  test('Should handle GPA = 4.0 exactly', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      ...testProfiles.strongCSStudent,
      gpa_range: { min: 4.0, max: 4.0, display: '4.0+' },
    });

    await page.goto('/results');
    await expectResultsOrEmpty(page);
  });

  test('Should handle SAT = 400 (minimum)', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      ...testProfiles.strongCSStudent,
      test_score_range: { min: 400, max: 400, display: '800-990 SAT' },
    });

    await page.goto('/results');
    await expectResultsOrEmpty(page);
  });

  test('Should handle SAT = 1600 (maximum)', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      ...testProfiles.strongCSStudent,
      test_score_range: { min: 1600, max: 1600, display: '1400+ SAT' },
    });

    await page.goto('/results');
    await expectResultsOrEmpty(page);
  });

  test('Should handle missing SAT (test optional)', async ({ page, studentProfile }) => {
    await studentProfile.setProfile({
      grade: '11th',
      state: 'CA',
      residency_country: 'US',
      gpa_range: { min: 3.5, max: 3.5, display: '3.5-3.9' },
      test_score_range: null,
      budget: 'medium',
      interests: ['tech'],
    });

    await page.goto('/results');
    await expectResultsOrEmpty(page);
  });
});
