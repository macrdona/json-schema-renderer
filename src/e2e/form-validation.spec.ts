import { expect, test, type Page } from '@playwright/test';

const RequiredMessage = 'This field is required.';
const ConstMessage = 'Value must equal the required constant.';

const emptyRequiredFields = [
  'username',
  'age',
  'score',
  'email',
  'website',
  'phone',
  'usPhone',
  'plan',
  'confirmationCode',
] as const;

const validResultSnippets = [
  '"username": "ada_lovelace"',
  '"age": 36',
  '"score": 95',
  '"email": "ada@example.com"',
  '"website": "https://example.com"',
  '"phone": "+14155552671"',
  '"usPhone": "415-555-2671"',
  '"plan": "growth"',
  '"confirmationCode": "CONFIRM"',
  '"acceptTerms": true',
  '"product"',
  '"security"',
  '"item": "Notebook"',
  '"quantity": 2',
  '"price": 12.5',
  '"supplier": "acme"',
  '"taxable": true',
  '"item": "Pencil"',
  '"quantity": 5',
  '"price": 1.5',
  '"supplier": "globex"',
  '"taxable": false',
] as const;

const ready = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('form-validation-ready')).toHaveText(/Form state: ready/);
};

const submit = async (page: Page): Promise<void> => {
  await page.getByTestId('form-validation-submit').click();
};

const resultBody = (page: Page) => page.getByTestId('form-validation-result-body');

const expectControlError = async (
  page: Page,
  controlId: string,
  message: string,
): Promise<void> => {
  await expect(page.locator(`#${controlId}-error`)).toContainText(message);
  await expect(resultBody(page)).toContainText(`"controlId": "${controlId}"`);
};

const expectCellError = async (
  page: Page,
  inputId: string,
  controlId: string,
  message: string,
): Promise<void> => {
  await expect(page.locator(`#${inputId}`)).toHaveClass(/is-invalid/);
  await expect(page.locator(`#${inputId} + .invalid-feedback`)).toContainText(message);
  await expect(resultBody(page)).toContainText(`"controlId": "${controlId}"`);
};

test.describe('Form validation', () => {
  test('should reject an empty submission with required and constraint errors on every field', async ({
    page,
  }) => {
    await page.goto('/form-validation');
    await ready(page);

    await submit(page);

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: INVALID');
    await expect(resultBody(page)).toContainText('"status": "INVALID"');

    for (const controlId of emptyRequiredFields) {
      await expectControlError(page, controlId, RequiredMessage);
    }

    await expectControlError(page, 'acceptTerms', ConstMessage);
    await expectControlError(page, 'topics', 'Must contain at least 2 items.');
    await expectControlError(page, 'items', 'Must contain at least 1 items.');
  });

  test('should show field-level validator messages for invalid values on every field', async ({
    page,
  }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.locator('#username').fill('AB');
    await page.locator('#age').fill('10');
    await page.locator('#score').fill('0');
    await page.locator('#email').fill('not-an-email');
    await page.locator('#website').fill('example.com');
    await page.locator('#phone').fill('4155552671');
    await page.locator('#usPhone').fill('555-2671');
    await page.locator('#plan').selectOption('growth');
    await page.locator('#confirmationCode').fill('NOPE');
    await page.getByRole('checkbox', { name: 'I accept the terms' }).uncheck();
    await page.getByRole('checkbox', { name: 'product' }).check();
    await page.getByRole('button', { name: 'Add row' }).click();
    await page.locator('#items-quantity-0').fill('0');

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
    await expect(page.locator('#confirmationCode-error')).toContainText(ConstMessage);
    await expect(page.locator('#acceptTerms-error')).toContainText(ConstMessage);
    await expect(page.locator('#topics-error')).toContainText('Must contain at least 2 items.');
    await expectCellError(page, 'items-item-0', 'items.0.item', RequiredMessage);
    await expectCellError(
      page,
      'items-quantity-0',
      'items.0.quantity',
      'Must be greater than or equal to 1.',
    );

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

  test('should accept a valid submission and return cleaned form data for every field', async ({
    page,
  }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.getByTestId('form-validation-load-valid').click();
    await ready(page);

    await submit(page);

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: VALID');
    await expect(resultBody(page)).toContainText('"status": "VALID"');

    for (const snippet of validResultSnippets) {
      await expect(resultBody(page)).toContainText(snippet);
    }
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
    await expect(resultBody(page)).toContainText('"status": "VALID"');
  });

  test('should showcase external validation errors on top of valid form data', async ({ page }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.getByTestId('form-validation-load-valid').click();
    await ready(page);

    await page.getByTestId('form-validation-apply-external').click();

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: INVALID');
    await expectControlError(page, 'username', 'Username is already taken.');
    await expectControlError(page, 'email', 'Email domain is not accepted.');
    await expect(resultBody(page)).toContainText('"type": "server"');
  });
});
