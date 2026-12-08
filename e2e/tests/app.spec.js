import { expect, test } from '@playwright/test';

test('a new user signs up, records readings and sees the reports', async ({ page }) => {
  const email = `e2e-${Date.now()}@test.com`;

  // Sign up
  await page.goto('/register');
  await page.getByLabel('Name').fill('E2E User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('Secret123');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByRole('heading', { name: 'Add a reading' })).toBeVisible();

  const addReading = async (slot, value) => {
    await page.getByLabel('Time slot').selectOption(slot);
    await page.getByLabel('Value (mg/dl)').fill(String(value));
    await page.getByRole('button', { name: 'Add reading' }).click();
  };

  // Two readings: one in range, one high (after lunch the limit is 180)
  await addReading('morning', 110);
  await expect(page.getByRole('cell', { name: 'In range' })).toBeVisible();
  await addReading('after_lunch', 200);
  await expect(page.getByRole('cell', { name: 'High' })).toBeVisible();

  // The same slot twice on the same day is refused with the API's message
  await addReading('after_lunch', 150);
  await expect(page.getByText('You already have an After lunch reading for this date.')).toBeVisible();

  // Reports
  await page.getByRole('link', { name: 'Reports' }).click();
  const daily = page.locator('.report-card', { hasText: 'Daily report' });
  await expect(daily.locator('.stat', { hasText: 'Highest' })).toContainText('200');
  await expect(daily.locator('.stat', { hasText: 'In target range' })).toContainText('50%'); // 1 of 2 readings in range
  await expect(daily.locator('.recharts-wrapper')).toBeVisible(); // the chart rendered

  // Log out and back in
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('Secret123');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Add a reading' })).toBeVisible();
});
