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

    await page.getByRole('link', { name: 'Element changes' }).first().click();
    await expect(page).toHaveURL(/\/element-changes$/);
    await expect(page.getByRole('heading', { name: 'Element changes', level: 1 })).toBeVisible();

    await page.getByRole('link', { name: 'Data sources' }).first().click();
    await expect(page).toHaveURL(/\/data-sources$/);
    await expect(page.getByRole('heading', { name: 'Data sources', level: 1 })).toBeVisible();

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

test.describe('Element changes', () => {
  test('should hide nested layouts on empty data and load dependent choices from initial data', async ({
    page,
  }) => {
    await page.goto('/element-changes');

    const nickname = page.getByRole('textbox', { name: 'Nickname', exact: true });
    const street = page.getByRole('textbox', { name: 'Street address', exact: true });
    const country = page.getByRole('combobox', { name: 'Country', exact: true });
    const region = page.getByRole('combobox', { name: 'Region', exact: true });
    const locality = page.getByRole('combobox', { name: 'Locality', exact: true });
    const nicknameHeading = page.getByRole('heading', { name: 'Nickname details' });
    const shippingHeading = page.getByRole('heading', { name: 'Shipping address' });
    const locationHeading = page.getByRole('heading', { name: 'Region and locality' });

    await expect(page.getByTestId('element-changes-ready')).toHaveText(/Form state: ready/);
    await expect(page.getByTestId('element-changes-empty')).toHaveAttribute('aria-pressed', 'true');
    await expect(nickname).toBeHidden();
    await expect(nicknameHeading).toBeHidden();
    await expect(street).toBeHidden();
    await expect(shippingHeading).toBeHidden();
    await expect(country).toHaveValue('');
    await expect(region).toBeHidden();
    await expect(locality).toBeHidden();
    await expect(locationHeading).toBeHidden();

    await page.getByTestId('element-changes-initial').click();
    await expect(page.getByTestId('element-changes-ready')).toHaveText(/Form state: ready/);
    await expect(page.getByTestId('element-changes-initial')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(country).toHaveValue('United States');
    await expect(region).toHaveValue('California');
    await expect(region).toContainText('New York');
    await expect(region).toContainText('Texas');
    await expect(locality).toHaveValue('Los Angeles');
    await expect(locality).toContainText('San Francisco');
    await expect(locality).toContainText('San Diego');
    await expect(locationHeading).toBeVisible();
    await expect(street).toBeVisible();
    await expect(shippingHeading).toBeVisible();
    await expect(nickname).toBeHidden();
    await expect(nicknameHeading).toBeHidden();

    await page.getByTestId('element-changes-empty').click();
    await expect(page.getByTestId('element-changes-ready')).toHaveText(/Form state: ready/);
    await expect(country).toHaveValue('');
    await expect(region).toBeHidden();
    await expect(locality).toBeHidden();
    await expect(street).toBeHidden();
  });

  test('should hide controls and nested layouts, and reload dropdowns on valueChanged', async ({
    page,
  }) => {
    await page.goto('/element-changes');

    const nickname = page.getByRole('textbox', { name: 'Nickname', exact: true });
    const street = page.getByRole('textbox', { name: 'Street address', exact: true });
    const shippingCity = page.getByRole('textbox', { name: 'Shipping city', exact: true });
    const postalCode = page.getByRole('textbox', { name: 'Postal code', exact: true });
    const deliveryNotes = page.getByRole('textbox', { name: 'Delivery notes', exact: true });
    const country = page.getByRole('combobox', { name: 'Country', exact: true });
    const region = page.getByRole('combobox', { name: 'Region', exact: true });
    const locality = page.getByRole('combobox', { name: 'Locality', exact: true });
    const shippingRow = page.locator('jsr-row-layout').filter({ has: shippingCity });
    const locationRow = page.locator('jsr-row-layout').filter({ has: region });
    const nicknameHeading = page.getByRole('heading', { name: 'Nickname details' });
    const shippingHeading = page.getByRole('heading', { name: 'Shipping address' });
    const locationHeading = page.getByRole('heading', { name: 'Region and locality' });

    await page.getByTestId('element-changes-initial').click();
    await expect(page.getByTestId('element-changes-ready')).toHaveText(/Form state: ready/);
    await expect(nickname).toBeHidden();
    await expect(nicknameHeading).toBeHidden();

    await page.getByRole('checkbox', { name: 'I have a nickname' }).check();
    await expect(nickname).toBeVisible();
    await expect(nicknameHeading).toBeVisible();

    await nickname.fill('Ada');
    await page.getByRole('checkbox', { name: 'I have a nickname' }).uncheck();
    await expect(nickname).toBeHidden();
    await page.getByRole('checkbox', { name: 'I have a nickname' }).check();
    await expect(nickname).toBeVisible();
    await expect(nickname).toHaveValue('Ada');

    await expect(street).toBeVisible();
    await expect(shippingRow).toBeVisible();
    await expect(deliveryNotes).toBeVisible();
    await expect(shippingHeading).toBeVisible();

    await page.getByRole('checkbox', { name: 'Add delivery notes' }).uncheck();
    await expect(deliveryNotes).toBeHidden();
    await expect(street).toBeVisible();
    await expect(shippingRow).toBeVisible();
    await expect(shippingHeading).toBeVisible();

    await page.getByRole('checkbox', { name: 'Add a shipping address' }).uncheck();
    await expect(street).toBeHidden();
    await expect(shippingCity).toBeHidden();
    await expect(postalCode).toBeHidden();
    await expect(shippingRow).toBeHidden();
    await expect(shippingHeading).toBeHidden();
    await expect(page.getByText('Shipping content hides with this layout')).toBeHidden();

    await expect(country).toHaveValue('United States');
    await expect(region).toHaveValue('California');
    await expect(locality).toHaveValue('Los Angeles');
    await expect(locationRow).toBeVisible();
    await expect(locationHeading).toBeVisible();

    await country.selectOption('Canada');
    await expect(region).toHaveValue('');
    await expect(region).toContainText('Ontario');
    await expect(region).toContainText('Quebec');
    await expect(region).toContainText('British Columbia');
    await expect(region).not.toContainText('California');
    await expect(locality).toBeHidden();
    await expect(locationRow).toBeVisible();

    await region.selectOption('Ontario');
    await expect(locality).toBeVisible();
    await expect(locality).toContainText('Toronto');
    await expect(locality).toContainText('Ottawa');
    await expect(locality).not.toContainText('Los Angeles');

    await country.selectOption('');
    await expect(region).toBeHidden();
    await expect(locality).toBeHidden();
    await expect(locationRow).toBeHidden();
    await expect(locationHeading).toBeHidden();
  });

  test('should keep a control disabled after hide and show when a disabled binding remains', async ({
    page,
  }) => {
    await page.goto('/element-changes');

    const accountNumber = page.getByRole('textbox', { name: 'Account number', exact: true });
    const accountHeading = page.getByRole('heading', { name: 'Account number details' });
    const lockAccountNumber = page.getByRole('checkbox', { name: 'Lock account number' });
    const includeAccountNumber = page.getByRole('checkbox', { name: 'I have an account number' });

    await expect(page.getByTestId('element-changes-ready')).toHaveText(/Form state: ready/);
    await expect(accountNumber).toBeVisible();
    await expect(accountNumber).toBeEnabled();
    await expect(accountHeading).toBeVisible();

    await lockAccountNumber.check();
    await expect(accountNumber).toBeDisabled();

    await includeAccountNumber.uncheck();
    await expect(accountNumber).toBeHidden();
    await expect(accountHeading).toBeHidden();

    await includeAccountNumber.check();
    await expect(accountNumber).toBeVisible();
    await expect(accountNumber).toBeDisabled();
    await expect(accountHeading).toBeVisible();

    await lockAccountNumber.uncheck();
    await expect(accountNumber).toBeEnabled();

    await accountNumber.fill('ACC-42');
    await includeAccountNumber.uncheck();
    await expect(accountNumber).toBeHidden();
    await includeAccountNumber.check();
    await expect(accountNumber).toBeVisible();
    await expect(accountNumber).toHaveValue('ACC-42');

    await page.getByTestId('element-changes-initial').click();
    await expect(page.getByTestId('element-changes-ready')).toHaveText(/Form state: ready/);
    await expect(accountNumber).toBeVisible();
    await expect(accountNumber).toBeEnabled();
    await expect(accountNumber).toHaveValue('ACC-1001');

    await lockAccountNumber.check();
    await expect(accountNumber).toBeDisabled();

    await lockAccountNumber.uncheck();
    await expect(accountNumber).toBeEnabled();
    await expect(accountNumber).toHaveValue('ACC-1001');
  });
});

test.describe('Data sources', () => {
  test('should load async, enum, and multi choices', async ({ page }) => {
    await page.goto('/data-sources');

    const department = page.getByRole('combobox', { name: 'Department', exact: true });
    const status = page.getByRole('combobox', { name: 'Status', exact: true });
    const country = page.getByRole('combobox', { name: 'Country', exact: true });
    const region = page.getByRole('combobox', { name: 'Region', exact: true });

    await expect(page.getByTestId('data-sources-ready')).toHaveText(/Form state: ready/);
    await expect(department).toHaveValue('Engineering');
    await expect(department).toContainText('Sales');
    await expect(department).toContainText('Support');
    await expect(status).toHaveValue('open');
    await expect(status).toContainText('In progress');
    await expect(status).toContainText('Closed');
    await expect(page.getByRole('radio', { name: 'Email' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Phone' })).not.toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Product updates' })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Billing' })).not.toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Security' })).not.toBeChecked();
    await expect(country).toHaveValue('United States');
    await expect(region).toHaveValue('California');
    await expect(region).toContainText('New York');
    await expect(region).not.toContainText('Ontario');

    await country.selectOption('Canada');
    await expect(region).toHaveValue('');
    await expect(region).toContainText('Ontario');
    await expect(region).toContainText('Quebec');
    await expect(region).not.toContainText('California');

    await country.selectOption('');
    await expect(region).toBeHidden();
  });
});
