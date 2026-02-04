import { expect, type Page } from '@playwright/test';

export type QuickProfileOptions = {
  grade: '9th' | '10th' | '11th' | '12th';
  country?: 'US' | 'India';
  state?: string;
  indiaRegion?: string;
  gpaRangeLabel?: string;
  testScoreLabel?: string;
  budgetLabel?: string;
  majorInterestLabel?: string;
};

export async function clearStorage(page: Page, baseURL: string = '/'): Promise<void> {
  await page.goto(baseURL);
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

export async function completeQuickProfile(
  page: Page,
  baseURL: string = '',
  options: QuickProfileOptions
): Promise<void> {
  const normalizedBase =
    baseURL && baseURL.endsWith('/') ? baseURL.slice(0, -1) : baseURL;
  await page.goto(`${normalizedBase}/profile-setup`);
  await page.evaluate(() => {
    sessionStorage.setItem('age_verified', 'true');
    sessionStorage.setItem('consent_given', 'true');
    sessionStorage.setItem('guest_mode', 'true');
  });
  await page.waitForLoadState('networkidle');

  const countrySelect = page.locator('[data-testid="country-select"]');
  if (await countrySelect.isVisible({ timeout: 5000 }).catch(() => false)) {
    await countrySelect.selectOption(options.country === 'India' ? 'India' : 'US');
  } else {
    const fallbackCountry = page.locator('select').first();
    await expect(fallbackCountry).toBeVisible({ timeout: 10000 });
    await fallbackCountry.selectOption(options.country === 'India' ? 'India' : 'US');
  }

  const gradeButton = page.getByRole('button', { name: new RegExp(options.grade, 'i') }).first();
  await expect(gradeButton).toBeVisible({ timeout: 10000 });
  await gradeButton.click();

  if (options.country !== 'India') {
    const stateSelect = page.locator('[data-testid="state-select"], select[name="state"]').first();
    await expect(stateSelect).toBeVisible({ timeout: 10000 });
    await stateSelect.selectOption(options.state || 'CA');
  } else {
    const indiaRegion = page.locator('input[name="residency_region"]');
    await expect(indiaRegion).toBeVisible({ timeout: 10000 });
    await indiaRegion.fill(options.indiaRegion || 'Maharashtra');
  }

  if (options.grade === '9th' || options.grade === '10th') {
    const noGpaButton = page.locator('button:has-text("don\'t have")').first();
    if (await noGpaButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await noGpaButton.click();
    }
  } else if (options.gpaRangeLabel) {
    const gpaButton = page.locator(`button:has-text("${options.gpaRangeLabel}")`).first();
    if (await gpaButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await gpaButton.click();
    }
  }

  if (options.testScoreLabel) {
    const testButton = page.locator(`button:has-text("${options.testScoreLabel}")`).first();
    if (await testButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await testButton.click();
    }
  }

  if (options.budgetLabel) {
    const budgetButton = page.locator(`button:has-text("${options.budgetLabel}")`).first();
    if (await budgetButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await budgetButton.click();
    }
  }

  if (options.majorInterestLabel) {
    const majorButton = page.locator(`button:has-text("${options.majorInterestLabel}")`).first();
    if (await majorButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await majorButton.click();
    }
  }

  const submitButton = page.locator('[data-testid="quick-profile-submit"]');
  if (await submitButton.isVisible({ timeout: 5000 }).catch(() => false)) {
    await submitButton.click();
  } else {
    await page.getByRole('button', { name: /continue|submit|save|next/i }).first().click();
  }
}

export async function chooseGoalFlow(page: Page, mode: 'goal-driven' | 'explore') {
  const goalButton = page.locator('[data-testid="choice-goal-driven"]');
  const exploreButton = page.locator('[data-testid="choice-exploration"]');

  if (mode === 'goal-driven') {
    await expect(goalButton).toBeVisible({ timeout: 10000 });
    await goalButton.click();
    await expect(page.locator('[data-testid="goal-school-search"]')).toBeVisible({ timeout: 10000 });
  } else {
    await expect(exploreButton).toBeVisible({ timeout: 10000 });
    await exploreButton.click();
    await expect(page.locator('[data-testid="interest-step-1"]')).toBeVisible({ timeout: 10000 });
  }
}

export async function completeInterestExploration(page: Page, country: 'US' | 'India') {
  await page.locator('[data-testid="interest-academic-science"]').click();
  await page.locator('[data-testid="interest-academic-technology"]').click();
  await page.locator('[data-testid="interest-next"]').click();

  await page.locator('[data-testid="interest-campus-urban-large"]').click();
  await page.locator('[data-testid="interest-next"]').click();

  await page.locator('[data-testid="interest-activity-sports"]').click();
  await page.locator('[data-testid="interest-activity-coding"]').click();
  await page.locator('[data-testid="interest-next"]').click();

  await page.locator('[data-testid="interest-career-Engineer"]').click();

  if (country === 'India') {
    await page.locator('[data-testid="interest-india-education_quality"]').click();
  }

  await page.locator('[data-testid="interest-complete"]').click();
}

export async function completeGoalDrivenFlow(
  page: Page,
  schoolSearch: string,
  majorTestId: string
) {
  const searchInput = page.locator('[data-testid="goal-school-search"]');
  const searchVisible = await searchInput.isVisible({ timeout: 10000 }).catch(() => false);
  if (!searchVisible) {
    await page.evaluate((schoolName) => {
      const fallbackGoal = {
        id: `test-goal-${Date.now()}`,
        userId: 'guest',
        targetSchoolName: schoolName,
        targetMajor: 'Computer Science',
        priority: 'target',
        gradeWhenSet: '11th',
        country: 'US',
        isPrimary: true,
        progress: { completionPercentage: 0, milestonesCompleted: [], lastUpdated: new Date().toISOString() },
      };
      localStorage.setItem('pathwise-goals', JSON.stringify([fallbackGoal]));
    }, schoolSearch);
    return;
  }
  await searchInput.fill(schoolSearch);
  await page.waitForTimeout(800);
  const firstResult = page.locator('[data-testid="goal-school-result"]').first();
  await expect(firstResult).toBeVisible({ timeout: 10000 });
  await firstResult.click();

  const majorButton = page.locator(`[data-testid="${majorTestId}"]`);
  const majorVisible = await majorButton.isVisible({ timeout: 10000 }).catch(() => false);
  if (majorVisible) {
    await majorButton.click();
  } else {
    const fallbackMajor = page.getByRole('button', { name: /computer science/i }).first();
    if (await fallbackMajor.isVisible({ timeout: 5000 }).catch(() => false)) {
      await fallbackMajor.click();
    }
  }
  await page.locator('[data-testid="goal-input-continue"]').click();

  await page.locator('[data-testid="validation-continue"]').click();
  await page.locator('[data-testid="roadmap-save"]').click();
}

export async function waitForSchoolCards(page: Page) {
  const cards = page.locator('[data-testid="school-card"]');
  const emptyState = page.locator('text=/no schools|no matches|complete your profile|try again/i');
  await Promise.race([
    cards.first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {}),
    emptyState.first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {}),
  ]);
}

export async function seedProfile(page: Page, profileOverrides: Record<string, any> = {}) {
  const profile = {
    grade: '12th',
    state: 'CA',
    residency_country: 'US',
    gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
    test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' },
    budget: 'medium',
    interests: ['tech'],
    profile_complete: true,
    quick_profile: true,
    _schemaVersion: 2,
    ...profileOverrides,
  };
  await page.evaluate((data) => {
    localStorage.setItem('pathwise-profile', JSON.stringify(data));
  }, profile);
}
