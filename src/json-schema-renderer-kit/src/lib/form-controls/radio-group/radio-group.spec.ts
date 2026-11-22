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
import { RadioGroup } from './radio-group';

describe('RadioGroupTests', () => {
  let fixture: ComponentFixture<RadioGroup>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let events$: Subject<unknown>;

  const controlId = 'plan';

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

  const render = (
    config: {
      options?: Record<string, unknown>;
      value?: string | null;
      errors?: CustomValidationError[];
    } = {},
  ): void => {
    formDataApi.getValue.mockReturnValue(config.value ?? null);
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: RadioGroup.controlSelector,
      options: config.options,
    };
    fixture = TestBed.createComponent(RadioGroup);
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

  const queryAll = <T extends Element>(selector: string): T[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<T>(selector));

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
      markAsDirty: vi.fn(),
      markAsUntouched: vi.fn(),
      markAsTouched: vi.fn(),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.String }),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;

    await TestBed.configureTestingModule({
      imports: [RadioGroup],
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

  it('should default the legend to the control id when no label option is provided', () => {
    render();

    expect(query('legend')?.textContent?.trim()).toBe(controlId);
  });

  it('should render the label option as the legend when provided', () => {
    render({ options: { label: translationKey('Plan') } });

    expect(query('legend')?.textContent?.trim()).toBe('Plan');
  });

  it('should render no choices when no choices option is provided', () => {
    render();

    expect(queryAll('input[type="radio"]').length).toBe(0);
  });

  it('should render the custom choices when provided', () => {
    render({ options: { choices: [choice('Free'), choice('Pro'), choice('Team')] } });

    const labels = queryAll('label').map((label) => label.textContent?.trim());

    expect(queryAll('input[type="radio"]').length).toBe(3);
    expect(labels).toEqual(['Free', 'Pro', 'Team']);
  });

  it('should render no choices when choices are invalid', () => {
    render({ options: { choices: [1, 2] } });

    expect(queryAll('input[type="radio"]').length).toBe(0);
  });

  it('should give each radio an indexed id linked to its label', () => {
    render({ options: { choices: [choice('Free'), choice('Pro')] } });

    const radios = queryAll<HTMLInputElement>('input[type="radio"]');
    const labels = queryAll<HTMLLabelElement>('label');

    expect(radios.map((radio) => radio.id)).toEqual([`${controlId}-0`, `${controlId}-1`]);
    expect(labels.map((label) => label.getAttribute('for'))).toEqual([
      `${controlId}-0`,
      `${controlId}-1`,
    ]);
  });

  it('should give radios in the same group a unique shared native name', () => {
    render({ options: { choices: [choice('Free'), choice('Pro')] } });

    const names = queryAll<HTMLInputElement>('input[type="radio"]').map((radio) => radio.name);

    expect(names).toHaveLength(2);
    expect(new Set(names).size).toBe(1);
    expect(names[0]).not.toBe(controlId);
  });

  it('should isolate native radio names across component instances', () => {
    render({ options: { choices: [choice('Free'), choice('Pro')] } });
    const firstName = queryAll<HTMLInputElement>('input[type="radio"]')[0].name;

    render({ options: { choices: [choice('Free'), choice('Pro')] } });
    const secondName = queryAll<HTMLInputElement>('input[type="radio"]')[0].name;

    expect(firstName).not.toBe(secondName);
  });

  it('should reflect the form control value in the checked radio', () => {
    render({ options: { choices: [choice('Free'), choice('Pro')] }, value: 'Pro' });

    const checked = queryAll<HTMLInputElement>('input[type="radio"]').map((radio) => radio.checked);

    expect(checked).toEqual([false, true]);
  });

  it('should write radio selection through the form data api', () => {
    render({ options: { choices: [choice('Free'), choice('Pro')] } });
    const radio = queryAll<HTMLInputElement>('input[type="radio"]')[1];

    radio.checked = true;
    radio.dispatchEvent(new Event('change'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.updateValue).toHaveBeenCalledWith(controlId, 'Pro');
  });

  it('should mark the control as untouched on focus', () => {
    render({ options: { choices: [choice('Free'), choice('Pro')] } });
    const radio = queryAll<HTMLInputElement>('input[type="radio"]')[0];

    radio.dispatchEvent(new Event('focus'));

    expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(controlId);
  });

  it('should mark the control as touched on blur', () => {
    render({ options: { choices: [choice('Free'), choice('Pro')] } });
    const radio = queryAll<HTMLInputElement>('input[type="radio"]')[0];

    radio.dispatchEvent(new Event('blur'));

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should render the help text when provided', () => {
    render({ options: { helpText: translationKey('Pick a plan') } });

    expect(query(`#${controlId}-help`)?.textContent?.trim()).toBe('Pick a plan');
  });

  it('should not render the help text when it is empty', () => {
    render({ options: { helpText: '' } });

    expect(query(`#${controlId}-help`)).toBeNull();
  });

  it('should not render errors when the control is valid', () => {
    render();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(queryAll('.is-invalid').length).toBe(0);
    expect(queryAll('[aria-invalid]').length).toBe(0);
  });

  it('should flag every radio as invalid when the control is invalid', () => {
    render({
      options: { choices: [choice('Free'), choice('Pro')] },
      errors: [buildError('required', 'Choose a plan.')],
    });

    const radios = queryAll<HTMLInputElement>('input[type="radio"]');

    expect(radios.every((radio) => radio.classList.contains('is-invalid'))).toBe(true);
    expect(radios.every((radio) => radio.getAttribute('aria-invalid') === 'true')).toBe(true);
  });

  it('should render a single error container after the last choice', () => {
    render({
      options: { choices: [choice('Free'), choice('Pro')] },
      errors: [buildError('required', 'Choose a plan.')],
    });

    const errors = queryAll(`#${controlId}-error`);
    const lastChoice = queryAll('.form-check').at(-1);

    expect(errors.length).toBe(1);
    expect(lastChoice?.contains(errors[0])).toBe(true);
    expect(errors[0].classList.contains('invalid-feedback')).toBe(true);
  });

  it('should render every error message', () => {
    render({
      options: { choices: [choice('Free'), choice('Pro')] },
      errors: [buildError('required', 'Choose a plan.'), buildError('enum', 'Not allowed.')],
    });

    const messages = queryAll(`#${controlId}-error > div`).map((node) => node.textContent?.trim());

    expect(messages).toEqual(['Choose a plan.', 'Not allowed.']);
  });

  it('should mark the control as touched on form submit', () => {
    render();

    events$.next({ type: FormControlEventType.FormSubmit });
    fixture.detectChanges();

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should remove the errors when the control becomes valid', () => {
    render({
      options: { choices: [choice('Free'), choice('Pro')] },
      errors: [buildError('required', 'Choose a plan.')],
    });

    formDataApi.isInvalid.mockReturnValue(false);
    formDataApi.getErrors.mockReturnValue([]);
    events$.next({ type: FormControlEventType.ValueChange, value: null });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(queryAll('[aria-invalid]').length).toBe(0);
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
    'should set aria-describedby on the fieldset to $expected when helpText is $helpText and invalid is $invalid',
    ({ helpText, invalid, expected }) => {
      render({
        options: {
          choices: [choice('Free'), choice('Pro')],
          ...(helpText ? { helpText } : {}),
        },
        errors: invalid ? [buildError('required', 'Choose a plan.')] : undefined,
      });

      expect(query('fieldset')?.getAttribute('aria-describedby')).toBe(expected);
    },
  );

  it('should validate the element options against the options schema', () => {
    const options = { label: translationKey('Plan') };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.FormControl,
      RadioGroup.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });

  it('should render no radios when choices is empty', () => {
    render({ options: { choices: [] } });

    expect(queryAll('input[type="radio"]').length).toBe(0);
    expect(query('legend')).not.toBeNull();
  });

  it('should not render the error container when choices is empty and the control is invalid', () => {
    render({
      options: { choices: [] },
      errors: [buildError('required', 'Choose a plan.')],
    });

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('fieldset')?.getAttribute('aria-describedby')).toBe(`${controlId}-error`);
  });
});
