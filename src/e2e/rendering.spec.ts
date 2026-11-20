import { expect, test } from '@playwright/test';

test.describe('Demo landing', () => {
  test('should navigate from the landing page to each showcase', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Demo showcase' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Demo pages' })).toBeVisible();

    await page.getByRole('link', { name: 'View / Form toggle' }).first().click();
    await expect(page).toHaveURL(/\/view-form-toggle$/);
    await expect(page.getByRole('heading', { name: 'View and form toggle' })).toBeVisible();

    await page.getByRole('link', { name: 'Empty form' }).first().click();
    await expect(page).toHaveURL(/\/empty-form$/);
    await expect(page.getByRole('heading', { name: 'Empty form' })).toBeVisible();

    await page.getByRole('link', { name: 'Partial form' }).first().click();
    await expect(page).toHaveURL(/\/partial-form$/);
    await expect(page.getByRole('heading', { name: 'Partial form' })).toBeVisible();

    await page.getByRole('link', { name: 'Control actions' }).first().click();
    await expect(page).toHaveURL(/\/control-actions$/);
    await expect(page.getByRole('heading', { name: 'Control actions', level: 1 })).toBeVisible();

    await page.getByRole('link', { name: 'Form validation' }).first().click();
    await expect(page).toHaveURL(/\/form-validation$/);
    await expect(page.getByRole('heading', { name: 'Form validation', level: 1 })).toBeVisible();

    await page.getByRole('link', { name: 'Translations' }).first().click();
    await expect(page).toHaveURL(/\/translations$/);
    await expect(page.getByRole('heading', { name: 'Translations', level: 1 })).toBeVisible();
  });
});

test.describe('View and form toggle', () => {
  test('should switch each of the three sections between view and form', async ({ page }) => {
    await page.goto('/view-form-toggle');

    await expect(page.getByTestId('mode-profile')).toHaveText(/Mode: view/);
    await expect(page.getByTestId('mode-preferences')).toHaveText(/Mode: view/);
    await expect(page.getByTestId('mode-line-items')).toHaveText(/Mode: view/);
    await expect(page.getByTestId('ready-profile')).toHaveText(/State: ready/);

    await page.getByTestId('toggle-profile').click();
    await expect(page.getByTestId('mode-profile')).toHaveText(/Mode: form/);
    await expect(page.getByLabel('First name')).toBeVisible();
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByTestId('ready-profile')).toHaveText(/State: ready/);

    await page.getByTestId('toggle-profile').click();
    await expect(page.getByTestId('mode-profile')).toHaveText(/Mode: view/);
    await expect(page.getByLabel('First name')).toHaveCount(0);

    await page.getByTestId('toggle-preferences').click();
    await expect(page.getByTestId('mode-preferences')).toHaveText(/Mode: form/);
    await expect(page.getByText('Preferred channel')).toBeVisible();
    await expect(page.getByLabel('Send a weekly digest')).toBeVisible();

    await page.getByTestId('toggle-line-items').click();
    await expect(page.getByTestId('mode-line-items')).toHaveText(/Mode: form/);
    await expect(page.getByLabel('Ship to country')).toBeVisible();
    await expect(page.getByRole('button', { name: /add row/i })).toBeVisible();
  });
});

test.describe('Empty form', () => {
  test('should render every edit control with empty values', async ({ page }) => {
    await page.goto('/empty-form');

    await expect(page.getByTestId('empty-form-ready')).toHaveText(/Form state: ready/);
    await expect(page.getByRole('heading', { name: 'Account intake' })).toBeVisible();
    await expect(
      page.getByText('A nested layout that exercises every kit edit control.'),
    ).toBeVisible();
    await expect(
      page.getByRole('status').filter({ hasText: 'Use this page to inspect' }),
    ).toBeVisible();

    await expect(page.getByLabel('First name')).toHaveValue('');
    await expect(page.getByLabel('Last name')).toHaveValue('');
    await expect(page.getByLabel('Email address')).toHaveValue('');
    await expect(page.getByLabel('Organization')).toHaveValue('');
    await expect(page.getByLabel('Job title')).toHaveValue('');

    await expect(page.getByText('Plan', { exact: true })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Starter' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Notify me about' })).toBeVisible();
    await expect(page.getByLabel('Country')).toBeVisible();
    await expect(
      page.getByRole('checkbox', { name: 'Email me product updates' }),
    ).not.toBeChecked();

    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('button', { name: /add row/i })).toBeVisible();
    await expect(page.locator('table.table-edit tbody:not(.table-add) tr')).toHaveCount(0);
  });

  test('should keep row-layout children inside responsive columns', async ({ page }) => {
    await page.goto('/empty-form');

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
});

test.describe('Partial form', () => {
  test('should render filled and empty fields from partial data', async ({ page }) => {
    await page.goto('/partial-form');

    await expect(page.getByTestId('partial-form-ready')).toHaveText(/Form state: ready/);

    await expect(page.getByLabel('First name')).toHaveValue('Ada');
    await expect(page.getByLabel('Last name')).toHaveValue('Lovelace');
    await expect(page.getByLabel('Email address')).toHaveValue('ada@example.com');
    await expect(page.getByLabel('Organization')).toHaveValue('Analytical Engines');
    await expect(page.getByLabel('Job title')).toHaveValue('');

    await expect(page.getByRole('radio', { name: 'Growth' })).toBeChecked();
    await expect(
      page.getByRole('checkbox', { name: 'Product updates', exact: true }),
    ).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Security', exact: true })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Billing', exact: true })).not.toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Email me product updates' })).toBeChecked();

    await expect(page.getByLabel('Country')).toContainText('United Kingdom');
    await expect(page.locator('table.table-edit tbody:not(.table-add) tr')).toHaveCount(2);
    await expect(page.locator('#items-item-0')).toHaveValue('Difference engine');
    await expect(page.locator('#items-quantity-0')).toHaveValue('1');
  });

  test('should accept input in rendered text controls', async ({ page }) => {
    await page.goto('/partial-form');

    await page.getByLabel('Job title').fill('Mathematician');
    await expect(page.getByLabel('Job title')).toHaveValue('Mathematician');
  });
});

test.describe('Control actions', () => {
  test('should apply setValue, enable, disable, clearValue, and copyValue bindings', async ({
    page,
  }) => {
    await page.goto('/control-actions');

    await expect(page.getByTestId('control-actions-ready')).toHaveText(/Form state: ready/);
    await expect(page.getByLabel('Status')).toHaveValue('ready');
    await expect(page.getByLabel('Hours per week')).toBeDisabled();

    await page.getByRole('radio', { name: 'Part time' }).check();
    await expect(page.getByLabel('Hours per week')).toBeEnabled();

    await page.getByLabel('Hours per week').fill('20');
    await expect(page.getByLabel('Hours per week')).toHaveValue('20');

    await page.getByRole('radio', { name: 'Full time' }).check();
    await expect(page.getByLabel('Hours per week')).toHaveValue('');
    await expect(page.getByLabel('Hours per week')).toBeDisabled();

    await page.getByRole('textbox', { name: 'Preferred name' }).fill('Ada');
    await page.getByRole('checkbox', { name: 'Use preferred name' }).check();
    await expect(page.getByRole('textbox', { name: 'Display name' })).toHaveValue('Ada');

    await page.getByRole('textbox', { name: 'Preferred name' }).fill('Grace');
    await expect(page.getByRole('textbox', { name: 'Display name' })).toHaveValue('Grace');

    await page.getByRole('checkbox', { name: 'Use preferred name' }).uncheck();
    await expect(page.getByRole('textbox', { name: 'Display name' })).toHaveValue('');
  });
});
