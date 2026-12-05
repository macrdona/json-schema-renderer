import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  CustomValidationError,
  ElementChangeApi,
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
import { Checkbox } from './checkbox';

describe('CheckboxTests', () => {
  let fixture: ComponentFixture<Checkbox>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let elementChangeApi: Mocked<ElementChangeApi>;
  let events$: Subject<unknown>;

  const controlId = 'agree';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const render = (
    config: {
      options?: Record<string, unknown>;
      value?: boolean;
      errors?: CustomValidationError[];
    } = {},
  ): void => {
    formDataApi.getValue.mockReturnValue(config.value ?? false);
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: Checkbox.controlSelector,
      options: config.options,
    };
    fixture = TestBed.createComponent(Checkbox);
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

  beforeEach(async () => {
    events$ = new Subject<unknown>();
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockReturnValue(false),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockReturnValue(false),
      isDisabled: vi.fn().mockReturnValue(false),
      events: vi.fn().mockReturnValue(events$),
      disable: vi.fn(),
      enable: vi.fn(),
      updateValue: vi.fn(),
      markAsDirty: vi.fn(),
      markAsUntouched: vi.fn(),
      markAsTouched: vi.fn(),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.Boolean }),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue('instance-1'),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    elementChangeApi = {
      changes: vi.fn().mockReturnValue(new Subject()),
    } as unknown as Mocked<ElementChangeApi>;

    await TestBed.configureTestingModule({
      imports: [Checkbox],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: ElementChangeApi, useValue: elementChangeApi },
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

  it('should render the checkbox using the control id', () => {
    render();

    const input = query<HTMLInputElement>('input');

    expect(input?.id).toBe(controlId);
    expect(input?.type).toBe('checkbox');
  });

  it('should default the label to the control id when no label option is provided', () => {
    render();

    expect(query('label')?.textContent?.trim()).toBe(controlId);
    expect(query('label')?.getAttribute('for')).toBe(controlId);
  });

  it('should render the label option when provided', () => {
    render({ options: { label: translationKey('I agree') } });

    expect(query('label')?.textContent?.trim()).toBe('I agree');
  });

  test.each([{ value: true }, { value: false }])(
    'should reflect the form control value $value in the checkbox',
    ({ value }) => {
      render({ value });

      expect(query<HTMLInputElement>('input')?.checked).toBe(value);
    },
  );

  it('should write checkbox changes through the form data api', () => {
    render();
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.checked = true;
    input.dispatchEvent(new Event('change'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.updateValue).toHaveBeenCalledWith(controlId, true);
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

  it('should render the help text when provided', () => {
    render({ options: { helpText: translationKey('Required to continue') } });

    expect(query(`#${controlId}-help`)?.textContent?.trim()).toBe('Required to continue');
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

  it('should flag the checkbox as invalid when the control is invalid', () => {
    render({ errors: [buildError('required', 'You must accept.')] });

    const input = query('input');

    expect(input?.classList.contains('is-invalid')).toBe(true);
    expect(input?.getAttribute('aria-invalid')).toBe('true');
  });

  it('should render the error container with the error id', () => {
    render({ errors: [buildError('required', 'You must accept.')] });

    const error = query(`#${controlId}-error`);

    expect(error).not.toBeNull();
    expect(error?.classList.contains('invalid-feedback')).toBe(true);
  });

  it('should render every error message', () => {
    render({
      errors: [buildError('required', 'You must accept.'), buildError('const', 'Must be true.')],
    });

    const messages = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll(`#${controlId}-error > div`),
    ).map((node) => node.textContent?.trim());

    expect(messages).toEqual(['You must accept.', 'Must be true.']);
  });

  it('should mark the control as touched on form submit', () => {
    render();

    events$.next({ type: FormControlEventType.FormSubmit });
    fixture.detectChanges();

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should hide errors while focused even when the control is still invalid and touched', () => {
    render({ errors: [buildError('required', 'You must accept.')] });
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('input')?.classList.contains('is-invalid')).toBe(false);
  });

  it('should show errors again after blur when the control is still invalid', () => {
    render({ errors: [buildError('required', 'You must accept.')] });
    const input = query<HTMLInputElement>('input') as HTMLInputElement;

    input.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('You must accept.');
    expect(query('input')?.classList.contains('is-invalid')).toBe(true);
  });

  it('should remove the errors when the control becomes valid', () => {
    render({ errors: [buildError('required', 'You must accept.')] });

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
        errors: invalid ? [buildError('required', 'You must accept.')] : undefined,
      });

      expect(query('input')?.getAttribute('aria-describedby')).toBe(expected);
    },
  );

  it('should validate the element options against the options schema', () => {
    const options = { label: translationKey('I agree') };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.FormControl,
      Checkbox.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });
});
