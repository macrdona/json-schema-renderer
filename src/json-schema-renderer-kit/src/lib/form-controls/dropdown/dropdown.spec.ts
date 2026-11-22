import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  CustomValidationError,
  ElementRegistryKind,
  ElementType,
  FormControlEventType,
  FormDataApi,
  JsonSchemaType,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { Dropdown } from './dropdown';

describe('DropdownTests', () => {
  let fixture: ComponentFixture<Dropdown>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let events$: Subject<unknown>;

  const controlId = 'country';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const choice = (value: string) => ({
    value,
    label: translationKey(value),
  });

  const optionalDataSchema = {
    type: JsonSchemaType.Object,
    properties: {
      country: { type: JsonSchemaType.String },
    },
  };

  const requiredDataSchema = {
    type: JsonSchemaType.Object,
    properties: {
      country: { type: JsonSchemaType.String },
    },
    required: ['country'],
  };

  const render = (
    config: {
      options?: Record<string, unknown>;
      value?: string | null;
      errors?: CustomValidationError[];
      required?: boolean;
    } = {},
  ): void => {
    schemaApi.getDataSchema.mockReturnValue(
      config.required === true ? requiredDataSchema : optionalDataSchema,
    );
    formDataApi.getValue.mockReturnValue(config.value ?? null);
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: Dropdown.controlSelector,
      options: config.options,
    };
    fixture = TestBed.createComponent(Dropdown);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();

    if (config.errors) {
      formDataApi.getErrors.mockReturnValue(config.errors);
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
      events$.next({ type: FormControlEventType.TouchedChange, touched: true });
      fixture.detectChanges();
    }
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const optionTexts = (): (string | undefined)[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('option')).map((option) =>
      option.textContent?.trim(),
    );

  const visibleOptionTexts = (): (string | undefined)[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('option:not([hidden])')).map(
      (option) => option.textContent?.trim(),
    );

  beforeEach(async () => {
    events$ = new Subject<unknown>();
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockReturnValue(null),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockReturnValue(false),
      isDisabled: vi.fn().mockReturnValue(false),
      events: vi.fn().mockReturnValue(events$),
      updateValue: vi.fn(),
      clearValue: vi.fn(),
      markAsDirty: vi.fn(),
      markAsUntouched: vi.fn(),
      markAsTouched: vi.fn(),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.String }),
      getDataSchema: vi.fn().mockReturnValue(optionalDataSchema),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;

    await TestBed.configureTestingModule({
      imports: [Dropdown],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        {
          provide: LoggerApi,
          useValue: { debug: vi.fn(), error: vi.fn(), warn: vi.fn(), trace: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready with the control id', () => {
      render();

      expect(controlReadyApi.markReady).toHaveBeenCalledWith(controlId);
    });
  });

  it('should render the select using the control id', () => {
    render();

    expect(query<HTMLSelectElement>('select')?.id).toBe(controlId);
  });

  it('should default the label to the control id when no label option is provided', () => {
    render();

    expect(query('label')?.textContent?.trim()).toBe(controlId);
    expect(query('label')?.getAttribute('for')).toBe(controlId);
  });

  it('should render the label option when provided', () => {
    render({ options: { label: translationKey('Country') } });

    expect(query('label')?.textContent?.trim()).toBe('Country');
  });

  it('should render No Selection when the property is optional and no choices are provided', () => {
    render();

    expect(optionTexts()).toEqual(['No Selection']);
  });

  it('should not render a visible empty option when the property is required and no choices are provided', () => {
    render({ required: true });

    expect(visibleOptionTexts()).toEqual([]);
  });

  it('should render the custom placeholder and choices when provided', () => {
    render({
      options: {
        placeholder: translationKey('Pick one'),
        choices: [choice('Peru'), choice('Chile'), choice('Brazil')],
      },
    });

    expect(optionTexts()).toEqual(['Pick one', 'Peru', 'Chile', 'Brazil']);
  });

  it('should translate choice labels using the current language', () => {
    systemConfigurationApi.getLanguageCode.mockReturnValue('es');
    render({
      options: {
        choices: [
          {
            value: 'us',
            label: {
              type: TranslatableType.TranslationObject,
              translation: { en: 'United States', es: 'Estados Unidos' },
            },
          },
        ],
      },
    });

    expect(optionTexts()).toEqual(['No Selection', 'Estados Unidos']);
  });

  it('should render only No Selection when choices is empty for an optional property', () => {
    render({ options: { choices: [] } });

    expect(optionTexts()).toEqual(['No Selection']);
  });

  it('should render only No Selection when choices are invalid for an optional property', () => {
    render({ options: { choices: [1, 2] } });

    expect(optionTexts()).toEqual(['No Selection']);
  });

  it('should keep the empty option enabled for optional properties', () => {
    render();

    expect(query<HTMLOptionElement>('option')?.disabled).toBe(false);
  });

  it('should not render a visible empty option for required properties', () => {
    render({ required: true, options: { choices: [choice('Peru'), choice('Chile')] } });

    expect(visibleOptionTexts()).toEqual(['Peru', 'Chile']);
  });

  it('should not pre-select a choice when a required property has no value', () => {
    render({ required: true, options: { choices: [choice('Peru'), choice('Chile')] } });

    const select = query<HTMLSelectElement>('select');
    const selected = select?.selectedOptions[0];

    expect(select?.value).toBe('');
    expect(selected?.textContent?.trim()).toBe('');
    expect(selected?.hidden).toBe(true);
  });

  it('should not pre-select a choice when an optional property has no value', () => {
    render({ options: { choices: [choice('Peru'), choice('Chile')] } });

    const select = query<HTMLSelectElement>('select');
    const selected = select?.selectedOptions[0];

    expect(select?.value).toBe('');
    expect(selected?.textContent?.trim()).toBe('No Selection');
    expect(selected?.disabled).toBe(false);
  });

  it('should reflect the form control value in the select', () => {
    render({ options: { choices: [choice('Peru'), choice('Chile')] }, value: 'Chile' });

    const selected = query<HTMLSelectElement>('select')?.selectedOptions[0];

    expect(selected?.textContent?.trim()).toBe('Chile');
  });

  it('should write select changes through the form data api', () => {
    render({ options: { choices: [choice('Peru'), choice('Chile')] } });
    const select = query<HTMLSelectElement>('select') as HTMLSelectElement;

    select.value = 'Peru';
    select.dispatchEvent(new Event('change'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.updateValue).toHaveBeenCalledWith(controlId, 'Peru');
  });

  it('should clear the value when No Selection is selected for an optional property', () => {
    render({ options: { choices: [choice('Peru'), choice('Chile')] }, value: 'Peru' });
    const select = query<HTMLSelectElement>('select') as HTMLSelectElement;

    select.value = '';
    select.dispatchEvent(new Event('change'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.clearValue).toHaveBeenCalledWith(controlId);
  });

  it('should mark the control as untouched on focus', () => {
    render();
    const select = query<HTMLSelectElement>('select') as HTMLSelectElement;

    select.dispatchEvent(new Event('focus'));

    expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(controlId);
  });

  it('should mark the control as touched on blur', () => {
    render();
    const select = query<HTMLSelectElement>('select') as HTMLSelectElement;

    select.dispatchEvent(new Event('blur'));

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should render the help text when provided', () => {
    render({ options: { helpText: translationKey('Where you live') } });

    expect(query(`#${controlId}-help`)?.textContent?.trim()).toBe('Where you live');
  });

  it('should not render the help text when it is empty', () => {
    render({ options: { helpText: '' } });

    expect(query(`#${controlId}-help`)).toBeNull();
  });

  it('should not render errors when the control is valid', () => {
    render();

    const select = query('select');

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(select?.classList.contains('is-invalid')).toBe(false);
    expect(select?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('should flag the select as invalid when the control is invalid', () => {
    render({ errors: [buildError('required', 'Select a country.')] });

    const select = query('select');

    expect(select?.classList.contains('is-invalid')).toBe(true);
    expect(select?.getAttribute('aria-invalid')).toBe('true');
  });

  it('should render the error container with the error id', () => {
    render({ errors: [buildError('required', 'Select a country.')] });

    const error = query(`#${controlId}-error`);

    expect(error).not.toBeNull();
    expect(error?.classList.contains('invalid-feedback')).toBe(true);
  });

  it('should render every error message', () => {
    render({
      errors: [
        buildError('required', 'Select a country.'),
        buildError('enum', 'Value is not allowed.'),
      ],
    });

    const messages = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll(`#${controlId}-error > div`),
    ).map((node) => node.textContent?.trim());

    expect(messages).toEqual(['Select a country.', 'Value is not allowed.']);
  });

  it('should mark the control as touched on form submit', () => {
    render();

    events$.next({ type: FormControlEventType.FormSubmit });
    fixture.detectChanges();

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should remove the errors when the control becomes valid', () => {
    render({ errors: [buildError('required', 'Select a country.')] });

    formDataApi.isInvalid.mockReturnValue(false);
    formDataApi.getErrors.mockReturnValue([]);
    events$.next({ type: FormControlEventType.ValueChange, value: null });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('select')?.hasAttribute('aria-invalid')).toBe(false);
  });

  test.each([
    { helpText: undefined, invalid: false, expected: null },
    { helpText: translationKey('Help'), invalid: false, expected: `${controlId}-help` },
    { helpText: undefined, invalid: true, expected: `${controlId}-error` },
    {
      helpText: translationKey('Help'),
      invalid: true,
      expected: `${controlId}-help ${controlId}-error`,
    },
  ])(
    'should set aria-describedby to $expected when helpText is $helpText and invalid is $invalid',
    ({ helpText, invalid, expected }) => {
      render({
        options: helpText ? { helpText } : undefined,
        errors: invalid ? [buildError('required', 'Select a country.')] : undefined,
      });

      expect(query('select')?.getAttribute('aria-describedby')).toBe(expected);
    },
  );

  it('should validate the element options against the options schema', () => {
    const options = { label: translationKey('Country') };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.FormControl,
      Dropdown.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });
});
