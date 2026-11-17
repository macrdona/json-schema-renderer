import { expect, test, type Page } from '@playwright/test';

const ready = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('form-validation-ready')).toHaveText(/Form state: ready/);
};

const submit = async (page: Page): Promise<void> => {
  await page.getByTestId('form-validation-submit').click();
};

test.describe('Form validation', () => {
  test('should reject an empty submission with required and constraint errors', async ({
    page,
  }) => {
    await page.goto('/form-validation');
    await ready(page);

    await submit(page);

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: INVALID');
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"status": "INVALID"',
    );
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"controlId": "username"',
    );
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"controlId": "topics"',
    );
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"controlId": "items"',
    );

    await expect(page.locator('#username-error')).toContainText('This field is required.');
    await expect(page.locator('#age-error')).toContainText('This field is required.');
    await expect(page.locator('#topics-error')).toContainText('Must contain at least 2 items.');
    await expect(page.locator('#items-error')).toContainText('Must contain at least 1 items.');
    await expect(page.locator('#acceptTerms-error')).toContainText(
      'Value must equal the required constant.',
    );
  });

  test('should show field-level validator messages for invalid values', async ({ page }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.locator('#username').fill('AB');
    await page.locator('#age').fill('10');
    await page.locator('#score').fill('0');
    await page.locator('#email').fill('not-an-email');
    await page.locator('#website').fill('example.com');
    await page.locator('#phone').fill('4155552671');
    await page.locator('#usPhone').fill('555-2671');
    await page.locator('#confirmationCode').fill('NOPE');
    await page.getByRole('checkbox', { name: 'I accept the terms' }).uncheck();
    await page.getByRole('checkbox', { name: 'product' }).check();

    await submit(page);

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: INVALID');
    await expect(page.locator('#username-error')).toContainText('Must be at least 3 characters.');
    await expect(page.locator('#username-error')).toContainText(
      'Value does not match the required pattern.',
    );
    await expect(page.locator('#age-error')).toContainText('Must be greater than or equal to 18.');
    await expect(page.locator('#score-error')).toContainText('Must be greater than 0.');
    await expect(page.locator('#email-error')).toContainText('Enter a valid email address.');
    await expect(page.locator('#website-error')).toContainText('Enter a valid http or https URL.');
    await expect(page.locator('#phone-error')).toContainText(
      'Enter a valid international phone number.',
    );
    await expect(page.locator('#usPhone-error')).toContainText('Enter a valid US phone number.');
    await expect(page.locator('#confirmationCode-error')).toContainText(
      'Value must equal the required constant.',
    );
    await expect(page.locator('#acceptTerms-error')).toContainText(
      'Value must equal the required constant.',
    );
    await expect(page.locator('#topics-error')).toContainText('Must contain at least 2 items.');

    await page.locator('#username').fill('abcdefghijklm');
    await page.locator('#age').fill('80');
    await page.locator('#score').fill('100');
    await page.getByRole('checkbox', { name: 'billing' }).check();
    await page.getByRole('checkbox', { name: 'security' }).check();
    await submit(page);

    await expect(page.locator('#username-error')).toContainText('Must be at most 12 characters.');
    await expect(page.locator('#age-error')).toContainText('Must be less than or equal to 65.');
    await expect(page.locator('#score-error')).toContainText('Must be less than 100.');
    await expect(page.locator('#topics-error')).toContainText('Must contain at most 2 items.');

    await page.locator('#score').fill('12');
    await submit(page);

    await expect(page.locator('#score-error')).toContainText('Must be a multiple of 5.');
  });

  test('should accept a valid submission and return cleaned form data', async ({ page }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.getByTestId('form-validation-load-valid').click();
    await ready(page);

    await submit(page);

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: VALID');
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"status": "VALID"',
    );
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"username": "ada_lovelace"',
    );
    await expect(page.getByTestId('form-validation-result-body')).toContainText('"age": 36');
    await expect(page.getByTestId('form-validation-result-body')).toContainText('"score": 95');
    await expect(page.getByTestId('form-validation-result-body')).toContainText('"plan": "growth"');
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"acceptTerms": true',
    );
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"item": "Notebook"',
    );
    await expect(page.getByTestId('form-validation-result-body')).toContainText('"quantity": 2');
  });

  test('should recover from invalid values after corrections and resubmit as valid', async ({
    page,
  }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.locator('#username').fill('AB');
    await page.locator('#age').fill('10');
    await submit(page);
    await expect(page.getByTestId('form-validation-result')).toContainText('Status: INVALID');

    await page.getByTestId('form-validation-load-valid').click();
    await ready(page);
    await submit(page);

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: VALID');
    await expect(page.getByTestId('form-validation-result-body')).toContainText(
      '"status": "VALID"',
    );
  });
});
