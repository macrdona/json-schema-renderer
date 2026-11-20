import { expect, test, type Page } from '@playwright/test';

const EnglishRequired = 'This field is required.';
const SpanishRequired = 'Este campo es obligatorio.';
const SpanishMinLength = 'Debe tener al menos 2 caracteres.';
const SpanishMinimum = 'Debe ser mayor o igual que 18.';
const EnglishHeading = 'Contact details';
const SpanishHeading = 'Datos de contacto';
const EnglishFullName = 'Full name';
const SpanishFullName = 'Nombre completo';
const EnglishEmail = 'Email';
const SpanishEmail = 'Correo electrónico';
const EnglishAge = 'Age';
const SpanishAge = 'Edad';
const EnglishHelp = 'Required. At least 2 characters.';
const SpanishHelp = 'Obligatorio. Al menos 2 caracteres.';
const EnglishSubscribe = 'Email me product updates';
const SpanishSubscribe = 'Envíame actualizaciones del producto';
const EnglishNotify = 'Notify me about';
const SpanishNotify = 'Avísame sobre';
const EnglishCountry = 'Country';
const SpanishCountry = 'País';
const EnglishCaption = 'Add products or services for this account.';
const SpanishCaption = 'Agregue productos o servicios para esta cuenta.';
const EnglishBeforeSubmit = 'Before you submit';
const SpanishBeforeSubmit = 'Antes de enviar';
const EnglishBannerTitle = 'Translations demo';
const SpanishBannerTitle = 'Demostración de traducciones';
const EnglishBannerMessage = 'Every kit layout, content, and form control is on this page.';
const SpanishBannerMessage =
  'Todos los layouts, contenidos y controles de formulario del kit están en esta página.';
const EnglishAddRow = 'Add row';
const SpanishAddRow = 'Agregar fila';
const EnglishReview = 'Review your details';
const SpanishReview = 'Revise sus datos';
const EnglishStatus = 'Draft changes stay on this page only.';
const SpanishStatus = 'Los cambios en borrador permanecen solo en esta página.';
const EnglishStarter = 'Starter';
const SpanishStarter = 'Inicial';
const EnglishProductUpdates = 'Product updates';
const SpanishProductUpdates = 'Actualizaciones del producto';
const EnglishUnitedStates = 'United States';
const SpanishUnitedStates = 'Estados Unidos';

const ready = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('translations-ready')).toHaveText(/Form state: ready/);
};

const expectKitComponents = async (page: Page): Promise<void> => {
  await expect(page.locator('.alert-info')).toBeVisible();
  await expect(page.getByRole('combobox')).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
};

test.describe('Translations', () => {
  test('should show English labels, help text, and validator messages by default', async ({
    page,
  }) => {
    await page.goto('/translations');
    await ready(page);

    await expect(page.getByRole('heading', { level: 2 })).toHaveText(EnglishHeading);
    await expect(page.getByRole('heading', { level: 3 })).toHaveText(EnglishBeforeSubmit);
    await expect(page.locator('label[for="fullName"]')).toHaveText(EnglishFullName);
    await expect(page.locator('label[for="email"]')).toHaveText(EnglishEmail);
    await expect(page.locator('label[for="age"]')).toHaveText(EnglishAge);
    await expect(page.locator('#fullName-help')).toHaveText(EnglishHelp);
    await expect(page.getByRole('checkbox', { name: EnglishSubscribe })).toBeVisible();
    await expect(page.getByText('Plan', { exact: true })).toBeVisible();
    await expect(page.getByRole('group', { name: EnglishNotify })).toBeVisible();
    await expect(page.getByLabel(EnglishCountry)).toBeVisible();
    await expect(page.getByText(EnglishCaption)).toBeVisible();
    await expect(page.getByRole('radio', { name: EnglishStarter })).toBeVisible();
    await expect(
      page.getByRole('checkbox', { name: EnglishProductUpdates, exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('combobox')).toContainText(EnglishUnitedStates);
    await expect(page.getByText(EnglishBannerTitle)).toBeVisible();
    await expect(page.getByText(EnglishBannerMessage)).toBeVisible();
    await expect(page.getByRole('button', { name: EnglishAddRow })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: EnglishReview })).toBeVisible();
    await expect(page.getByText(EnglishStatus)).toBeVisible();
    await expectKitComponents(page);

    await page.getByTestId('translations-submit').click();

    await expect(page.getByTestId('translations-result')).toContainText('Status: INVALID');
    await expect(page.locator('#fullName-error')).toContainText(EnglishRequired);
    await expect(page.locator('#email-error')).toContainText(EnglishRequired);
    await expect(page.locator('#age-error')).toContainText(EnglishRequired);
  });

  test('should show Spanish labels, help text, and validator messages after switching language', async ({
    page,
  }) => {
    await page.goto('/translations');
    await ready(page);

    await page.getByTestId('translations-language-es').click();
    await ready(page);

    await expect(page.getByRole('heading', { level: 2 })).toHaveText(SpanishHeading);
    await expect(page.getByRole('heading', { level: 3 })).toHaveText(SpanishBeforeSubmit);
    await expect(page.locator('label[for="fullName"]')).toHaveText(SpanishFullName);
    await expect(page.locator('label[for="email"]')).toHaveText(SpanishEmail);
    await expect(page.locator('label[for="age"]')).toHaveText(SpanishAge);
    await expect(page.locator('#fullName-help')).toHaveText(SpanishHelp);
    await expect(page.getByRole('checkbox', { name: SpanishSubscribe })).toBeVisible();
    await expect(page.getByRole('group', { name: SpanishNotify })).toBeVisible();
    await expect(page.getByLabel(SpanishCountry)).toBeVisible();
    await expect(page.getByText(SpanishCaption)).toBeVisible();
    await expect(page.getByRole('radio', { name: SpanishStarter })).toBeVisible();
    await expect(
      page.getByRole('checkbox', { name: SpanishProductUpdates, exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('combobox')).toContainText(SpanishUnitedStates);
    await expect(page.getByText(SpanishBannerTitle)).toBeVisible();
    await expect(page.getByText(SpanishBannerMessage)).toBeVisible();
    await expect(page.getByRole('button', { name: SpanishAddRow })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: SpanishReview })).toBeVisible();
    await expect(page.getByText(SpanishStatus)).toBeVisible();
    await expectKitComponents(page);

    await page.getByTestId('translations-submit').click();

    await expect(page.getByTestId('translations-result')).toContainText('Status: INVALID');
    await expect(page.locator('#fullName-error')).toContainText(SpanishRequired);
    await expect(page.locator('#email-error')).toContainText(SpanishRequired);
    await expect(page.locator('#age-error')).toContainText(SpanishRequired);

    await page.locator('#fullName').fill('A');
    await page.locator('#age').fill('10');
    await page.getByTestId('translations-submit').click();

    await expect(page.locator('#fullName-error')).toContainText(SpanishMinLength);
    await expect(page.locator('#age-error')).toContainText(SpanishMinimum);
  });
});
