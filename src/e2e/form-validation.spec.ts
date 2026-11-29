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

test.describe('Form submission and validation', () => {
  test('should reject an empty submission with required and constraint errors on every field', async ({
    page,
  }) => {
    await page.goto('/form-validation');
    await ready(page);
    await expect(page.getByTestId('form-validation-empty')).toHaveAttribute('aria-pressed', 'true');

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

  test('should report expected errors when invalid data is initialized on the form', async ({
    page,
  }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.getByTestId('form-validation-invalid').click();
    await ready(page);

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
  });

  test('should accept a valid submission and return cleaned form data for every field', async ({
    page,
  }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.getByTestId('form-validation-filled').click();
    await ready(page);

    await submit(page);

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: VALID');
    await expect(resultBody(page)).toContainText('"status": "VALID"');

    for (const snippet of validResultSnippets) {
      await expect(resultBody(page)).toContainText(snippet);
    }
  });

  test('should showcase external validation errors on top of valid form data', async ({ page }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.getByTestId('form-validation-filled').click();
    await ready(page);

    await page.getByTestId('form-validation-apply-external').click();

    await expect(page.getByTestId('form-validation-result')).toContainText('Status: INVALID');
    await expectControlError(page, 'username', 'Username is already taken.');
    await expectControlError(page, 'email', 'Email domain is not accepted.');
    await expect(resultBody(page)).toContainText('"type": "server"');
  });

  test('should show Spanish validator messages after switching language', async ({ page }) => {
    await page.goto('/form-validation');
    await ready(page);

    await page.getByTestId('form-validation-language-es').click();
    await ready(page);

    await expect(page.getByRole('heading', { name: 'Validadores del kit' })).toBeVisible();
    await expect(page.locator('label[for="username"]')).toHaveText('Usuario');

    await submit(page);

    await expect(page.locator('#username-error')).toContainText('Este campo es obligatorio.');
    await expect(page.locator('#email-error')).toContainText('Este campo es obligatorio.');
  });
});
