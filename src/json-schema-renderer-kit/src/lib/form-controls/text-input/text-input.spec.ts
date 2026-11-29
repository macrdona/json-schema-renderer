import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  CustomValidationError,
  ElementChangeApi,
  ElementChangeEvent,
  ElementRegistryKind,
  ElementType,
  FormControlEventType,
  FormControlStatuses,
  FormDataApi,
  JsonSchemaType,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { ElementChange } from '../../constants';
import { JsonSchemaRendererKitError } from '../../errors';
import { TextInput } from './text-input';
import { TextInputType } from './text-input-type';

describe('TextInputTests', () => {
  let fixture: ComponentFixture<TextInput>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let elementChangeApi: Mocked<ElementChangeApi>;
  let events$: Subject<unknown>;
  let elementChanges$: Subject<ElementChangeEvent>;
  let logger: { warn: ReturnType<typeof vi.fn> };

  const controlId = 'name';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const render = (
    config: {
      options?: Record<string, unknown>;
      value?: string | number | null;
      errors?: CustomValidationError[];
    } = {},
  ): void => {
    formDataApi.getValue.mockReturnValue(config.value ?? null);
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: TextInput.controlSelector,
      options: config.options,
    };
    fixture = TestBed.createComponent(TextInput);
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

  const hiddenEvent = (
    conditionMet: boolean,
    bindingId = 1,
    targetControlId = controlId,
  ): ElementChangeEvent => ({
    controlId: targetControlId,
    watchedField: null,
    conditionMet,
    change: ElementChange.Hidden,
    correlationId: 'corr-1',
    bindingId,
  });

  const disabledEvent = (conditionMet: boolean, bindingId = 5): ElementChangeEvent => ({
    controlId,
    watchedField: null,
    conditionMet,
    change: ElementChange.Disabled,
    correlationId: 'corr-1',
    bindingId,
  });

  beforeEach(async () => {
    events$ = new Subject<unknown>();
    elementChanges$ = new Subject<ElementChangeEvent>();
    logger = { warn: vi.fn() };
    let disabled = false;
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockReturnValue(null),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockReturnValue(false),
      isDisabled: vi.fn().mockImplementation(() => disabled),
      events: vi.fn().mockReturnValue(events$),
      updateValue: vi.fn(),
      clearValue: vi.fn(),
      disable: vi.fn().mockImplementation(() => {
        disabled = true;
      }),
      enable: vi.fn().mockImplementation(() => {
        disabled = false;
      }),
      markAsDirty: vi.fn(),
      markAsUntouched: vi.fn(),
      markAsTouched: vi.fn(),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.String }),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue('instance-1'),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    elementChangeApi = {
      changes: vi.fn().mockReturnValue(elementChanges$),
    } as unknown as Mocked<ElementChangeApi>;

    await TestBed.configureTestingModule({
      imports: [TextInput],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: ElementChangeApi, useValue: elementChangeApi },
        {
          provide: LoggerApi,
          useValue: { debug: vi.fn(), error: vi.fn(), warn: logger.warn, trace: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  describe('validateSchemaTypeCompatibility', () => {
    test.each([
      { type: JsonSchemaType.String },
      { type: JsonSchemaType.Number },
      { type: JsonSchemaType.Integer },
      { type: [JsonSchemaType.String, JsonSchemaType.Null] },
    ])('should accept schema type $type', ({ type }) => {
      schemaApi.getPropertySchema.mockReturnValue({ type });

      expect(() => render()).not.toThrow();
      expect(schemaApi.getPropertySchema).toHaveBeenCalledWith(controlId);
    });

    it('should throw when the schema type is incompatible', () => {
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.Boolean });

      expect(() => render()).toThrow(JsonSchemaRendererKitError);
    });
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready with the control id', () => {
      render();

      expect(controlReadyApi.markReady).toHaveBeenCalledWith(controlId);
    });
  });

  it('should render the input using the control id', () => {
    render();

    const input = query<HTMLInputElement>('input');

    expect(input?.id).toBe(controlId);
    expect(input?.type).toBe('text');
  });

  it('should default the label to the control id when no label option is provided', () => {
    render();

    expect(query('label')?.textContent?.trim()).toBe(controlId);
    expect(query('label')?.getAttribute('for')).toBe(controlId);
  });

  it('should render the label option when provided', () => {
    render({ options: { label: translationKey('Full name') } });

    expect(query('label')?.textContent?.trim()).toBe('Full name');
  });

  it('should reflect the form control value in the input', () => {
    render({ value: 'Ada' });

    expect(query<HTMLInputElement>('input')?.value).toBe('Ada');
  });

  it('should write input changes through the form data api', () => {
    render();
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.value = 'Grace';
    input.dispatchEvent(new Event('input'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.updateValue).toHaveBeenCalledWith(controlId, 'Grace');
  });

  it('should clear the value when the input is emptied', () => {
    render({ value: 'Ada' });
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.value = '';
    input.dispatchEvent(new Event('input'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.clearValue).toHaveBeenCalledWith(controlId);
  });

  it('should mark the control as untouched on focus', () => {
    render();
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.dispatchEvent(new Event('focus'));

    expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(controlId);
  });

  it('should mark the control as touched on blur', () => {
    render();
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.dispatchEvent(new Event('blur'));

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should render a static number input when the type option is number', () => {
    render({ options: { type: TextInputType.Number } });

    expect(query<HTMLInputElement>('input')?.type).toBe('number');
  });

  it('should write number input changes as numbers', () => {
    render({ options: { type: TextInputType.Number }, value: null });
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.value = '22';
    input.dispatchEvent(new Event('input'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.updateValue).toHaveBeenCalledWith(controlId, 22);
  });

  it('should render the placeholder option when provided', () => {
    render({ options: { placeholder: translationKey('Type here') } });

    expect(query('input')?.getAttribute('placeholder')).toBe('Type here');
  });

  it('should omit the placeholder attribute when no placeholder option is provided', () => {
    render();

    expect(query('input')?.hasAttribute('placeholder')).toBe(false);
  });

  it('should render the help text when provided', () => {
    render({ options: { helpText: translationKey('Your legal name') } });

    const help = query(`#${controlId}-help`);

    expect(help?.textContent?.trim()).toBe('Your legal name');
  });

  it('should not render the help text when it is empty', () => {
    render({ options: { helpText: '' } });

    expect(query(`#${controlId}-help`)).toBeNull();
  });

  it('should not render errors when the control is valid', () => {
    render();

    const input = query('input');

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(input?.classList.contains('is-invalid')).toBe(false);
    expect(input?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('should flag the input as invalid when the control is invalid', () => {
    render({ errors: [buildError('required', 'This field is required.')] });

    const input = query('input');

    expect(input?.classList.contains('is-invalid')).toBe(true);
    expect(input?.getAttribute('aria-invalid')).toBe('true');
  });

  it('should render the error container with the error id', () => {
    render({ errors: [buildError('required', 'This field is required.')] });

    const error = query(`#${controlId}-error`);

    expect(error).not.toBeNull();
    expect(error?.classList.contains('invalid-feedback')).toBe(true);
  });

  it('should render every error message', () => {
    render({
      errors: [
        buildError('required', 'This field is required.'),
        buildError('minLength', 'Too short.'),
      ],
    });

    const messages = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll(`#${controlId}-error > div`),
    ).map((node) => node.textContent?.trim());

    expect(messages).toEqual(['This field is required.', 'Too short.']);
  });

  it('should hide errors while focused even when the control is still invalid and touched', () => {
    render({ errors: [buildError('const', 'Must equal CONFIRM.')] });
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.dispatchEvent(new Event('focus'));
    events$.next({ type: FormControlEventType.ValueChange, value: 'CONFIR' });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('input')?.classList.contains('is-invalid')).toBe(false);
  });

  it('should show errors again after blur when the control is still invalid', () => {
    render({ errors: [buildError('const', 'Must equal CONFIRM.')] });
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('Must equal CONFIRM.');
    expect(query('input')?.classList.contains('is-invalid')).toBe(true);
  });

  it('should mark the control as touched on form submit', () => {
    render();

    events$.next({ type: FormControlEventType.FormSubmit });
    fixture.detectChanges();

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should remove the errors when the control becomes valid', () => {
    render({ errors: [buildError('required', 'This field is required.')] });

    formDataApi.isInvalid.mockReturnValue(false);
    formDataApi.getErrors.mockReturnValue([]);
    events$.next({ type: FormControlEventType.ValueChange, value: null });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('input')?.hasAttribute('aria-invalid')).toBe(false);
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
        errors: invalid ? [buildError('required', 'This field is required.')] : undefined,
      });

      expect(query('input')?.getAttribute('aria-describedby')).toBe(expected);
    },
  );

  it('should validate the element options against the options schema', () => {
    const options = { label: translationKey('Full name') };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.FormControl,
      TextInput.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });

  describe('onElementChange', () => {
    it('should hide and disable the control without destroying it when a hidden change is met', () => {
      render();

      elementChanges$.next(hiddenEvent(true));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
      expect(query('input')).not.toBeNull();
      expect(query<HTMLInputElement>('input')?.disabled).toBe(true);
      expect(formDataApi.disable).toHaveBeenCalledWith(controlId);
      expect(formDataApi.clearValue).not.toHaveBeenCalled();
    });

    it('should keep the control hidden while another binding still hides it', () => {
      render();

      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(true, 2));
      elementChanges$.next(hiddenEvent(false, 1));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
      expect(query('input')).not.toBeNull();
      expect(formDataApi.enable).not.toHaveBeenCalled();
    });

    it('should show and enable the control when every hidden binding is cleared', () => {
      render();

      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(true, 2));
      fixture.detectChanges();
      elementChanges$.next(hiddenEvent(false, 1));
      elementChanges$.next(hiddenEvent(false, 2));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(query<HTMLInputElement>('input')?.disabled).toBe(false);
      expect(formDataApi.enable).toHaveBeenCalledWith(controlId);
    });

    it('should ignore hidden events for a different control', () => {
      render();

      elementChanges$.next(hiddenEvent(true, 1, 'other'));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(formDataApi.disable).not.toHaveBeenCalled();
    });

    it('should disable the native input when the form API disables the control', () => {
      render();

      formDataApi.disable(controlId);
      events$.next({
        type: FormControlEventType.StatusChange,
        status: FormControlStatuses.Disabled,
      });
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(query<HTMLInputElement>('input')?.disabled).toBe(true);
    });

    it('should enable the native input when the form API enables the control', () => {
      render();

      formDataApi.disable(controlId);
      events$.next({
        type: FormControlEventType.StatusChange,
        status: FormControlStatuses.Disabled,
      });
      fixture.detectChanges();

      formDataApi.enable(controlId);
      events$.next({
        type: FormControlEventType.StatusChange,
        status: FormControlStatuses.Valid,
      });
      fixture.detectChanges();

      expect(query<HTMLInputElement>('input')?.disabled).toBe(false);
    });

    it('should disable the control without hiding it when a disabled change is met', () => {
      render();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(query<HTMLInputElement>('input')?.disabled).toBe(true);
      expect(formDataApi.disable).toHaveBeenCalledWith(controlId);
      expect(formDataApi.clearValue).not.toHaveBeenCalled();
    });

    it('should not disable the control when it is already disabled', () => {
      render();
      formDataApi.disable(controlId);
      formDataApi.disable.mockClear();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();

      expect(formDataApi.disable).not.toHaveBeenCalled();
    });

    it('should keep the control disabled after it is shown when a disabled change remains', () => {
      render();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();
      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(false, 1));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(query<HTMLInputElement>('input')?.disabled).toBe(true);
      expect(formDataApi.disable).toHaveBeenCalledWith(controlId);
      expect(formDataApi.enable).not.toHaveBeenCalled();
    });

    it('should enable the control when every disabled reason is cleared', () => {
      render();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();
      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(false, 1));
      elementChanges$.next(disabledEvent(false));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(query<HTMLInputElement>('input')?.disabled).toBe(false);
      expect(formDataApi.enable).toHaveBeenCalledWith(controlId);
    });

    it('should not enable the control when it is already enabled', () => {
      render();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();
      formDataApi.enable(controlId);
      formDataApi.enable.mockClear();
      elementChanges$.next(disabledEvent(false));
      fixture.detectChanges();

      expect(formDataApi.enable).not.toHaveBeenCalled();
    });

    it('should mark the control as touched and warn on form submit when it is hidden', () => {
      render();

      elementChanges$.next(hiddenEvent(true));
      events$.next({ type: FormControlEventType.FormSubmit });
      fixture.detectChanges();

      expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
      expect(logger.warn).toHaveBeenCalledWith('Control "name" is hidden on form submit.');
    });
  });
});
