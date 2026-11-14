import { expect, test } from '@playwright/test';

test.describe('JSON Schema Renderer', () => {
  test('should render kit layouts, content, and form controls from the ui schema', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'JSON Schema Renderer' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Create your profile' })).toBeVisible();
    await expect(page.getByText('Tell us a little about yourself.')).toBeVisible();
    await expect(
      page.getByRole('status').filter({ hasText: 'This demo renders every component' }),
    ).toBeVisible();

    await expect(page.getByLabel('First name')).toBeVisible();
    await expect(page.getByLabel('Last name')).toBeVisible();
    await expect(page.getByLabel('Email address')).toBeVisible();

    await expect(page.getByText('Plan', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Option 1').first()).toBeVisible();
    await expect(page.getByLabel('Option 2').first()).toBeVisible();

    await expect(page.getByLabel('Country')).toBeVisible();
    await expect(page.getByLabel('Email me product updates')).toBeVisible();

    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('button', { name: /add row/i })).toBeVisible();

    await expect(page.getByTestId('ready-state')).toHaveText(/Form state: ready/);
  });

  test('should keep row-layout children inside responsive columns', async ({ page }) => {
    await page.goto('/');

    const firstName = page.getByLabel('First name');
    const lastName = page.getByLabel('Last name');

    await expect(firstName).toBeVisible();
    await expect(lastName).toBeVisible();

    const firstNameColumn = firstName.locator('xpath=ancestor::div[contains(@class,"col-")][1]');
    const lastNameColumn = lastName.locator('xpath=ancestor::div[contains(@class,"col-")][1]');

    await expect(firstNameColumn).toHaveClass(/col-12/);
    await expect(firstNameColumn).toHaveClass(/col-md/);
    await expect(lastNameColumn).toHaveClass(/col-12/);
    await expect(lastNameColumn).toHaveClass(/col-md/);
  });

  test('should accept input in rendered text controls', async ({ page }) => {
    await page.goto('/');

    await page.getByLabel('First name').fill('Ada');
    await page.getByLabel('Last name').fill('Lovelace');
    await page.getByLabel('Email address').fill('ada@example.com');

    await expect(page.getByLabel('First name')).toHaveValue('Ada');
    await expect(page.getByLabel('Last name')).toHaveValue('Lovelace');
    await expect(page.getByLabel('Email address')).toHaveValue('ada@example.com');
  });
});
