import { expect, test } from '@playwright/test';

test('login is reachable without a session and invalid credentials are not prefilled', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(page.getByLabel('Email address')).toHaveValue('');
  await expect(page.locator('input[name="password"]')).toHaveValue('');
  expect(pageErrors).toEqual([]);
});

test('registration renders the actual account fields at a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expect(page.getByLabel('Your name')).toBeVisible();
  await expect(page.getByLabel('Email address')).toBeVisible();
  await expect(page.locator('input[name="password"]')).toBeVisible();
});
